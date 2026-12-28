import * as THREE from 'three';
import { parts } from '../rooms/lampBugModels.js';
import { slimGeo } from '../scene/slimGeo.js';

/**
 * 🐛🦋 毛毛蟲變蝴蝶裝（作者 12/24 18:40「概念很好」；3/1 開賣；設計 docs/設計_3月毛毛蟲裝_魚風箏.md）
 *   一整套占「外套」一格（kind 'bugsuit'）：毛毛蟲 → 坐著不動 10 秒結成蛹 → 站起來變蝴蝶 1 分鐘 → 變回毛毛蟲
 *   每個人的畫面自己算（看姿勢），不用跟伺服器說；形狀、材質大家共用（name 'pass'），換下來只拿掉不清
 *   穿著時：帽子、背包、圍巾、圍裙、尾巴先收起來；變蝴蝶時頭髮、髮夾、耳朵會露出來
 */
export const PUPA_AFTER = 10; // 坐幾秒結蛹
export const FLY_SECS = 60;
const REST = new Set(['sit', 'lookUp', 'sleep']); // 這些姿勢才會結蛹（釣魚、烤棉花糖、騎車不會）
// [身體, 肚子, 斑點, 觸角和腳, 翅膀, 翅膀邊, 翅膀點, 蝴蝶身體, 翅膀靠身體那邊（有的話就漸層）, 會閃嗎]
const LOW = new THREE.SphereGeometry(1, 7, 5);
const COLS = [
  [0x9ed25a, 0xd2f09a, 0xffe27a, 0xff9a5a, 0x4fbf5c, 0x1f6a40, 0xfff2a0, 0x6cc258, 0xc4f088], // 綠 → 綠蝴蝶（作者 12/28 19:09：綠毛毛蟲要變綠蝴蝶，原本是紫的）
  [0xffb04a, 0xffe0a0, 0x5a4030, 0xff6a5a, 0xff9632, 0x3a2418, 0xffe8b0, 0x4a3024],
  [0xf8b0cc, 0xffe2ee, 0xfff4b0, 0xb890e8, 0xffa6d0, 0xa878e0, 0xfffafc, 0xc890e0],
  [0x62b0f0, 0xd0ecff, 0xfff0a0, 0x3f62d0, 0x2470ff, 0x101430, 0xf4fbff, 0x34448e, 0x7cecff, 1], // 🦋 藍閃蝶（作者 12/28 19:09）：翅膀亮亮的，會閃
];
const HEAD = [0, 0.82, 0.02]; // 頭的中心（跟 ProceduralFox 一樣）
const V = (a) => new THREE.Vector3(...a);
const C = (h) => new THREE.Color(h);
let MAT = null;
let SHINE = null;
const made = new Map();

