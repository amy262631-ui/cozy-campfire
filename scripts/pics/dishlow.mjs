/**
 * 🍽️ 料理的簡化模型 → public/models/dish/<id>.bin（餐桌上擺的；作者 12/29）
 *   node scripts/pics/dishlow.mjs [id…]（要先 npm i meshoptimizer；裝在別的地方就設 MESHOPT=路徑）
 *   檔案：'DSH1'、點數 u16、三角形數 u16、顏色數 u8、3 個空、範圍 6×f32、顏色表 3×u8、點 xyz u16、每點顏色 u8、三角形 u16
 */
import { build } from 'esbuild';
import { mkdirSync, writeFileSync, rmSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
const root = new URL('../../', import.meta.url).pathname;
const { MeshoptSimplifier: S } = await import(process.env.MESHOPT ? pathToFileURL(process.env.MESHOPT).href : 'meshoptimizer');
await S.ready;
const tmp = `/tmp/dishlow_${process.pid}.mjs`;
await build({ entryPoints: [`${root}scripts/pics/dishes.js`], bundle: true, format: 'esm', platform: 'node', outfile: tmp, logLevel: 'error', loader: { '.glb': 'dataurl' } });
const { DISH_IDS, buildDish } = await import(tmp);
rmSync(tmp);
const out = process.env.OUT ?? `${root}public/models/dish`;
mkdirSync(out, { recursive: true });
const TARGET = Number(process.env.TRI ?? 3000);
let total = 0;
for (const id of process.argv.length > 2 ? process.argv.slice(2) : DISH_IDS) {
  const g = buildDish(id, true).geometry;
  const pos = new Float32Array(g.attributes.position.array);
  const col = g.attributes.color;
  const n = pos.length / 3;
  const at = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) for (let k = 0; k < 3; k++) at[i * 3 + k] = col.getComponent(i, k);
  // 先把很小的碎屑（芝麻、反光）拿掉，再慢慢合併；零件很多的（派、堆成一堆的）可以多一點，不要硬合到變形
  const low = (start) => {
    let r = [start, 0];
    for (const [e, most] of [[0.004, 1], [0.008, 1], [0.012, 1], [0.016, 1.7], [0.022, 1.9]]) if (r[0].length / 3 > TARGET * most) r = S.simplifyWithAttributes(start, pos, 3, at, 3, [0.25, 0.25, 0.25], null, TARGET * 3, e, ['Prune']);
    return r;
  };
  let [idx, err] = low(new Uint32Array(g.index.array));
  if (idx.length / 3 > TARGET * 1.3 || new Set(idx).size > 3500) {
    // 香菇切片、蛋糕這種每一面都分開的：同位置同顏色的點先併起來再簡化
    const seen = new Map();
    const re = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const k = [0, 1, 2].map((q) => `${Math.round(pos[i * 3 + q] * 5e3)},${Math.round(at[i * 3 + q] * 255)}`).join();
      if (!seen.has(k)) seen.set(k, i);
      re[i] = seen.get(k);
    }
    const w = [];
    for (let j = 0; j < g.index.count; j += 3) {
      const t = [0, 1, 2].map((q) => re[g.index.array[j + q]]);
      if (t[0] !== t[1] && t[1] !== t[2] && t[0] !== t[2]) w.push(...t);
    }
    [idx, err] = low(new Uint32Array(w));
  }
  const map = new Map();
  const P = [];
  const C = [];
  const pal = [];
  const I = new Uint16Array(idx.length);
  g.computeBoundingBox();
  const { min, max } = g.boundingBox;
  const lo = min.toArray();
  const sz = max.toArray().map((v, k) => Math.max(1e-6, v - lo[k]));
  idx.forEach((v, j) => {
    if (!map.has(v)) {
      map.set(v, P.length / 3);
      for (let k = 0; k < 3; k++) P.push(Math.round(((pos[v * 3 + k] - lo[k]) / sz[k]) * 65535));
      const c = [0, 1, 2].map((k) => Math.round(at[v * 3 + k] * 255)).join();
      let q = pal.indexOf(c);
      if (q < 0) q = pal.length < 255 ? pal.push(c) - 1 : 0;
      C.push(q);
    }
    I[j] = map.get(v);
  });
  const nv = P.length / 3;
  const palB = Buffer.from(pal.flatMap((c) => c.split(',').map(Number)));
  const head = Buffer.alloc(36);
  head.write('DSH1');
  head.writeUInt16LE(nv, 4);
  head.writeUInt16LE(I.length / 3, 6);
  head.writeUInt8(pal.length, 8);
  [...lo, ...sz].forEach((v, k) => head.writeFloatLE(v, 12 + k * 4));
  const parts = [head, Buffer.from(new Uint16Array(P).buffer), Buffer.from(I.buffer), palB, Buffer.from(C)];
  const b = Buffer.concat(parts);
  writeFileSync(`${out}/${id}.bin`, b);
  total += b.length;
  if (process.env.LOG) console.log(id, g.index.count / 3, '→', I.length / 3, nv, err.toFixed(3), b.length);
}
console.log(`共 ${(total / 1024).toFixed(0)} KB`);
