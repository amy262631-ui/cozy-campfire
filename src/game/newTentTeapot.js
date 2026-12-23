import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';

/**
 * 🫖 茶壺屋（作者 12/23 看過模擬圖定案，320 🌰）
 *   外面：奶油白的圓胖茶壺＋蒂芬妮藍的壺蓋、把手；壺嘴當煙囪冒蒸氣；有臉
 *   屋裡：圓形房間、頭上是壺蓋；🫖 大茶爐（按 E 泡茶）、🍬 方糖罐（方糖跳進杯子）
 *   kit＝newTents.js 給的共用工具（mat、glow、tickersOf、gadget）
 *   userData.fix：擴建時這一組不要跟著變大，離牆的距離也不變（homeRoom.js 的 buildShape）
 */
const CREAM = 0xfffaf0;
const TIFFANY = 0x74d3da;
const FLOWERS = [0xf7a9bd, 0x74d3da, 0xf6cf74];

const spline = (pts, n) => new THREE.SplineCurve(pts.map((p) => new THREE.Vector2(...p))).getPoints(n);
/** 側面輪廓（半徑, 高度）在某個高度的半徑 */
const radiusAt = (pts, y) => {
  for (let i = 1; i < pts.length; i++)
    if (pts[i].y >= y) {
      const a = pts[i - 1];
      const b = pts[i];
      return a.x + ((b.x - a.x) * (y - a.y)) / (b.y - a.y || 1);
    }
  return pts[pts.length - 1].x;
};
const archShape = (w, h) => {
  const s = new THREE.Shape();
  s.moveTo(-w, 0);
  s.lineTo(w, 0);
  s.lineTo(w, h);
  s.absarc(0, h, w, 0, Math.PI, false);
  s.closePath();
  return s;
};
const mesh = (geo, m, x = 0, y = 0, z = 0) => {
  const o = new THREE.Mesh(geo, m);
  o.position.set(x, y, z);
  return o;
};
/** 五瓣小花 */
function flower(kit, i, s = 1) {
  const f = new THREE.Group();
  const c = kit.mat(`tpFlower${i % 3}`, FLOWERS[i % 3]);
  for (let k = 0; k < 5; k++) {
    const p = mesh(new THREE.SphereGeometry(0.068 * s, 7, 5), c, Math.cos(k * 1.257) * 0.075 * s, Math.sin(k * 1.257) * 0.075 * s);
    p.scale.z = 0.35;
    f.add(p);
  }
  const m = mesh(new THREE.SphereGeometry(0.045 * s, 7, 5), kit.mat('tpFlowerC', 0xfff3c4), 0, 0, 0.02 * s);
  m.scale.z = 0.5;
  f.add(m);
  return f;
}

export function buildTeapot(sh, add, outside, g, kit) {
  if (outside) teapotOutside(sh, g, kit);
  else teapotInside(sh, g, kit);
}

