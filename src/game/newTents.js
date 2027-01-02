import * as THREE from 'three';
import { buildTeapot } from './newTentTeapot.js'; // 🫖 茶壺屋
import { buildTrain } from './newTentTrain.js'; // 🚃 森林小火車
import { buildBookHouse } from './newTentBook.js'; // 📚 書本屋
import { buildBalloon } from './newTentBalloon.js'; // 🎈 熱氣球小屋
import { buildCloud } from './newTentCloud.js'; // ☁️ 雲朵屋（3/1）
import { buildMoon } from './newTentMoon.js'; // 🌙 月亮屋（4/1）
import { buildFrog } from './newTentFrog.js'; // 🐸 荷葉青蛙屋（4/1）
import { buildBubble } from './newTentBubble.js'; // 🫧 泡泡屋（3/1）
import { buildTulip } from './newTentTulip.js'; // 🌷 鬱金香小屋（5/1）
import { buildHive } from './newTentHive.js'; // 🐝 蜂巢小屋（5/1）
import { buildLighthouse } from './newTentLighthouse.js'; // 🗼 燈塔小屋

/**
 * ⛺ 1/14 新帳篷（作者 12/20：一般玩家中間價格 4 款，互動多一點、可愛一點）
 *   🍞 吐司麵包屋 280、🫖 茶壺屋 320（newTentTeapot.js）、🚃 森林小火車 380（newTentTrain.js）、📚 書本屋 450（newTentBook.js）、🗼 燈塔小屋 600 星空月票（newTentLighthouse.js）、🎈 熱氣球小屋 1,500（newTentBalloon.js，2/3）
 * 門口一律朝 +z；屋裡鏡頭那一側要看得穿（用 BackSide）。
 * 屋裡自帶的座位 g.userData.seats、擋路的東西 g.userData.solids：{ x, z（那一組的中心）, dx, dz（離中心多遠）… }
 * 屋裡的小互動：g.userData.gadgets = [{ id, x, z, mesh, fix, dx, dz, loft }]（homeRoom 會加進按 E 的清單），動畫放 g.userData.update
 */