/** 每個點自己算顏色 */
function paint(p, geo, fn, m) {
  const q = geo.attributes.position;
  const k = new Float32Array(q.count * 3);
  for (let i = 0; i < q.count; i++) {
    const c = C(fn(q.getX(i), q.getY(i), q.getZ(i)));
    k.set([c.r, c.g, c.b], i * 3);
  }
  geo.setAttribute('color', new THREE.BufferAttribute(k, 3));
  p.own(m ? geo.applyMatrix4(m) : geo);
}
/** 一節一節的身體：蓋住本來的肚子（最寬 0.35、前面到 0.335） */
function ribs(p, main, belly, n = 3) {
  const pts = [];
  const N = 36;
  for (let i = 0; i <= N; i++) {
    const u = i / N;
    const y = 0.05 + u * 0.55;
    const env = 0.375 * Math.sin(Math.min(1, u * 0.62 + 0.3) * Math.PI) ** 0.45;
    pts.push(new THREE.Vector2(i ? env + 0.035 * Math.abs(Math.sin(u * Math.PI * n)) ** 0.6 : 0.24, y));
  }
  const g = new THREE.LatheGeometry(pts, 52);
  g.scale(1, 1, 0.97);
  // 肚子的邊：每一圈最靠近邊線的那一點，拉到剛好在線上，邊邊才不會鋸齒
  const q = g.attributes.position;
  const W = N + 1;
  for (let j = 0; j < W; j++) {
    const y = pts[j].y;
    const xb = 0.24 * Math.sqrt(Math.max(0, 1 - ((y - 0.31) / 0.25) ** 2));
    if (!xb) continue;
    for (const s of [-1, 1]) {
      let best = -1;
      for (let i = 0; i <= 52; i++) if (q.getZ(i * W + j) > 0.1 && (best < 0 || Math.abs(q.getX(i * W + j) - s * xb) < Math.abs(q.getX(best * W + j) - s * xb))) best = i;
      const X = s * xb * 0.998;
      if (best >= 0) q.setXYZ(best * W + j, X, y, Math.sqrt(Math.max(0, pts[j].x ** 2 - X * X)) * 0.97);
    }
  }
  paint(p, g, (x, y, z) => (z > 0.2 && (x / 0.24) ** 2 + ((y - 0.31) / 0.25) ** 2 < 1 ? belly : main));
}
/** 帽子：包住頭，前面開一個橢圓露出臉（在頭的座標裡） */
function hood(p, main, rim) {
  const [rx, ry, rz] = [0.455, 0.405, 0.418];
  const [wx, wy, cy] = [0.3, 0.235, -0.055];
  const g0 = new THREE.SphereGeometry(1, 32, 24);
  const q = g0.attributes.position;
  const I = g0.index;
  const keep = [];
  const inside = (i) => q.getZ(i) > 0 && ((q.getX(i) * rx) / wx) ** 2 + ((q.getY(i) * ry - cy) / wy) ** 2 < 1;
  for (let i = 0; i < I.count; i += 3) {
    const v = [0, 1, 2].map((k) => I.getX(i + k));
    if (v.every(inside)) continue;
    keep.push(...v);
  }
  g0.setIndex(keep);
  // 洞的邊邊拉到剛好在橢圓上，才不會鋸齒
  for (let i = 0; i < q.count; i++) {
    if (!inside(i)) continue;
    const [x, y] = [q.getX(i) * rx, q.getY(i) * ry - cy];
    const k = 1 / Math.sqrt((x / wx) ** 2 + (y / wy) ** 2 || 1e-6);
    const [X, Y] = [(x * k) / rx, (y * k + cy) / ry];
    q.setXYZ(i, X, Y, Math.sqrt(Math.max(0, 1 - X * X - Y * Y)));
  }
  g0.scale(rx, ry, rz);
  g0.computeVertexNormals();
  paint(p, g0, () => main);
  const L = [];
  for (let i = 0; i <= 40; i++) {
    const a = (i / 40) * Math.PI * 2;
    const [x, y] = [Math.cos(a) * wx, Math.sin(a) * wy + cy];
    L.push([x, y, rz * Math.sqrt(Math.max(0, 1 - (x / rx) ** 2 - (y / ry) ** 2)) + 0.004]);
  }
  p.tube(L, 0.026, rim, 56);
}
const feelers = (p, stalk, tip, r = 0.013, R = 0.043) => {
  for (const s of [-1, 1]) {
    p.tube([[s * 0.12, 0.33, 0], [s * 0.17, 0.48, 0.04], [s * 0.25, 0.57, 0.1]], r, stalk, 10);
    p.ball(R, tip, s * 0.26, 0.59, 0.11);
  }
};
/** 一邊的翅膀（往 +x 張開；根部在原點） */
function wing(p, [main, edge, dot, inner]) {
  const up = [[0.1, 0.35, 0.45, 0.72, 0.78, 0.66], [0.98, 0.6, 0.86, 0.3, 0.68, 0.12], [0.5, -0.04, 0.2, -0.06, 0, 0]];
  const low = [[0.2, 0, 0.5, -0.02, 0.6, -0.2], [0.68, -0.42, 0.48, -0.62, 0.32, -0.56], [0.14, -0.48, 0.04, -0.2, 0, 0]];
  const flat = (L, k, dx, dy, z, c, seg) => {
    const s = new THREE.Shape();
    s.moveTo(0, 0);
    for (const b of L) s.bezierCurveTo(...b);
    paint(p, new THREE.ShapeGeometry(s, seg).toNonIndexed(), c === main && inner ? (x, y) => C(inner).lerp(C(main), Math.min(1, Math.hypot(x, y) / 0.72) ** 1.3) : () => c, new THREE.Matrix4().makeScale(k, k, 1).setPosition(dx, dy, z));
  };
  for (const [L, dy, n] of [[up, 0.035, 14], [low, -0.03, 12]]) {
    flat(L, 1, 0, 0, 0, edge, n);
    for (const z of [0.006, -0.006]) flat(L, 0.84, 0.035, dy, z, main, n);
  }
  const vein = new THREE.Color(main).lerp(C(edge), 0.35).getHex();
  for (const z of [0.011, -0.011]) {
    for (const b of [[0.72, 0.54], [0.7, 0.34], [0.46, 0.5], [0.44, -0.2], [0.32, -0.4]]) p.tube([[0.05, b[1] > 0 ? 0.03 : -0.03, z], [b[0] * 0.55, b[1] * 0.5, z], [b[0] * 0.92, b[1] * 0.92, z]], 0.0045, vein, 5);
    for (const [x, y, r] of [[0.86, 0.5, 0.034], [0.79, 0.62, 0.028], [0.79, 0.33, 0.028], [0.6, 0.62, 0.026], [0.52, 0.36, 0.062], [0.34, 0.2, 0.036], [0.45, -0.34, 0.052], [0.6, -0.33, 0.026], [0.5, -0.52, 0.026], [0.35, -0.53, 0.022]]) p.geo(new THREE.CircleGeometry(r, 12), dot, x, y, z * 1.25);
  }
}
const MAKE = {
  body(p, [c, b, s, a]) {
    ribs(p, c, b);
    for (const y of [0.17, 0.355, 0.53]) for (const d of [-1, 1]) p.ball(0.03, s, d * 0.385, y, -0.06, 0.5, 1, 1);
    for (const y of [0.2, 0.36]) for (const d of [-1, 1]) p.ball(0.036, a, d * 0.225, y, 0.335);
  },
  hood: (p, [c, b, , a]) => (hood(p, c, b), feelers(p, 0x5a4a3a, a)),
  seg(p, [c, , s, a]) {
    p.ball(1, c, 0, 0, 0, 1.05, 1, 0.95);
    for (const d of [-1, 1]) p.ball(0.17, s, d * 0.98, 0.25, 0, 0.5, 1, 1), p.ball(0.19, a, d * 0.6, -0.88, 0);
  },
  seg2(p, [, b, s, a]) {
    p.ball(1, b, 0, 0, 0, 1.05, 1, 0.95);
    for (const d of [-1, 1]) p.ball(0.17, s, d * 0.98, 0.25, 0, 0.5, 1, 1), p.ball(0.19, a, d * 0.6, -0.88, 0);
  },
  tip(p, [, b, , a]) {
    p.ball(1, b, 0, 0, 0);
    p.tube([[0, 0.7, -0.4], [0, 1.5, -1.1], [0, 1.7, -1.9]], 0.17, a, 8);
  },
  fly: (p, k) => ribs(p, k[4] === 0xff9632 || k[8] ? k[7] : k[4], 0xfff6e4),
  feel: (p, k) => (feelers(p, 0x3a2e40, k[6], 0.011, 0.034), fluff(p)),
  wingL: (p, k) => wing(p, [k[4], k[5], k[6], k[8]]),
  /** 蛹：包住整個人，臉那邊開一個小窗（在身體的座標裡；坐下時地面大約 y 0.1） */
  pupa(p, [c, b]) {
    const pts = [[0.02, 0.03], [0.26, 0.05], [0.4, 0.2], [0.47, 0.42], [0.495, 0.66], [0.485, 0.88], [0.42, 1.08], [0.29, 1.24], [0.12, 1.36], [0.001, 1.4]].map(([r, y]) => new THREE.Vector2(r, y));
    const L = new THREE.SplineCurve(pts).getPoints(36).map((v) => new THREE.Vector2(Math.max(0.001, v.x + Math.sin(v.y * 34) * 0.012), v.y));
    const g = new THREE.LatheGeometry(L, 36);
    const q = g.attributes.position;
    const [wx, wy, cy] = [0.29, 0.235, 0.775];
    const inn = (i) => q.getZ(i) > 0.15 && (q.getX(i) / wx) ** 2 + ((q.getY(i) - cy) / wy) ** 2 < 1;
    const I = g.index;
    const keep = [];
    for (let i = 0; i < I.count; i += 3) {
      const v = [0, 1, 2].map((k) => I.getX(i + k));
      if (!v.every(inn)) keep.push(...v);
    }
    g.setIndex(keep);
    const R = (y) => {
      for (let i = 1; i < L.length; i++) if (L[i].y >= y) return L[i].x;
      return 0;
    };
    for (let i = 0; i < q.count; i++) {
      if (!inn(i)) continue;
      const [x, y] = [q.getX(i), q.getY(i) - cy];
      const k = 1 / Math.sqrt((x / wx) ** 2 + (y / wy) ** 2 || 1e-6);
      const [X, Y] = [x * k, y * k + cy];
      q.setXYZ(i, X, Y, Math.sqrt(Math.max(0, R(Y) ** 2 - X * X)));
    }
    g.computeVertexNormals();
    paint(p, g, (x, y) => C(c).lerp(C(b), 0.25 + 0.25 * Math.sin(y * 34)));
    const O = [];
    for (let i = 0; i <= 40; i++) {
      const a = (i / 40) * Math.PI * 2;
      const [x, y] = [Math.cos(a) * wx, Math.sin(a) * wy + cy];
      O.push([x, y, Math.sqrt(Math.max(0, R(y) ** 2 - x * x)) + 0.004]);
    }
    p.tube(O, 0.026, b, 56);
    for (const a0 of [2.2, 3.3, 4.3]) { // 絲線
      const S = [];
      for (let i = 0; i <= 14; i++) {
        const y = 0.16 + i * 0.08;
        S.push([Math.sin(a0 + y * 0.7) * (R(y) + 0.006), y, Math.cos(a0 + y * 0.7) * (R(y) + 0.006)]);
      }
      p.tube(S, 0.009, b, 24);
    }
    p.tube([[0, 1.38, 0], [0.02, 1.48, 0], [0, 1.57, 0]], 0.013, 0x8a6a4a, 5);
    for (const d of [-1, 1]) p.ball(0.13, 0x6ab04a, d * 0.115, 1.6, 0, 1, 0.1, 0.5, -d * 0.35);
  },
  /** 破蛹時飛出來的小葉片 */
  bit: (p, [c]) => p.ball(0.05, c, 0, 0, 0, 1, 0.16, 0.6),
};
/** 蝴蝶脖子一圈毛毛（在頭的座標裡，貼在下巴下面） */
function fluff(p) {
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * Math.PI * 2;
    p.geo(LOW.clone().scale(0.062, 0.062, 0.062), i % 2 ? 0xffffff : 0xfff2dc, Math.sin(a) * 0.255, -0.305 + (i % 2) * 0.012, -0.02 + Math.cos(a) * 0.245);
  }
}
function mesh(kind, ci) {
  const key = `${kind}${ci}`;
  if (!made.has(key)) {
    const p = parts();
    MAKE[kind](p, COLS[ci] ?? COLS[0]);
    made.set(key, slimGeo(p.done()));
  }
  MAT ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }), { userData: { shared: true } });
  // 🦋 藍閃蝶的翅膀：像緞面一樣，搧動時會一閃一閃
  const shiny = kind === 'wingL' && COLS[ci]?.[9];
  if (shiny) SHINE ??= Object.assign(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.1, side: THREE.DoubleSide }), {
    userData: { shared: true },
    // 照翅膀自己的顏色透一點光：晚上也亮亮的，深色的邊不會跟著變亮
    onBeforeCompile: (sh) => (sh.fragmentShader = sh.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n  totalEmissiveRadiance += vColor.rgb * 0.5;')),
  });
  const m = new THREE.Mesh(made.get(key), shiny ? SHINE : MAT);
  m.name = 'pass';
  m.castShadow = kind !== 'bit';
  return m;
}
/** outfit3d 用：毛毛蟲的身體（掛在身體上） */
export function buildBugSuit(g, ci = 0) {
  g.add(mesh('body', ci));
  g.userData.bug = ci;
}