function teapotOutside(sh, g, kit) {
  const { mat, glow, tickersOf } = kit;
  const cream = mat('tpCream', CREAM, { roughness: 0.32 });
  const tif = mat('tpTiffany', TIFFANY, { roughness: 0.35 });
  const wood = mat('tpWood', 0xb98a58);
  const ink = mat('tpInk', 0x5a3a22);
  const F = sh.R; // 門口在這裡
  const root = new THREE.Group();
  g.add(root);
  const put = (geo, m, x, y, z) => {
    const o = mesh(geo, m, x, y, z);
    root.add(o);
    return o;
  };
  put(new THREE.CylinderGeometry(3.2, 3.35, 0.16, 40), wood, 0, 0.08, 0);
  // 壺身
  const Y = 0.16;
  const prof = spline([[2.4, 0], [2.85, 0.3], [3.15, 0.8], [3.25, 1.35], [3.17, 1.9], [2.85, 2.45], [2.35, 2.85], [1.75, 3.05]], 26);
  put(new THREE.LatheGeometry(prof, 44), cream, 0, Y, 0);
  // 壺蓋
  put(new THREE.LatheGeometry(spline([[2.02, 0], [2.0, 0.14], [1.6, 0.42], [1.0, 0.66], [0.4, 0.76], [0, 0.78]], 14), 40), tif, 0, Y + 3.0, 0);
  put(new THREE.TorusGeometry(1.98, 0.1, 8, 40), cream, 0, Y + 3.04, 0).rotation.x = Math.PI / 2;
  put(new THREE.CylinderGeometry(0.14, 0.24, 0.2, 14), cream, 0, Y + 3.84, 0);
  put(new THREE.SphereGeometry(0.32, 18, 12), cream, 0, Y + 4.14, 0);
  // 壺嘴（越上面越細）；比模擬圖短一點，才不會碰到旁邊的帳篷
  const v = (x, y) => new THREE.Vector3(x, Y + y, 0);
  const sp = new THREE.CatmullRomCurve3([v(2.8, 1.0), v(3.4, 1.3), v(3.62, 2.05), v(3.95, 2.7)]);
  const SEG = 22;
  const RAD = 14;
  const tube = new THREE.TubeGeometry(sp, SEG, 0.4, RAD, false);
  const pos = tube.attributes.position;
  for (let i = 0; i <= SEG; i++) {
    const c = sp.getPointAt(i / SEG);
    const k = 1.35 - 0.72 * (i / SEG);
    for (let j = 0; j <= RAD; j++) {
      const q = i * (RAD + 1) + j;
      pos.setXYZ(q, c.x + (pos.getX(q) - c.x) * k, c.y + (pos.getY(q) - c.y) * k, c.z + (pos.getZ(q) - c.z) * k);
    }
  }
  tube.computeVertexNormals();
  put(tube, cream, 0, 0, 0);
  const tip = sp.getPointAt(1);
  const lip = put(new THREE.TorusGeometry(0.26, 0.075, 8, 18), tif, tip.x, tip.y, 0);
  lip.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), sp.getTangentAt(1).normalize());
  // 把手
  const hd = new THREE.CatmullRomCurve3([v(-2.85, 2.3), v(-3.45, 2.62), v(-3.95, 2.1), v(-3.82, 1.25), v(-3.05, 0.85)]);
  put(new THREE.TubeGeometry(hd, 24, 0.19, 10, false), tif, 0, 0, 0);
  // 貼在壺身表面（ang＝0 是正面）
  const stick = (obj, ang, y, out = 0.02) => {
    const e = 0.05;
    const r = radiusAt(prof, y) + out;
    const h = new THREE.Group();
    h.position.set(Math.sin(ang) * r, Y + y, Math.cos(ang) * r);
    h.rotation.order = 'YXZ';
    h.rotation.set(Math.atan2(radiusAt(prof, y + e) - radiusAt(prof, y - e), 2 * e), ang, 0);
    h.add(obj);
    root.add(h);
  };
  for (let i = 0; i < 36; i++) stick(flower(kit, i), (i / 36) * Math.PI * 2, 2.62);
  // 門：奶油白門洞＋木門＋蒂芬妮藍門框
  const door = mat('tpDoor', 0x8d5f3a);
  put(new THREE.ExtrudeGeometry(archShape(0.8, 1.05), { depth: 0.95, bevelEnabled: false, curveSegments: 14 }), cream, 0, Y, F - 1.0);
  put(new THREE.ShapeGeometry(archShape(0.68, 1.05), 14), door, 0, Y, F - 0.03);
  put(new THREE.TorusGeometry(0.73, 0.075, 8, 20, Math.PI), tif, 0, Y + 1.05, F - 0.02);
  for (const x of [-0.73, 0.73]) put(new THREE.CylinderGeometry(0.075, 0.075, 1.05, 8), tif, x, Y + 0.525, F - 0.02);
  for (const x of [-0.33, 0, 0.33]) put(new THREE.BoxGeometry(0.025, 1.35, 0.02), mat('tpDoorLine', 0x74492a), x, Y + 0.68, F - 0.02);
  put(new THREE.SphereGeometry(0.06, 8, 6), mat('tpKnob', 0xf2c14e), 0.45, Y + 0.8, F + 0.03);
  put(new THREE.CircleGeometry(0.19, 18), glow('tpWin', 0xffe2a0), 0, Y + 1.28, F);
  put(new THREE.TorusGeometry(0.19, 0.035, 6, 18), tif, 0, Y + 1.28, F);
  put(new THREE.BoxGeometry(1.8, 0.14, 0.55), wood, 0, 0.07, F + 0.25);
  // 茶葉門牌
  const plate = new THREE.Group();
  const pl = mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.06, 20), wood);
  pl.rotation.x = Math.PI / 2;
  plate.add(pl);
  for (const a of [-0.55, 0.55]) {
    const l = mesh(new THREE.SphereGeometry(0.1, 10, 7), mat('tpLeaf', 0x6fae62), Math.sin(a) * 0.09, 0.01, 0.045);
    l.scale.set(0.55, 1.15, 0.25);
    l.rotation.z = -a;
    plate.add(l);
  }
  stick(plate, -0.37, 1.25, 0.06);
  // 左右兩扇圓窗
  for (const s of [-1, 1]) {
    const w = new THREE.Group();
    w.add(mesh(new THREE.CircleGeometry(0.42, 22), glow('tpWin', 0xffe2a0), 0, 0, 0.03));
    w.add(mesh(new THREE.TorusGeometry(0.42, 0.075, 8, 24), tif, 0, 0, 0.05));
    w.add(mesh(new THREE.BoxGeometry(0.8, 0.05, 0.04), cream, 0, 0, 0.05));
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.8, 0.04), cream, 0, 0, 0.05));
    stick(w, s * 0.74, 1.25, 0.06);
  }
  // 臉：眼睛、腮紅、微笑（跟吐司屋同一個系列）
  for (const s of [-1, 1]) {
    const e = mesh(new THREE.SphereGeometry(0.095, 12, 8), ink);
    e.scale.z = 0.4;
    stick(e, s * 0.17, 2.22, 0);
    stick(mesh(new THREE.CircleGeometry(0.17, 18), mat('tpBlush', 0xf6b0ae)), s * 0.32, 2.06, 0.03);
  }
  const sm = mesh(new THREE.TorusGeometry(0.14, 0.035, 6, 14, Math.PI), ink);
  sm.rotation.z = Math.PI;
  stick(sm, 0, 2.17, 0.02);
  // 門口兩盆花
  for (const x of [-1.35, 1.35]) {
    put(new THREE.CylinderGeometry(0.2, 0.16, 0.3, 14), tif, x, 0.15, F + 0.05);
    for (let i = 0; i < 8; i++) put(new THREE.SphereGeometry(0.09, 8, 6), i % 3 ? mat('tpBush', 0x7fb36e) : mat('tpFlower0', FLOWERS[0]), x + Math.cos(i * 2.4) * 0.13, 0.38 + (i % 3) * 0.08, F + 0.05 + Math.sin(i * 2.4) * 0.13);
  }
  mergeStatic(root, undefined, { thin: true });
  // 壺嘴的蒸氣（小舖預覽、營地是停著的，所以一開始就排好位置）
  const steam = mat('tpSteam', 0xffffff, { roughness: 1, transparent: true, opacity: 0.7, depthWrite: false });
  const puffs = [0, 1, 2, 3].map(() => {
    const p = mesh(new THREE.SphereGeometry(0.17, 10, 8), steam);
    g.add(p);
    return p;
  });
  const place = (time) =>
    puffs.forEach((p, i) => {
      const k = (time * 0.3 + i / puffs.length) % 1;
      p.position.set(tip.x + 0.12 + Math.sin(k * 5 + i) * 0.12, tip.y + 0.3 + k * 1.35, 0);
      p.scale.setScalar(0.6 + k * 1.3);
    });
  place(0.4);
  tickersOf(g).push((dt, time) => place(time));
}

