/**
 * 🦫 水豚老闆的皮（作者 12/24 選的樣子）：幾顆橢圓「融」在一起再長出一層皮 → 頭、脖子、身體、手臂沒有接縫
 *   在電腦上先算好存成小檔（src/scene/capySkin.js），手機不用算
 *   改形狀：改下面的 D()，再跑 node scripts/capy/bake.mjs
 */
import fs from 'node:fs';
const eD = (x, y, z, c, r) => {
  const a = (x - c[0]) / r[0], b = (y - c[1]) / r[1], d = (z - c[2]) / r[2];
  const k0 = Math.hypot(a, b, d), k1 = Math.hypot(a / r[0], b / r[1], d / r[2]);
  return k1 < 1e-6 ? -Math.min(...r) : (k0 * (k0 - 1)) / k1;
};
const cD = (x, y, z, a, b, r) => {
  const p = [x - a[0], y - a[1], z - a[2]], d = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const h = Math.max(0, Math.min(1, (p[0] * d[0] + p[1] * d[1] + p[2] * d[2]) / (d[0] ** 2 + d[1] ** 2 + d[2] ** 2)));
  return Math.hypot(p[0] - d[0] * h, p[1] - d[1] * h, p[2] - d[2] * h) - r;
};
const smin = (a, b, k) => {
  const h = Math.max(k - Math.abs(a - b), 0) / k;
  return Math.min(a, b) - (h * h * h * k) / 6;
};
function D(x, y, z) {
  const X = Math.abs(x);
  let d = eD(x, y, z, [0, 0.34, -0.02], [0.57, 0.36, 0.53]); // 肚子
  d = smin(d, eD(x, y, z, [0, 0.6, -0.02], [0.45, 0.37, 0.41]), 0.24); // 肩膀
  let h = eD(x, y, z, [0, 1.07, 0.04], [0.3, 0.25, 0.3]); // 頭頂
  h = smin(h, eD(X, y, z, [0.145, 0.885, 0.12], [0.295, 0.235, 0.31]), 0.2); // 臉頰
  h = smin(h, eD(x, y, z, [0, 0.875, 0.33], [0.19, 0.215, 0.22]), 0.16); // 嘴
  d = smin(d, h, 0.13);
  return smin(d, cD(X, y, z, [0.35, 0.6, 0.12], [0.17, 0.465, 0.53], 0.092), 0.13); // 手臂
}
const cell = 0.052, lo = [-0.78, -0.08, -0.75], n = [31, 28, 32];
const N = (i, j, k) => i + n[0] * (j + n[1] * k), P = (i, a) => lo[a] + i * cell;
const v = new Float32Array(n[0] * n[1] * n[2]);
for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) v[N(i, j, k)] = D(P(i, 0), P(j, 1), P(k, 2));
const grad = (x, y, z, e = 0.004) => {
  const g = [D(x + e, y, z) - D(x - e, y, z), D(x, y + e, z) - D(x, y - e, z), D(x, y, z + e) - D(x, y, z - e)];
  const l = Math.hypot(...g);
  return g.map((q) => q / l);
};
const id = new Int32Array(v.length).fill(-1), pos = [], nor = [], ix = [], E = [];
for (let a = 0; a < 8; a++) for (const b of [1, 2, 4]) if (!(a & b)) E.push([a, a | b]);
for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {
  const c = [];
  for (let a = 0; a < 8; a++) c.push(v[N(i + (a & 1), j + ((a >> 1) & 1), k + ((a >> 2) & 1))]);
  const q = c.filter((t) => t < 0).length;
  if (!q || q === 8) continue;
  let s = [0, 0, 0], w = 0;
  for (const [a, b] of E) {
    if (c[a] < 0 === c[b] < 0) continue;
    const t = c[a] / (c[a] - c[b]);
    s = s.map((o, x) => o + ((a >> x) & 1) + t * (((b >> x) & 1) - ((a >> x) & 1)));
    w++;
  }
  let p = [P(i, 0) + (s[0] / w) * cell, P(j, 1) + (s[1] / w) * cell, P(k, 2) + (s[2] / w) * cell];
  for (let r = 0; r < 3; r++) { const d = D(...p), g = grad(...p); p = p.map((o, x) => o - g[x] * d * 0.8); } // 貼到真正的表面
  id[N(i, j, k)] = pos.length / 3;
  pos.push(...p);
  nor.push(...grad(...p));
}
const Q = (a, b, c, d, f) => (f ? ix.push(a, b, c, a, c, d) : ix.push(a, c, b, a, d, c));
for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
  const a = v[N(i, j, k)] < 0;
  if (a !== v[N(i + 1, j, k)] < 0) Q(id[N(i, j - 1, k - 1)], id[N(i, j, k - 1)], id[N(i, j, k)], id[N(i, j - 1, k)], a);
  if (a !== v[N(i, j + 1, k)] < 0) Q(id[N(i - 1, j, k - 1)], id[N(i - 1, j, k)], id[N(i, j, k)], id[N(i, j, k - 1)], a);
  if (a !== v[N(i, j, k + 1)] < 0) Q(id[N(i - 1, j - 1, k)], id[N(i, j - 1, k)], id[N(i, j, k)], id[N(i - 1, j, k)], a);
}
/** 臉上的點：從前面往後碰到皮膚的地方（眼睛、腮紅才會剛好貼著） */
const stick = (x, y) => {
  let z = 0.9;
  for (let i = 0; i < 90; i++) { const d = D(x, y, z); if (d < 0.0006) break; z -= Math.max(0.0008, d * 0.7); }
  return [x, y, z, ...grad(x, y, z)].map((q) => +q.toFixed(4));
};
const b64 = (t) => Buffer.from(t.buffer).toString('base64');
const S = 20000;
fs.writeFileSync(new URL('../../src/scene/capySkin.js', import.meta.url), `// 🦫 自動產生（scripts/capy/bake.mjs），不要手改
export const SCALE = ${S};
export const EYE = ${JSON.stringify(stick(0.255, 1.09))};
export const CHEEK = ${JSON.stringify(stick(0.3, 0.955))};
export const POS = '${b64(new Int16Array(pos.map((x) => Math.round(x * S))))}';
export const NOR = '${b64(new Int8Array(nor.map((x) => Math.round(x * 127))))}';
export const IDX = '${b64(new Uint16Array(ix))}';
`);
console.log('點', pos.length / 3, '面', ix.length / 3);