const SEGS = [[-0.42, 0.205, 'seg'], [-0.7, 0.175, 'seg2'], [-0.93, 0.14, 'seg'], [-1.11, 0.1, 'tip']];
/** 換造型時：先把上一套的收掉 */
export function bugSuitOff(fox) {
  const b = fox.bugSuit;
  if (!b) return;
  for (const o of b.all) o.removeFromParent();
  for (const o of [fox.tail, ...fox.arms, ...fox.feet, fox.accessory]) if (o) o.visible = true;
  fox._pupa = false;
  fox._flyLift = 0;
  fox.bugSuit = null;
}
/** 穿好以後：加上帽子、後面幾節、蛹、翅膀；keep＝換別的部位時接著原本的樣子 */
export function bugSuitOn(fox, keep) {
  const coat = fox.outfit?.coat;
  const ci = coat?.userData.bug;
  if (ci == null) return;
  const b = { ci, ph: 0, t: 0, all: [], body: coat.children[0], segs: [], wings: [], bits: [], pop: 0 };
  const put = (o, to) => (to.add(o), b.all.push(o), o);
  b.hood = put(mesh('hood', ci), fox.head);
  for (const [z, r, k] of SEGS) {
    const m = put(mesh(k, ci), fox.root);
    m.scale.setScalar(r);
    m.position.set(0, r + 0.02, z);
    b.segs.push(m);
  }
  fox.bugSuit = b;
  b.ears = (fox.ears ?? []).map((e) => e.visible);
  if (keep) (b.ph = keep.ph), (b.t = keep.t);
  apply(fox);
}
const lazy = (fox, b, k) => {
  if (b[k]) return;
  const put = (o, to) => (to.add(o), b.all.push(o), o);
  if (k === 'pupa') b.pupa = put(mesh('pupa', b.ci), fox.torso);
  else {
    b.fly = put(mesh('fly', b.ci), fox.torso);
    b.feel = put(mesh('feel', b.ci), fox.head);
    // 💇 長髮垂在背後：翅膀往後讓開，頭髮不會從翅膀中間穿出來
    let z = -0.385;
    fox.outfit?.hair?.traverse((o) => {
      const q = o.geometry?.attributes.position;
      for (let i = 0; q && i < q.count; i += 2) if (q.getY(i) < -0.18 && Math.abs(q.getX(i)) < 0.24) z = Math.max(-0.52, Math.min(z, q.getZ(i) + HEAD[2] - 0.02));
    });
    for (const s of [-1, 1]) {
      const w = put(new THREE.Group(), fox.torso);
      const m = mesh('wingL', b.ci);
      m.scale.set(s, 1, 1);
      w.position.set(s * 0.06, 0.5, z);
      w.add(m);
      b.wings.push({ w, s });
    }
    b.feel.visible = false;
  }
};
function apply(fox) {
  const b = fox.bugSuit;
  const [ca, pu, fl] = [b.ph === 0, b.ph === 1, b.ph === 2];
  if (pu) lazy(fox, b, 'pupa');
  if (fl) lazy(fox, b, 'fly');
  b.body.visible = ca;
  b.hood.visible = ca;
  for (const s of b.segs) s.visible = ca;
  if (b.pupa) b.pupa.visible = pu;
  if (b.fly) for (const o of [b.fly, b.feel, ...b.wings.map((x) => x.w)]) o.visible = fl;
  const o = fox.outfit;
  for (const k of ['head', 'back', 'neck', 'apron']) if (o[k]) o[k].visible = false;
  for (const k of ['hair', 'clip']) if (o[k]) o[k].visible = fl;
  if (fox.accessory) fox.accessory.visible = fl;
  (fox.ears ?? []).forEach((e, i) => (e.visible = fl && b.ears[i]));
  fox.tail.visible = false;
  for (const m of [...fox.arms, ...fox.feet]) m.visible = !pu;
  fox._pupa = pu;
}
/** 換段（毛毛蟲 0／蛹 1／蝴蝶 2）；fox.onBugSuit：自己的角色播音效 */
function go(fox, ph) {
  const b = fox.bugSuit;
  b.ph = ph;
  b.t = ph === 2 ? FLY_SECS : 0;
  b.pop = 0.6;
  apply(fox);
  if (ph === 2 && !b.bits.length)
    for (let i = 0; i < 9; i++) {
      const m = mesh('bit', b.ci);
      fox.root.add(m);
      b.all.push(m);
      b.bits.push({ m, a: i * 0.7, r: 0.5 + (i % 3) * 0.14 });
    }
  b.bitT = ph === 2 ? 0 : 9;
  fox.onBugSuit?.(ph);
}
const back = (k) => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2; // 「啵」一下彈出來
export function bugSuitTick(fox, dt, t, moving) {
  const b = fox.bugSuit;
  if (!b) return;
  const rest = REST.has(fox.pose);
  if (b.ph === 0 && rest && fox.poseTime > PUPA_AFTER) go(fox, 1);
  else if (b.ph === 1 && !rest) go(fox, 2);
  else if (b.ph === 2 && (b.t -= dt) <= 0) go(fox, 0);
  b.pop = Math.max(0, b.pop - dt);
  const e = back(1 - b.pop / 0.6);
  if (b.ph === 0) {
    // 後面幾節：走路一扭一扭；坐著、騎車時收起來（不會穿過椅子）
    const show = !fox._sitNow;
    b.segs.forEach((m, i) => {
      m.visible = show;
      if (!show) return;
      const [z, r] = SEGS[i];
      const w = moving ? fox._walkPhase * 0.55 : t * 1.1;
      const amp = moving ? 0.075 : 0.022;
      m.position.set(Math.sin(w - i * 0.95) * amp * (1 + i * 0.35), r + 0.02 + (moving ? Math.max(0, Math.sin(w * 2 - i * 1.1)) * 0.05 : 0), z + (moving ? Math.sin(w * 2 - i * 1.1) * 0.03 : 0));
      m.rotation.y = Math.cos(w - i * 0.95) * amp * 3;
    });
  } else if (b.ph === 1) {
    b.pupa.scale.set(e, e * (1 + Math.sin(t * 1.7) * 0.012), e);
    b.pupa.rotation.z = Math.sin(t * 6) * 0.02 * (Math.sin(t * 0.9) > 0.8 ? 3 : 0.4); // 偶爾動一下，快要出來了
  } else {
    const f = moving ? 0.32 + Math.sin(t * 11) * 0.62 : 0.2 + Math.sin(t * 3.2) * 0.42;
    for (const { w, s } of b.wings) (w.rotation.y = s * f), w.scale.setScalar(Math.max(0.01, e));
  }
  // 飄起來一點點（坐著、騎車不飄；上下輕輕浮動）
  const lift = b.ph === 2 && !fox._sitNow ? 0.13 + Math.sin(t * 2.4) * 0.03 : 0;
  fox._flyLift = (fox._flyLift ?? 0) + (lift - (fox._flyLift ?? 0)) * Math.min(1, dt * 5);
  if (b.bitT < 1.1) {
    b.bitT += dt;
    const u = Math.min(1, b.bitT / 1.1);
    for (const x of b.bits) {
      x.m.visible = u < 1;
      x.m.position.set(Math.sin(x.a) * (0.25 + x.r * u), 0.75 + Math.sin(u * 3) * 0.4 - u * u * 0.6, Math.cos(x.a) * (0.25 + x.r * u));
      x.m.rotation.set(u * 6 + x.a, x.a, u * 5);
      x.m.scale.setScalar(Math.max(0.01, 1.3 - u));
    }
  }
}