function teapotInside(sh, g, kit) {
  const { mat, glow, tickersOf, gadget } = kit;
  const { R } = sh;
  // 牆、壺蓋：只畫內側，鏡頭在外面也看得進來
  const wall = mat('tpWallIn', 0xfff4e0, { side: THREE.BackSide });
  const lidIn = mat('tpLidIn', 0xa2d4fb, { side: THREE.BackSide });
  const tif = mat('tpTiffanyIn', 0x67c4fa, { roughness: 0.35 }); // 屋裡是黃光，會把蒂芬妮藍染綠 → 屋裡用藍一點的（作者 12/23：調整）
  const cream = mat('tpCream', CREAM, { roughness: 0.32 });
  const wood = mat('tpWood', 0xb98a58);
  const woodD = mat('tpDoor', 0x8d5f3a);
  const prof = spline([[R, 0], [R + 0.12, 0.6], [R + 0.12, 1.3], [R - 0.15, 1.95], [R - 0.85, 2.55], [R - 1.75, 2.95]], 20);
  const top = prof[prof.length - 1];
  g.add(mesh(new THREE.LatheGeometry(prof, 44), wall));
  g.add(mesh(new THREE.LatheGeometry(spline([[top.x, 0], [top.x * 0.9, 0.3], [top.x * 0.55, 0.62], [0, 0.78]], 12), 36), lidIn, 0, top.y, 0));
  // 門（屋裡看：往裡面的一面）
  const din = mesh(new THREE.ShapeGeometry(archShape(0.7, 1.1), 14), woodD, 0, 0, R - 0.02);
  din.rotation.y = Math.PI;
  g.add(din);
  // 後半圈牆上的小花、圓窗、壺蓋邊：不會動的合成幾塊
  const deco = new THREE.Group();
  g.add(deco);
  const rim = mesh(new THREE.TorusGeometry(top.x + 0.02, 0.07, 8, 32, Math.PI), tif, 0, top.y, 0);
  rim.rotation.x = -Math.PI / 2;
  deco.add(rim);
  const onWall = (obj, a, y, gap) => {
    const r = radiusAt(prof, y) - gap;
    obj.position.set(Math.sin(a) * r, y, Math.cos(a) * r);
    obj.rotation.y = a + Math.PI;
    deco.add(obj);
  };
  for (let i = 0; i < 19; i++) onWall(flower(kit, i), Math.PI * (0.57 + (i / 18) * 0.86), 2.12, 0.07);
  for (const a of [Math.PI * 0.76, Math.PI * 1.24]) {
    const w = new THREE.Group();
    w.add(mesh(new THREE.CircleGeometry(0.4, 22), glow('tpSky', 0xbfe3ff)));
    w.add(mesh(new THREE.TorusGeometry(0.4, 0.07, 8, 24), tif, 0, 0, 0.02));
    w.add(mesh(new THREE.BoxGeometry(0.78, 0.05, 0.04), cream, 0, 0, 0.02));
    w.add(mesh(new THREE.BoxGeometry(0.05, 0.78, 0.04), cream, 0, 0, 0.02));
    onWall(w, a, 1.4, 0.08);
  }
  mergeStatic(deco);

  // 🫖 大茶爐：靠後牆正中間
  const stove = new THREE.Group();
  stove.position.set(0, 0, -R + 0.62);
  stove.userData.fix = true;
  g.add(stove);
  const base = new THREE.Group();
  stove.add(base);
  const box = (p, w, h, d, m, x, y, z) => p.add(mesh(new THREE.BoxGeometry(w, h, d), m, x, y, z));
  box(base, 1.4, 0.72, 0.62, mat('tpStove', 0xf3dcc0), 0, 0.36, 0);
  box(base, 1.5, 0.08, 0.7, wood, 0, 0.76, 0);
  base.add(mesh(new THREE.TorusGeometry(0.25, 0.045, 8, 18, Math.PI), tif, 0, 0.24, 0.32));
  base.add(mesh(new THREE.CircleGeometry(0.24, 16, 0, Math.PI), mat('tpMouth', 0x3a2418), 0, 0.24, 0.315));
  // 杯子（爐台右邊）
  const CUP = { x: 0.5, y: 0.8, z: 0.08 };
  base.add(mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.02, 16), cream, CUP.x, CUP.y + 0.01, CUP.z));
  base.add(mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.13, 16, 1, true), mat('tpCup', CREAM, { side: THREE.DoubleSide }), CUP.x, CUP.y + 0.085, CUP.z));
  mergeStatic(base);
  const fire = mesh(new THREE.CircleGeometry(0.17, 14, 0, Math.PI), glow('tpFire', 0xff9a3c), 0, 0.245, 0.325);
  stove.add(fire);
  const tea = mesh(new THREE.CircleGeometry(0.1, 16), mat('tpTea', 0xb9763f), CUP.x, CUP.y + 0.05, CUP.z);
  tea.rotation.x = -Math.PI / 2;
  tea.visible = false;
  stove.add(tea);
  // 茶壺（會抬起來倒茶）
  const pot = new THREE.Group();
  const POT = { x: -0.12, y: 1.07, z: 0 };
  pot.position.set(POT.x, POT.y, POT.z);
  stove.add(pot);
  const belly = mesh(new THREE.SphereGeometry(0.32, 20, 14), tif);
  belly.scale.y = 0.82;
  pot.add(belly);
  pot.add(mesh(new THREE.CylinderGeometry(0.16, 0.19, 0.06, 16), cream, 0, 0.26, 0));
  pot.add(mesh(new THREE.SphereGeometry(0.06, 10, 8), cream, 0, 0.33, 0));
  pot.add(mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([new THREE.Vector3(0.26, -0.05, 0), new THREE.Vector3(0.42, 0.03, 0), new THREE.Vector3(0.5, 0.2, 0)]), 10, 0.05, 8, false), tif));
  pot.add(mesh(new THREE.TorusGeometry(0.26, 0.03, 6, 18, Math.PI), wood, 0, 0.13, 0));
  mergeStatic(pot);
  const stream = mesh(new THREE.CylinderGeometry(0.018, 0.018, 1, 6), mat('tpTea', 0xb9763f));
  stream.visible = false;
  stove.add(stream);
  const steamM = mat('tpSteamIn', 0xffffff, { roughness: 1, transparent: true, opacity: 0.55, depthWrite: false });
  const steam = [0, 1, 2].map(() => {
    const p = mesh(new THREE.SphereGeometry(0.07, 8, 6), steamM);
    stove.add(p);
    return p;
  });
  let brew = -1; // -1＝沒在泡；0～＝泡了幾秒
  pot.userData.pop = () => {
    if (brew >= 0) return false;
    brew = 0;
    return true;
  };
  const ease = (k) => k * k * (3 - 2 * k);
  const clamp = (k) => Math.max(0, Math.min(1, k));
  tickersOf(g).push((dt, time) => {
    let boost = 0;
    let lift = 0;
    if (brew >= 0) {
      brew += dt;
      boost = brew < 1.2 ? 0.4 : 0;
      // 0～1.2 秒水滾、蓋子抖 → 抬起來往右倒茶 → 3 秒放回去；茶留到 7 秒
      lift = ease(clamp((brew - 1.1) / 0.5)) * (1 - ease(clamp((brew - 2.7) / 0.5)));
      if (brew > 1.9) tea.visible = true;
      if (brew > 7) {
        brew = -1;
        tea.visible = false;
      }
    }
    const shake = brew >= 0 && brew < 1.1 ? Math.sin(time * 45) * 0.02 : 0;
    pot.position.set(POT.x + lift * 0.11 + shake, POT.y + lift * 0.38, POT.z + lift * CUP.z);
    pot.rotation.z = -lift * 0.75;
    stream.visible = brew > 1.65 && brew < 2.65;
    if (stream.visible) {
      const y0 = POT.y + 0.19;
      stream.scale.y = y0 - CUP.y - 0.05;
      stream.position.set(CUP.x, (y0 + CUP.y + 0.05) / 2, CUP.z);
    }
    const f = 0.85 + Math.sin(time * 9) * 0.1 + boost;
    fire.scale.set(f, f, 1);
    // 蒸氣：平常從壺嘴冒，泡好以後從杯子冒
    const fromCup = brew > 2.9;
    steam.forEach((p, i) => {
      const k = (time * 0.45 + i / 3) % 1;
      const x = fromCup ? CUP.x : POT.x + 0.5;
      const y = fromCup ? CUP.y + 0.15 : POT.y + 0.25;
      p.visible = lift < 0.05;
      p.position.set(x + Math.sin(k * 6 + i) * 0.04, y + k * 0.55, CUP.z * (fromCup ? 1 : 0));
      p.scale.setScalar((0.5 + k) * (1 - k * 0.5) * (1 + boost));
    });
  });
  (g.userData.solids ??= []).push({ x: 0, z: -R + 0.62, dx: -0.4, dz: 0, r: 0.35 }, { x: 0, z: -R + 0.62, dx: 0.4, dz: 0, r: 0.35 }, { x: R - 0.55, z: -0.35, dx: 0, dz: 0, r: 0.35 });
  gadget(g, 'teastove', 0, -R + 1.5, pot, true);

  // 🍬 方糖罐：右邊牆的小圓桌
  const table = new THREE.Group();
  table.position.set(R - 0.55, 0, -0.35);
  table.userData.fix = true;
  g.add(table);
  const tb = new THREE.Group();
  table.add(tb);
  tb.add(mesh(new THREE.CylinderGeometry(0.4, 0.4, 0.06, 22), wood, 0, 0.55, 0));
  tb.add(mesh(new THREE.CylinderGeometry(0.05, 0.09, 0.52, 10), woodD, 0, 0.26, 0));
  tb.add(mesh(new THREE.CylinderGeometry(0.22, 0.24, 0.04, 16), woodD, 0, 0.02, 0));
  const sugar = mat('tpSugar', 0xffffff);
  const JAR = { x: 0.12, z: -0.16 };
  const MUG = { x: -0.1, z: 0.16 };
  for (let i = 0; i < 6; i++) {
    const c = mesh(new THREE.BoxGeometry(0.075, 0.075, 0.075), sugar, JAR.x + Math.cos(i * 2.1) * 0.05, 0.63 + (i % 3) * 0.055, JAR.z + Math.sin(i * 2.1) * 0.05);
    c.rotation.y = i;
    tb.add(c);
  }
  tb.add(mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.13, 16, 1, true), mat('tpCup', CREAM, { side: THREE.DoubleSide }), MUG.x, 0.645, MUG.z));
  const cocoa = mesh(new THREE.CircleGeometry(0.1, 16), mat('tpTea', 0xb9763f), MUG.x, 0.68, MUG.z);
  cocoa.rotation.x = -Math.PI / 2;
  tb.add(cocoa);
  tb.add(mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.2, 16, 1, true), mat('tpGlass', 0xe6f7f7, { transparent: true, opacity: 0.4, roughness: 0.1, depthWrite: false }), JAR.x, 0.68, JAR.z));
  mergeStatic(tb);
  const cap = new THREE.Group();
  cap.position.set(JAR.x, 0.8, JAR.z);
  cap.add(mesh(new THREE.CylinderGeometry(0.155, 0.155, 0.035, 18), tif));
  cap.add(mesh(new THREE.SphereGeometry(0.035, 8, 6), tif, 0, 0.04, 0));
  table.add(cap);
  const cube = mesh(new THREE.BoxGeometry(0.085, 0.085, 0.085), sugar);
  cube.visible = false;
  table.add(cube);
  let hop = -1;
  cap.userData.pop = () => {
    if (hop >= 0) return false;
    hop = 0;
    return true;
  };
  tickersOf(g).push((dt) => {
    if (hop < 0) return;
    hop += dt;
    // 蓋子跳起來 → 方糖畫一道弧線、噗通掉進杯子 → 蓋子蓋回去
    const open = ease(clamp(hop / 0.2)) * (1 - ease(clamp((hop - 1.0) / 0.25)));
    cap.position.set(JAR.x + open * 0.2, 0.8 + open * 0.2, JAR.z - open * 0.12); // 往旁邊掀開，不擋方糖
    cap.rotation.z = -open * 0.6;
    const k = clamp((hop - 0.15) / 0.75);
    cube.visible = hop > 0.15 && k < 1;
    cube.position.set(JAR.x + (MUG.x - JAR.x) * k, 0.78 - k * 0.1 + Math.sin(k * Math.PI) * 0.5, JAR.z + (MUG.z - JAR.z) * k);
    cube.rotation.set(k * 7, k * 5, 0);
    if (hop > 1.3) hop = -1;
  });
  gadget(g, 'sugarjar', R - 1.35, -0.35, cap, true);

  // 茶葉罐架子：左邊牆
  const shelf = new THREE.Group();
  shelf.position.set(-R + 0.16, 0, -0.35);
  shelf.userData.fix = true;
  g.add(shelf);
  box(shelf, 0.24, 0.05, 1.05, wood, 0, 1.45, 0);
  [0xf7bcc6, 0x9fd9cf, 0xf6d58c, 0xcdb7e8].forEach((c, i) => {
    shelf.add(mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.2, 12), mat(`tpTin${i}`, c), 0, 1.575, -0.36 + i * 0.24));
    shelf.add(mesh(new THREE.CylinderGeometry(0.095, 0.095, 0.035, 12), cream, 0, 1.69, -0.36 + i * 0.24));
  });
  mergeStatic(shelf);
}