const mm = {};
const mat = (k, color, extra = {}) => (mm[k] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
const glow = (k, color) => (mm[k] ??= new THREE.MeshBasicMaterial({ color }));

export function buildNewTent(sh, add, outside, g, { noTower = false } = {}) {
  if (sh.id === 'toast') return buildToast(sh, add, outside, g), true;
  if (sh.id === 'teapot') return buildTeapot(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'lighthouse') return buildLighthouse(sh, add, outside, g, { mat, glow, tickersOf, gadget }, { noTower }), true;
  if (sh.id === 'balloon') return buildBalloon(sh, add, outside, g, { mat, glow, tickersOf, gadget }, { noTower }), true;
  if (sh.id === 'bookhouse') return buildBookHouse(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'cloud') return buildCloud(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'bubble') return buildBubble(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'moonhouse') return buildMoon(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'froghouse') return buildFrog(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'tuliphouse') return buildTulip(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'hivehouse') return buildHive(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  if (sh.id === 'train') return buildTrain(sh, add, outside, g, { mat, glow, tickersOf, gadget }), true;
  return false;
}

/** 小互動和動畫：同一頂帳篷可以有好幾個 */
const tickersOf = (g) => {
  if (!g.userData.tickers) {
    const list = (g.userData.tickers = []);
    g.userData.update = (dt, time, camera) => list.forEach((f) => f(dt, time, camera));
  }
  return g.userData.tickers;
};
/** fix：跟 userData.fix 的零件一起，擴建後離牆的距離不變 */
const gadget = (g, id, x, z, mesh, fix = false) => (g.userData.gadgets ??= []).push({ id, x, z, mesh, fix });

// ───────────── 🍞 吐司麵包屋 ─────────────
// 整間是一片站著的厚吐司：正面、背面是白白軟軟的麵包心，四周是金黃的吐司邊；
// 上面兩個圓胖的「肩膀」凸出牆外，右上角被咬了一口
function toastShape(W, WALL) {
  const Wr = W + 0.25; // 肩膀凸出去多少
  const cx = W * 0.45; // 左右兩個肩膀的圓心
  const rx = Wr - cx;
  const ry = 1.0;
  const cy = WALL + 0.6;
  const a0 = Math.acos(cx / rx); // 兩個肩膀在正中間相接的角度
  const s = new THREE.Shape();
  s.moveTo(-W, 0);
  s.lineTo(-W, WALL);
  s.lineTo(-Wr, cy);
  s.absellipse(-cx, cy, rx, ry, Math.PI, a0, true);
  // 右肩：走到 1 弧度的地方開始「咬一口」（3 個往裡凹的小弧）
  const aBite = 1.0;
  s.absellipse(cx, cy, rx, ry, Math.PI - a0, aBite, true);
  const p1 = new THREE.Vector2(cx + rx * Math.cos(aBite), cy + ry * Math.sin(aBite));
  const p2 = new THREE.Vector2(Wr, cy - 0.15);
  const d = p2.clone().sub(p1);
  const len = d.length();
  d.normalize();
  const n = new THREE.Vector2(-d.y, d.x).multiplyScalar(-1); // 往屋子裡面
  // 12/20 作者：缺口改成一個大大的 C（不要很多波浪）→ 一道往裡凹的圓弧
  const BITE = 0.48; // 凹多深
  const r = (len * len) / 4 / (2 * BITE) + BITE / 2;
  const mid = p1.clone().add(p2).multiplyScalar(0.5);
  const o = mid.clone().addScaledVector(n, BITE - r); // 圓心在屋子外面
  const ang = (v) => Math.atan2(v.y - o.y, v.x - o.x);
  const aIn = ang(mid.clone().addScaledVector(n, BITE));
  const a1 = ang(p1);
  const a2 = ang(p2);
  // 走經過「最凹那一點」的那一邊
  const norm = (x) => ((x % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const cw = norm(a1 - aIn) < norm(a1 - a2);
  s.absarc(o.x, o.y, r, a1, a2, cw);
  s.lineTo(W, WALL);
  s.lineTo(W, 0);
  s.closePath();
  return { s, Wr, top: cy + ry, cx, cy, rx, ry };
}

function buildToast(sh, add, outside, g) {
  const { W, D } = sh;
  const WALL = 2.2;
  const { s, top, cx, cy, ry } = toastShape(W, WALL);
  const crumb = mat(`toastCrumb${outside}`, outside ? 0xfbefd2 : 0xfbe7bd, outside ? {} : { side: THREE.BackSide });
  const crust = mat(`toastCrust${outside}`, 0xd18a3a, outside ? {} : { side: THREE.BackSide });
  const geo = new THREE.ExtrudeGeometry(s, { depth: D * 2, bevelEnabled: true, bevelThickness: 0.14, bevelSize: 0.1, bevelSegments: 3, curveSegments: 20 });
  const body = add(geo, [crumb, crust], 0, 0, -D);
  void body;
  const FZ = D + 0.15; // 正面（含圓角）
  // 門：圓拱門＋小窗格
  const ds = new THREE.Shape();
  ds.moveTo(-0.7, 0);
  ds.lineTo(0.7, 0);
  ds.lineTo(0.7, 1.35);
  ds.absarc(0, 1.35, 0.7, 0, Math.PI, false);
  ds.closePath();
  const doorM = mat('toastDoor', 0x9a5b2e);
  if (!outside) {
    const din = add(new THREE.ShapeGeometry(ds), doorM, 0, 0, D - 0.02);
    din.rotation.y = Math.PI;
    buildToastInside(sh, add, g, WALL);
    return;
  }
  add(new THREE.ShapeGeometry(ds), doorM, 0, 0, FZ + 0.01);
  add(new THREE.TorusGeometry(0.7, 0.07, 8, 24, Math.PI), crust, 0, 1.35, FZ + 0.03);
  for (const sx of [-1, 1]) add(new THREE.BoxGeometry(0.14, 1.35, 0.1), crust, sx * 0.7, 0.675, FZ + 0.03);
  add(new THREE.SphereGeometry(0.06, 8, 6), mat('toastKnob', 0xf2c14e), 0.45, 0.95, FZ + 0.06);
  // 門上的小圓窗（晚上亮）
  add(new THREE.CircleGeometry(0.2, 16), glow('toastWin', 0xffe2a0), 0, 1.6, FZ + 0.02);
  // 兩扇圓窗：焦糖色窗框＋十字窗格
  for (const sx of [-1, 1]) {
    const x = sx * 2.05;
    add(new THREE.CircleGeometry(0.4, 24), glow('toastWin', 0xffe2a0), x, 1.35, FZ + 0.005);
    add(new THREE.TorusGeometry(0.4, 0.07, 8, 24), mat('toastFrame', 0xa8612a), x, 1.35, FZ + 0.03);
    add(new THREE.BoxGeometry(0.06, 0.78, 0.04), mat('toastFrame', 0xa8612a), x, 1.35, FZ + 0.03);
    add(new THREE.BoxGeometry(0.78, 0.06, 0.04), mat('toastFrame', 0xa8612a), x, 1.35, FZ + 0.03);
    // 窗台上的小花盆
    add(new THREE.BoxGeometry(0.7, 0.08, 0.22), mat('toastFrame', 0xa8612a), x, 0.9, FZ + 0.1);
  }
  // 屋簷下一串小麥穗（門上方）
  const wheat = mat('toastWheat', 0xe9c46a);
  for (let i = 0; i < 7; i++) {
    const x = -0.9 + i * 0.3;
    const m = add(new THREE.CapsuleGeometry(0.035, 0.16, 3, 6), wheat, x, 2.35 - Math.abs(i - 3) * 0.04, FZ + 0.08);
    m.rotation.z = (i - 3) * 0.12;
  }
  // 麵包鏡門牌（門左邊）：長柄木鏟
  const peel = mat('toastPeel', 0xc9925a);
  add(new THREE.BoxGeometry(0.06, 0.9, 0.05), peel, -1.05, 1.1, FZ + 0.06);
  add(new THREE.CylinderGeometry(0.22, 0.22, 0.04, 16), peel, -1.05, 1.62, FZ + 0.06).rotation.x = Math.PI / 2;
  // 腮紅小臉（吐司兩個肩膀下面）：可愛一點
  const ink = mat('toastInk', 0x5a3a22);
  const blush = mat('toastBlush', 0xf4a3a0);
  for (const sx of [-1, 1]) {
    add(new THREE.SphereGeometry(0.07, 10, 8), ink, sx * 0.45, WALL + 0.85, FZ + 0.02).scale.z = 0.3;
    add(new THREE.CircleGeometry(0.16, 16), blush, sx * 0.85, WALL + 0.62, FZ + 0.015);
  }
  const smile = add(new THREE.TorusGeometry(0.16, 0.035, 6, 16, Math.PI), ink, 0, WALL + 0.72, FZ + 0.02);
  smile.rotation.z = Math.PI;
  // 門口小台階
  add(new THREE.BoxGeometry(1.8, 0.14, 0.6), mat('toastStep', 0xb98a58), 0, 0.07, FZ + 0.3);
  // 🧈 奶油塊煙囪（左肩上）＋一直冒的白煙
  const chX = -cx;
  const chY = cy + ry - 0.15;
  add(new THREE.BoxGeometry(0.5, 0.5, 0.5), mat('toastButter', 0xffe08a), chX, chY + 0.2, -0.6);
  add(new THREE.BoxGeometry(0.56, 0.08, 0.56), mat('toastButterTop', 0xfff3c4), chX, chY + 0.47, -0.6);
  const puffM = (mm.toastPuff ??= new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 1, transparent: true, opacity: 0.8, depthWrite: false }));
  const puffs = [0, 1, 2, 3].map(() => add(new THREE.SphereGeometry(0.18, 10, 8), puffM, chX, chY + 0.6, -0.6));
  tickersOf(g).push((dt, time) => {
    puffs.forEach((p, i) => {
      const k = (time * 0.35 + i / puffs.length) % 1;
      p.position.set(chX + Math.sin(k * 5 + i) * 0.12, chY + 0.6 + k * 1.4, -0.6);
      const sc = 0.6 + k * 1.4;
      p.scale.setScalar(sc);
    });
    puffM.opacity = 0.75;
  });
  // 屋頂上一小抹奶油（正中間凹下去的地方）
  add(new THREE.SphereGeometry(0.32, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat('toastButter', 0xffe08a), 0, top - ry * 0.32, 0.8).scale.set(1.2, 0.35, 1.6);
}

/** 屋裡：暖黃色麵包心牆、後面一座磚砌烤窯（按 E 烤吐司）、麵包籃（按 E 聞一聞）、牆上麵包架 */
function buildToastInside(sh, add, g, WALL) {
  const { W, D } = sh;
  // 🧱 烤窯（後牆左邊）
  const ox = -W + 1.0;
  const oz = -D + 0.75;
  const brick = mat('toastBrick', 0xc2653f);
  const dome = add(new THREE.SphereGeometry(0.75, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), brick, ox, 0.55, oz);
  dome.scale.y = 0.9;
  add(new THREE.CylinderGeometry(0.8, 0.85, 0.55, 20), mat('toastBase', 0x9c6b4a), ox, 0.275, oz);
  // 窯口（黑）＋裡面火光
  const mouth = add(new THREE.CircleGeometry(0.32, 16, 0, Math.PI), mat('toastMouth', 0x2a1a12), ox, 0.58, oz + 0.74);
  void mouth;
  const fire = add(new THREE.CircleGeometry(0.22, 14, 0, Math.PI), glow('toastFire', 0xff9a3c), ox, 0.58, oz + 0.75);
  // 煙囪管
  add(new THREE.CylinderGeometry(0.09, 0.09, WALL - 1.1, 10), brick, ox, 1.1 + (WALL - 1.1) / 2, oz - 0.2);
  // 跳出來的吐司（平常藏起來）＋小盤子
  const plate = add(new THREE.CylinderGeometry(0.26, 0.22, 0.03, 18), mat('toastPlate', 0xffffff), ox + 0.95, 0.56, oz + 0.35);
  add(new THREE.CylinderGeometry(0.3, 0.3, 0.55, 14), mat('toastBase', 0x9c6b4a), ox + 0.95, 0.27, oz + 0.35); // 小木墩當桌子
  const slice = new THREE.Group();
  const { s: ts } = toastShape(0.18, 0.18);
  const sg = new THREE.ExtrudeGeometry(ts, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 1, curveSegments: 8 });
  sg.scale(1, 0.7, 1);
  const sm = new THREE.Mesh(sg, [mat('toastSliceIn', 0xfff1cf), mat('toastSliceCrust', 0xd18a3a)]);
  sm.position.set(0, 0, -0.025);
  slice.add(sm);
  slice.visible = false;
  plate.parent.add(slice);
  let pop = -1; // -1＝沒在烤；0～＝烤了幾秒
  let fireBoost = 0;
  dome.userData.pop = () => {
    if (pop >= 0) return false;
    pop = 0;
    return true;
  };
  tickersOf(g).push((dt, time) => {
    fireBoost = Math.max(0, fireBoost - dt);
    if (pop >= 0) {
      pop += dt;
      fireBoost = 0.4;
      if (pop > 1.2) {
        // 1.2 秒後從窯口「咻」一聲跳出來，畫一道弧線落到盤子上
        const k = Math.min(1, (pop - 1.2) / 0.7);
        slice.visible = true;
        const sx = ox;
        const sz = oz + 0.8;
        const ex = ox + 0.95;
        const ez = oz + 0.35;
        slice.position.set(sx + (ex - sx) * k, 0.6 + Math.sin(k * Math.PI) * 0.9 + (0.0 - 0) * k, sz + (ez - sz) * k);
        slice.rotation.set(0, 0, k < 1 ? k * Math.PI * 2 : 0);
        if (k >= 1) slice.position.y = 0.6;
      }
      if (pop > 6) {
        pop = -1;
        slice.visible = false;
      }
    }
    const f = 0.85 + Math.sin(time * 9) * 0.1 + fireBoost;
    fire.scale.set(f, f, 1);
  });
  gadget(g, 'toastoven', ox, oz + 1.0, dome);
  // 🧺 麵包籃（後牆右邊）：法國麵包、可頌、圓麵包，按 E 會跳一下
  const bx = W - 1.0;
  const bz = -D + 0.7;
  const basket = add(new THREE.CylinderGeometry(0.42, 0.32, 0.3, 16, 1, true), mat('toastWicker', 0xc7a26a, { side: THREE.DoubleSide }), bx, 0.6, bz);
  add(new THREE.CylinderGeometry(0.32, 0.32, 0.02, 16), mat('toastWicker', 0xc7a26a, { side: THREE.DoubleSide }), bx, 0.46, bz);
  add(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), mat('toastBase', 0x9c6b4a), bx, 0.22, bz); // 小凳子腳
  add(new THREE.CylinderGeometry(0.38, 0.38, 0.05, 16), mat('toastBase', 0x9c6b4a), bx, 0.45, bz);
  const breads = new THREE.Group();
  breads.position.set(bx, 0.6, bz);
  basket.parent.add(breads);
  const crustM = mat('toastSliceCrust', 0xd18a3a);
  const bag = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.6, 4, 8), crustM);
  bag.rotation.z = 1.1;
  bag.position.set(-0.05, 0.25, 0);
  const bag2 = bag.clone();
  bag2.rotation.z = 0.7;
  bag2.position.set(0.1, 0.22, -0.1);
  const croissant = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.07, 8, 14, Math.PI * 1.3), mat('toastCroissant', 0xe0a050));
  croissant.position.set(0.12, 0.15, 0.12);
  croissant.rotation.x = -0.4;
  const bun = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), mat('toastBun', 0xc98a40));
  bun.scale.y = 0.75;
  bun.position.set(-0.15, 0.13, 0.1);
  breads.add(bag, bag2, croissant, bun);
  let hop = 0;
  basket.userData.pop = () => {
    hop = 1;
    return true;
  };
  tickersOf(g).push((dt, time) => {
    if (hop <= 0) return;
    hop = Math.max(0, hop - dt * 1.2);
    breads.children.forEach((b, i) => {
      b.userData.y0 ??= b.position.y;
      b.position.y = b.userData.y0 + Math.abs(Math.sin((1 - hop) * Math.PI * 3 + i)) * 0.15 * hop;
    });
    void time;
  });
  gadget(g, 'breadbasket', bx, bz + 0.85, basket);
  // 🪵 牆上麵包架（後牆中間）：兩層木板＋小麵包，下面掛一串小麥
  const shelf = mat('toastShelf', 0xa8743f);
  for (const y of [1.35, 1.8]) add(new THREE.BoxGeometry(1.6, 0.05, 0.3), shelf, 0, y, -D + 0.17);
  for (let i = 0; i < 4; i++) {
    const b = add(new THREE.SphereGeometry(0.11, 10, 8), mat('toastBun', 0xc98a40), -0.55 + i * 0.37, 1.45, -D + 0.17);
    b.scale.y = 0.7;
    const l = add(new THREE.BoxGeometry(0.26, 0.14, 0.18), mat('toastSliceIn', 0xfff1cf), -0.55 + i * 0.37, 1.9, -D + 0.17);
    void l;
  }
  // 圓窗（後牆兩邊上方）
  for (const sx of [-1, 1]) {
    const w = add(new THREE.CircleGeometry(0.32, 20), glow('toastSky', 0xbfe3ff), sx * 1.6, 1.7, -D + 0.02);
    void w;
    add(new THREE.TorusGeometry(0.32, 0.05, 8, 20), mat('toastFrame', 0xa8612a), sx * 1.6, 1.7, -D + 0.04);
  }
}
