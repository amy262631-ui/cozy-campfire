import { buildExtraFurniture } from './furnitureNY.js';
import { buildEnnichiFurniture } from './furnitureEnnichi.js'; // 🏮 緣日金魚缸、紀念燈籠
import { buildMerJan } from './furnitureMerJan.js';
import { buildRain } from './furnitureRain.js'; // 🌧️ 4/1 春雨系列
import { buildSakura } from './furnitureSakura.js'; // 🌸 3/1 櫻花系列
import { buildOnsenFurn } from './furnitureOnsen.js'; // ♨️ 12/24 開湯小木桶
import { buildMerFeb } from './furnitureMerFeb.js'; // 🐻 12/23 熊老闆 1/29～2/26 新貨
import { buildNY27 } from './furnitureNY27.js';
import { buildKotatsu } from './furnitureKotatsu.js';
import { buildJan15 } from './furnitureJan15.js';
import { buildAquaTank } from './furnitureAqua.js';
import { buildSea } from './furnitureSea.js'; // 🐚🧽 2/3 貝殼、菜瓜布手作
import { buildBath } from './furnitureBath.js'; // 🛁 2/1 浴室系列
import { buildGoal } from './furnitureGoal.js'; // 🏁 12/13 終點地墊
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { buildOutfit } from '../player/outfit3d.js';
import { OUTFIT_BY_ID } from './outfits.js';
import { t } from '../i18n/i18n.js';
import { FURNITURE_CATALOG, FURNITURE_CATS, FURNITURE_COLORS, PASS_COLORS } from './furnitureCatalog.js';
import { FISH, isCrown } from '../fishing/fishData.js';
import { createFishMesh } from '../fishing/fishModel.js';
import { buildBugHouse } from './furnitureBugs.js';
import { buildMerchantCart } from '../rooms/merchantCart.js';

/**
 * 家具：資料（價格、分類、疊放規則）在 furnitureCatalog.js，前端、伺服器共用。
 * 這裡加上翻譯後的名稱和 3D 模型。每樣家具佔帳篷地板的一格（0.8 公尺見方）。
 */
export const TENT_PRICE = 30;
const withName = (f) => ({ ...f, name: t(f.zh) });
/** 小舖賣的家具 */
export const FURNITURE = FURNITURE_CATALOG.filter((f) => !f.gift && !f.craft && !f.quest && !f.mer).map(withName);
/** 🐻 熊老闆以物易物限定（小舖買不到） */
export const MER_FURNITURE = FURNITURE_CATALOG.filter((f) => f.mer).map(withName);
/** 📒 任務獎勵家具（作者 11/22：小舖買不到，做任務才拿得到） */
export const QUEST_FURNITURE = FURNITURE_CATALOG.filter((f) => f.quest).map(withName);
/** 🔨 手作家具 */
export const CRAFT_FURNITURE = FURNITURE_CATALOG.filter((f) => f.craft).map(withName);
/**
 * 🎁 分享禮物：小舖買不到，只能靠分享、邀朋友拿到
 *   how：拿到的方式（顯示用）
 */
export const GIFT_FURNITURE = FURNITURE_CATALOG.filter((f) => f.gift).map((f) => ({ ...withName(f), how: f.gift }));
/** 布置時背包會列出的所有家具（買的＋送的） */
export const ALL_FURNITURE = [...FURNITURE, ...GIFT_FURNITURE, ...CRAFT_FURNITURE, ...QUEST_FURNITURE, ...MER_FURNITURE];

/**
 * 🐛 12/10 玩家回報「閃爍」（跟 12/8 溫室牆同一種原因）：同一件家具裡，兩塊方塊有一面剛好貼在同一個平面上
 *   （例如抽屜面板貼在櫃子正面、桌面貼片跟桌子頂一樣高）→ 兩片搶著畫，鏡頭一動就閃
 *   做法：找出這種「同方向、同平面、有重疊」的一對，小的那塊在貼齊那面往外長 2 公釐，讓它固定畫在上面
 *   只看沒有斜轉的方塊；底面（貼地板那面）不管，看不到
 */
function fixCoplanar(g) {
  const list = [];
  g.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  g.traverse((o) => {
    if (!o.isMesh || o.geometry?.type !== 'BoxGeometry' || o.parent !== g) return;
    const r = o.rotation;
    const right = [r.x, r.y, r.z].every((a) => Math.abs(Math.round(a / (Math.PI / 2)) * (Math.PI / 2) - a) < 1e-3);
    if (!right) return;
    const b = new THREE.Box3().setFromObject(o).applyMatrix4(inv);
    const sz = b.getSize(new THREE.Vector3());
    list.push({ o, b, v: sz.x * sz.y * sz.z, c: o.material?.color?.getHex?.() });
  });
  if (list.length < 2 || list.length > 80) return;
  const E = 1e-4;
  const flag = new Map(); // mesh → { x:{min,max}, ... }
  for (let i = 0; i < list.length; i++)
    for (let j = i + 1; j < list.length; j++) {
      const A = list[i];
      const B = list[j];
      if (A.c === B.c) continue; // 同一種顏色貼在一起看不出來
      for (const ax of ['x', 'y', 'z'])
        for (const side of ['min', 'max']) {
          if (ax === 'y' && side === 'min') continue;
          if (Math.abs(A.b[side][ax] - B.b[side][ax]) > E) continue;
          const over = ['x', 'y', 'z'].filter((q) => q !== ax).every((q) => Math.min(A.b.max[q], B.b.max[q]) - Math.max(A.b.min[q], B.b.min[q]) > 0.005);
          if (!over) continue;
          const small = A.v <= B.v ? A : B;
          if (!flag.has(small)) flag.set(small, {});
          const f = flag.get(small);
          (f[ax] ||= {})[side] = true;
        }
    }
  const D = 0.002;
  const v = new THREE.Vector3();
  for (const [it, f] of flag) {
    const o = it.o;
    for (const ax of Object.keys(f)) {
      const { min, max } = f[ax];
      // 貼齊的那一面往外長 2 公釐（另一面不動，才不會又貼到別的面）；兩邊都貼齊就兩邊都長
      const size = it.b.max[ax] - it.b.min[ax];
      if (size < 1e-4) continue;
      const k = ['x', 'y', 'z'].find((q) => {
        v.set(q === 'x' ? 1 : 0, q === 'y' ? 1 : 0, q === 'z' ? 1 : 0).applyQuaternion(o.quaternion);
        return Math.abs(v[ax]) > 0.9;
      });
      if (!k) continue;
      const grow = (min ? D : 0) + (max ? D : 0);
      o.scale[k] *= (size + grow) / size;
      o.position[ax] += ((max ? D : 0) - (min ? D : 0)) / 2;
    }
  }
}

export const FURNITURE_BY_ID = Object.fromEntries(ALL_FURNITURE.map((f) => [f.id, f]));
export const CATS = FURNITURE_CATS.map(withName);

// 同一種顏色的材質共用一份（家具一多，材質數量差很多）
const matCache = new Map();
/** 共用的材質（快取裡的）：清掉家具時不能丟 */
const SHARED = new WeakSet();
export const share = (m) => (SHARED.add(m), m);
/** 🧹 施工區 19：別的檔案共用的材質／幾何（例如餐桌上的盤子）也標成共用，清家具時不會被丟掉又重新上傳 */
export const markShared = (...xs) => (xs.forEach((x) => x && SHARED.add(x)), xs[0]);
/**
 * 🧹 作者 11/27「布置太久會跳到營火區」：每擺一次家具，帳篷裡的家具會整個重畫，
 *   舊的模型沒有從顯示卡記憶體清掉 → 平板、手機布置久了記憶體不夠，畫面被收回、自動重新整理（就回到營火）。
 *   重畫前用這個把舊家具清乾淨（共用材質留著）。
 */
export function disposeFurniture(obj) {
  obj.traverse((o) => {
    if (!SHARED.has(o.geometry)) o.geometry?.dispose?.();
    const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
    for (const m of ms) {
      if (SHARED.has(m)) continue;
      if (m.map && m.map !== _glowDot) m.map.dispose();
      m.dispose();
    }
  });
}
const mat = (color, extra) => {
  const key = extra ? `${color}|${JSON.stringify(extra)}` : color;
  if (!matCache.has(key)) matCache.set(key, share(new THREE.MeshStandardMaterial({ color, roughness: 0.85, flatShading: true, ...extra })));
  return matCache.get(key);
};
/** 圓形柔光貼圖（豪華聖誕樹的星星光暈） */
let _glowDot = null;
const glowDot = () => {
  if (_glowDot || typeof document === 'undefined') return _glowDot;
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const x = c.getContext('2d');
  const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  gr.addColorStop(0, 'rgba(255,255,255,1)');
  gr.addColorStop(0.4, 'rgba(255,255,255,0.35)');
  gr.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = gr;
  x.fillRect(0, 0, 64, 64);
  _glowDot = new THREE.CanvasTexture(c);
  return _glowDot;
};
const glow = (color) => {
  const key = `g${color}`;
  if (!matCache.has(key)) matCache.set(key, share(new THREE.MeshBasicMaterial({ color })));
  return matCache.get(key);
};
const glass = (color, opacity = 0.35) => mat(color, { transparent: true, opacity, roughness: 0.2, flatShading: false, depthWrite: false });

/** 做一件家具的模型（中心在格子正中央、底部貼地） */
/** ⚡ 12/13：同一個材質的直接子物件合成一塊（不會動的簡單家具用，例如原木隔間牆） */
function mergeByMat(g) {
  const by = new Map();
  for (const o of [...g.children]) {
    if (!o.isMesh || Array.isArray(o.material)) continue;
    o.updateMatrix();
    const geo = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()).applyMatrix4(o.matrix);
    o.geometry.dispose();
    g.remove(o);
    (by.get(o.material) ?? by.set(o.material, []).get(o.material)).push(geo);
  }
  for (const [m, list] of by) {
    const merged = list.length === 1 ? list[0] : mergeGeometries(list, false);
    if (merged !== list[0]) for (const x of list) x.dispose();
    g.add(new THREE.Mesh(merged, m));
  }
}
export function buildFurniture(id, opts = {}) {
  const g = new THREE.Group();
  const box = (w, h, d, m, x = 0, y = h / 2, z = 0) => {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const cyl = (rt, rb, h, m, x = 0, y = h / 2, z = 0, seg = 10) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const ball = (r, m, x = 0, y = r, z = 0, sx = 1, sy = 1, sz = 1) => {
    const mesh = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    mesh.position.set(x, y, z);
    mesh.scale.set(sx, sy, sz);
    g.add(mesh);
    return mesh;
  };

  const add = (geo, m, x = 0, y = 0, z = 0) => {
    const mesh = new THREE.Mesh(geo, m);
    mesh.position.set(x, y, z);
    g.add(mesh);
    return mesh;
  };
  const cone = (r, h, m, x = 0, y = h / 2, z = 0, seg = 8) => add(new THREE.ConeGeometry(r, h, seg), m, x, y, z);
  const torus = (R, r, m, x = 0, y = 0, z = 0, arc = Math.PI * 2, seg = 16) => add(new THREE.TorusGeometry(R, r, 6, seg, arc), m, x, y, z);
  /** 半球（圓頂朝上） */
  const dome = (r, m, x = 0, y = 0, z = 0, sy = 1) => {
    const d = add(new THREE.SphereGeometry(r, 14, 7, 0, Math.PI * 2, 0, Math.PI / 2), m, x, y, z);
    d.scale.y = sy;
    return d;
  };
  /** 平面形狀加厚（躺在地上，y 從 0 到 depth） */
  const flat = (shape, depth, m, x = 0, y = 0, z = 0) => {
    const mesh = add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), m, x, y, z);
    mesh.rotation.x = -Math.PI / 2;
    return mesh;
  };
  /** 立著的平面形狀（面向 +z） */
  const stand = (shape, depth, m, x = 0, y = 0, z = 0) => add(new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: false }), m, x, y, z - depth / 2);
  /** 可愛的臉：在球形的頭（中心 cx,cy,cz、半徑 R）正面貼上眼睛和腮紅 */
  const face = (cx, cy, cz, R, { blush = true, eye = 0x2a1a14, spread = 0.36, flatFace = false } = {}) => {
    // flatFace：平面的東西（星星燈），五官直接貼在 z = cz
    const on = (dx, dy) => (flatFace ? cz + R * 0.06 : cz + Math.sqrt(Math.max(0, R * R - dx * dx - dy * dy)));
    for (const s of [-1, 1]) {
      const ex = s * R * spread;
      const ey = R * 0.12;
      ball(R * 0.13, mat(eye), cx + ex, cy + ey, on(ex, ey) - R * 0.04);
      if (blush) {
        const bx = s * R * 0.62;
        const by = -R * 0.14;
        ball(R * 0.15, mat(0xffa3ad), cx + bx, cy + by, on(bx, by) - R * 0.06, 1, 0.6, 0.45);
      }
    }
  };
  /** 🪑 餐桌的小椅子：坐的那面在 y≈0.22，椅背在外側（side＝1 在 +z、-1 在 -z） */
  const chair = (x, z, side) => {
    // 11/14 作者：人坐上去不能卡到椅背 → 坐的地方深一點、椅背在圓滾滾的身體後面
    const w = mat(0xc89668);
    box(0.3, 0.04, 0.52, w, x, 0.22, z + side * 0.09);
    box(0.3, 0.3, 0.035, w, x, 0.39, z + side * 0.34).userData.chairBack = true;
    for (const [dx, dz] of [[-0.12, -0.13], [0.12, -0.13], [-0.12, 0.3], [0.12, 0.3]]) box(0.03, 0.2, 0.03, w, x + dx, 0.1, z + side * dz);
    cyl(0.12, 0.12, 0.02, mat(0xfbd3d6), x, 0.25, z + side * 0.04, 12); // 小坐墊
  };
  const heart = (sz) => {
    const s = new THREE.Shape();
    s.moveTo(0, -sz);
    s.bezierCurveTo(sz * 0.2, -sz * 0.75, sz * 1.2, -sz * 0.15, sz * 1.2, sz * 0.35);
    s.bezierCurveTo(sz * 1.2, sz * 0.95, sz * 0.4, sz * 1.15, 0, sz * 0.6);
    s.bezierCurveTo(-sz * 0.4, sz * 1.15, -sz * 1.2, sz * 0.95, -sz * 1.2, sz * 0.35);
    s.bezierCurveTo(-sz * 1.2, -sz * 0.15, -sz * 0.2, -sz * 0.75, 0, -sz);
    return s;
  };
  const star = (ro, ri = ro * 0.45) => {
    const s = new THREE.Shape();
    for (let k = 0; k < 10; k++) {
      const a = Math.PI / 2 + (k * Math.PI) / 5;
      const r = k % 2 ? ri : ro;
      if (k) s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    return s;
  };
  /** 陶土小花盆（回傳盆口高度） */
  const pot = (r, h, color = 0xd98a5a) => {
    cyl(r, r * 0.78, h, mat(color));
    cyl(r * 1.08, r * 1.08, h * 0.22, mat(color), 0, h - h * 0.11);
    cyl(r * 0.92, r * 0.92, 0.01, mat(0x5a3c26), 0, h + 0.002);
    return h;
  };
  const DARK = 0x2a1a14;

  switch (id) {
    // ---------- 🔨 手作家具 ----------
    case 'shellchime': {
      // 漂流木橫桿上掛著一串串小貝殼
      const wood = mat(0xb8a088);
      cyl(0.03, 0.035, 1.1, wood, -0.28, 0.55);
      cyl(0.03, 0.035, 1.1, wood, 0.28, 0.55);
      const bar = cyl(0.03, 0.03, 0.66, wood, 0, 1.08);
      bar.rotation.z = Math.PI / 2;
      const shellC = [0xf3d8c8, 0xf3b0c0, 0xe8c8a8, 0xffffff];
      for (let k = 0; k < 4; k++) {
        const x = -0.2 + k * 0.135;
        cyl(0.004, 0.004, 0.3, mat(0xcfc8b8), x, 0.92, 0, 4);
        for (let j = 0; j < 3; j++) ball(0.03, mat(shellC[(k + j) % 4]), x, 0.74 + j * 0.09, 0, 1, 0.7, 0.4);
      }
      break;
    }
    case 'stonetower': {
      let y = 0;
      const cs = [0x8a8a84, 0xa89a8a, 0x6a7a6a, 0xd8d8d0, 0xc98a7a];
      for (let k = 0; k < 5; k++) {
        const r = 0.13 - k * 0.02;
        ball(r, mat(cs[k]), (k % 2 ? 0.01 : -0.01), y + r * 0.55, 0, 1, 0.55, 1);
        y += r * 1.05;
      }
      break;
    }
    case 'wreath': {
      const ring = torus(0.15, 0.035, mat(0x5f8a4a), 0, 0.2, 0);
      ring.rotation.x = -0.3;
      const fc = [0xffd84a, 0xf3a6c0, 0xffffff, 0x8a5ac9, 0x7ab8f2];
      for (let k = 0; k < 10; k++) {
        const a = (k / 10) * Math.PI * 2;
        ball(0.035, mat(fc[k % 5]), Math.cos(a) * 0.15, 0.2 + Math.sin(a) * 0.15 * Math.cos(0.3), Math.sin(a) * 0.15 * Math.sin(0.3) + 0.03);
      }
      cyl(0.012, 0.012, 0.12, mat(0x7a5236), 0, 0.06, -0.03, 4);
      break;
    }
    case 'jam': {
      const glass = new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.35, roughness: 0.15 });
      cyl(0.08, 0.08, 0.16, mat(0xa8223a), 0, 0.075);
      cyl(0.085, 0.085, 0.17, glass, 0, 0.085);
      cyl(0.09, 0.09, 0.03, mat(0xf3e0c8), 0, 0.185);
      cyl(0.11, 0.11, 0.01, mat(0xd2453c), 0, 0.2);
      break;
    }
    case 'terrarium': {
      const glass = new THREE.MeshStandardMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.28, roughness: 0.1 });
      cyl(0.13, 0.13, 0.04, mat(0x5a4030), 0, 0.02);
      cyl(0.12, 0.12, 0.04, mat(0x4a7a3a), 0, 0.05);
      for (const [x, z, c, sc] of [[-0.04, 0, 0xd2453c, 1], [0.05, 0.03, 0xf0a83a, 0.7], [0.01, -0.05, 0xf3ecdf, 0.6]]) {
        cyl(0.012 * sc, 0.015 * sc, 0.08 * sc, mat(0xf3ecdf), x, 0.07 + 0.04 * sc, z, 6);
        dome(0.04 * sc, mat(c), x, 0.07 + 0.08 * sc, z, 0.7);
      }
      add(new THREE.SphereGeometry(0.15, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), glass, 0, 0.07, 0).scale.y = 1.2;
      break;
    }
    case 'moon_pearl_lamp': {
      // 🫧 12/18 月光珍珠燈：打開的大貝殼（下殼像小碗、上殼斜斜掀開），中間一顆會發柔光的珍珠，旁邊幾顆小貝殼
      const shell = new THREE.MeshPhysicalMaterial({ color: 0xe8ddd0, roughness: 0.35, clearcoat: 0.8, iridescence: 0.6, iridescenceIOR: 1.6, side: THREE.DoubleSide });
      const bowl = add(new THREE.SphereGeometry(0.2, 18, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), shell, 0, 0.13, 0);
      bowl.scale.set(1, 0.55, 0.85);
      const lid = add(new THREE.SphereGeometry(0.2, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2), shell, 0, 0.14, -0.1);
      lid.scale.set(1, 0.5, 0.85);
      lid.rotation.x = -0.9;
      for (let k = 0; k < 7; k++) {
        const rib = add(new THREE.CylinderGeometry(0.006, 0.006, 0.2, 4), mat(0xcfc2b2), Math.sin((k - 3) * 0.35) * 0.16, 0.08, Math.cos((k - 3) * 0.35) * 0.05);
        rib.rotation.z = (k - 3) * 0.3;
      }
      const pearl = new THREE.MeshPhysicalMaterial({ color: 0xfbf6f0, emissive: 0xffeedd, emissiveIntensity: 0.55, roughness: 0.12, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color(0xffc8e0), iridescence: 0.8, iridescenceIOR: 1.8 });
      ball(0.06, pearl, 0, 0.16, 0.02);
      ball(0.03, mat(0xf3d8c8), 0.18, 0.03, 0.1, 1, 0.6, 1);
      ball(0.025, mat(0xe8c8a8), -0.16, 0.03, 0.12, 1, 0.6, 1);
      break;
    }
    case 'pumpkinlamp': {
      const glow = new THREE.MeshStandardMaterial({ color: 0xe0782a, emissive: 0xff8a20, emissiveIntensity: 0.55, roughness: 0.7 });
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ball(0.09, glow, Math.cos(a) * 0.06, 0.12, Math.sin(a) * 0.06, 0.8, 1, 0.8);
      }
      cyl(0.015, 0.02, 0.07, mat(0x4a6a2a), 0, 0.25);
      for (const s2 of [-1, 1]) ball(0.022, mat(0xffe08a, { emissive: 0xffd060, emissiveIntensity: 1 }), s2 * 0.045, 0.15, 0.15);
      break;
    }
    case 'cornhang': {
      const wood = mat(0x7a5236);
      cyl(0.03, 0.035, 1.2, wood, 0, 0.6);
      cyl(0.16, 0.18, 0.04, wood, 0, 0.02);
      for (let k = 0; k < 3; k++) {
        const a = -0.4 + k * 0.4;
        const corn = ball(0.05, mat(0xf2c94e), Math.sin(a) * 0.09, 0.82, 0.07 + Math.cos(a) * 0.02, 1, 2.6, 1);
        corn.rotation.z = a * 0.6;
        const husk = cone(0.05, 0.14, mat(0xc8b070), Math.sin(a) * 0.08, 1.02, 0.07);
        husk.rotation.x = Math.PI;
      }
      break;
    }
    case 'vegbasket': {
      cyl(0.17, 0.13, 0.13, mat(0xb08a5a), 0, 0.065, 0, 14);
      torus(0.17, 0.015, mat(0x8a6a3a), 0, 0.13, 0).rotation.x = Math.PI / 2;
      ball(0.05, mat(0xe0443c), -0.06, 0.15, 0.03);
      ball(0.06, mat(0x8ac96a), 0.06, 0.15, -0.02);
      const ca = cone(0.025, 0.14, mat(0xf08a3c), 0, 0.17, 0.06);
      ca.rotation.x = 1.2;
      ball(0.045, mat(0xc8a06a), 0.02, 0.15, -0.08);
      break;
    }
    case 'driftshelf': {
      const wood = mat(0xb8a088);
      for (const x of [-0.3, 0.3]) cyl(0.04, 0.05, 0.5, wood, x, 0.25);
      box(0.72, 0.05, 0.3, wood, 0, 0.475);
      box(0.66, 0.04, 0.26, wood, 0, 0.2);
      ball(0.05, mat(0x9a9a94), -0.18, 0.25, 0, 1, 0.6, 1);
      ball(0.04, mat(0xf3b0c0), 0.15, 0.24, 0.02, 1, 0.5, 0.8);
      break;
    }
    // ---------- 🔨 11/07 擴充：♻️ 回收手作 ----------
    case 'bottle_lamp': {
      // 寶特瓶小燈：兩個瓶子裡關著發光的螢火蟲
      const pet = glass(0x9fd8ff, 0.4);
      for (const x of [-0.06, 0.06]) {
        cyl(0.045, 0.045, 0.16, pet, x, 0.08, 0, 10);
        cyl(0.02, 0.035, 0.04, pet, x, 0.18, 0, 8);
        cyl(0.022, 0.022, 0.02, mat(0x4a74b5), x, 0.21, 0, 8);
        for (let k = 0; k < 3; k++) ball(0.012, glow(0xd8ff7a), x + (k - 1) * 0.015, 0.05 + k * 0.035, 0.01 * k);
      }
      break;
    }
    case 'tire_swing': {
      // 輪胎鞦韆：木架吊著一個舊輪胎（可以坐）
      const wood = mat(0xb8a088);
      for (const x of [-0.36, 0.36]) {
        const leg = cyl(0.035, 0.045, 1.5, wood, x, 0.72, 0);
        leg.rotation.z = x > 0 ? 0.08 : -0.08;
      }
      const bar = cyl(0.035, 0.035, 0.84, wood, 0, 1.45, 0);
      bar.rotation.z = Math.PI / 2;
      for (const x of [-0.12, 0.12]) cyl(0.008, 0.008, 1.0, mat(0xd8c8a0), x, 0.95, 0, 4);
      const tire = torus(0.2, 0.07, mat(0x2a2a2a), 0, 0.42, 0, Math.PI * 2, 14);
      tire.rotation.x = Math.PI / 2;
      break;
    }
    case 'bottle_charm': {
      // 漂流瓶吊飾：漂流木架上掛著一個裝了小貝殼的玻璃瓶
      const wood = mat(0xb8a088);
      cyl(0.03, 0.04, 1.0, wood, 0, 0.5);
      cyl(0.14, 0.16, 0.04, wood, 0, 0.02);
      const arm = cyl(0.02, 0.02, 0.3, wood, 0.12, 0.98);
      arm.rotation.z = Math.PI / 2;
      cyl(0.004, 0.004, 0.16, mat(0xcfc8b8), 0.24, 0.9, 0, 4);
      cyl(0.05, 0.05, 0.14, glass(0x5a9a5a, 0.45), 0.24, 0.73, 0, 10);
      cyl(0.02, 0.03, 0.05, glass(0x5a9a5a, 0.45), 0.24, 0.825, 0, 8);
      ball(0.025, mat(0xf3b0c0), 0.24, 0.69, 0, 1, 0.6, 0.5);
      break;
    }
    case 'can_planter': {
      // 鋁罐小盆栽：兩個紅色鋁罐種小野花
      for (const [x, c] of [[-0.05, 0xd2453c], [0.06, 0x4a74b5]]) {
        cyl(0.04, 0.04, 0.12, mat(c), x, 0.06, 0, 10);
        cyl(0.036, 0.036, 0.01, mat(0x5a4030), x, 0.12, 0, 10);
        cyl(0.004, 0.004, 0.08, mat(0x4f8a4a), x, 0.16, 0, 4);
        ball(0.022, mat(x < 0 ? 0xffd84a : 0xf3a6c0), x, 0.205, 0);
      }
      break;
    }
    case 'net_basket': {
      // 漁網吊籃：立架上吊著漁網做的籃子，裡面放了貝殼
      const wood = mat(0xb8a088);
      cyl(0.03, 0.04, 1.2, wood, -0.2, 0.6);
      cyl(0.14, 0.16, 0.04, wood, -0.2, 0.02);
      const arm = cyl(0.02, 0.02, 0.36, wood, -0.04, 1.18);
      arm.rotation.z = Math.PI / 2;
      cyl(0.004, 0.004, 0.3, mat(0x6a9a7a), 0.1, 1.03, 0, 4);
      add(new THREE.SphereGeometry(0.15, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), mat(0x6a9a7a, { wireframe: true }), 0.1, 0.86, 0);
      torus(0.15, 0.012, mat(0x6a9a7a), 0.1, 0.86, 0).rotation.x = Math.PI / 2;
      ball(0.04, mat(0xf3d8c8), 0.08, 0.76, 0.02, 1, 0.6, 0.8);
      ball(0.035, mat(0xf3b0c0), 0.14, 0.77, -0.03, 1, 0.6, 0.8);
      break;
    }
    case 'umbrella_lamp': {
      // 雨傘吊燈：倒過來的舊雨傘變成燈罩
      cyl(0.025, 0.03, 1.3, mat(0x3a3a3a), 0, 0.65);
      cyl(0.16, 0.18, 0.04, mat(0x3a3a3a), 0, 0.02);
      const shade = add(new THREE.ConeGeometry(0.3, 0.2, 8, 1, true), mat(0x3a3a5a, { side: THREE.DoubleSide }), 0, 1.3, 0);
      shade.rotation.x = 0;
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        cyl(0.004, 0.004, 0.32, mat(0x8a8a8a), Math.cos(a) * 0.15, 1.25, Math.sin(a) * 0.15, 3).rotation.set(Math.sin(a) * 1.1, 0, -Math.cos(a) * 1.1);
      }
      ball(0.06, glow(0xffe08a), 0, 1.18, 0);
      break;
    }
    case 'slipper_pot': {
      // 拖鞋花盆：單隻藍色拖鞋裡長出小花
      box(0.12, 0.03, 0.26, mat(0x4a74b5), 0, 0.015, 0);
      box(0.1, 0.04, 0.1, mat(0x4a74b5), 0, 0.05, 0.05);
      box(0.08, 0.03, 0.12, mat(0x5a4030), 0, 0.045, -0.05);
      for (const [x, z, c] of [[-0.02, -0.05, 0xffd84a], [0.025, -0.08, 0xffffff], [0.01, -0.02, 0xf3a6c0]]) {
        cyl(0.004, 0.004, 0.1, mat(0x4f8a4a), x, 0.1, z, 4);
        ball(0.022, mat(c), x, 0.15, z);
      }
      break;
    }
    case 'float_chime': {
      // 浮標風鈴：漂流木橫桿掛著橘色的舊浮標和貝殼
      const wood = mat(0xb8a088);
      for (const x of [-0.26, 0.26]) cyl(0.03, 0.035, 1.1, wood, x, 0.55);
      const bar = cyl(0.03, 0.03, 0.6, wood, 0, 1.08);
      bar.rotation.z = Math.PI / 2;
      for (const [x, c] of [[-0.12, 0xf08a3c], [0.12, 0xffffff]]) {
        cyl(0.004, 0.004, 0.25, mat(0xcfc8b8), x, 0.94, 0, 4);
        ball(0.06, mat(c), x, 0.76, 0);
        ball(0.03, mat(0xd2453c), x, 0.82, 0, 1, 0.5, 1);
      }
      ball(0.03, mat(0xf3d8c8), 0, 0.84, 0, 1, 0.7, 0.4);
      cyl(0.004, 0.004, 0.2, mat(0xcfc8b8), 0, 0.96, 0, 4);
      break;
    }
    // ---------- 🌿 自然手作 ----------
    case 'log_bench': {
      // 原木長凳：剖半的漂流木＋兩塊石頭腳（可以坐）
      const wood = mat(0xa88a6a);
      const top = cyl(0.12, 0.12, 0.74, wood, 0, 0.26, 0, 10);
      top.rotation.z = Math.PI / 2;
      top.scale.set(1, 1, 0.75);
      for (const x of [-0.26, 0.26]) ball(0.11, mat(0x8a8a84), x, 0.1, 0, 1.2, 0.9, 1);
      cyl(0.1, 0.1, 0.01, mat(0xd8c0a0), -0.37, 0.26, 0, 10).rotation.z = Math.PI / 2;
      break;
    }
    case 'glowmush_lamp': {
      // 發光蘑菇燈：月光小菇放在小木墩上，晚上淡淡發光
      cyl(0.1, 0.11, 0.06, mat(0x7a5236), 0, 0.03);
      for (const [x, z, sc] of [[0, 0, 1], [0.06, 0.04, 0.6], [-0.05, 0.04, 0.5]]) {
        cyl(0.015 * sc, 0.02 * sc, 0.12 * sc, mat(0xe8f8f0), x, 0.06 + 0.06 * sc, z, 6);
        dome(0.06 * sc, glow(0x9ff0e0), x, 0.06 + 0.12 * sc, z, 0.6);
      }
      break;
    }
    // ---------- 🐻 熊老闆以物易物限定（作者 11/30 規劃的 5 款）----------
    case 'mer_cart': {
      // 🛒 迷你小攤車：熊老闆推的那台縮小版
      const cart = buildMerchantCart();
      cart.scale.setScalar(0.42);
      g.add(cart);
      break;
    }
    case 'mer_doll': {
      // 🧸 熊老闆玩偶：圓滾滾的小熊，戴深藍貝雷帽、穿草莓點點背心（跟熊老闆身上一樣的造型）
      const doll = new THREE.Group();
      const fur = mat(0xa8784a);
      const cream = mat(0xf0d8b8);
      const torso = new THREE.Group();
      doll.add(torso);
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 12), fur);
      body.position.set(0, 0.36, 0);
      body.scale.set(1.02, 0.88, 0.95);
      torso.add(body);
      const belly = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 10), cream);
      belly.position.set(0, 0.31, 0.215);
      belly.scale.set(0.95, 1, 0.5);
      torso.add(belly);
      const vest = buildOutfit('vest_berry');
      if (vest) torso.add(vest);
      for (const sx of [-1, 1]) {
        const arm = new THREE.Mesh(new THREE.SphereGeometry(0.08, 10, 8), fur);
        arm.position.set(sx * 0.33, 0.36, 0.08);
        arm.scale.set(0.85, 1.1, 0.85);
        torso.add(arm);
        const leg = new THREE.Mesh(new THREE.SphereGeometry(0.1, 10, 8), fur);
        leg.position.set(sx * 0.17, 0.08, 0.16);
        leg.scale.set(1, 0.72, 1.25);
        doll.add(leg);
      }
      const head = new THREE.Group();
      head.position.set(0, 0.82, 0.02);
      torso.add(head);
      const hd = new THREE.Mesh(new THREE.SphereGeometry(0.37, 18, 14), fur);
      hd.scale.set(1.1, 0.95, 1);
      head.add(hd);
      for (const sx of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), fur);
        ear.position.set(sx * 0.3, 0.27, -0.02);
        head.add(ear);
        const eye = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat(DARK));
        eye.position.set(sx * 0.13, 0.04, 0.34);
        head.add(eye);
      }
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.12, 12, 10), cream);
      snout.position.set(0, -0.08, 0.31);
      snout.scale.set(1.1, 0.8, 0.7);
      head.add(snout);
      const nose = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 6), mat(DARK));
      nose.position.set(0, -0.04, 0.39);
      head.add(nose);
      const beret = buildOutfit('beret_navy');
      if (beret) head.add(beret);
      doll.scale.setScalar(0.42);
      g.add(doll);
      break;
    }
    case 'mer_crate': {
      // 🍎 蔬果木箱：作者要求水果逼真（蘋果有蒂頭葉子、葡萄、香蕉、柳丁、西洋梨）；標籤是小熊臉（不寫字）
      const wood = mat(0xc89a62);
      const woodD = mat(0x9a6e40);
      // 木箱：四面板條＋底
      box(0.62, 0.03, 0.42, woodD, 0, 0.015);
      for (const [y, h] of [[0.06, 0.08], [0.17, 0.08]]) {
        box(0.62, h, 0.025, wood, 0, y + h / 2, 0.2);
        box(0.62, h, 0.025, wood, 0, y + h / 2, -0.2);
        box(0.025, h, 0.42, wood, 0.3, y + h / 2, 0);
        box(0.025, h, 0.42, wood, -0.3, y + h / 2, 0);
      }
      for (const x of [-0.3, 0.3]) for (const z of [-0.2, 0.2]) box(0.04, 0.26, 0.04, woodD, x, 0.13, z);
      // 小熊臉標籤（正面）
      const tag = cyl(0.06, 0.06, 0.012, mat(0xf3e2c0), 0, 0.14, 0.218, 16);
      tag.rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) {
        const e = cyl(0.022, 0.022, 0.012, mat(0xf3e2c0), sx * 0.045, 0.19, 0.218, 10);
        e.rotation.x = Math.PI / 2;
        ball(0.008, mat(DARK), sx * 0.02, 0.15, 0.226, 1, 1, 0.4);
      }
      ball(0.012, mat(DARK), 0, 0.128, 0.226, 1.2, 0.8, 0.4);
      // 🍎 蘋果：有蒂頭和一片葉子
      const apple = (x, z, c) => {
        ball(0.06, mat(c), x, 0.3, z, 1.05, 0.92, 1.05);
        cyl(0.005, 0.006, 0.035, mat(0x5a3a1a), x, 0.36, z, 5);
        const leaf = ball(0.022, mat(0x4f9a3a), x + 0.02, 0.365, z, 1.4, 0.25, 0.7);
        leaf.rotation.z = -0.5;
      };
      apple(-0.2, 0.08, 0xd8342c);
      apple(-0.08, 0.1, 0xe8442c);
      apple(-0.2, -0.06, 0xc82c28);
      // 🍇 葡萄：一串小圓粒＋梗
      for (const [dx, dy, dz] of [[0, 0, 0], [0.03, 0, 0.02], [-0.03, 0, 0.02], [0.015, -0.03, 0.01], [-0.015, -0.03, 0.01], [0, -0.055, 0.005], [0.03, 0.025, -0.01], [-0.03, 0.025, -0.01], [0, 0.03, 0.02]])
        ball(0.022, mat(0x6a3a8a), 0.04 + dx, 0.32 + dy, -0.08 + dz);
      cyl(0.004, 0.004, 0.04, mat(0x5a7a3a), 0.04, 0.37, -0.08, 4);
      // 🍌 香蕉：三根彎彎的，用小段圓柱接成弧
      for (let b = 0; b < 3; b++) {
        const curve = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0.1, 0.27, 0.04 + b * 0.035), new THREE.Vector3(0.18, 0.33, 0.06 + b * 0.035), new THREE.Vector3(0.27, 0.3, 0.08 + b * 0.035));
        add(new THREE.TubeGeometry(curve, 8, 0.02, 6, false), mat(0xf2d24a), 0, 0, 0);
        ball(0.008, mat(0x4a3a1a), 0.27, 0.3, 0.08 + b * 0.035);
      }
      // 🍊 柳丁
      for (const [x, z] of [[0.16, -0.1], [0.24, -0.04]]) {
        ball(0.055, mat(0xf08a24), x, 0.3, z);
        ball(0.008, mat(0x5a7a3a), x, 0.355, z);
      }
      // 🍐 西洋梨：下面胖上面細
      for (const [x, z] of [[-0.06, -0.12], [0.06, 0.02]]) {
        ball(0.05, mat(0xbfd25a), x, 0.29, z);
        ball(0.033, mat(0xbfd25a), x, 0.34, z);
        cyl(0.004, 0.005, 0.03, mat(0x5a3a1a), x, 0.385, z, 5);
      }
      break;
    }
    case 'mer_scale': {
      // ⚖️ 古早秤：木頭架子上掛一支秤桿，一邊吊秤盤（上面放水果）、一邊掛秤錘
      const wood = mat(0x8a5a34);
      box(0.4, 0.04, 0.24, wood, 0, 0.02);
      cyl(0.022, 0.026, 0.9, wood, -0.12, 0.47);
      box(0.32, 0.03, 0.04, wood, 0.02, 0.9);
      cyl(0.004, 0.004, 0.08, mat(0x3a3a3a), 0.06, 0.85, 0, 4);
      const beam = cyl(0.01, 0.012, 0.5, mat(0x6a4426), 0.06, 0.8, 0, 6);
      beam.rotation.z = Math.PI / 2 - 0.06;
      // 秤盤：三條繩子吊一個淺盤
      const panX = -0.12;
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const r = cyl(0.003, 0.003, 0.3, mat(0xcfc0a0), panX + Math.cos(a) * 0.05, 0.66, Math.sin(a) * 0.05, 4);
        r.rotation.z = Math.cos(a) * 0.15;
        r.rotation.x = -Math.sin(a) * 0.15;
      }
      const pan = cyl(0.12, 0.09, 0.03, mat(0xb8a070), panX, 0.5, 0, 16);
      pan.position.x = panX - 0.06;
      ball(0.04, mat(0xd8342c), panX - 0.09, 0.545, 0.02);
      cyl(0.004, 0.005, 0.025, mat(0x5a3a1a), panX - 0.09, 0.585, 0.02, 5);
      ball(0.035, mat(0xf08a24), panX - 0.02, 0.54, -0.03);
      ball(0.03, mat(0xbfd25a), panX - 0.05, 0.545, 0.05);
      // 秤錘
      cyl(0.003, 0.003, 0.12, mat(0x3a3a3a), 0.26, 0.74, 0, 4);
      cyl(0.035, 0.045, 0.06, mat(0x4a4a4a), 0.26, 0.66, 0, 10);
      break;
    }
    case 'mer_parasol': {
      // ⛱️ 條紋遮陽傘：紅白相間 8 片傘面、木頭傘柄、圓底座
      const pole = mat(0xb08a5a);
      cyl(0.14, 0.17, 0.06, mat(0x6a6a66), 0, 0.03, 0, 16);
      cyl(0.018, 0.022, 1.5, pole, 0, 0.78);
      for (let k = 0; k < 8; k++) {
        const seg = new THREE.ConeGeometry(0.62, 0.26, 3, 1, true, (k / 8) * Math.PI * 2, Math.PI / 4);
        const m = add(seg, mat(k % 2 ? 0xffffff : 0xd8342c, { side: THREE.DoubleSide }), 0, 1.47, 0);
        m.castShadow = true;
      }
      ball(0.03, mat(0xd8342c), 0, 1.62, 0);
      for (let k = 0; k < 8; k++) {
        const a = ((k + 0.5) / 8) * Math.PI * 2;
        ball(0.018, mat(k % 2 ? 0xd8342c : 0xffffff), Math.sin(a) * 0.6, 1.33, Math.cos(a) * 0.6);
      }
      break;
    }
    case 'mer_sign': {
      // 🏅 熊老闆的金招牌：木頭立牌，中間一塊金色板子，上面一顆小熊臉
      const wood = mat(0x7a5232);
      for (const sx of [-0.28, 0.28]) cyl(0.025, 0.03, 0.9, wood, sx, 0.45);
      box(0.7, 0.42, 0.05, wood, 0, 0.78);
      box(0.62, 0.34, 0.06, mat(0xffc83a, { metalness: 0.5, roughness: 0.3, emissive: 0x6a4400, emissiveIntensity: 0.4 }), 0, 0.78, 0.01);
      const bear = mat(0xa8784a);
      ball(0.1, bear, 0, 0.78, 0.06, 1.1, 0.95, 0.4);
      for (const sx of [-1, 1]) ball(0.035, bear, sx * 0.08, 0.86, 0.05, 1, 1, 0.4);
      ball(0.04, mat(0xf0d8b8), 0, 0.75, 0.09, 1.1, 0.8, 0.4);
      ball(0.012, mat(DARK), 0, 0.765, 0.105);
      for (const sx of [-1, 1]) ball(0.01, mat(DARK), sx * 0.035, 0.8, 0.1);
      for (const [x, y] of [[-0.24, 0.9], [0.24, 0.9], [-0.24, 0.66], [0.24, 0.66]]) ball(0.018, mat(0xfff2b0, { emissive: 0xffd060, emissiveIntensity: 0.6 }), x, y, 0.05);
      break;
    }
    case 'mer_snowman': {
      // ⛄ 戴貝雷帽的小雪人：兩顆雪球、紅蘿蔔鼻子、深藍貝雷帽（跟熊老闆一樣）、紅圍巾
      const snow = mat(0xf6f8fc);
      ball(0.16, snow, 0, 0.15, 0);
      ball(0.11, snow, 0, 0.37, 0);
      cone(0.018, 0.08, mat(0xf08a24), 0, 0.37, 0.14).rotation.x = Math.PI / 2;
      for (const sx of [-1, 1]) ball(0.012, mat(DARK), sx * 0.035, 0.4, 0.1);
      const sc = torus(0.1, 0.025, mat(0xc8463c), 0, 0.28, 0);
      sc.rotation.x = Math.PI / 2;
      ball(0.11, mat(0x2a3a6a), 0.01, 0.47, 0, 1.15, 0.35, 1.15);
      ball(0.015, mat(0x2a3a6a), 0.01, 0.51, 0);
      for (const y of [0.12, 0.2]) ball(0.012, mat(DARK), 0, y, 0.155);
      break;
    }
    case 'bug_frame': {
      // 昆蟲標本框：木框裡一隻蝴蝶、一隻甲蟲
      box(0.3, 0.24, 0.03, mat(0x7a5236), 0, 0.14);
      box(0.25, 0.19, 0.032, mat(0xf3ead8), 0, 0.14);
      for (const s2 of [-1, 1]) ball(0.035, mat(0xc8f0d8), -0.06 + s2 * 0.03, 0.16, 0.02, 1, 1.3, 0.3);
      cyl(0.006, 0.006, 0.06, mat(0x3a2a1a), -0.06, 0.16, 0.02, 4);
      ball(0.03, mat(0x3f9a6a), 0.06, 0.13, 0.02, 0.8, 1.2, 0.5);
      box(0.12, 0.012, 0.012, mat(0x7a5236), 0, 0.03, -0.05).rotation.x = 0.4;
      break;
    }
    case 'pressed_flower': {
      // 押花畫：漂流木框＋壓平的野花
      box(0.28, 0.34, 0.03, mat(0xb8a088), 0, 0.18);
      box(0.22, 0.28, 0.032, mat(0xfaf3e6), 0, 0.18);
      for (const [x, y, c] of [[-0.05, 0.24, 0xf3a6c0], [0.05, 0.2, 0xffd84a], [-0.02, 0.13, 0x8a5ac9], [0.06, 0.1, 0xffffff]]) {
        ball(0.022, mat(c), x, y, 0.02, 1, 1, 0.2);
        box(0.004, 0.08, 0.004, mat(0x4f8a4a), x, y - 0.05, 0.019);
      }
      box(0.12, 0.012, 0.012, mat(0xb8a088), 0, 0.03, -0.05).rotation.x = 0.4;
      break;
    }
    case 'crystal_sun': {
      // 水晶窗飾：立架上吊著白石英和湖玻璃，會反光
      const wood = mat(0x7a5236);
      cyl(0.025, 0.03, 1.3, wood, 0, 0.65);
      cyl(0.14, 0.16, 0.04, wood, 0, 0.02);
      const ring = torus(0.18, 0.012, mat(0xd8c890), 0, 1.1, 0);
      ring.rotation.y = 0;
      for (const [x, y, c] of [[0, 0.98, 0xf3f3f3], [-0.1, 1.02, 0x8ad0c8], [0.1, 1.02, 0x8ad0c8]]) {
        cyl(0.003, 0.003, 0.08, mat(0xcfc8b8), x, y + 0.06, 0, 3);
        add(new THREE.OctahedronGeometry(0.04, 0), mat(c, { emissive: c, emissiveIntensity: 0.25, roughness: 0.1 }), x, y, 0).scale.y = 1.5;
      }
      break;
    }
    case 'pearl_lamp': {
      // 珍珠貝殼燈：打開的大貝殼裡放一顆發光的珍珠
      dome(0.14, mat(0xf6f0e8), 0, 0.02, 0, 0.4);
      const lid = dome(0.14, mat(0xf3d8c8), 0, 0.06, -0.08, 0.4);
      lid.rotation.x = -1.1;
      ball(0.045, glow(0xfff6e8), 0, 0.07, 0.02);
      break;
    }
    case 'meteor_lamp': {
      // 流星吊燈：立架上吊著流星碎片，旁邊繞著螢光水晶
      cyl(0.025, 0.03, 1.4, mat(0x3a3a4a), 0, 0.7);
      cyl(0.16, 0.18, 0.04, mat(0x3a3a4a), 0, 0.02);
      const arm = cyl(0.018, 0.018, 0.34, mat(0x3a3a4a), 0.15, 1.38);
      arm.rotation.z = Math.PI / 2;
      cyl(0.004, 0.004, 0.2, mat(0xcfc8b8), 0.3, 1.28, 0, 3);
      add(new THREE.DodecahedronGeometry(0.08, 0), glow(0xbfe0ff), 0.3, 1.13, 0);
      const tail = cone(0.05, 0.22, glass(0xbfe0ff, 0.4), 0.38, 1.2, 0);
      tail.rotation.z = 2.2;
      add(new THREE.OctahedronGeometry(0.035, 0), glow(0x9ff0e0), 0.2, 1.05, 0.06);
      break;
    }
    case 'shellframe': {
      box(0.26, 0.32, 0.03, mat(0xe8dcc8), 0, 0.17);
      box(0.18, 0.24, 0.032, mat(0x8ac0d8), 0, 0.17);
      const sc = [0xf3b0c0, 0xf3d8c8, 0xffffff, 0xe8c8a8];
      for (let k = 0; k < 10; k++) {
        const top = k < 5;
        const x = -0.1 + (k % 5) * 0.05;
        ball(0.018, mat(sc[k % 4]), x, top ? 0.31 : 0.03, 0.02, 1, 0.8, 0.5);
      }
      ball(0.03, mat(0xffd84a), 0.06, 0.2, 0.02, 1, 1, 0.4);
      cyl(0.006, 0.006, 0.08, mat(0x4f8a4a), 0.06, 0.15, 0.02, 4);
      break;
    }
    case 'hatrack': {
      // 衣帽架：木頭直立桿＋三根掛鉤，掛著主人收集到的造型（帽子、背包、圍巾）
      const wood = mat(0x7a5236);
      cyl(0.2, 0.24, 0.05, wood, 0, 0.025);
      cyl(0.025, 0.03, 1.15, wood, 0, 0.6);
      ball(0.045, wood, 0, 1.2);
      for (const [a, y] of [[0, 1.05], [2.1, 0.85], [-2.1, 0.68]]) {
        const hook = cyl(0.012, 0.012, 0.16, wood, Math.sin(a) * 0.07, y, Math.cos(a) * 0.07, 6);
        hook.rotation.set(Math.cos(a) * 1.1, 0, -Math.sin(a) * 1.1);
      }
      const rack = Array.isArray(opts.rack) ? opts.rack : [];
      const spots = { head: [0, 1.08, 0.12, 0.42], back: [0.16, 0.42, -0.08, 0.5], neck: [-0.13, 0.42, 0.06, 0.55] };
      for (const id of rack) {
        const o = buildOutfit(id);
        const slot = OUTFIT_BY_ID[id]?.slot;
        if (!o || !spots[slot]) continue;
        const [x, y, z, sc] = spots[slot];
        o.scale.setScalar(sc);
        // 模型原本是戴在身上的座標：往回移到掛鉤上
        if (slot === 'head') o.position.set(x, y - 0.12 * sc, z);
        else if (slot === 'back') o.position.set(x, y - 0.42 * sc, z + 0.38 * sc);
        else o.position.set(x, y - 0.6 * sc, z - 0.02 * sc);
        g.add(o);
      }
      break;
    }
    case 'rug':
      box(0.76, 0.02, 0.76, mat(0xb5553f), 0, 0.01);
      box(0.6, 0.022, 0.6, mat(0xe8c48a), 0, 0.012);
      box(0.4, 0.024, 0.4, mat(0x7a9a6a), 0, 0.013);
      break;
    case 'cushion':
      cyl(0.27, 0.29, 0.12, mat(0xe39a4f), 0, 0.06, 0, 12);
      ball(0.06, mat(0xc77a35), 0, 0.12, 0, 1, 0.4, 1);
      break;
    case 'table': {
      const wood = mat(0x8a5a36);
      box(0.6, 0.05, 0.46, wood, 0, 0.3);
      for (const [x, z] of [[-0.25, -0.18], [0.25, -0.18], [-0.25, 0.18], [0.25, 0.18]]) box(0.05, 0.28, 0.05, wood, x, 0.14, z);
      cyl(0.05, 0.04, 0.08, mat(0xf2e6cc), 0.21, 0.365, 0.14); // 馬克杯（放角落，中間留給檯燈、盆栽）
      break;
    }
    case 'jar':
      cyl(0.12, 0.12, 0.28, glass(0xcfe8ff), 0, 0.14);
      cyl(0.13, 0.13, 0.04, mat(0x8a5a36), 0, 0.3);
      for (let i = 0; i < 6; i++) ball(0.025, glow(0xd4ff8a), Math.cos(i * 2.1) * 0.06, 0.06 + i * 0.035, Math.sin(i * 2.1) * 0.06);
      break;
    case 'bookshelf': {
      const wood = mat(0x7a5236);
      box(0.66, 0.9, 0.04, wood, 0, 0.45, -0.17);
      box(0.04, 0.9, 0.36, wood, -0.31, 0.45);
      box(0.04, 0.9, 0.36, wood, 0.31, 0.45);
      for (const y of [0.02, 0.32, 0.62, 0.9]) box(0.62, 0.03, 0.36, wood, 0, y);
      const colors = [0xd85a5a, 0x5a8ad8, 0xe8c45a, 0x6ab07a, 0xb07ad8, 0xe08a4a];
      for (let shelf = 0; shelf < 2; shelf++) {
        for (let i = 0; i < 7; i++) {
          const h = 0.18 + ((i * 7 + shelf * 3) % 5) * 0.015;
          box(0.06, h, 0.24, mat(colors[(i + shelf * 2) % colors.length]), -0.24 + i * 0.075, 0.035 + shelf * 0.3 + h / 2, 0);
        }
      }
      break;
    }
    case 'stove':
      cyl(0.2, 0.22, 0.42, mat(0x3a3a40), 0, 0.25);
      box(0.18, 0.14, 0.02, glow(0xff9a3c), 0, 0.26, 0.2);
      cyl(0.05, 0.05, 0.4, mat(0x3a3a40), 0.08, 0.66, -0.06);
      for (const [x, z] of [[-0.12, -0.12], [0.12, -0.12], [-0.12, 0.12], [0.12, 0.12]]) box(0.04, 0.06, 0.04, mat(0x2a2a30), x, 0.03, z);
      break;
    case 'showcase': {
      // 三層開放式展示櫃（東西擺在架子上，由 homeRoom 排位置）
      const w = mat(0xb08a5e);
      const d = mat(0x8a6644);
      box(0.76, 0.06, 0.4, d, 0, 0.03, 0);
      for (const y of [0.52, 0.97]) box(0.72, 0.035, 0.38, w, 0, y, 0);
      box(0.76, 0.05, 0.42, d, 0, 1.43, 0);
      for (const sx of [-1, 1]) box(0.04, 1.45, 0.4, d, sx * 0.37, 0.725, 0);
      box(0.76, 1.45, 0.03, w, 0, 0.725, -0.19);
      break;
    }
    case 'fridge':
      box(0.46, 0.66, 0.42, mat(0xf2f0e8), 0, 0.33);
      box(0.44, 0.012, 0.01, mat(0xc8c4b8), 0, 0.42, 0.215);
      box(0.03, 0.12, 0.03, mat(0x9a968a), 0.17, 0.52, 0.225);
      box(0.03, 0.08, 0.03, mat(0x9a968a), 0.17, 0.3, 0.225);
      ball(0.035, mat(0xe85a5a), -0.1, 0.55, 0.22); // 冰箱貼
      break;
    case 'bed': {
      // 長一點的床（往後多佔半格），躺得下一整隻動物
      const z0 = -0.3;
      box(0.78, 0.12, 1.4, mat(0x8a6a4a), 0, 0.06, z0);
      box(0.74, 0.08, 1.34, mat(0xf2ead8), 0, 0.16, z0);
      box(0.74, 0.05, 0.8, mat(0x6a8ac8), 0, 0.21, 0.04);
      ball(0.14, mat(0xffffff), 0, 0.25, -0.82, 1.9, 0.6, 1.1);
      box(0.8, 0.5, 0.08, mat(0x7a5236), 0, 0.25, -1.0); // 床頭板
      break;
    }
    case 'postcard': {
      // 木框軟木板，上面釘滿營火明信片
      const wood = mat(0x7a5236);
      box(0.7, 0.62, 0.05, mat(0xc9a06a), 0, 0.55, -0.2);
      for (const [x, y, w, h] of [[0, 0.88, 0.74, 0.04], [0, 0.22, 0.74, 0.04], [-0.37, 0.55, 0.04, 0.7], [0.37, 0.55, 0.04, 0.7]]) box(w, h, 0.07, wood, x, y, -0.2);
      const cards = [0xffe9c8, 0xffd0d8, 0xd8ecff, 0xfff3a8, 0xd8f5d0, 0xffe0b8];
      cards.forEach((c, i) => {
        const card = box(0.17, 0.12, 0.012, mat(c), -0.2 + (i % 3) * 0.2, 0.68 - Math.floor(i / 3) * 0.24, -0.17);
        card.rotation.z = ((i * 37) % 9 - 4) * 0.04;
        box(0.06, 0.03, 0.014, glow(i % 2 ? 0xff9a3c : 0xffc86b), card.position.x, card.position.y - 0.02, -0.165); // 小小的營火圖
        ball(0.012, mat(0xd84a4a), card.position.x, card.position.y + 0.05, -0.16); // 圖釘
      });
      box(0.05, 0.3, 0.05, wood, -0.3, 0.15, -0.2);
      box(0.05, 0.3, 0.05, wood, 0.3, 0.15, -0.2);
      break;
    }
    case 'foxlamp': {
      // 小狐狸提著一盞燈籠
      const fur = mat(0xe07a3a);
      const white = mat(0xfff3e3);
      ball(0.13, fur, 0, 0.14, 0, 1, 1.05, 0.9); // 身體
      ball(0.11, fur, 0, 0.34, 0.03); // 頭
      ball(0.05, white, 0, 0.31, 0.12, 1.2, 0.7, 0.8); // 嘴
      ball(0.015, mat(0x2a1a14), 0, 0.33, 0.165);
      for (const s of [-1, 1]) {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.1, 4), fur);
        ear.position.set(s * 0.06, 0.46, 0.02);
        g.add(ear);
        ball(0.014, mat(0x2a1a14), s * 0.04, 0.37, 0.1);
      }
      ball(0.08, fur, 0.13, 0.1, -0.12, 0.7, 0.7, 1.6); // 尾巴
      ball(0.04, white, 0.16, 0.12, -0.24);
      cyl(0.008, 0.008, 0.2, mat(0x5a3c26), 0.15, 0.28, 0.08, 4); // 提把
      cyl(0.06, 0.06, 0.11, glow(0xffc46b), 0.15, 0.14, 0.08, 10); // 燈籠
      const l = new THREE.PointLight(0xffb45a, 1.4, 2.4, 1.6);
      l.position.set(0.15, 0.18, 0.1);
      g.add(l);
      break;
    }
    case 'telescope': {
      const brass = mat(0xd8a84a, { metalness: 0.4, roughness: 0.4 });
      for (const a of [0, 2.1, 4.2]) {
        const leg = cyl(0.015, 0.015, 0.62, mat(0x6a4a30), Math.sin(a) * 0.12, 0.29, Math.cos(a) * 0.12, 5);
        leg.rotation.set(Math.cos(a) * 0.35, 0, -Math.sin(a) * 0.35);
      }
      const tube = cyl(0.045, 0.06, 0.55, mat(0x2c3a6b), 0, 0.68, 0, 12);
      tube.rotation.x = -0.9;
      const lens = cyl(0.065, 0.065, 0.05, brass, 0, 0.88, -0.2, 12);
      lens.rotation.x = -0.9;
      ball(0.03, brass, 0, 0.6, 0.0);
      // 鏡頭前一小撮星光
      for (let i = 0; i < 5; i++) ball(0.012, glow(0xfff2b0), Math.sin(i * 1.9) * 0.12, 1.02 + (i % 3) * 0.05, -0.32 - (i % 2) * 0.05);
      break;
    }
    // ======== 地墊 ========
    case 'roundrug': {
      cyl(0.37, 0.37, 0.02, mat(0xf4b8c8), 0, 0.01, 0, 24);
      cyl(0.3, 0.3, 0.021, mat(0xfbe3ea), 0, 0.011, 0, 24);
      const dot = mat(0xf4b8c8);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        cyl(0.04, 0.04, 0.022, dot, Math.cos(a) * 0.19, 0.012, Math.sin(a) * 0.19, 10);
      }
      cyl(0.06, 0.06, 0.022, dot, 0, 0.012, 0, 12);
      break;
    }
    case 'grassmat': {
      box(0.74, 0.03, 0.74, mat(0x86c06e), 0, 0.015);
      const cols = [0xffffff, 0xffe066, 0xffa8c8, 0xc8b0ff];
      for (let k = 0; k < 9; k++) {
        const x = ((k * 37) % 7) / 7 - 0.43;
        const z = ((k * 53) % 9) / 9 - 0.42;
        ball(0.028, mat(cols[k % 4]), x * 0.82, 0.04, z * 0.82, 1, 0.5, 1);
        ball(0.012, mat(0xffd23a), x * 0.82, 0.05, z * 0.82);
      }
      for (let k = 0; k < 10; k++) cone(0.012, 0.06, mat(0x5a9a4a), ((k * 29) % 11) / 11 * 0.64 - 0.32, 0.06, ((k * 17) % 13) / 13 * 0.64 - 0.32, 4);
      break;
    }
    case 'heartrug':
      flat(heart(0.3), 0.02, mat(0xf58aa8), 0, 0, 0.02);
      flat(heart(0.21), 0.022, mat(0xffd0dc), 0, 0, 0.012);
      break;
    case 'pawrug': {
      cyl(0.36, 0.36, 0.02, mat(0xf3e2c8), 0, 0.01, 0, 22);
      const pad = mat(0xe0a090);
      for (const [px, pz, rot] of [[-0.12, 0.09, 0.3], [0.13, -0.1, -0.4]]) {
        cyl(0.065, 0.075, 0.022, pad, px, 0.012, pz, 10);
        for (let k = 0; k < 4; k++) {
          const a = rot - 0.85 + k * 0.57;
          cyl(0.028, 0.028, 0.022, pad, px + Math.sin(a) * 0.105, 0.012, pz - Math.cos(a) * 0.105, 8);
        }
      }
      break;
    }
    // ======== 坐臥 ========
    case 'pouf': {
      const d = torus(0.19, 0.1, mat(0xf2c48a), 0, 0.1, 0, Math.PI * 2, 18);
      d.rotation.x = Math.PI / 2;
      const ice = torus(0.19, 0.085, mat(0xf79ab8), 0, 0.135, 0, Math.PI * 2, 18);
      ice.rotation.x = Math.PI / 2;
      ice.scale.z = 0.7;
      const cols = [0xffffff, 0x8ad0ff, 0xffe066, 0x9ae08a];
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const s = box(0.04, 0.012, 0.012, mat(cols[k % 4]), Math.cos(a) * 0.19, 0.2, Math.sin(a) * 0.19);
        s.rotation.y = a * 3;
      }
      break;
    }
    case 'stool': {
      cyl(0.08, 0.1, 0.22, mat(0xfff0dc), 0, 0.11);
      cyl(0.215, 0.215, 0.02, mat(0xffe6c8), 0, 0.21, 0, 14);
      dome(0.22, mat(0xe0574a), 0, 0.2, 0, 0.55);
      for (const [x, z] of [[0, 0], [0.12, 0.06], [-0.1, 0.09], [-0.04, -0.13], [0.1, -0.1]]) ball(0.03, mat(0xffffff), x, 0.3 - Math.hypot(x, z) * 0.35, z, 1, 0.4, 1);
      break;
    }
    case 'beanbag': {
      const c = mat(0x9ad0c2);
      ball(0.32, c, 0, 0.19, 0.02, 1, 0.6, 1);
      ball(0.24, c, 0, 0.34, -0.14, 1, 0.75, 0.6);
      ball(0.05, mat(0x7ab8a8), 0, 0.3, 0.1, 1.6, 0.3, 1);
      break;
    }
    case 'catbed': {
      cyl(0.3, 0.27, 0.15, mat(0xc89a5a), 0, 0.075, 0, 14);
      torus(0.29, 0.04, mat(0xb08048), 0, 0.15, 0, Math.PI * 2, 18).rotation.x = Math.PI / 2;
      cyl(0.25, 0.25, 0.04, mat(0xf8d6e2), 0, 0.15, 0, 14);
      const fur = mat(0xf2a860);
      ball(0.15, fur, -0.03, 0.22, -0.02, 1.3, 0.6, 1);
      ball(0.1, fur, 0.13, 0.24, 0.07);
      for (const s of [-1, 1]) cone(0.035, 0.07, fur, 0.13 + s * 0.055, 0.34, 0.06, 4);
      for (const s of [-1, 1]) box(0.03, 0.008, 0.01, mat(DARK), 0.13 + s * 0.035, 0.25, 0.166);
      ball(0.012, mat(0xff8a9a), 0.13, 0.225, 0.17);
      const tail = torus(0.11, 0.03, fur, -0.06, 0.2, 0.08, Math.PI * 1.2, 10);
      tail.rotation.x = Math.PI / 2;
      for (const k of [0, 1, 2]) box(0.05, 0.012, 0.02, mat(0xd8884a), -0.1 + k * 0.06, 0.31, -0.02);
      break;
    }
    case 'rocking': {
      const wood = mat(0xc08a5a);
      for (const s of [-1, 1]) {
        const rk = torus(0.7, 0.022, wood, s * 0.2, 0.72, 0, 0.9, 8);
        rk.rotation.set(0, Math.PI / 2, -Math.PI / 2 - 0.45);
        for (const z of [-0.15, 0.15]) box(0.04, 0.26, 0.04, wood, s * 0.2, 0.17, z);
        box(0.04, 0.04, 0.38, wood, s * 0.22, 0.45, 0.02);
        box(0.04, 0.16, 0.04, wood, s * 0.22, 0.37, 0.18);
      }
      box(0.44, 0.04, 0.4, wood, 0, 0.3, 0);
      const back = box(0.44, 0.48, 0.04, wood, 0, 0.56, -0.2);
      back.rotation.x = -0.15;
      box(0.38, 0.05, 0.34, mat(0xf4a6b6), 0, 0.345, 0.01);
      const pil = box(0.34, 0.24, 0.06, mat(0xfbe0e6), 0, 0.54, -0.16);
      pil.rotation.x = -0.15;
      break;
    }
    case 'sofa': {
      const c = mat(0xf0a6ae);
      const c2 = mat(0xfbd3d6);
      // 11/07：佔兩格（往右多一格），兩個坐墊各在一格中間，兩個人坐才不會疊在一起
      const cx = 0.4; // 整張沙發的中心在兩格中間
      box(1.52, 0.2, 0.42, c, cx, 0.14);
      for (const x of [0, 0.8]) box(0.66, 0.08, 0.34, c2, x, 0.28, 0.03);
      for (const s of [-1, 1]) {
        box(0.1, 0.32, 0.44, c, cx + s * 0.73, 0.24, 0);
        cyl(0.03, 0.025, 0.05, mat(0x8a5a36), cx + s * 0.7, 0.025, 0.17);
        cyl(0.03, 0.025, 0.05, mat(0x8a5a36), cx + s * 0.7, 0.025, -0.17);
      }
      const back = box(1.52, 0.36, 0.12, c, cx, 0.4, -0.16);
      back.rotation.x = -0.08;
      for (const x of [0.12, 0.92]) {
        const p = ball(0.09, mat(0xfff3c8), x, 0.4, -0.06, 1, 1, 0.45);
        p.rotation.z = 0.3;
      }
      flat(heart(0.035), 0.01, mat(0xf58aa8), 0.12, 0.4, -0.02).rotation.set(0, 0, 0.3);
      break;
    }
    // ======== 桌櫃 ========
    case 'crate': {
      const w = mat(0xc89668);
      const d = mat(0x9a6a40);
      box(0.5, 0.36, 0.5, w, 0, 0.18);
      for (const y of [0.03, 0.33]) for (const [x, z, a, b] of [[0, 0.252, 0.5, 0.01], [0, -0.252, 0.5, 0.01], [0.252, 0, 0.01, 0.5], [-0.252, 0, 0.01, 0.5]]) box(a, 0.05, b, d, x, y, z);
      box(0.36, 0.01, 0.01, d, 0, 0.18, 0.256).rotation.z = 0.7;
      box(0.36, 0.01, 0.01, d, 0, 0.18, -0.256).rotation.z = -0.7;
      break;
    }
    case 'stump': {
      cyl(0.25, 0.29, 0.32, mat(0x8a5a36), 0, 0.16, 0, 12);
      cyl(0.245, 0.245, 0.012, mat(0xf0d4a4), 0, 0.324, 0, 14);
      torus(0.15, 0.006, mat(0xc89a6a), 0, 0.331, 0, Math.PI * 2, 18).rotation.x = Math.PI / 2;
      torus(0.07, 0.006, mat(0xc89a6a), 0, 0.331, 0, Math.PI * 2, 14).rotation.x = Math.PI / 2;
      cyl(0.015, 0.018, 0.06, mat(0xfff0dc), 0.25, 0.08, 0.12, 6);
      dome(0.04, mat(0xe0574a), 0.25, 0.11, 0.12, 0.6);
      ball(0.06, mat(0x6aa85a), -0.22, 0.03, 0.16, 1, 0.5, 1);
      break;
    }
    case 'roundtable': {
      cyl(0.3, 0.3, 0.04, mat(0x9fd6c4), 0, 0.38, 0, 20);
      cyl(0.31, 0.31, 0.015, mat(0xffffff), 0, 0.36, 0, 20);
      cyl(0.035, 0.035, 0.36, mat(0xfff6e8), 0, 0.18);
      cyl(0.15, 0.17, 0.03, mat(0x9fd6c4), 0, 0.015, 0, 14);
      break;
    }
    case 'drawer': {
      const body = mat(0xf7c6d2);
      box(0.56, 0.5, 0.38, body, 0, 0.29);
      box(0.6, 0.03, 0.42, mat(0xffffff), 0, 0.525);
      for (const y of [0.18, 0.38]) {
        box(0.48, 0.16, 0.01, mat(0xfbe0e8), 0, y, 0.195);
        ball(0.025, mat(0xf2c14e), 0, y, 0.21);
      }
      for (const [x, z] of [[-0.24, -0.15], [0.24, -0.15], [-0.24, 0.15], [0.24, 0.15]]) cyl(0.025, 0.02, 0.04, mat(0xffffff), x, 0.02, z);
      break;
    }
    case 'desk': {
      const w = mat(0xe0bc8e);
      box(0.68, 0.04, 0.44, w, 0, 0.54);
      for (const [x, z] of [[-0.3, -0.18], [0.3, -0.18], [-0.3, 0.18], [0.3, 0.18]]) box(0.04, 0.52, 0.04, w, x, 0.26, z);
      box(0.26, 0.12, 0.4, mat(0xf4e2c4), 0.17, 0.46, 0);
      ball(0.02, mat(0x9a6a40), 0.17, 0.46, 0.205);
      box(0.6, 0.03, 0.03, w, 0, 0.12, -0.18);
      // 桌上一本筆記本＋鉛筆
      box(0.16, 0.012, 0.12, mat(0x8ab8e8), -0.2, 0.566, 0.08).rotation.y = 0.2;
      const pen = cyl(0.008, 0.008, 0.14, mat(0xffd23a), -0.05, 0.57, 0.12, 6);
      pen.rotation.set(0, 0, Math.PI / 2);
      break;
    }
    // ======== 燈光 ========
    case 'candles': {
      cyl(0.16, 0.16, 0.015, mat(0xd8a84a, { metalness: 0.3, roughness: 0.5 }), 0, 0.0075, 0, 14);
      for (const [x, z, h] of [[-0.07, 0.03, 0.16], [0.06, 0.05, 0.11], [0, -0.07, 0.2]]) {
        cyl(0.035, 0.035, h, mat(0xfff0dc), x, 0.015 + h / 2, z);
        ball(0.02, glow(0xffc86b), x, 0.03 + h, z, 1, 1.6, 1);
      }
      break;
    }
    case 'oillamp': {
      const brass = mat(0xc89a4a, { metalness: 0.4, roughness: 0.45 });
      cyl(0.09, 0.11, 0.08, brass, 0, 0.04);
      ball(0.035, glow(0xffc46b), 0, 0.14, 0, 1, 1.5, 1);
      cyl(0.065, 0.075, 0.16, glass(0xfff0c8, 0.3), 0, 0.16);
      cyl(0.05, 0.065, 0.03, brass, 0, 0.255);
      const h = torus(0.06, 0.008, brass, 0, 0.27, 0, Math.PI, 10);
      h.rotation.z = 0;
      break;
    }
    case 'lamp':
      cyl(0.12, 0.14, 0.04, mat(0x5a4636));
      cyl(0.015, 0.015, 0.5, mat(0x5a4636), 0, 0.27);
      cyl(0.09, 0.17, 0.18, glow(0xffd28a), 0, 0.58);
      break;
    case 'mushlamp': {
      cyl(0.045, 0.065, 0.16, mat(0xfff3e0), 0, 0.08);
      dome(0.15, glow(0xffa8c8), 0, 0.15, 0, 0.7);
      for (const [x, z] of [[0, 0], [0.08, 0.05], [-0.07, 0.06], [0, -0.09]]) ball(0.02, glow(0xffffff), x, 0.255 - Math.hypot(x, z) * 0.5, z, 1, 0.5, 1);
      face(0, 0.07, 0.0, 0.055, { blush: true });
      break;
    }
    case 'starlamp': {
      cyl(0.1, 0.12, 0.04, mat(0x8a5a36), 0, 0.02);
      cyl(0.012, 0.012, 0.12, mat(0xd8a84a), 0, 0.1);
      stand(star(0.15), 0.06, glow(0xffe070), 0, 0.3, 0);
      face(0, 0.29, 0.03, 0.07, { flatFace: true });
      break;
    }
    case 'moonlamp': {
      cyl(0.1, 0.12, 0.04, mat(0xf0e6d6), 0, 0.02);
      cyl(0.012, 0.012, 0.1, mat(0xd8a84a), 0, 0.09);
      const moon = new THREE.Shape();
      moon.absarc(0, 0, 0.15, Math.PI * 0.35, Math.PI * 1.65, false);
      moon.absarc(0.07, 0, 0.11, Math.PI * 1.45, Math.PI * 0.55, true);
      stand(moon, 0.06, glow(0xfff0a0), 0, 0.3, 0);
      ball(0.02, glow(0xfff6c8), 0.12, 0.42, 0);
      ball(0.014, glow(0xfff6c8), 0.16, 0.34, 0);
      break;
    }
    // ======== 植物 ========
    case 'succulent': {
      const top = pot(0.1, 0.1, 0xa8d0e8);
      const leaf = mat(0x8fc49a);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        const l = ball(0.045, leaf, Math.cos(a) * 0.055, top + 0.03, Math.sin(a) * 0.055, 1, 0.6, 1.8);
        l.rotation.y = -a + Math.PI / 2;
      }
      ball(0.04, mat(0xa8d8a8), 0, top + 0.05);
      ball(0.015, mat(0xffa8c8), 0, top + 0.09);
      break;
    }
    case 'cactus': {
      const top = pot(0.12, 0.15);
      const gr = mat(0x6ab06a);
      cyl(0.08, 0.085, 0.24, gr, 0, top + 0.12);
      ball(0.08, gr, 0, top + 0.24);
      for (const s of [-1, 1]) {
        cyl(0.03, 0.03, 0.08, gr, s * 0.1, top + 0.17 + (s > 0 ? 0.03 : 0), 0);
        ball(0.03, gr, s * 0.1, top + 0.21 + (s > 0 ? 0.03 : 0), 0);
        box(0.04, 0.025, 0.025, gr, s * 0.08, top + 0.13 + (s > 0 ? 0.03 : 0), 0);
      }
      face(0, top + 0.16, 0, 0.085);
      ball(0.03, mat(0xff8ab0), 0, top + 0.33);
      break;
    }
    case 'plant': {
      cyl(0.16, 0.12, 0.26, mat(0xb8653f));
      const leaf = mat(0x4f9a5a);
      ball(0.2, leaf, 0, 0.42);
      ball(0.13, leaf, 0.1, 0.55, 0.04);
      ball(0.12, leaf, -0.09, 0.52, -0.05);
      break;
    }
    case 'tulips': {
      const top = pot(0.12, 0.14, 0xf4f0f8);
      const cols = [0xf0506a, 0xffc040, 0xf8a0c8];
      [[-0.05, 0.02, 0.26], [0.05, -0.02, 0.3], [0, 0.06, 0.22]].forEach(([x, z, h], k) => {
        const st = cyl(0.008, 0.008, h, mat(0x5a9a4a), x, top + h / 2, z, 5);
        st.rotation.z = x * 1.2;
        const hx = x + x * 0.3;
        cyl(0.045, 0.03, 0.08, mat(cols[k]), hx, top + h + 0.02, z, 6);
        for (const a of [0, 2.1, 4.2]) cone(0.022, 0.05, mat(cols[k]), hx + Math.cos(a) * 0.022, top + h + 0.075, z + Math.sin(a) * 0.022, 4);
      });
      ball(0.05, mat(0x6ab06a), 0.07, top + 0.06, 0.03, 0.5, 1.6, 0.3).rotation.z = -0.4;
      ball(0.05, mat(0x6ab06a), -0.07, top + 0.06, -0.02, 0.5, 1.6, 0.3).rotation.z = 0.4;
      break;
    }
    case 'sunflower': {
      const top = pot(0.11, 0.13);
      cyl(0.012, 0.014, 0.4, mat(0x5a9a4a), 0, top + 0.2, 0, 6);
      for (const s of [-1, 1]) ball(0.05, mat(0x6ab06a), s * 0.05, top + 0.16 + (s > 0 ? 0.06 : 0), 0, 1.4, 0.3, 0.8).rotation.z = -s * 0.5;
      const head = new THREE.Group();
      head.position.set(0, top + 0.43, 0.02);
      head.rotation.x = -0.25;
      g.add(head);
      const c = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 12), mat(0x7a4a26));
      c.rotation.x = Math.PI / 2;
      head.add(c);
      for (let k = 0; k < 12; k++) {
        const a = (k / 12) * Math.PI * 2;
        const p = new THREE.Mesh(new THREE.IcosahedronGeometry(0.035, 1), mat(0xffd23a));
        p.position.set(Math.cos(a) * 0.09, Math.sin(a) * 0.09, -0.005);
        p.scale.set(1.5, 0.7, 0.4);
        p.rotation.z = a;
        head.add(p);
      }
      for (const s of [-1, 1]) {
        const e = new THREE.Mesh(new THREE.IcosahedronGeometry(0.01, 1), mat(DARK));
        e.position.set(s * 0.022, 0.01, 0.017);
        head.add(e);
      }
      break;
    }
    case 'bonsai': {
      box(0.36, 0.08, 0.24, mat(0x5a7a9a), 0, 0.04);
      box(0.32, 0.01, 0.2, mat(0x5a3c26), 0, 0.082);
      const bark = mat(0x7a5236);
      cyl(0.025, 0.035, 0.18, bark, -0.02, 0.17, 0, 6).rotation.z = 0.35;
      cyl(0.018, 0.025, 0.14, bark, -0.02, 0.3, 0, 6).rotation.z = -0.6;
      const leaf = mat(0x3f7a4a);
      ball(0.1, leaf, 0.06, 0.37, 0, 1.3, 0.55, 1);
      ball(0.07, leaf, -0.1, 0.3, 0.02, 1.3, 0.55, 1);
      ball(0.06, leaf, 0.0, 0.44, -0.02, 1.3, 0.6, 1);
      ball(0.025, mat(0xa8a8a0), 0.1, 0.1, 0.04, 1, 0.6, 1);
      break;
    }
    case 'monstera': {
      const top = pot(0.2, 0.3, 0xece4d6);
      const leaf = mat(0x3f9a5a);
      const stem = mat(0x5a9a4a);
      for (let k = 0; k < 7; k++) {
        const a = k * 2.4;
        const h = 0.25 + (k % 3) * 0.17;
        const r = 0.12 + (k % 2) * 0.08;
        const st = cyl(0.01, 0.012, h, stem, Math.cos(a) * r * 0.5, top + h / 2, Math.sin(a) * r * 0.5, 5);
        st.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35);
        const l = ball(0.13, leaf, Math.cos(a) * r, top + h + 0.02, Math.sin(a) * r, 1, 0.12, 0.7);
        l.rotation.set(0, -a, 0.4);
      }
      break;
    }
    // ======== 玩偶 ========
    case 'chick': {
      const y = mat(0xffd84a);
      ball(0.15, y, 0, 0.14, 0, 1, 0.95, 1);
      face(0, 0.17, 0, 0.14);
      cone(0.03, 0.05, mat(0xf08a3a), 0, 0.15, 0.155, 4).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) ball(0.05, y, s * 0.14, 0.13, -0.01, 0.5, 0.8, 1).rotation.z = s * 0.4;
      cone(0.02, 0.06, y, 0, 0.31, 0, 4);
      cone(0.02, 0.05, y, 0.025, 0.3, 0, 4).rotation.z = -0.5;
      for (const s of [-1, 1]) ball(0.035, mat(0xf08a3a), s * 0.06, 0.01, 0.07, 1, 0.3, 1.4);
      break;
    }
    case 'frog': {
      const gr = mat(0x7cc46a);
      ball(0.16, gr, 0, 0.13, 0, 1.15, 0.8, 1);
      ball(0.1, mat(0xd8f0b0), 0, 0.1, 0.07, 1.1, 0.9, 0.8);
      for (const s of [-1, 1]) {
        ball(0.055, gr, s * 0.08, 0.24, 0.04);
        ball(0.035, mat(0xffffff), s * 0.08, 0.255, 0.075);
        ball(0.018, mat(DARK), s * 0.08, 0.26, 0.105);
        ball(0.025, mat(0xffa3ad), s * 0.13, 0.15, 0.115, 1, 0.6, 0.5);
        ball(0.04, gr, s * 0.15, 0.03, 0.08, 1.2, 0.5, 1.4);
      }
      const m = torus(0.035, 0.006, mat(0xd8505a), 0, 0.17, 0.142, Math.PI, 8);
      m.rotation.z = Math.PI;
      break;
    }
    case 'whale': {
      const bl = mat(0x7ab0e0);
      ball(0.18, bl, 0, 0.15, 0, 1.4, 0.8, 1);
      ball(0.14, mat(0xe8f4ff), 0.03, 0.1, 0.04, 1.3, 0.5, 0.9);
      for (const s of [-1, 1]) ball(0.06, bl, -0.3, 0.2, s * 0.06, 0.6, 0.25, 1.3).rotation.x = s * 0.5;
      for (const s of [-1, 1]) {
        ball(0.016, mat(DARK), 0.16, 0.19, s * 0.15);
        ball(0.022, mat(0xffa3ad), 0.18, 0.15, s * 0.15, 1, 0.6, 0.5);
      }
      for (const [x, y] of [[0.05, 0.32], [0.02, 0.37], [0.08, 0.38]]) ball(0.02, glow(0xbfe6ff), x, y, 0);
      break;
    }
    case 'teddy': {
      const fur = mat(0xc08a5a);
      ball(0.17, fur, 0, 0.17, 0, 1, 0.95, 0.9);
      ball(0.13, fur, 0, 0.42);
      ball(0.05, fur, -0.1, 0.53);
      ball(0.05, fur, 0.1, 0.53);
      ball(0.04, mat(0xf2d6b8), 0, 0.4, 0.11);
      break;
    }
    case 'bunny': {
      const w = mat(0xfff4f4);
      ball(0.15, w, 0, 0.14, 0, 1, 0.95, 0.95);
      ball(0.12, w, 0, 0.34, 0.01);
      face(0, 0.34, 0.01, 0.12);
      ball(0.012, mat(0xff8a9a), 0, 0.33, 0.13);
      for (const s of [-1, 1]) {
        const e = ball(0.04, w, s * 0.05, 0.53, -0.01, 1, 2.6, 0.6);
        e.rotation.z = -s * 0.15;
        const inner = ball(0.022, mat(0xffc0cc), s * 0.05, 0.53, 0.01, 1, 2.6, 0.4);
        inner.rotation.z = -s * 0.15;
        ball(0.04, w, s * 0.08, 0.03, 0.09, 1, 0.6, 1.3);
      }
      ball(0.04, w, 0, 0.12, -0.15);
      break;
    }
    case 'penguin': {
      const nv = mat(0x2c3a5a);
      ball(0.15, nv, 0, 0.17, 0, 1, 1.15, 0.95);
      ball(0.11, mat(0xffffff), 0, 0.15, 0.06, 1, 1.15, 0.8);
      face(0, 0.285, 0.0, 0.115, { eye: 0x10141f });
      cone(0.025, 0.05, mat(0xf0a03a), 0, 0.27, 0.125, 4).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) {
        ball(0.05, nv, s * 0.15, 0.15, 0, 0.35, 1, 0.8).rotation.z = s * 0.3;
        ball(0.035, mat(0xf0a03a), s * 0.06, 0.01, 0.08, 1, 0.3, 1.4);
      }
      // 圍巾：圍在脖子（身體上半段）
      const sc = torus(0.148, 0.022, mat(0xe85a5a), 0, 0.2, 0, Math.PI * 2, 16);
      sc.rotation.x = Math.PI / 2;
      box(0.04, 0.09, 0.02, mat(0xe85a5a), 0.07, 0.15, 0.14).rotation.z = 0.2;
      break;
    }
    case 'dino': {
      const gr = mat(0x9ad08a);
      ball(0.14, gr, 0, 0.15, -0.02, 1, 1, 1.2);
      ball(0.1, mat(0xe8f6c8), 0, 0.13, 0.08, 0.9, 1, 0.6);
      ball(0.1, gr, 0, 0.33, 0.08);
      face(0, 0.33, 0.08, 0.1);
      const tail = cone(0.07, 0.24, gr, 0, 0.1, -0.22, 8);
      tail.rotation.x = -Math.PI / 2 - 0.3;
      for (let k = 0; k < 4; k++) cone(0.025, 0.05, mat(0xffa860), 0, 0.42 - k * 0.09, 0.04 - k * 0.09, 4).rotation.x = -0.6 - k * 0.3;
      for (const s of [-1, 1]) ball(0.045, gr, s * 0.08, 0.04, 0.05, 1, 0.8, 1.2);
      break;
    }
    case 'bigbear': {
      const fur = mat(0xe0b088);
      const light = mat(0xf8e0c8);
      ball(0.27, fur, 0, 0.26, -0.03, 1, 0.95, 0.9);
      ball(0.17, light, 0, 0.24, 0.12, 1, 1, 0.6);
      ball(0.19, fur, 0, 0.63, 0);
      face(0, 0.63, 0, 0.19);
      ball(0.07, light, 0, 0.6, 0.15, 1.2, 0.85, 0.8);
      ball(0.022, mat(DARK), 0, 0.62, 0.21);
      for (const s of [-1, 1]) {
        ball(0.07, fur, s * 0.15, 0.8, -0.02);
        ball(0.04, light, s * 0.15, 0.8, 0.02, 1, 1, 0.5);
        ball(0.08, fur, s * 0.24, 0.32, 0.08, 0.8, 1.3, 0.8).rotation.z = s * 0.5;
        ball(0.09, fur, s * 0.14, 0.06, 0.18, 1, 0.8, 1.3);
      }
      const bow = mat(0xf06a8a);
      for (const s of [-1, 1]) cone(0.05, 0.09, bow, s * 0.045, 0.47, 0.15, 4).rotation.z = s * Math.PI / 2;
      ball(0.025, bow, 0, 0.47, 0.16);
      break;
    }
    // ======== 小物 ========
    case 'mug': {
      cyl(0.055, 0.05, 0.1, mat(0xffb8c8), 0, 0.05, 0, 12);
      cyl(0.048, 0.048, 0.005, mat(0x7a4a2a), 0, 0.095, 0, 12);
      torus(0.03, 0.01, mat(0xffb8c8), 0.065, 0.05, 0, Math.PI * 2, 10);
      stand(heart(0.018), 0.004, mat(0xffffff), 0, 0.055, 0.054);
      break;
    }
    case 'books': {
      const cols = [0x5a8ad8, 0xe8c45a, 0xd85a5a, 0x6ab07a];
      let y = 0;
      [[0.26, 0.05, 0.18, 0.1], [0.22, 0.04, 0.16, -0.15], [0.24, 0.045, 0.17, 0.3], [0.18, 0.035, 0.13, -0.05]].forEach(([w, h, d, r], k) => {
        box(w, h, d, mat(cols[k]), 0, y + h / 2, 0).rotation.y = r;
        box(w - 0.02, h - 0.012, d + 0.004, mat(0xfff8e8), 0.01, y + h / 2, 0).rotation.y = r;
        y += h;
      });
      ball(0.02, mat(0xffd23a), 0.03, y + 0.02, 0);
      break;
    }
    case 'honey': {
      cyl(0.075, 0.07, 0.12, mat(0xf0a830, { transparent: true, opacity: 0.85, roughness: 0.3 }), 0, 0.06, 0, 12);
      cyl(0.085, 0.085, 0.025, mat(0xd8584a), 0, 0.13, 0, 12);
      for (let k = 0; k < 4; k++) box(0.02, 0.02, 0.02, mat(0xffffff), Math.cos(k * 1.57) * 0.075, 0.131, Math.sin(k * 1.57) * 0.075);
      ball(0.02, mat(0xf0a830), 0.07, 0.1, 0.03, 1, 1.6, 1);
      ball(0.03, mat(0xffd23a), 0.06, 0.2, 0.04, 1.2, 1, 1);
      box(0.012, 0.035, 0.035, mat(DARK), 0.06, 0.2, 0.04);
      for (const s of [-1, 1]) ball(0.02, glass(0xffffff, 0.7), 0.06, 0.23, 0.04 + s * 0.025, 1, 0.5, 1);
      break;
    }
    case 'pumpkin': {
      const o = mat(0xf0903a);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        ball(0.09, o, Math.cos(a) * 0.065, 0.1, Math.sin(a) * 0.065, 0.8, 1, 0.8);
      }
      ball(0.1, o, 0, 0.1, 0);
      cyl(0.015, 0.02, 0.06, mat(0x6a8a3a), 0, 0.21, 0, 5).rotation.z = 0.2;
      ball(0.035, mat(0x6ab06a), 0.04, 0.21, 0, 1.4, 0.25, 0.9);
      face(0, 0.1, 0.02, 0.12);
      break;
    }
    case 'basket': {
      const w = mat(0xc8995a);
      cyl(0.17, 0.14, 0.14, w, 0, 0.07, 0, 10);
      for (const s of [-1, 1]) {
        const c = box(0.18, 0.06, 0.05, mat(s > 0 ? 0xe85a5a : 0xffffff), s * 0.04, 0.16, 0.03);
        c.rotation.set(0.3, s * 0.4, 0);
      }
      ball(0.04, mat(0xe85a5a), -0.07, 0.16, -0.05);
      ball(0.035, mat(0x9ad06a), 0.06, 0.16, -0.06);
      const hd = torus(0.13, 0.012, w, 0, 0.14, 0, Math.PI, 10);
      hd.rotation.y = Math.PI / 2;
      break;
    }
    case 'clock': {
      const red = mat(0xe8645a);
      const body = cyl(0.11, 0.11, 0.07, red, 0, 0.14, 0, 16);
      body.rotation.x = Math.PI / 2;
      const f = cyl(0.09, 0.09, 0.01, mat(0xffffff), 0, 0.14, 0.036, 16);
      f.rotation.x = Math.PI / 2;
      box(0.008, 0.06, 0.005, mat(DARK), 0, 0.165, 0.043);
      box(0.045, 0.008, 0.005, mat(DARK), 0.02, 0.14, 0.043);
      for (const s of [-1, 1]) {
        dome(0.045, mat(0xf2c14e), s * 0.07, 0.235, 0).rotation.z = -s * 0.5;
        cyl(0.012, 0.008, 0.05, red, s * 0.07, 0.025, 0, 5).rotation.z = s * 0.4;
      }
      ball(0.012, mat(0xf2c14e), 0, 0.26, 0);
      break;
    }
    case 'cake': {
      cyl(0.16, 0.16, 0.015, mat(0xffffff), 0, 0.0075, 0, 16);
      cyl(0.11, 0.11, 0.1, mat(0xfff0e0), 0, 0.065, 0, 16);
      cyl(0.115, 0.115, 0.03, mat(0xffc0d0), 0, 0.125, 0, 16);
      for (let k = 0; k < 8; k++) {
        const a = (k / 8) * Math.PI * 2;
        ball(0.02, mat(0xffffff), Math.cos(a) * 0.09, 0.145, Math.sin(a) * 0.09);
      }
      for (const [x, z] of [[0, 0], [0.05, 0.04], [-0.05, 0.03], [0.01, -0.06]]) {
        cone(0.025, 0.045, mat(0xe8304a), x, 0.16, z, 6).rotation.x = Math.PI;
        cone(0.014, 0.012, mat(0x5aa04a), x, 0.186, z, 5);
      }
      break;
    }
    case 'teapot': {
      const m = mat(0xa8d8c8);
      ball(0.1, m, 0, 0.09, 0, 1, 0.85, 1);
      cyl(0.05, 0.06, 0.02, m, 0, 0.17);
      ball(0.018, mat(0xffffff), 0, 0.19);
      const sp = cyl(0.015, 0.025, 0.1, m, 0.11, 0.11, 0, 6);
      sp.rotation.z = -0.9;
      torus(0.045, 0.012, m, -0.1, 0.1, 0, Math.PI * 2, 10);
      stand(heart(0.025), 0.004, mat(0xffffff), 0, 0.1, 0.1);
      for (const [x, z] of [[0.05, 0.15], [-0.08, 0.14]]) {
        cyl(0.035, 0.025, 0.05, mat(0xffffff), x, 0.025, z, 10);
        cyl(0.03, 0.03, 0.004, mat(0xc8884a), x, 0.048, z, 10);
      }
      break;
    }
    case 'globe': {
      cyl(0.08, 0.1, 0.03, mat(0x8a5a36), 0, 0.015);
      cyl(0.012, 0.012, 0.08, mat(0xd8a84a), 0, 0.06);
      const ring = torus(0.135, 0.01, mat(0xd8a84a, { metalness: 0.4, roughness: 0.4 }), 0, 0.23, 0, Math.PI * 1.3, 16);
      ring.rotation.set(0, Math.PI / 2, 0.75);
      ball(0.12, mat(0x6ab0e8), 0, 0.23, 0);
      const land = mat(0x8ad06a);
      for (const [a, b, s] of [[0.3, 0.4, 1], [2.0, -0.2, 0.8], [3.8, 0.6, 0.9], [5.0, -0.5, 0.7]]) {
        const p = ball(0.045 * s, land, Math.cos(a) * Math.cos(b) * 0.112, 0.23 + Math.sin(b) * 0.112, Math.sin(a) * Math.cos(b) * 0.112, 1.3, 1, 0.5);
        p.lookAt(0, 0.23, 0);
      }
      break;
    }
    case 'radio': {
      const y = mat(0xf2c870);
      box(0.3, 0.19, 0.12, y, 0, 0.1);
      const sp = cyl(0.06, 0.06, 0.01, mat(0x8a5a36), -0.06, 0.1, 0.062, 14);
      sp.rotation.x = Math.PI / 2;
      for (let k = 0; k < 3; k++) box(0.08, 0.008, 0.004, mat(0xd8a050), -0.06, 0.08 + k * 0.02, 0.068);
      box(0.1, 0.04, 0.005, mat(0xfff6e0), 0.08, 0.14, 0.062);
      for (const x of [0.05, 0.11]) {
        const k = cyl(0.018, 0.018, 0.02, mat(0xe85a5a), x, 0.07, 0.065, 8);
        k.rotation.x = Math.PI / 2;
      }
      const ant = cyl(0.005, 0.005, 0.22, mat(0xc8c8c8), 0.1, 0.28, -0.03, 4);
      ant.rotation.z = -0.4;
      ball(0.012, mat(0xe85a5a), 0.145, 0.38, -0.03);
      const hd = torus(0.08, 0.012, mat(0x8a5a36), 0, 0.19, 0, Math.PI, 10);
      hd.rotation.y = 0;
      break;
    }
    case 'frame': {
      const wood = mat(0x6b4a2e);
      box(0.04, 0.6, 0.04, wood, -0.12, 0.3, -0.05).rotation.x = -0.15;
      box(0.04, 0.6, 0.04, wood, 0.12, 0.3, -0.05).rotation.x = -0.15;
      const f = box(0.42, 0.34, 0.03, wood, 0, 0.5, 0.02);
      f.rotation.x = -0.15;
      const pic = box(0.34, 0.26, 0.01, glow(0x8fb8d8), 0, 0.5, 0.04);
      pic.rotation.x = -0.15;
      const hill = box(0.34, 0.1, 0.012, glow(0x7aa86a), 0, 0.44, 0.045);
      hill.rotation.x = -0.15;
      break;
    }
    case 'fishbowl': {
      cyl(0.11, 0.11, 0.02, mat(0xe8dcc0), 0, 0.03, 0, 12);
      for (let k = 0; k < 6; k++) ball(0.022, mat([0xffa8c8, 0xa8d8ff, 0xfff0a0][k % 3]), Math.cos(k) * 0.06, 0.045, Math.sin(k) * 0.06);
      cone(0.012, 0.09, mat(0x5aa04a), -0.04, 0.09, -0.03, 4);
      cone(0.012, 0.07, mat(0x5aa04a), -0.02, 0.08, -0.05, 4);
      { const gf = createFishMesh(GOLDFISH_I); gf.scale.setScalar(0.145); gf.position.set(0.02, 0.155, 0.02); gf.rotation.y = -0.35; g.add(gf); } // 🐠 12/24 跟圖鑑的金魚同一條
      add(new THREE.SphereGeometry(0.16, 18, 12, 0, Math.PI * 2, 0.35, Math.PI - 0.35), glass(0xcfeeff, 0.28), 0, 0.15, 0);
      torus(0.055, 0.012, glass(0xe8f8ff, 0.5), 0, 0.3, 0, Math.PI * 2, 14).rotation.x = Math.PI / 2;
      break;
    }
    case 'crystal': {
      cyl(0.08, 0.1, 0.05, mat(0x6a4a8a), 0, 0.025, 0, 10);
      cyl(0.09, 0.09, 0.012, mat(0xd8a84a, { metalness: 0.4, roughness: 0.4 }), 0, 0.055, 0, 12);
      ball(0.035, glow(0xff9ad8), 0, 0.16, 0);
      for (let k = 0; k < 5; k++) ball(0.01, glow(0xfff2b0), Math.cos(k * 1.3) * 0.06, 0.12 + (k % 3) * 0.04, Math.sin(k * 1.3) * 0.06);
      add(new THREE.SphereGeometry(0.11, 16, 12), glass(0xd8c8ff, 0.4), 0, 0.165, 0);
      break;
    }
    case 'chime': {
      const wood = mat(0x8a5a36);
      cyl(0.12, 0.14, 0.04, wood, 0, 0.02);
      cyl(0.018, 0.018, 0.9, wood, 0, 0.47, 0, 6);
      box(0.36, 0.03, 0.03, wood, 0.15, 0.9, 0);
      for (const [x, c] of [[0.12, 0xa8d8ff], [0.28, 0xffc0d8]]) {
        cyl(0.003, 0.003, 0.1, mat(0xffffff), x, 0.84, 0, 4);
        dome(0.05, glass(c, 0.6), x, 0.74, 0, 1.1);
        ball(0.01, mat(0xd8584a), x, 0.735, 0);
        box(0.04, 0.12, 0.004, mat(c), x, 0.66, 0).rotation.z = 0.1;
      }
      break;
    }
    case 'easel': {
      const wood = mat(0xc08a5a);
      for (const s of [-1, 1]) {
        const l = box(0.03, 0.9, 0.03, wood, s * 0.17, 0.44, 0.0);
        l.rotation.set(0.12, 0, s * 0.16);
      }
      const back = box(0.03, 0.88, 0.03, wood, 0, 0.42, -0.14);
      back.rotation.x = -0.3;
      box(0.4, 0.03, 0.08, wood, 0, 0.3, 0.08);
      const cv = box(0.4, 0.32, 0.02, mat(0xffffff), 0, 0.5, 0.06);
      cv.rotation.x = -0.12;
      const paint = [[0xff9ab0, -0.08, 0.55], [0xffd86b, 0.07, 0.6], [0x8ad0ff, 0.06, 0.45], [0x9ae08a, -0.09, 0.43]];
      for (const [c, x, y] of paint) {
        const p = ball(0.05, mat(c), x, y, 0.075 + (0.5 - y) * 0.12, 1, 1, 0.12);
        p.rotation.x = -0.12;
      }
      stand(heart(0.04), 0.01, mat(0xf0506a), 0, 0.5, 0.08).rotation.x = -0.12;
      box(0.1, 0.012, 0.06, mat(0xfff0d8), -0.1, 0.32, 0.08);
      break;
    }
    case 'guitar': {
      const wood = mat(0xe0954a);
      const gt = new THREE.Group();
      gt.position.set(0, 0.02, -0.04);
      gt.rotation.x = -0.22;
      g.add(gt);
      const put = (geo, m, x, y, z, sx = 1, sy = 1, sz = 1) => {
        const mesh = new THREE.Mesh(geo, m);
        mesh.position.set(x, y, z);
        mesh.scale.set(sx, sy, sz);
        gt.add(mesh);
        return mesh;
      };
      put(new THREE.CylinderGeometry(0.17, 0.17, 0.08, 16), wood, 0, 0.2, 0).rotation.x = Math.PI / 2;
      put(new THREE.CylinderGeometry(0.13, 0.13, 0.08, 16), wood, 0, 0.4, 0).rotation.x = Math.PI / 2;
      put(new THREE.CylinderGeometry(0.05, 0.05, 0.01, 12), mat(0x3a2414), 0, 0.33, 0.041).rotation.x = Math.PI / 2;
      put(new THREE.BoxGeometry(0.05, 0.42, 0.03), mat(0x7a4a26), 0, 0.72, 0);
      put(new THREE.BoxGeometry(0.08, 0.12, 0.035), mat(0x7a4a26), 0, 0.98, 0);
      put(new THREE.BoxGeometry(0.1, 0.02, 0.02), mat(0x3a2414), 0, 0.15, 0.045);
      for (let k = 0; k < 3; k++) put(new THREE.BoxGeometry(0.003, 0.82, 0.003), mat(0xf0f0f0), -0.012 + k * 0.012, 0.57, 0.045);
      // 小小的架子
      box(0.3, 0.03, 0.06, mat(0x5a3c26), 0, 0.015, 0.02);
      box(0.03, 0.42, 0.03, mat(0x5a3c26), 0, 0.2, -0.16).rotation.x = -0.22;
      break;
    }
    // ---- 🏮 日系風（作者 11/19：風格系列第一彈） ----
    case 'jp_tatami': {
      box(0.78, 0.05, 0.78, mat(0xc9c27a), 0, 0.025, 0);
      for (const z of [-0.37, 0.37]) box(0.78, 0.052, 0.05, mat(0x3a5a4a), 0, 0.026, z);
      for (let k = -3; k <= 3; k++) box(0.004, 0.051, 0.7, mat(0xb4ad68), k * 0.1, 0.026, 0);
      break;
    }
    case 'jp_zabuton': {
      const c = box(0.5, 0.08, 0.5, mat(0x9a3a4a), 0, 0.04, 0);
      c.scale.set(1, 1, 1);
      box(0.46, 0.02, 0.46, mat(0xb04a5a), 0, 0.085, 0);
      for (const [x, z] of [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]]) ball(0.025, mat(0xe8c25a), x, 0.06, z);
      ball(0.025, mat(0xe8c25a), 0, 0.1, 0);
      break;
    }
    case 'jp_chabudai': {
      const wd = mat(0x7a4a2c);
      cyl(0.36, 0.36, 0.04, wd, 0, 0.3, 0, 20);
      cyl(0.355, 0.355, 0.01, mat(0x8e5a36), 0, 0.325, 0, 20);
      for (let k = 0; k < 4; k++) {
        const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
        box(0.05, 0.28, 0.05, wd, Math.cos(a) * 0.24, 0.14, Math.sin(a) * 0.24);
      }
      cyl(0.05, 0.04, 0.07, mat(0x5a7a5a), 0.08, 0.36, 0.04, 10); // 茶杯
      cyl(0.08, 0.07, 0.1, mat(0x3a3a3a), -0.1, 0.37, -0.06, 10); // 小茶壺
      cyl(0.02, 0.02, 0.06, mat(0x3a3a3a), -0.01, 0.38, -0.06, 6).rotation.z = 1.2;
      break;
    }
    case 'jp_futon': {
      const z0 = -0.3;
      box(0.76, 0.1, 1.36, mat(0xf3eee2), 0, 0.05, z0); // 墊被
      const cover = box(0.74, 0.08, 0.84, mat(0x4a6a9a), 0, 0.13, 0.0); // 掛被（藍）
      cover.userData.noShadow = true;
      for (let k = 0; k < 4; k++) box(0.75, 0.081, 0.04, mat(0xf3eee2), 0, 0.131, -0.32 + k * 0.22); // 白條紋
      ball(0.13, mat(0xf6f0e0), 0, 0.17, -0.8, 1.8, 0.55, 1.0); // 枕頭
      break;
    }
    case 'jp_andon': {
      const wd = mat(0x3a2a1e);
      for (const [x, z] of [[-0.11, -0.11], [0.11, -0.11], [-0.11, 0.11], [0.11, 0.11]]) box(0.025, 0.62, 0.025, wd, x, 0.31, z);
      box(0.2, 0.36, 0.2, glow(0xfff0c8), 0, 0.36, 0);
      for (const y of [0.18, 0.54]) box(0.25, 0.025, 0.25, wd, 0, y, 0);
      for (const y of [0.3, 0.42]) box(0.205, 0.006, 0.205, mat(0x8a7a5a), 0, y, 0);
      box(0.25, 0.025, 0.25, wd, 0, 0.62, 0);
      break;
    }
    case 'jp_ikebana': {
      cyl(0.13, 0.15, 0.05, mat(0x2a2a2a), 0, 0.025, 0, 14); // 黑色淺盆
      cyl(0.11, 0.11, 0.01, mat(0x6a9ac8), 0, 0.05, 0, 14);
      const st = mat(0x4a6a3a);
      for (const [a, h, c] of [[-0.35, 0.5, 0xf2a0b8], [0.2, 0.38, 0xffffff], [0.6, 0.28, 0xf2a0b8]]) {
        const stem = cyl(0.008, 0.008, h, st, Math.sin(a) * h * 0.25, h / 2 + 0.05, 0, 4);
        stem.rotation.z = -a * 0.5;
        ball(0.045, mat(c), Math.sin(a) * h * 0.5, h + 0.05, 0);
      }
      for (const a of [-0.8, 0.9]) {
        const leaf = cyl(0.004, 0.02, 0.26, st, Math.sin(a) * 0.08, 0.17, 0.02, 4);
        leaf.rotation.z = -a;
      }
      break;
    }
    case 'jp_scroll': {
      // 掛軸：靠後面的小木架上掛一幅山水
      const wd = mat(0x5a3c26);
      for (const x of [-0.2, 0.2]) box(0.03, 1.2, 0.03, wd, x, 0.6, -0.3);
      box(0.46, 0.03, 0.04, wd, 0, 1.2, -0.3);
      box(0.32, 0.8, 0.01, mat(0x6a5a3a), 0, 0.78, -0.28);
      box(0.28, 0.6, 0.012, mat(0xf3ead2), 0, 0.8, -0.275);
      for (const [x, y, h] of [[-0.06, 0.62, 0.22], [0.05, 0.6, 0.3], [0.1, 0.58, 0.16]]) cone(0.07, h, mat(0x6a7a8a), x, y + h / 2, -0.268, 4).scale.z = 0.05;
      ball(0.03, mat(0xd2453c), 0.08, 0.98, -0.266, 1, 1, 0.2); // 紅太陽
      for (const y of [0.37, 1.19]) cyl(0.02, 0.02, 0.38, mat(0x3a2a1e), 0, y, -0.28, 6).rotation.z = Math.PI / 2;
      break;
    }
    case 'jp_bonsai': {
      box(0.34, 0.1, 0.22, mat(0x6a4a8a), 0, 0.05, 0); // 紫色淺盆
      box(0.3, 0.02, 0.18, mat(0x5a4a3a), 0, 0.1, 0);
      const trunk = mat(0x6a4a30);
      const t1 = cyl(0.03, 0.04, 0.28, trunk, -0.04, 0.24, 0, 6);
      t1.rotation.z = 0.35;
      const t2 = cyl(0.02, 0.03, 0.2, trunk, 0.04, 0.4, 0, 6);
      t2.rotation.z = -0.7;
      const lf = mat(0x3f6a3a);
      for (const [x, y, z, r] of [[-0.12, 0.42, 0, 0.09], [0.12, 0.48, 0.02, 0.1], [0.0, 0.55, -0.02, 0.08], [0.18, 0.4, -0.03, 0.06]]) ball(r, lf, x, y, z, 1.4, 0.55, 1.1);
      break;
    }
    case 'jp_sakura': {
      // 🌸 室內櫻花樹（月票）：花瓣一直慢慢飄下來
      box(0.5, 0.06, 0.5, mat(0x8a8a82), 0, 0.03, 0);
      cyl(0.22, 0.24, 0.16, mat(0x5a3c2c), 0, 0.12, 0, 12);
      const trunk = mat(0x5a3a2c);
      const tr = cyl(0.06, 0.09, 1.0, trunk, 0, 0.7, 0, 7);
      tr.rotation.z = 0.08;
      for (const [a, l] of [[0.7, 0.45], [-0.8, 0.5], [2.2, 0.4]]) {
        const br = cyl(0.025, 0.04, l, trunk, Math.cos(a) * 0.12, 1.15, Math.sin(a) * 0.12, 5);
        br.rotation.set(Math.sin(a) * 0.7, 0, -Math.cos(a) * 0.7);
      }
      const pinks = [0xf6c0d0, 0xf2a8c0, 0xfad4e0];
      for (const [x, y, z, r] of [[0, 1.55, 0, 0.36], [0.3, 1.42, 0.1, 0.28], [-0.3, 1.45, -0.05, 0.3], [0.05, 1.4, 0.3, 0.26], [-0.05, 1.42, -0.3, 0.26], [0.18, 1.7, -0.15, 0.22]]) ball(r, mat(pinks[Math.round(r * 10) % 3]), x, y, z, 1.2, 0.8, 1.2);
      const petals = [];
      const pm = mat(0xf8c8d8, { side: THREE.DoubleSide });
      for (let k = 0; k < 14; k++) {
        const p = add(new THREE.PlaneGeometry(0.035, 0.025), pm, 0, 0, 0);
        p.userData.s = { x: (Math.sin(k * 7.3) * 0.5), z: (Math.cos(k * 5.1) * 0.5), ph: k * 0.37, sp: 0.25 + (k % 4) * 0.05 };
        petals.push(p);
      }
      g.userData.tick = (_dt, t) => {
        for (const p of petals) {
          const s = p.userData.s;
          const f = (t * s.sp + s.ph) % 1;
          p.position.set(s.x + Math.sin(t * 1.3 + s.ph * 9) * 0.08, 1.3 * (1 - f) + 0.05, s.z + Math.cos(t * 1.1 + s.ph * 7) * 0.08);
          p.rotation.set(t * 2 + s.ph, t * 1.5, 0);
          p.visible = f < 0.97;
        }
      };
      break;
    }
    case 'jp_shoji': {
      // 和紙拉門
      const E = -0.37;
      const wd = mat(0x6a4a30);
      box(0.8, 1.9, 0.05, mat(0xf6f0e0, { transparent: true, opacity: 0.92 }), 0, 0.95, E);
      for (const x of [-0.39, 0, 0.39]) box(0.035, 1.92, 0.07, wd, x, 0.96, E);
      for (let k = 0; k <= 6; k++) box(0.8, 0.025, 0.065, wd, 0, 0.12 + k * 0.29, E);
      for (const x of [-0.2, 0.2]) box(0.018, 1.75, 0.062, wd, x, 1.0, E);
      box(0.82, 0.06, 0.08, wd, 0, 0.03, E);
      break;
    }
    case 'jp_sudare': {
      // 竹簾：上面一根橫桿，垂下來細細的竹條，下面留一點空
      const E = -0.37;
      box(0.84, 0.05, 0.06, mat(0x6a4a30), 0, 1.9, E);
      const bam = mat(0xc8b070);
      for (let k = 0; k < 22; k++) box(0.03, 1.35, 0.012, k % 2 ? bam : mat(0xb89e60), -0.39 + k * 0.037, 1.2, E);
      for (const y of [0.9, 1.5]) box(0.8, 0.012, 0.02, mat(0x7a5a3a), 0, y, E + 0.01);
      for (const x of [-0.3, 0.3]) box(0.012, 0.3, 0.012, mat(0xd2453c), x, 1.72, E + 0.02);
      break;
    }
    case 'jp_lattice': {
      // 格子窗牆：下面木板、上面細格子
      const E = -0.37;
      const wd = mat(0x5a3a26);
      box(0.8, 0.7, 0.07, mat(0x7a5236), 0, 0.35, E);
      box(0.8, 0.06, 0.08, wd, 0, 1.9, E);
      box(0.8, 0.05, 0.08, wd, 0, 0.72, E);
      for (let k = 0; k <= 8; k++) box(0.025, 1.15, 0.05, wd, -0.38 + k * 0.095, 1.3, E);
      for (let k = 0; k < 3; k++) box(0.8, 0.02, 0.05, wd, 0, 0.98 + k * 0.32, E);
      box(0.76, 1.12, 0.015, mat(0xf3ead2, { transparent: true, opacity: 0.55 }), 0, 1.3, E - 0.01);
      break;
    }
    // ---- 🏰 歐風（作者 11/19：風格系列第二彈） ----
    case 'eu_rug': {
      box(0.78, 0.02, 0.78, mat(0x8a2f3a), 0, 0.01, 0);
      box(0.66, 0.022, 0.66, mat(0xd8c08a), 0, 0.011, 0);
      box(0.56, 0.024, 0.56, mat(0x8a2f3a), 0, 0.012, 0);
      const md = add(new THREE.CylinderGeometry(0.14, 0.14, 0.026, 4), mat(0xd8c08a), 0, 0.013, 0);
      md.rotation.y = Math.PI / 4;
      break;
    }
    case 'eu_armchair': {
      const vel = mat(0x2f5a6a);
      const gold = mat(0xc8a050, { metalness: 0.5, roughness: 0.4 });
      box(0.52, 0.14, 0.5, vel, 0, 0.3, 0.02);
      box(0.52, 0.5, 0.12, vel, 0, 0.52, -0.21);
      ball(0.26, vel, 0, 0.78, -0.21, 1, 0.35, 0.45);
      for (const x of [-0.26, 0.26]) {
        box(0.08, 0.2, 0.46, vel, x, 0.42, 0.0);
        ball(0.06, vel, x, 0.53, 0.2, 1, 1, 1);
      }
      for (const [x, z] of [[-0.22, -0.2], [0.22, -0.2], [-0.22, 0.22], [0.22, 0.22]]) cyl(0.025, 0.018, 0.24, gold, x, 0.12, z, 6);
      break;
    }
    case 'eu_sofa': {
      const vel = mat(0xb04a5a);
      const gold = mat(0xc8a050, { metalness: 0.5, roughness: 0.4 });
      box(1.4, 0.14, 0.5, vel, 0.4, 0.3, 0.02);
      box(1.4, 0.42, 0.12, vel, 0.4, 0.48, -0.21);
      for (let k = 0; k < 3; k++) ball(0.24, vel, -0.06 + k * 0.46, 0.7, -0.21, 1, 0.3, 0.45);
      for (const x of [-0.3, 1.1]) box(0.1, 0.24, 0.48, vel, x, 0.42, 0);
      for (const x of [-0.25, 1.05]) for (const z of [-0.2, 0.22]) cyl(0.025, 0.018, 0.24, gold, x, 0.12, z, 6);
      for (const x of [0, 0.8]) box(0.42, 0.04, 0.44, mat(0xc85a6a), x, 0.39, 0.04);
      break;
    }
    case 'eu_teacart': {
      const gold = mat(0xc8a050, { metalness: 0.5, roughness: 0.4 });
      for (const y of [0.18, 0.55]) box(0.6, 0.03, 0.38, mat(0xf3eee2), 0, y, 0);
      for (const [x, z] of [[-0.28, -0.17], [0.28, -0.17], [-0.28, 0.17], [0.28, 0.17]]) cyl(0.015, 0.015, 0.56, gold, x, 0.29, z, 6);
      const h = torus(0.12, 0.012, gold, 0.33, 0.62, 0, Math.PI, 10);
      h.rotation.set(0, Math.PI / 2, Math.PI / 2);
      for (const x of [-0.28, 0.28]) for (const z of [-0.17, 0.17]) cyl(0.035, 0.035, 0.02, mat(0x3a3a3a), x, 0.02, z, 8).rotation.x = Math.PI / 2;
      cyl(0.07, 0.06, 0.1, mat(0xffffff), -0.12, 0.62, 0, 10);
      cyl(0.02, 0.02, 0.06, mat(0xffffff), -0.04, 0.63, 0, 5).rotation.z = 1.1;
      for (const x of [0.06, 0.18]) cyl(0.04, 0.03, 0.05, mat(0xffffff), x, 0.595, 0.06, 10);
      cyl(0.1, 0.02, 0.12, mat(0xf2c0d0), 0.12, 0.25, 0, 12);
      ball(0.05, mat(0xd2453c), 0.12, 0.33, 0);
      break;
    }
    case 'eu_candle': {
      const gold = mat(0xc8a050, { metalness: 0.5, roughness: 0.4 });
      cyl(0.12, 0.14, 0.04, gold, 0, 0.02, 0, 12);
      cyl(0.02, 0.03, 0.55, gold, 0, 0.3, 0, 8);
      for (const x of [-0.16, 0, 0.16]) {
        if (x) {
          const arm = cyl(0.012, 0.012, 0.2, gold, x / 2, 0.48, 0, 5);
          arm.rotation.z = -Math.sign(x) * 1.0;
        }
        cyl(0.03, 0.025, 0.03, gold, x, x ? 0.55 : 0.6, 0, 8);
        cyl(0.018, 0.018, 0.1, mat(0xfaf3e0), x, x ? 0.61 : 0.66, 0, 8);
        ball(0.018, glow(0xffc46b), x, x ? 0.68 : 0.73, 0, 0.8, 1.6, 0.8);
      }
      break;
    }
    case 'eu_painting': {
      const gold = mat(0xc8a050, { metalness: 0.5, roughness: 0.4 });
      for (const x of [-0.2, 0.2]) box(0.03, 0.9, 0.03, mat(0x5a3c26), x, 0.45, -0.3).rotation.x = -0.12;
      box(0.62, 0.5, 0.05, gold, 0, 1.0, -0.33);
      box(0.52, 0.4, 0.02, mat(0x8ab0c8), 0, 1.0, -0.3);
      box(0.52, 0.16, 0.022, mat(0x6a9a5a), 0, 0.88, -0.299);
      ball(0.05, mat(0xfff0b0), 0.15, 1.1, -0.29, 1, 1, 0.2);
      for (const [x, h] of [[-0.12, 0.2], [0.02, 0.14]]) cone(0.06, h, mat(0x3f6a3a), x, 0.96 + h / 2, -0.29, 5).scale.z = 0.2;
      break;
    }
    case 'eu_clock': {
      const wd = mat(0x6a3a22);
      const gold = mat(0xc8a050, { metalness: 0.5, roughness: 0.4 });
      box(0.36, 1.5, 0.26, wd, 0, 0.75, -0.1);
      box(0.42, 0.08, 0.3, wd, 0, 0.04, -0.1);
      box(0.42, 0.1, 0.3, wd, 0, 1.55, -0.1);
      cone(0.22, 0.14, wd, 0, 1.67, -0.1, 4).rotation.y = Math.PI / 4;
      cyl(0.13, 0.13, 0.02, mat(0xfaf3e0), 0, 1.3, 0.035, 20).rotation.x = Math.PI / 2;
      torus(0.13, 0.012, gold, 0, 1.3, 0.04, Math.PI * 2, 20);
      box(0.012, 0.09, 0.01, mat(0x2a2a2a), 0, 1.33, 0.05);
      box(0.07, 0.012, 0.01, mat(0x2a2a2a), 0.03, 1.3, 0.05);
      box(0.24, 0.7, 0.01, glass(0xfff3d8, 0.3), 0, 0.72, 0.035);
      const pend = new THREE.Group();
      pend.position.set(0, 1.05, 0.0);
      g.add(pend);
      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.42, 0.012), gold);
      rod.position.y = -0.21;
      const bob = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.015, 14), gold);
      bob.rotation.x = Math.PI / 2;
      bob.position.y = -0.44;
      pend.add(rod, bob);
      g.userData.tick = (_dt, t) => (pend.rotation.z = Math.sin(t * 3) * 0.25);
      break;
    }
    case 'eu_roses': {
      cyl(0.08, 0.06, 0.24, mat(0xf3eee2), 0, 0.12, 0, 12);
      cyl(0.09, 0.08, 0.03, mat(0xc8a050), 0, 0.24, 0, 12);
      for (let k = 0; k < 7; k++) {
        const a = (k / 7) * Math.PI * 2;
        const r = k ? 0.08 : 0;
        ball(0.045, mat(k % 3 ? 0xd2453c : 0xf2a0b0), Math.cos(a) * r, 0.36 + (k ? 0 : 0.05), Math.sin(a) * r);
      }
      for (let k = 0; k < 4; k++) ball(0.03, mat(0x4a7a3a), Math.cos(k * 1.6) * 0.11, 0.3, Math.sin(k * 1.6) * 0.11, 1.3, 0.5, 1);
      break;
    }
    case 'eu_piano': {
      // 🎹 小鋼琴（月票）：直立式，按 E 會彈一小段
      const blk = mat(0x1e1a1a, { roughness: 0.3 });
      box(1.0, 0.95, 0.36, blk, 0.1, 0.62, -0.2);
      box(1.0, 0.06, 0.5, blk, 0.1, 0.66, 0.06);
      box(0.94, 0.03, 0.22, mat(0xfaf6ee), 0.1, 0.7, 0.13);
      for (let k = 0; k < 15; k++) if (k % 7 !== 2 && k % 7 !== 6) box(0.03, 0.03, 0.12, blk, 0.1 - 0.42 + k * 0.06 + 0.03, 0.725, 0.08);
      for (const x of [-0.36, 0.56]) box(0.05, 0.6, 0.05, blk, x, 0.3, 0.2);
      box(0.3, 0.2, 0.02, mat(0xfaf3e0), 0.1, 0.98, -0.01).rotation.x = -0.25;
      box(0.5, 0.06, 0.3, blk, 0.1, 0.42, 0.62);
      for (const x of [-0.1, 0.3]) box(0.04, 0.4, 0.04, blk, x, 0.2, 0.62);
      box(0.46, 0.03, 0.26, mat(0xb04a5a), 0.1, 0.46, 0.62);
      for (const c of g.children) c.position.x += 0.3; // 兩格寬（wide）：往右挪到兩格中間
      break;
    }
    case 'eu_arch': {
      // 白色拱門牆（走得過去）
      const E = -0.37;
      const w = mat(0xf3eee2);
      box(0.14, 1.9, 0.12, w, -0.33, 0.95, E);
      box(0.14, 1.9, 0.12, w, 0.33, 0.95, E);
      box(0.8, 0.22, 0.12, w, 0, 1.79, E);
      const arc = add(new THREE.TorusGeometry(0.27, 0.06, 6, 16, Math.PI), w, 0, 1.5, E);
      arc.scale.set(1, 0.7, 1);
      for (const x of [-0.33, 0.33]) box(0.18, 0.08, 0.16, mat(0xd8cfbf), x, 0.04, E);
      break;
    }
    case 'eu_iron': {
      // 鐵藝隔屏：黑色鐵框裡有捲捲的花紋，看得到另一邊
      const E = -0.37;
      const iron = mat(0x2a2522, { metalness: 0.5, roughness: 0.4 });
      for (const x of [-0.38, 0.38]) box(0.04, 1.8, 0.04, iron, x, 0.9, E);
      for (const y of [0.05, 0.9, 1.78]) box(0.8, 0.035, 0.04, iron, 0, y, E);
      for (const [x, y] of [[-0.19, 0.48], [0.19, 0.48], [-0.19, 1.34], [0.19, 1.34]]) {
        const c = add(new THREE.TorusGeometry(0.15, 0.012, 4, 18), iron, x, y, E);
        c.scale.y = 1.3;
        add(new THREE.TorusGeometry(0.06, 0.01, 4, 12), iron, x, y, E);
      }
      for (const y of [1.0, 1.7]) for (const x of [-0.25, 0.25]) ball(0.035, mat(0x4a7a3a), x, y, E + 0.03, 1.4, 0.6, 0.6);
      break;
    }
    case 'eu_french': {
      // 落地窗牆：白框、上面半圓窗
      const E = -0.37;
      const w = mat(0xf6f2ea);
      for (const x of [-0.37, 0, 0.37]) box(0.05, 1.6, 0.07, w, x, 0.8, E);
      for (const y of [0.03, 0.55, 1.08, 1.6]) box(0.8, 0.04, 0.07, w, 0, y, E);
      box(0.72, 1.55, 0.015, glass(0xcfeeff, 0.3), 0, 0.8, E);
      const half = add(new THREE.CircleGeometry(0.4, 18, 0, Math.PI), glass(0xcfeeff, 0.3), 0, 1.6, E);
      half.material.side = THREE.DoubleSide;
      add(new THREE.TorusGeometry(0.4, 0.03, 4, 18, Math.PI), w, 0, 1.6, E);
      for (const a of [Math.PI / 4, Math.PI / 2, (3 * Math.PI) / 4]) {
        const sp = box(0.025, 0.4, 0.03, w, Math.cos(a) * 0.2, 1.6 + Math.sin(a) * 0.2, E);
        sp.rotation.z = a - Math.PI / 2;
      }
      break;
    }
    // ---- 🐉 古風（中式，作者 11/19：風格系列第三彈） ----
    case 'cn_mat': {
      box(0.78, 0.025, 0.78, mat(0xc8a868), 0, 0.012, 0);
      for (let k = -4; k <= 4; k++) box(0.012, 0.027, 0.76, mat(0xa88848), k * 0.085, 0.013, 0);
      for (const z of [-0.37, 0.37]) box(0.78, 0.03, 0.04, mat(0x8a2a22), 0, 0.015, z);
      break;
    }
    case 'cn_chair': {
      // 太師椅：深紅木，圓弧椅背
      const wd = mat(0x5a2418);
      box(0.52, 0.06, 0.46, wd, 0, 0.42, 0);
      for (const [x, z] of [[-0.23, -0.2], [0.23, -0.2], [-0.23, 0.2], [0.23, 0.2]]) box(0.05, 0.42, 0.05, wd, x, 0.21, z);
      box(0.48, 0.03, 0.42, wd, 0, 0.08, 0);
      box(0.46, 0.5, 0.05, wd, 0, 0.7, -0.21);
      box(0.18, 0.38, 0.055, mat(0x8a3a28), 0, 0.68, -0.205);
      ball(0.05, mat(0xc8a050), 0, 0.82, -0.18, 1, 1, 0.4);
      const top = add(new THREE.TorusGeometry(0.26, 0.035, 6, 16, Math.PI), wd, 0, 0.95, -0.21);
      top.scale.y = 0.3;
      for (const x of [-0.25, 0.25]) {
        box(0.05, 0.2, 0.44, wd, x, 0.55, 0);
        box(0.06, 0.04, 0.46, wd, x, 0.66, 0);
      }
      box(0.42, 0.04, 0.38, mat(0xb83a2a), 0, 0.47, 0.02);
      break;
    }
    case 'cn_teatable': {
      const wd = mat(0x5a2418);
      box(0.6, 0.05, 0.6, wd, 0, 0.4, 0);
      for (const [x, z] of [[-0.26, -0.26], [0.26, -0.26], [-0.26, 0.26], [0.26, 0.26]]) box(0.05, 0.38, 0.05, wd, x, 0.19, z);
      for (const z of [-0.26, 0.26]) box(0.52, 0.04, 0.03, wd, 0, 0.33, z);
      ball(0.07, mat(0x5a8aa8), -0.08, 0.48, 0, 1, 0.8, 1);
      cyl(0.03, 0.02, 0.04, mat(0x5a8aa8), -0.08, 0.55, 0, 6);
      cyl(0.012, 0.012, 0.08, mat(0x5a8aa8), 0.0, 0.5, 0, 5).rotation.z = 1.0;
      for (const [x, z] of [[0.12, 0.1], [0.16, -0.06], [0.0, 0.16]]) cyl(0.03, 0.022, 0.035, mat(0xf3eee2), x, 0.442, z, 8);
      box(0.3, 0.012, 0.18, mat(0x3a2418), 0.05, 0.43, 0.02);
      break;
    }
    case 'cn_desk': {
      // 書案：毛筆、硯台、紙
      const wd = mat(0x5a2418);
      box(1.0, 0.05, 0.42, wd, 0.1, 0.62, 0);
      for (const x of [-0.37, 0.57]) {
        box(0.05, 0.6, 0.38, wd, x, 0.3, 0);
        box(0.1, 0.04, 0.42, wd, x, 0.66, 0).rotation.x = 0;
      }
      for (const x of [-0.37, 0.57]) box(0.12, 0.05, 0.44, wd, x, 0.67, 0);
      box(0.4, 0.008, 0.28, mat(0xf6f0e0), 0.05, 0.65, 0.02);
      for (const [x, z, w] of [[-0.02, 0.0, 0.1], [0.12, 0.06, 0.08]]) box(w, 0.01, 0.015, mat(0x1e1a1a), x, 0.656, z);
      box(0.16, 0.03, 0.1, mat(0x2a2a2a), 0.4, 0.66, -0.05);
      box(0.12, 0.012, 0.06, mat(0x111111), 0.4, 0.676, -0.05);
      cyl(0.04, 0.04, 0.12, mat(0x5a8aa8), 0.42, 0.7, 0.1, 10);
      for (let k = 0; k < 3; k++) {
        const b = cyl(0.008, 0.008, 0.22, mat(0xb08a4a), 0.4 + k * 0.02, 0.8, 0.1, 5);
        b.rotation.z = (k - 1) * 0.15;
      }
      for (const c of g.children) c.position.x += 0.3; // 兩格寬（wide）：往右挪到兩格中間
      break;
    }
    case 'cn_lantern': {
      // 宮燈：六角木框、紅色燈身、下面紅穗子
      const wd = mat(0x5a2418);
      box(0.06, 1.2, 0.06, wd, 0.25, 0.6, 0);
      box(0.3, 0.04, 0.04, wd, 0.12, 1.2, 0);
      box(0.24, 0.06, 0.24, mat(0x3a2a1e), 0.25, 0.03, 0.0);
      const lamp = new THREE.Group();
      lamp.position.set(0, 0.8, 0);
      g.add(lamp);
      const body = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.32, 6), glow(0xff9a6a));
      const top = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.18, 0.06, 6), wd);
      top.position.y = 0.19;
      const bot = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.1, 0.06, 6), wd);
      bot.position.y = -0.19;
      const tas = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.2, 6), mat(0xd2453c));
      tas.position.y = -0.33;
      tas.rotation.x = Math.PI;
      lamp.add(body, top, bot, tas);
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const e = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.33, 0.02), wd);
        e.position.set(Math.cos(a) * 0.155, 0, Math.sin(a) * 0.155);
        lamp.add(e);
      }
      box(0.01, 0.2, 0.01, mat(0x2a2a2a), 0, 1.1, 0);
      break;
    }
    case 'cn_vase': {
      // 青花瓷瓶
      const pts = [[0.0, 0], [0.09, 0], [0.12, 0.08], [0.15, 0.22], [0.12, 0.34], [0.06, 0.4], [0.05, 0.48], [0.08, 0.52]].map(([x, y]) => new THREE.Vector2(x, y));
      add(new THREE.LatheGeometry(pts, 14), mat(0xf6f4ee, { side: THREE.DoubleSide }), 0, 0, 0);
      for (const y of [0.12, 0.3]) {
        const band = add(new THREE.TorusGeometry(y === 0.12 ? 0.135 : 0.13, 0.012, 4, 20), mat(0x2a4a9a), 0, y + 0.02, 0);
        band.rotation.x = Math.PI / 2;
      }
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ball(0.025, mat(0x2a4a9a), Math.cos(a) * 0.15, 0.22, Math.sin(a) * 0.15, 1, 1.4, 0.4);
      }
      for (const a of [-0.3, 0.2]) {
        const br = cyl(0.008, 0.008, 0.36, mat(0x5a3a2a), Math.sin(a) * 0.05, 0.68, 0, 4);
        br.rotation.z = a;
        for (let k = 0; k < 3; k++) ball(0.025, mat(0xf2b0c0), Math.sin(a) * (0.08 + k * 0.05), 0.6 + k * 0.08, 0.02);
      }
      break;
    }
    case 'cn_lotus': {
      // 荷花缸
      cyl(0.3, 0.22, 0.42, mat(0x8a5a3a), 0, 0.21, 0, 16);
      torus(0.3, 0.03, mat(0x6a4028), 0, 0.42, 0, Math.PI * 2, 20).rotation.x = Math.PI / 2;
      cyl(0.28, 0.28, 0.01, mat(0x4a7a8a), 0, 0.4, 0, 16);
      for (const [x, z, r] of [[-0.1, 0.05, 0.1], [0.1, -0.08, 0.12], [0.06, 0.13, 0.08]]) cyl(r, r, 0.008, mat(0x4a8a4a), x, 0.41, z, 12);
      const st = cyl(0.008, 0.008, 0.3, mat(0x4a7a3a), -0.05, 0.55, -0.05, 4);
      st.rotation.z = 0.1;
      for (let k = 0; k < 6; k++) {
        const a = (k / 6) * Math.PI * 2;
        const pt = ball(0.04, mat(k % 2 ? 0xf6b8c8 : 0xfad4de), -0.07 + Math.cos(a) * 0.04, 0.72, -0.05 + Math.sin(a) * 0.04, 0.7, 1.4, 0.7);
        pt.rotation.set(Math.sin(a) * 0.5, 0, -Math.cos(a) * 0.5);
      }
      ball(0.025, mat(0xf2d060), -0.07, 0.72, -0.05);
      break;
    }
    case 'cn_screen': {
      // 山水屏風：三片，畫著山和雲
      const E = -0.37;
      const wd = mat(0x5a2418);
      for (const [x, ry] of [[-0.27, 0.12], [0, 0], [0.27, -0.12]]) {
        const p = new THREE.Group();
        p.position.set(x, 0, E);
        p.rotation.y = ry;
        g.add(p);
        const fr = new THREE.Mesh(new THREE.BoxGeometry(0.27, 1.6, 0.04), wd);
        fr.position.y = 0.85;
        const pap = new THREE.Mesh(new THREE.BoxGeometry(0.22, 1.4, 0.045), mat(0xf3ead2));
        pap.position.y = 0.88;
        p.add(fr, pap);
        for (const [mx, my, h] of [[-0.04, 0.55, 0.4], [0.05, 0.5, 0.3]]) {
          const m = new THREE.Mesh(new THREE.ConeGeometry(0.1, h, 4), mat(0x6a7a8a));
          m.position.set(mx, my + h / 2 + 0.2, 0.03);
          m.scale.z = 0.1;
          p.add(m);
        }
        const cl = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), mat(0xffffff));
        cl.position.set(0.02, 1.2, 0.03);
        cl.scale.set(1.6, 0.6, 0.2);
        p.add(cl);
        const ft = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.18), wd);
        ft.position.y = 0.03;
        p.add(ft);
      }
      break;
    }
    case 'cn_moongate': {
      // 🌕 月洞門（月票）：白牆中間一個圓洞，走得過去
      const E = -0.37;
      const w = mat(0xf3eee2);
      const shape = new THREE.Shape();
      shape.moveTo(-0.42, 0);
      shape.lineTo(0.42, 0);
      shape.lineTo(0.42, 2.0);
      shape.lineTo(-0.42, 2.0);
      shape.lineTo(-0.42, 0);
      const hole = new THREE.Path();
      hole.absarc(0, 0.95, 0.36, 0, Math.PI * 2, false);
      shape.holes.push(hole);
      const wall = add(new THREE.ExtrudeGeometry(shape, { depth: 0.12, bevelEnabled: false }), w, 0, 0, E - 0.06);
      wall.userData.keep = true;
      add(new THREE.TorusGeometry(0.37, 0.035, 6, 28), mat(0x8a8a82), 0, 0.95, E);
      box(0.9, 0.08, 0.18, mat(0x3a3a3a), 0, 2.04, E);
      for (let k = 0; k < 6; k++) box(0.13, 0.04, 0.2, mat(0x4a4a4a), -0.37 + k * 0.148, 2.1, E).rotation.z = 0.15;
      box(0.86, 0.06, 0.16, mat(0x8a8a82), 0, 0.03, E);
      break;
    }
    case 'cn_beads': {
      // 珠簾：一串串紅色、金色小珠子
      const E = -0.37;
      box(0.84, 0.05, 0.06, mat(0x5a2418), 0, 1.92, E);
      for (let k = 0; k < 14; k++) {
        const x = -0.36 + k * 0.055;
        for (let j = 0; j < 12; j++) ball(0.018, mat((j + k) % 3 ? 0xc83a2a : 0xe8c25a), x, 1.85 - j * 0.11, E, 1, 1.4, 1);
      }
      break;
    }
    // ---- 🧱 隔間牆：貼在格子後面那一邊（轉方向就換邊） ----
    case 'wall_log': {
      const E = -0.37;
      for (let k = 0; k < 7; k++) {
        // ⚡ 12/13 作者 20×20 迷宮要 360 片：原木 8 邊 → 6 邊（看起來差不多，三角形少四分之一）
        const log = cyl(0.085, 0.085, 0.82, mat(k % 2 ? 0x9a6a40 : 0x8a5c36), 0, 0.09 + k * 0.165, E, 6);
        log.rotation.z = Math.PI / 2;
      }
      mergeByMat(g); // ⚡ 7 根木頭合成 2 塊（一種顏色一塊）：布置模式一片牆從畫 7 次變 2 次
      break;
    }
    case 'wall_plank': {
      const E = -0.37;
      box(0.8, 1.9, 0.07, mat(0xf3ead8), 0, 0.95, E);
      for (let k = 1; k < 5; k++) box(0.012, 1.9, 0.075, mat(0xd8cbb2), -0.4 + k * 0.16, 0.95, E);
      box(0.82, 0.08, 0.09, mat(0xd8cbb2), 0, 1.9, E);
      break;
    }
    case 'wall_low': {
      const E = -0.37;
      box(0.8, 0.85, 0.1, mat(0xc9a874), 0, 0.425, E);
      box(0.84, 0.06, 0.16, mat(0x8a5e3a), 0, 0.88, E);
      break;
    }
    case 'wall_door': {
      const E = -0.37;
      const w = mat(0xb08a5e);
      box(0.13, 1.9, 0.08, w, -0.335, 0.95, E);
      box(0.13, 1.9, 0.08, w, 0.335, 0.95, E);
      box(0.8, 0.3, 0.08, w, 0, 1.75, E);
      box(0.56, 0.05, 0.1, mat(0x7a5236), 0, 1.6, E);
      break;
    }
    case 'wall_glass': {
      const E = -0.37;
      const fr = mat(0x7a5236);
      box(0.8, 0.5, 0.08, fr, 0, 0.25, E);
      box(0.8, 0.08, 0.08, fr, 0, 1.86, E);
      for (const x of [-0.37, 0, 0.37]) box(0.06, 1.4, 0.08, fr, x, 1.2, E);
      box(0.8, 0.05, 0.08, fr, 0, 1.2, E);
      box(0.76, 1.36, 0.02, glass(0xcfeeff, 0.3), 0, 1.18, E);
      break;
    }
    // ---- 🐠 大魚缸：放進一條自己釣過的魚 ----
    case 'aquarium': {
      box(0.72, 0.36, 0.48, mat(0x7a5236), 0, 0.18, 0);
      box(0.74, 0.03, 0.5, mat(0x5a3c26), 0, 0.375, 0);
      box(0.68, 0.05, 0.44, mat(0xe8d6a8), 0, 0.415, 0); // 沙
      box(0.68, 0.42, 0.44, glass(0x6ab8e8, 0.28), 0, 0.6, 0); // 水
      for (const [x, h] of [[-0.24, 0.26], [-0.18, 0.18], [0.25, 0.22]]) cone(0.03, h, mat(0x4f9a4a), x, 0.44 + h / 2, -0.12, 5);
      ball(0.04, mat(0xb0a898), 0.15, 0.45, 0.1);
      box(0.72, 0.03, 0.48, mat(0x5a3c26), 0, 0.825, 0);
      const fish = tankFish(opts.fish, 0.62, 0.16, 1, 0.34, 0.32);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_s': {
      // 小魚缸（放桌上）：只放得下 1～2 星的小魚
      box(0.34, 0.03, 0.22, mat(0x5a3c26), 0, 0.015, 0);
      box(0.32, 0.03, 0.2, mat(0xe8d6a8), 0, 0.045, 0);
      box(0.32, 0.24, 0.2, glass(0x8ac8f0, 0.3), 0, 0.15, 0);
      cone(0.015, 0.1, mat(0x4f9a4a), -0.1, 0.1, -0.05, 4);
      const fish = tankFish(opts.fish, 0.15, 0.07, 0.55, 0.16, 0.17);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_round': {
      // 圓形魚缸：最多放 3 星的魚
      cyl(0.26, 0.3, 0.32, mat(0x7a5236), 0, 0.16, 0, 14);
      add(new THREE.SphereGeometry(0.3, 18, 12, 0, Math.PI * 2, 0.3, Math.PI - 0.3), glass(0x7ac0ea, 0.3), 0, 0.62, 0);
      cyl(0.2, 0.2, 0.03, mat(0xe8d6a8), 0, 0.37, 0, 14);
      cone(0.02, 0.18, mat(0x4f9a4a), 0.1, 0.46, -0.06, 4);
      torus(0.12, 0.02, glass(0xe8f8ff, 0.5), 0, 0.9, 0, Math.PI * 2, 14).rotation.x = Math.PI / 2;
      const fish = tankFish(opts.fish, 0.62, 0.1, 0.85, 0.24, 0.32);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_l': {
      // 巨型水族箱：什麼魚都放得下，魚王也行（可以往上疊）
      box(0.78, 0.3, 0.6, mat(0x3a2a1a), 0, 0.15, 0);
      box(0.76, 0.06, 0.58, mat(0xe8d6a8), 0, 0.33, 0);
      box(0.76, 0.9, 0.58, glass(0x4a9ad8, 0.3), 0, 0.81, 0);
      for (const [x, h] of [[-0.3, 0.6], [-0.22, 0.42], [0.3, 0.5], [0.22, 0.32]]) cone(0.04, h, mat(0x3f8a4a), x, 0.36 + h / 2, -0.2, 5);
      for (const [x, z] of [[0.1, 0.15], [-0.12, 0.18]]) ball(0.06, mat(0xb0a898), x, 0.38, z);
      box(0.8, 0.04, 0.62, mat(0x3a2a1a), 0, 1.28, 0);
      box(0.6, 0.02, 0.4, glow(0xbfe8ff), 0, 1.255, 0); // 水族燈
      const fish = tankFish(opts.fish, 0.82, 0.2, 1.5, 0.37, 0.6);
      if (fish) g.add(fish);
      break;
    }
    // ---- 🐟 11/07 新魚缸 ----
    case 'tank_jar': {
      // 玻璃罐小魚缸（放桌上）：1 星小魚
      cyl(0.11, 0.1, 0.02, mat(0x8a6a48), 0, 0.01, 0, 12);
      cyl(0.1, 0.1, 0.02, mat(0xe8d6a8), 0, 0.03, 0, 12);
      cyl(0.105, 0.1, 0.2, glass(0x9ad4f2, 0.3), 0, 0.12, 0, 14);
      cyl(0.07, 0.08, 0.04, mat(0xc89a62), 0, 0.24, 0, 10); // 軟木塞
      cone(0.012, 0.08, mat(0x4f9a4a), 0.05, 0.08, -0.03, 4);
      const fish = tankFish(opts.fish, 0.12, 0.03, 0.42, 0.09, 0.14);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_cube': {
      // 方形桌上缸：2 星
      box(0.3, 0.03, 0.3, mat(0x3a2a1a), 0, 0.015, 0);
      box(0.28, 0.03, 0.28, mat(0xe8d6a8), 0, 0.045, 0);
      box(0.28, 0.26, 0.28, glass(0x7ec4ee, 0.28), 0, 0.17, 0);
      for (const [x, z, c] of [[-0.08, 0.06, 0xb0a898], [0.07, -0.05, 0x8f8778]]) ball(0.03, mat(c), x, 0.07, z);
      cone(0.015, 0.14, mat(0x4f9a4a), -0.09, 0.13, -0.08, 4);
      const fish = tankFish(opts.fish, 0.18, 0.06, 0.5, 0.135, 0.19);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_wood': {
      // 木框復古缸：4 隻腳的木架＋木框
      const wd = mat(0x8a5a32);
      for (const [x, z] of [[-0.3, -0.2], [0.3, -0.2], [-0.3, 0.2], [0.3, 0.2]]) box(0.05, 0.42, 0.05, wd, x, 0.21, z);
      box(0.66, 0.04, 0.46, wd, 0, 0.42, 0);
      box(0.6, 0.04, 0.4, mat(0xe8d6a8), 0, 0.46, 0);
      box(0.6, 0.4, 0.4, glass(0x6ab8e8, 0.28), 0, 0.68, 0);
      for (const [x, z] of [[-0.31, -0.21], [0.31, -0.21], [-0.31, 0.21], [0.31, 0.21]]) box(0.04, 0.44, 0.04, wd, x, 0.66, z);
      box(0.66, 0.04, 0.46, wd, 0, 0.9, 0);
      cone(0.03, 0.22, mat(0x4f9a4a), -0.2, 0.59, -0.12, 5);
      ball(0.05, mat(0xb0a898), 0.18, 0.5, 0.1);
      const fish = tankFish(opts.fish, 0.68, 0.15, 0.9, 0.29, 0.3);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_plant': {
      // 水草造景缸：低櫃＋滿滿的水草和石頭
      box(0.78, 0.36, 0.44, mat(0x2f3a2a), 0, 0.18, 0);
      box(0.76, 0.05, 0.42, mat(0x5a4a32), 0, 0.385, 0);
      box(0.76, 0.42, 0.42, glass(0x5fc0b0, 0.26), 0, 0.62, 0);
      const greens = [0x3f8a4a, 0x5aa84a, 0x2e7a50, 0x7cbc5a];
      [[-0.32, 0.3], [-0.25, 0.22], [-0.17, 0.34], [-0.06, 0.16], [0.14, 0.2], [0.24, 0.36], [0.31, 0.26]].forEach(([x, h], i) => cone(0.035, h, mat(greens[i % 4]), x, 0.41 + h / 2, -0.12 + (i % 3) * 0.04, 5));
      for (const [x, z, r] of [[0.02, 0.05, 0.07], [-0.12, 0.1, 0.045], [0.2, 0.08, 0.05]]) ball(r, mat(0x8f8778), x, 0.41 + r * 0.6, z, 1.3, 0.8, 1);
      box(0.8, 0.04, 0.44, mat(0x2f3a2a), 0, 0.85, 0);
      box(0.6, 0.02, 0.3, glow(0xd8ffe8), 0, 0.825, 0);
      const fish = tankFish(opts.fish, 0.66, 0.18, 1, 0.37, 0.32);
      if (fish) g.add(fish);
      break;
    }
    case 'tank_tube': {
      // 圓柱水族箱：高高的玻璃圓柱，氣泡往上冒
      cyl(0.3, 0.32, 0.28, mat(0x3a2a1a), 0, 0.14, 0, 18);
      cyl(0.27, 0.27, 0.04, mat(0xe8d6a8), 0, 0.3, 0, 18);
      cyl(0.27, 0.27, 1.1, glass(0x5aaee6, 0.26), 0, 0.85, 0, 20);
      cyl(0.3, 0.3, 0.06, mat(0x3a2a1a), 0, 1.43, 0, 18);
      torus(0.24, 0.015, glow(0xbfe8ff), 0, 1.39, 0).rotation.x = Math.PI / 2;
      cone(0.04, 0.5, mat(0x3f8a4a), -0.12, 0.57, -0.08, 5);
      cone(0.03, 0.34, mat(0x5aa84a), 0.1, 0.49, -0.1, 5);
      for (let i = 0; i < 6; i++) ball(0.018, glass(0xe8f8ff, 0.55), 0.14, 0.45 + i * 0.16, 0.08);
      const fish = tankFish(opts.fish, 0.9, 0.12, 1.1, 0.24, 0.5);
      if (fish) g.add(fish);
      break;
    }
    case 'koi_pond': {
      // 室內錦鯉池：地上的小池子，佔 2×2 格（往右、往後各多一格）
      const pond = new THREE.Group();
      pond.position.set(0.4, 0, -0.4);
      g.add(pond);
      const water = new THREE.Mesh(new THREE.CircleGeometry(0.62, 24), glass(0x4a9ad8, 0.45));
      water.rotation.x = -Math.PI / 2;
      water.position.y = 0.1;
      pond.add(water);
      const bed = new THREE.Mesh(new THREE.CircleGeometry(0.64, 24), mat(0x3d5a4a));
      bed.rotation.x = -Math.PI / 2;
      bed.position.y = 0.02;
      pond.add(bed);
      const stones = [0x9a9286, 0xb0a898, 0x8f8778];
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const r = 0.08 + ((i * 7) % 3) * 0.012;
        const st = new THREE.Mesh(new THREE.DodecahedronGeometry(r, 0), mat(stones[i % 3]));
        st.position.set(Math.cos(a) * 0.68, r * 0.7, Math.sin(a) * 0.68);
        st.scale.set(1.3, 0.8, 1);
        st.rotation.y = a;
        pond.add(st);
      }
      for (const [x, z] of [[-0.25, 0.2], [0.28, -0.15], [0.05, 0.32]]) {
        const pad = new THREE.Mesh(new THREE.CircleGeometry(0.09, 10, 0.3, Math.PI * 2 - 0.6), mat(0x5aa84a));
        pad.rotation.x = -Math.PI / 2;
        pad.position.set(x, 0.105, z);
        pond.add(pad);
      }
      const lotus = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.07, 6), mat(0xf5a8c8));
      lotus.position.set(-0.25, 0.14, 0.2);
      pond.add(lotus);
      const fish = tankFish(opts.fish, 0.08, 0.36, 1.2, 0.58, 0.17);
      if (fish) {
        fish.userData.swim.zk = 1; // 圓圓的池子：繞圈游
        pond.add(fish);
      }
      break;
    }
    case 'tank_wall': {
      // 整面牆水族箱：兩格寬、靠牆的大水族箱（往右多一格）
      const wall = new THREE.Group();
      wall.position.set(0.4, 0, -0.18);
      g.add(wall);
      const add2 = (geo, m, x, y, z) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(x, y, z);
        wall.add(o);
        return o;
      };
      const dark = mat(0x2a2420);
      add2(new THREE.BoxGeometry(1.5, 0.3, 0.42), dark, 0, 0.15, 0);
      add2(new THREE.BoxGeometry(1.46, 0.06, 0.4), mat(0xe8d6a8), 0, 0.33, 0);
      add2(new THREE.BoxGeometry(1.46, 1.2, 0.4), glass(0x3f8fd0, 0.3), 0, 0.96, 0);
      add2(new THREE.BoxGeometry(1.5, 0.06, 0.42), dark, 0, 1.59, 0);
      add2(new THREE.BoxGeometry(1.2, 0.02, 0.26), glow(0xbfe8ff), 0, 1.555, 0);
      const greens = [0x3f8a4a, 0x5aa84a, 0x2e7a50];
      [[-0.62, 0.7], [-0.5, 0.45], [-0.3, 0.3], [0.35, 0.55], [0.52, 0.8], [0.64, 0.4]].forEach(([x, h], i) => add2(new THREE.ConeGeometry(0.045, h, 5), mat(greens[i % 3]), x, 0.36 + h / 2, -0.1));
      for (const [x, r] of [[-0.1, 0.09], [0.12, 0.06], [0.45, 0.07]]) add2(new THREE.DodecahedronGeometry(r, 0), mat(0x8f8778), x, 0.38, 0.05);
      const fish = tankFish(opts.fish, 1.0, 0.5, 1.6, 0.71, 0.8);
      if (fish) {
        fish.userData.swim.zk = 0.2; // 水族箱很窄：前後少游一點
        wall.add(fish);
      }
      break;
    }
    // ---------- 🎫 月票家具（11/09 構圖，還沒上架） ----------
    case 'pass_eggchair': {
      // 🪺 吊籃椅：C 字形支架吊著一顆藤編蛋形籃（開口朝前），裡面一顆軟墊
      const metal = mat(0x3a3430, { metalness: 0.4, roughness: 0.5 });
      cyl(0.26, 0.3, 0.05, metal, 0.05, 0.025, -0.18, 16);
      const arc = torus(0.75, 0.035, metal, -0.2, 0.77, -0.18, Math.PI * 0.95, 20);
      arc.rotation.z = -Math.PI * 0.42;
      cyl(0.012, 0.012, 0.3, metal, 0.12, 1.42, -0.18);
      const n0 = g.children.length; // 從這裡開始是吊著的籃子（會輕輕晃）
      const rattan = mat(0xc9a46a, { side: THREE.DoubleSide });
      const egg = add(new THREE.SphereGeometry(0.4, 20, 14, Math.PI / 2 + 0.75, Math.PI * 2 - 1.5, 0.12, Math.PI * 0.84), rattan, 0.12, 0.85, -0.18);
      egg.scale.set(1, 1.25, 1);
      // 藤編的直條紋
      for (let k = 0; k < 10; k++) {
        const a = Math.PI / 2 + 0.85 + (k / 9) * (Math.PI * 2 - 1.7);
        const rib = torus(0.405, 0.008, mat(0x9a7444), 0.12, 0.85, -0.18, Math.PI * 0.84, 14);
        rib.scale.set(1, 1.25, 1);
        rib.rotation.set(0, -a, Math.PI / 2 - Math.PI * 0.42);
      }
      // 開口的圓邊
      const rim = torus(0.33, 0.025, mat(0x9a7444), 0.12, 0.83, 0.05, Math.PI * 2, 24);
      rim.scale.set(0.95, 1.35, 1);
      ball(0.3, mat(0xf3e2c8), 0.12, 0.6, -0.16, 1, 0.38, 1);
      ball(0.13, mat(0xe8a0a8), 0.04, 0.88, -0.4, 1.4, 0.9, 0.6);
      // 籃子掛在支架頂端的鉤子上：包成一組，homeRoom 讓它繞鉤子輕輕晃
      const sw = new THREE.Group();
      sw.position.set(0.12, 1.3, -0.18);
      sw.userData.sway = true;
      for (const o of g.children.slice(n0)) {
        o.position.sub(sw.position);
        sw.add(o);
      }
      g.add(sw);
      break;
    }
    case 'pass_cloudrug': {
      // ☁️ 雲朵地毯（作者 11/09：星空地毯換成這個）：奶油白、邊緣圓鼓鼓的雲朵形，軟軟的厚一點
      const cloudShape = (sx, sz) => {
        const sh = new THREE.Shape();
        for (let k = 0; k <= 140; k++) {
          const tt = (k / 140) * Math.PI * 2;
          const f = 1 + 0.16 * Math.abs(Math.sin(3.5 * tt)); // 7 個圓鼓鼓的邊
          const x = Math.cos(tt) * sx * f;
          let z = Math.sin(tt) * sz * f;
          if (z < 0) z *= 0.8; // 底邊平一點
          if (k) sh.lineTo(x, z);
          else sh.moveTo(x, z);
        }
        return sh;
      };
      const soft = { depth: 0.015, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.025, bevelSegments: 4, curveSegments: 12 };
      const base = add(new THREE.ExtrudeGeometry(cloudShape(0.6, 0.4), soft), mat(0xf3e6cc, { flatShading: false, roughness: 1 }), 0, 0.02, 0.02);
      base.rotation.x = -Math.PI / 2;
      // 上面再鋪一層小一點、更白的雲（像軟墊縫起來的樣子）
      const top = add(new THREE.ExtrudeGeometry(cloudShape(0.44, 0.28), soft), mat(0xfaf3e4, { flatShading: false, roughness: 1 }), 0.02, 0.045, 0.02);
      top.rotation.x = -Math.PI / 2;
      break;
    }
    // ---- 🎁 12 月聖誕禮盒（支持營地送的，作者 11/10：聖誕樹、薑餅屋、禮物盒堆、聖誕襪掛架） ----
    case 'box12_tree': {
      // 🎄 室內聖誕樹（大件）：木盆＋三層圓錐，掛彩球、繞燈串、樹頂星星
      const h = pot(0.22, 0.2, 0xb0473c);
      box(0.5, 0.03, 0.5, mat(0xf3ead8), 0, h + 0.015, 0);
      cyl(0.05, 0.06, 0.2, mat(0x6a4a30), 0, h + 0.1);
      const greens = [0x2f7a45, 0x358a4f, 0x3d9658];
      [[0.52, 0.62, h + 0.18], [0.42, 0.52, h + 0.55], [0.3, 0.44, h + 0.88]].forEach(([r, hh, y], i) => cone(r, hh, mat(greens[i]), 0, y + hh / 2, 0, 9));
      const top = h + 1.32;
      const ornCols = [0xd8433a, 0xf2c14e, 0x6aa8e0, 0xffffff, 0xb06ad8];
      for (let i = 0; i < 16; i++) {
        const y = h + 0.3 + (i / 16) * 0.9;
        const r = 0.5 - (i / 16) * 0.38;
        const a = i * 2.2;
        ball(0.04, mat(ornCols[i % 5], { metalness: 0.3, roughness: 0.35 }), Math.sin(a) * r, y, Math.cos(a) * r);
      }
      for (let i = 0; i < 26; i++) {
        const k = i / 26;
        const y = h + 0.24 + k * 0.95;
        const r = 0.5 - k * 0.4 + 0.02;
        const a = k * Math.PI * 7;
        ball(0.022, glow([0xffd27a, 0xff9a9a, 0xb8e4ff][i % 3]), Math.sin(a) * r, y, Math.cos(a) * r).userData.bulb = i % 3;
      }
      const sh = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
        const rr = i % 2 ? 0.05 : 0.12;
        if (i) sh.lineTo(Math.cos(a) * rr, Math.sin(a) * rr);
        else sh.moveTo(Math.cos(a) * rr, Math.sin(a) * rr);
      }
      const star = add(new THREE.ExtrudeGeometry(sh, { depth: 0.03, bevelEnabled: false }), glow(0xffe066), 0, top + 0.06, -0.015);
      star.userData.spin = true;
      break;
    }
    case 'box12_ginger': {
      // 🏠 薑餅屋（小東西）：餅乾色小屋、白色糖霜屋頂邊、糖果門窗、旁邊一個薑餅人
      const cookie = mat(0xb87a45);
      const icing = mat(0xfffaf2, { roughness: 0.6 });
      box(0.36, 0.24, 0.3, cookie, 0, 0.12, 0);
      // 屋頂下的三角形牆（前後都封起來）
      const gable = new THREE.Shape();
      gable.moveTo(-0.18, 0);
      gable.lineTo(0.18, 0);
      gable.lineTo(0, 0.16);
      gable.closePath();
      stand(gable, 0.3, cookie, 0, 0.24, 0);
      for (const s of [-1, 1]) {
        const roof = box(0.24, 0.025, 0.36, mat(0x9a5f33), s * 0.09, 0.3, 0);
        roof.rotation.z = -s * 0.75;
        const edge = box(0.025, 0.03, 0.37, icing, s * 0.175, 0.225, 0);
        edge.rotation.z = -s * 0.75;
      }
      box(0.025, 0.04, 0.34, icing, 0, 0.385, 0);
      box(0.09, 0.13, 0.01, mat(0xd8433a), 0, 0.065, 0.152);
      for (const s of [-1, 1]) box(0.06, 0.06, 0.01, mat(0x8ac4ff), s * 0.11, 0.15, 0.152);
      [0xd8433a, 0x6ac46a, 0xf2c14e, 0xff9ccf].forEach((c, i) => ball(0.018, mat(c), -0.14 + i * 0.09, 0.235, 0.155));
      // 薑餅人
      const man = mat(0xc4864a);
      ball(0.045, man, 0.27, 0.16, 0.1);
      box(0.07, 0.09, 0.03, man, 0.27, 0.085, 0.1);
      for (const s of [-1, 1]) {
        box(0.025, 0.06, 0.025, man, 0.27 + s * 0.02, 0.025, 0.1);
        const arm = box(0.06, 0.022, 0.025, man, 0.27 + s * 0.045, 0.11, 0.1);
        arm.rotation.z = s * 0.4;
      }
      for (const s of [-1, 1]) ball(0.007, mat(0x2a1a14), 0.27 + s * 0.015, 0.17, 0.14);
      for (let i = 0; i < 2; i++) ball(0.008, mat(0xd8433a), 0.27, 0.1 - i * 0.03, 0.118);
      break;
    }
    case 'box12_gifts': {
      // 🎁 禮物盒堆（小東西）：大中小三個禮物盒疊在一起，緞帶蝴蝶結
      const stackBox = (w, h, c, rib, x, y, z, ry) => {
        const b = box(w, h, w, mat(c), x, y + h / 2, z);
        b.rotation.y = ry;
        const r1 = box(w * 1.02, h * 1.02, w * 0.16, mat(rib), x, y + h / 2, z);
        const r2 = box(w * 0.16, h * 1.02, w * 1.02, mat(rib), x, y + h / 2, z);
        r1.rotation.y = r2.rotation.y = ry;
        for (const s of [-1, 1]) {
          const bow = torus(w * 0.12, w * 0.035, mat(rib), x + s * w * 0.1, y + h + w * 0.06, z, Math.PI * 2, 10);
          bow.rotation.set(Math.PI / 2, 0, s * 0.6 + ry);
        }
      };
      stackBox(0.34, 0.24, 0xd8433a, 0xf2c14e, 0, 0, 0, 0.2);
      stackBox(0.24, 0.17, 0x2f9a5a, 0xffffff, 0.02, 0.24, -0.01, -0.3);
      stackBox(0.15, 0.12, 0x6aa8e0, 0xd8433a, -0.01, 0.41, 0.01, 0.5);
      stackBox(0.16, 0.13, 0xf2c14e, 0xd8433a, 0.27, 0, 0.12, 0.7);
      break;
    }
    case 'box12_stocking': {
      // 🧦 聖誕襪掛架（小東西）：木頭小架子，橫桿掛三隻聖誕襪、上面一圈綠葉和小燈
      const wood = mat(0x8a5a36);
      for (const s of [-1, 1]) box(0.04, 0.62, 0.04, wood, s * 0.3, 0.31, 0);
      box(0.18, 0.03, 0.18, wood, -0.3, 0.015, 0);
      box(0.18, 0.03, 0.18, wood, 0.3, 0.015, 0);
      box(0.66, 0.035, 0.04, wood, 0, 0.6, 0);
      for (let i = 0; i < 9; i++) ball(0.035, mat(i % 2 ? 0x2f7a45 : 0x3d9658), -0.28 + i * 0.07, 0.63, 0.01);
      for (let i = 0; i < 5; i++) ball(0.016, glow([0xffd27a, 0xff9a9a, 0xb8e4ff][i % 3]), -0.24 + i * 0.12, 0.66, 0.04).userData.bulb = i % 3;
      [[0xd8433a, -0.18], [0x2f9a5a, 0], [0x6aa8e0, 0.18]].forEach(([c, x]) => {
        box(0.004, 0.06, 0.004, mat(0xf3ead8), x, 0.56, 0);
        box(0.1, 0.17, 0.05, mat(c), x, 0.43, 0);
        box(0.13, 0.06, 0.05, mat(c), x + 0.025, 0.34, 0);
        box(0.12, 0.045, 0.06, mat(0xfffaf2), x, 0.52, 0);
        ball(0.018, mat(0xfffaf2), x + 0.08, 0.34, 0.02);
      });
      break;
    }
    case 'pass_glowtree': {
      // 🌳 發光室內小樹：陶盆＋彎彎的樹幹，樹冠裡掛滿會亮的小燈球（按 E 換顏色）
      const h = pot(0.2, 0.26, 0xe8dccb);
      const bark = mat(0x6a4a30);
      const t1 = cyl(0.04, 0.06, 0.6, bark, 0.02, h + 0.3);
      t1.rotation.z = -0.12;
      const t2 = cyl(0.025, 0.035, 0.35, bark, -0.1, h + 0.62);
      t2.rotation.z = 0.6;
      const tones = [0xb8d8a8, 0xa8cfa0, 0xc8e4b4];
      const crowns = [[0.06, 1.05, 0, 0.3], [-0.2, 0.95, 0.05, 0.22], [0.24, 0.92, -0.05, 0.2], [0, 1.25, -0.05, 0.2]];
      crowns.forEach(([x, y, z, r], i) => {
        const b = ball(r, mat(tones[i % 3], { emissive: 0xfff0c0, emissiveIntensity: 0.18 }), x, y, z);
        b.scale.y = 0.85;
      });
      // 小燈球貼在樹冠表面，四面八方都有
      const bulbs = [0xffd27a, 0xffb8e0, 0xb8e4ff, 0xfff1a8];
      for (let i = 0; i < 24; i++) {
        const v = -0.55 + (((i * 37) % 100) / 100) * 1.45; // 高低
        const ang = i * 2.39996;
        const h = Math.sqrt(Math.max(0, 1 - v * v));
        ball(0.032, glow(bulbs[i % 4]), 0.03 + Math.cos(ang) * h * 0.46, 1.04 + v * 0.36, Math.sin(ang) * h * 0.34).userData.bulb = i % 4; // 按 E 換顏色用
      }
      break;
    }
    case 'pass_gramophone': {
      // 📀 唱片機：木頭小櫃子上一台黑膠轉盤＋金色大喇叭（按 E 播音樂）
      const wood = mat(0x7a4a2a);
      box(0.56, 0.42, 0.42, wood, 0, 0.21, 0);
      box(0.6, 0.04, 0.46, mat(0x5a3420), 0, 0.44, 0);
      for (const sx of [-1, 1]) box(0.2, 0.2, 0.01, mat(0x5a3420), sx * 0.13, 0.22, 0.215);
      for (const sx of [-1, 1]) ball(0.018, mat(0xd9a84a, { metalness: 0.6, roughness: 0.3 }), sx * 0.05, 0.22, 0.225);
      box(0.4, 0.06, 0.34, mat(0x3a2418), -0.04, 0.49, 0);
      cyl(0.15, 0.15, 0.012, mat(0x141414), -0.06, 0.528, 0.01, 24);
      cyl(0.045, 0.045, 0.014, mat(0xd84a4a), -0.06, 0.53, 0.01, 12);
      const arm = box(0.02, 0.015, 0.18, mat(0xc0c0c0, { metalness: 0.6 }), 0.1, 0.545, 0.0);
      arm.rotation.y = 0.5;
      const gold = mat(0xd9a84a, { metalness: 0.6, roughness: 0.3 });
      const neck = cyl(0.018, 0.022, 0.32, gold, 0.17, 0.66, -0.1);
      neck.rotation.x = 0.25;
      // 大喇叭：開口朝前上方
      const horn = add(new THREE.CylinderGeometry(0.22, 0.02, 0.42, 20, 1, true), mat(0xd9a84a, { metalness: 0.6, roughness: 0.3, side: THREE.DoubleSide }), 0.15, 0.93, 0.02);
      horn.rotation.x = 0.85;
      horn.rotation.z = -0.15;
      const lip = add(new THREE.TorusGeometry(0.22, 0.012, 6, 20), gold, 0.15 + 0.03, 0.93 + 0.14, 0.02 + 0.16);
      lip.rotation.x = 0.85 - Math.PI / 2;
      lip.rotation.z = -0.15;
      break;
    }
    case 'pass_chandelier': {
      // 💎 水晶吊燈：金色圓環＋垂下來的水晶，鏈子吊在半空（按 E 開關）
      const gold = mat(0xd9a84a, { metalness: 0.6, roughness: 0.3 });
      const Y = 1.85;
      cyl(0.01, 0.01, 0.7, gold, 0, Y + 0.45);
      const ring = torus(0.32, 0.025, gold, 0, Y, 0, Math.PI * 2, 24);
      ring.rotation.x = Math.PI / 2;
      const ring2 = torus(0.18, 0.02, gold, 0, Y + 0.16, 0, Math.PI * 2, 20);
      ring2.rotation.x = Math.PI / 2;
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const arm = cyl(0.012, 0.012, 0.36, gold, Math.cos(a) * 0.16, Y + 0.08, Math.sin(a) * 0.16);
        arm.rotation.set(Math.sin(a) * 0.9, 0, -Math.cos(a) * 0.9);
        cyl(0.03, 0.03, 0.06, mat(0xf3ead8), Math.cos(a) * 0.32, Y + 0.05, Math.sin(a) * 0.32);
        ball(0.035, glow(0xffe6a0), Math.cos(a) * 0.32, Y + 0.1, Math.sin(a) * 0.32);
      }
      const crystal = glass(0xdff2ff, 0.65);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2 + 0.26;
        const r = i % 2 ? 0.3 : 0.2;
        const len = i % 2 ? 0.16 : 0.24;
        cyl(0.003, 0.003, len, gold, Math.cos(a) * r, Y - len / 2, Math.sin(a) * r, 4);
        const c = add(new THREE.OctahedronGeometry(0.035, 0), crystal, Math.cos(a) * r, Y - len - 0.03, Math.sin(a) * r);
        c.scale.y = 1.7;
      }
      add(new THREE.OctahedronGeometry(0.06, 0), crystal, 0, Y - 0.32, 0).scale.y = 1.8;
      break;
    }
    case 'pass_canopybed': {
      // 🛏️ 四柱紗帳床：比睡鋪大一點，四根木柱上掛著半透明的紗帳
      const z0 = -0.3;
      const wood = mat(0xe8dccb);
      box(0.86, 0.16, 1.46, wood, 0, 0.12, z0);
      box(0.82, 0.12, 1.4, mat(0xfaf3e6), 0, 0.26, z0);
      box(0.84, 0.06, 0.82, mat(0xb8a0d8), 0, 0.33, 0.02);
      ball(0.13, mat(0xffffff), -0.18, 0.37, -0.82, 1.4, 0.6, 1);
      ball(0.13, mat(0xffffff), 0.18, 0.37, -0.82, 1.4, 0.6, 1);
      box(0.9, 0.7, 0.08, wood, 0, 0.45, -1.02);
      const H = 1.85;
      const posts = [[-0.43, 0.42], [0.43, 0.42], [-0.43, -1.02], [0.43, -1.02]];
      for (const [x, z] of posts) {
        cyl(0.03, 0.035, H, wood, x, H / 2, z, 8);
        ball(0.045, wood, x, H + 0.02, z);
      }
      for (const z of [0.42, -1.02]) box(0.9, 0.05, 0.05, wood, 0, H - 0.02, z);
      for (const x of [-0.43, 0.43]) box(0.05, 0.05, 1.48, wood, x, H - 0.02, z0 + 0.0);
      // 紗帳：頂上一片＋四個角綁起來的布
      const veil = mat(0xffffff, { transparent: true, opacity: 0.35, side: THREE.DoubleSide, depthWrite: false, flatShading: false });
      box(0.9, 0.01, 1.48, veil, 0, H - 0.04, z0 + 0.0);
      for (const [x, z] of posts) {
        const curtain = add(new THREE.CylinderGeometry(0.07, 0.07, H - 0.25, 10, 1, true), veil, x * 0.94, (H - 0.25) / 2 + 0.2, z + (z > 0 ? -0.04 : 0.04));
        curtain.scale.z = 0.7;
        add(new THREE.ConeGeometry(0.12, 0.25, 10, 1, true), veil, x * 0.94, 0.3, z + (z > 0 ? -0.04 : 0.04));
        torus(0.06, 0.012, mat(0xd9a84a), x * 0.94, 0.95, z + (z > 0 ? -0.04 : 0.04)).rotation.x = Math.PI / 2;
      }
      break;
    }
    // ---------- 🌅 早安卡限定小家具（11/09） ----------
    case 'login_lantern': {
      // 🏮 星星紙燈籠：圓圓的米色紙燈籠，表面挖了小星星，裡面透出暖光，掛在小木架上
      const wood = mat(0x7a5236);
      box(0.05, 0.62, 0.05, wood, -0.16, 0.31, 0);
      box(0.24, 0.04, 0.05, wood, -0.06, 0.6, 0);
      cyl(0.006, 0.006, 0.1, mat(0x5a3c26), 0.05, 0.53, 0);
      const paper = mat(0xf6e4c0, { emissive: 0xffb860, emissiveIntensity: 0.55, flatShading: false });
      const l = ball(0.13, paper, 0.05, 0.36, 0);
      l.scale.y = 1.12;
      for (const y of [0.22, 0.5]) torus(0.07, 0.012, mat(0xc9533c), 0.05, y, 0).rotation.x = Math.PI / 2;
      for (const [a, y] of [[0.3, 0.38], [1.6, 0.32], [2.6, 0.42], [-0.9, 0.3], [-2.0, 0.4]]) {
        const st = add(new THREE.ExtrudeGeometry(star(0.028), { depth: 0.004, bevelEnabled: false }), glow(0xfff1b8), 0.05 + Math.sin(a) * 0.131, y, Math.cos(a) * 0.131);
        st.rotation.y = a;
      }
      cyl(0.022, 0.022, 0.04, mat(0xc9533c), 0.05, 0.505, 0);
      break;
    }
    case 'login_terrarium': {
      // 🪴 玻璃小花園：木底座＋玻璃圓罩，裡面有青苔、小蘑菇、小石頭
      cyl(0.17, 0.19, 0.06, mat(0x8a5e3a), 0, 0.03, 0, 18);
      cyl(0.15, 0.15, 0.03, mat(0x4f8a3c, { flatShading: false }), 0, 0.075, 0, 18);
      ball(0.05, mat(0x6aa84f), -0.06, 0.08, 0.03, 1, 0.5, 1);
      ball(0.04, mat(0x5a9a45), 0.05, 0.08, -0.05, 1, 0.5, 1);
      for (const [x, z, h, c] of [[0.04, 0.05, 0.08, 0xe8584a], [-0.03, -0.05, 0.06, 0xf3ecdf], [0.08, -0.01, 0.05, 0xe8584a]]) {
        cyl(0.008, 0.01, h, mat(0xf3ead8), x, 0.09 + h / 2, z, 6);
        dome(0.028, mat(c), x, 0.09 + h, z, 0.7);
      }
      add(new THREE.DodecahedronGeometry(0.03, 0), mat(0x9a9488), -0.08, 0.1, -0.02);
      const dm = add(new THREE.SphereGeometry(0.16, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass(0xdff2ff, 0.25), 0, 0.09, 0);
      dm.scale.y = 1.35;
      ball(0.02, mat(0x8a5e3a), 0, 0.31, 0);
      break;
    }
    case 'login_candle': {
      // 🕯️ 香氛蠟燭罐：玻璃罐裡一根奶油色蠟燭，小火苗＋木蓋放旁邊、乾燥花一小束
      add(new THREE.CylinderGeometry(0.075, 0.075, 0.13, 18, 1, true), glass(0xf3d9b0, 0.4), 0, 0.065, 0);
      cyl(0.075, 0.075, 0.01, glass(0xf3d9b0, 0.5), 0, 0.005, 0, 18);
      cyl(0.068, 0.068, 0.08, mat(0xf6ead2, { flatShading: false }), 0, 0.045, 0, 18);
      cyl(0.003, 0.003, 0.025, mat(0x2a1a14), 0, 0.1, 0, 4);
      const fl = add(new THREE.ConeGeometry(0.012, 0.04, 8), glow(0xffc46b), 0, 0.13, 0);
      fl.scale.set(1, 1, 1);
      cyl(0.08, 0.08, 0.02, mat(0x8a5e3a), 0.13, 0.01, 0.05, 18);
      for (const [x, z, c] of [[-0.11, 0.04, 0xb8a0d8], [-0.12, 0.0, 0xe8b0c0], [-0.1, -0.03, 0xf3ecdf]]) {
        const st = cyl(0.003, 0.003, 0.14, mat(0x6a8a4a), x, 0.07, z, 4);
        st.rotation.z = 0.25;
        ball(0.015, mat(c), x - 0.018, 0.14, z);
      }
      break;
    }
    case 'login_foxpillow': {
      // 🦊 狐狸抱枕：橘色圓圓的狐狸臉抱枕，白色臉頰、三角耳朵
      const orange = mat(0xf08a3c);
      const white = mat(0xfaf3e6);
      const head = ball(0.24, orange, 0, 0.22, 0, 1, 0.9, 0.55);
      head.rotation.x = -0.15;
      for (const sx of [-1, 1]) {
        const ear = cone(0.08, 0.16, orange, sx * 0.15, 0.43, -0.01, 4);
        ear.rotation.z = -sx * 0.35;
        const ein = cone(0.045, 0.09, mat(0x2a1a14), sx * 0.15, 0.42, 0.03, 4);
        ein.rotation.z = -sx * 0.35;
        ball(0.1, white, sx * 0.1, 0.15, 0.08, 1.2, 0.8, 0.5);
      }
      for (const sx of [-1, 1]) {
        ball(0.022, mat(0x2a1a14), sx * 0.08, 0.25, 0.125);
        ball(0.025, mat(0xffa3ad), sx * 0.13, 0.19, 0.115, 1, 0.6, 0.4);
      }
      ball(0.022, mat(0x2a1a14), 0, 0.19, 0.135);
      break;
    }
    // ======== 🍳 11/14 廚房 ========
    case 'k_counter': {
      // 奶油白櫃子＋木檯面＋小水槽、水龍頭（上面還能放小東西）
      box(0.7, 0.56, 0.5, mat(0xf4ecdc), 0, 0.28);
      box(0.74, 0.06, 0.54, mat(0xb98a5e), 0, 0.59);
      box(0.26, 0.02, 0.24, mat(0x9aa8b0), 0.14, 0.625, 0); // 水槽
      cyl(0.015, 0.015, 0.16, mat(0xc8ccd0), 0.14, 0.7, -0.17);
      box(0.015, 0.015, 0.1, mat(0xc8ccd0), 0.14, 0.77, -0.12);
      for (const x of [-0.18, 0.18]) {
        box(0.3, 0.42, 0.01, mat(0xa8d8cc), x, 0.29, 0.255); // 櫃門（蒂芬妮藍）
        ball(0.02, mat(0xf2c14e), x + (x < 0 ? 0.1 : -0.1), 0.38, 0.265);
      }
      break;
    }
    case 'k_gasstove': {
      // 矮櫃上一台雙口爐，一口放著小湯鍋
      box(0.66, 0.5, 0.5, mat(0xfbd3d6), 0, 0.25);
      box(0.68, 0.05, 0.52, mat(0xeae6de), 0, 0.525);
      for (const x of [-0.16, 0.16]) {
        torus(0.08, 0.012, mat(0x3a3a40), x, 0.56, 0, Math.PI * 2, 14).rotation.x = Math.PI / 2;
        cyl(0.03, 0.03, 0.01, glow(0x6ab0ff), x, 0.555, 0);
        ball(0.025, mat(0x3a3a40), x, 0.4, 0.26);
      }
      cyl(0.1, 0.09, 0.12, mat(0xe85a5a), 0.16, 0.63, 0); // 小湯鍋
      cyl(0.105, 0.105, 0.015, mat(0xffffff), 0.16, 0.695, 0);
      box(0.6, 0.18, 0.01, mat(0xffffff), 0, 0.3, 0.255);
      break;
    }
    case 'k_hearth': {
      // 紅磚灶台＋柴火口（會亮）＋大鐵鍋＋小煙囪
      const brick = mat(0xb5553f);
      const mortar = mat(0xe8d6c0);
      box(0.72, 0.5, 0.52, brick, 0, 0.25);
      for (const y of [0.12, 0.25, 0.38]) box(0.73, 0.012, 0.53, mortar, 0, y);
      box(0.76, 0.05, 0.56, mortar, 0, 0.525);
      box(0.22, 0.16, 0.02, mat(0x2a1a14), -0.14, 0.15, 0.26);
      box(0.16, 0.08, 0.02, glow(0xff8a3c), -0.14, 0.12, 0.265); // 柴火
      dome(0.16, mat(0x3a3a40), 0.12, 0.55, 0, 0.6).rotation.x = Math.PI; // 大鐵鍋
      cyl(0.17, 0.17, 0.02, mat(0x5a4a40), 0.12, 0.56, 0);
      box(0.12, 0.5, 0.12, brick, -0.26, 0.8, -0.18); // 煙囪
      break;
    }
    case 'k_oven': {
      // 圓圓的復古小烤箱（奶油色），玻璃窗會亮
      box(0.56, 0.5, 0.46, mat(0xfff1d0), 0, 0.27);
      box(0.6, 0.04, 0.5, mat(0xe8c27a), 0, 0.535);
      box(0.36, 0.22, 0.01, glow(0xffb45a), -0.04, 0.3, 0.235);
      box(0.4, 0.26, 0.008, mat(0xe8c27a), -0.04, 0.3, 0.232);
      for (const y of [0.42, 0.34, 0.26]) ball(0.022, mat(0x9a6a40), 0.2, y, 0.24);
      box(0.3, 0.02, 0.02, mat(0xc8a070), -0.04, 0.44, 0.25); // 把手
      for (const [x, z] of [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]]) cyl(0.025, 0.02, 0.03, mat(0x9a6a40), x, 0.015, z);
      break;
    }
    case 'k_dishrack': {
      // 小木架上直立一排小盤子＋兩個碗
      const w = mat(0xb98a5e);
      box(0.32, 0.02, 0.14, w, 0, 0.01);
      for (const x of [-0.15, 0.15]) box(0.02, 0.14, 0.14, w, x, 0.07);
      [0xffffff, 0xa8d8cc, 0xfbd3d6, 0xffffff].forEach((c, i) => {
        const d = cyl(0.07, 0.07, 0.012, mat(c), -0.09 + i * 0.06, 0.09, 0, 14);
        d.rotation.z = Math.PI / 2;
      });
      dome(0.05, mat(0xf2c14e), 0.1, 0.03, 0.09, 0.8).rotation.x = Math.PI;
      break;
    }
    case 'k_dtable_s': {
      // 小圓餐桌（奶油白桌巾）＋前後兩張小椅子
      // 11/14 作者：坐上去不能卡到桌子 → 桌面小一點、椅子往外（坐著的身體剛好在桌邊外面）
      cyl(0.2, 0.2, 0.04, mat(0xb98a5e), 0, 0.4, 0, 18).userData.tableTop = true;
      cyl(0.21, 0.23, 0.06, mat(0xfff6e8), 0, 0.37, 0, 18);
      cyl(0.03, 0.03, 0.38, mat(0x8a5a36), 0, 0.19);
      cyl(0.13, 0.15, 0.03, mat(0x8a5a36), 0, 0.015, 0, 12);
      for (const s of [1, -1]) chair(0, s * 0.5, s);
      break;
    }
    case 'k_dtable_l': {
      // 長餐桌（兩格寬）＋紅格子桌巾＋四張椅子
      const cx = 0.4;
      const wood = mat(0x9a6a40);
      box(1.36, 0.05, 0.38, wood, cx, 0.4).userData.tableTop = true;
      box(1.0, 0.012, 0.4, mat(0xe86a6a), cx, 0.43);
      for (let i = 0; i < 5; i++) box(0.04, 0.014, 0.41, mat(0xffffff), cx - 0.4 + i * 0.2, 0.432);
      for (const [x, z] of [[-0.22, -0.14], [1.02, -0.14], [-0.22, 0.14], [1.02, 0.14]]) box(0.05, 0.38, 0.05, wood, x, 0.19, z);
      for (const x of [0, 0.8]) for (const s of [1, -1]) chair(x, s * 0.5, s);
      break;
    }
    case 'xm_sleigh': {
      // 🛷 聖誕老人雪橇擺飾：紅色小雪橇、金色彎彎的滑板、後面一袋禮物、前面一顆鈴鐺
      const red = mat(0xc8302a);
      const gold = mat(0xe8c25a);
      const wht = mat(0xfaf7f0);
      box(0.56, 0.16, 0.3, red, 0, 0.2, 0); // 車身
      box(0.12, 0.22, 0.3, red, -0.24, 0.33, 0); // 後面高起來的椅背
      box(0.58, 0.03, 0.32, wht, 0, 0.29, 0); // 白色邊
      for (const s of [-1, 1]) {
        box(0.6, 0.025, 0.03, gold, 0, 0.04, s * 0.13); // 滑板
        torus(0.06, 0.014, gold, 0.3, 0.1, s * 0.13, Math.PI, 10).rotation.z = -Math.PI / 2; // 前面捲起來
        for (const x of [-0.18, 0.12]) cyl(0.012, 0.012, 0.1, gold, x, 0.09, s * 0.13, 6);
      }
      // 🛷 12/8 可以坐 1 人：座位在椅背前面，禮物袋和小禮物挪到前半段（不然會坐進袋子裡）
      ball(0.1, mat(0x8a5a34), 0.17, 0.36, 0, 1, 0.9, 1); // 一袋禮物
      cyl(0.025, 0.035, 0.045, mat(0x5a3a22), 0.17, 0.46, 0, 8);
      box(0.07, 0.07, 0.07, mat(0x3a9a58), 0.06, 0.33, 0.09); // 綠色小禮物
      box(0.06, 0.06, 0.06, mat(0x3a7ae0), 0.06, 0.32, -0.09); // 藍色小禮物
      box(0.072, 0.015, 0.072, gold, 0.06, 0.37, 0.09);
      ball(0.035, gold, 0.3, 0.27, 0); // 鈴鐺
      break;
    }
    case 'xm_cane': {
      // 🍭 拐杖糖小燈：紅白條紋的拐杖糖立在小雪堆上，彎鉤下吊一顆暖黃小燈
      const red = mat(0xd8433a);
      const wht = mat(0xfffaf2);
      add(new THREE.SphereGeometry(0.16, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xf4f8ff), 0, 0, 0).scale.y = 0.4;
      for (let i = 0; i < 8; i++) cyl(0.035, 0.035, 0.07, i % 2 ? red : wht, 0, 0.07 + i * 0.07, 0, 10);
      const hook = torus(0.1, 0.035, red, -0.1, 0.62, 0, Math.PI, 12);
      hook.userData.cane = 1;
      ball(0.04, glow(0xffd27a), -0.2, 0.52, 0).userData.bulb = 0;
      cyl(0.006, 0.006, 0.06, mat(0x4a3a2a), -0.2, 0.58, 0, 4);
      break;
    }
    case 'xm_wreath': {
      // 💚 聖誕花圈：木頭小畫架上立著一圈綠葉花圈，紅蝴蝶結＋小莓果
      const w = mat(0x9a6a40);
      for (const s of [-1, 1]) {
        const leg = box(0.03, 0.7, 0.03, w, s * 0.16, 0.33, 0.04);
        leg.rotation.z = s * 0.12;
      }
      box(0.03, 0.62, 0.03, w, 0, 0.3, -0.12).rotation.x = -0.3;
      box(0.36, 0.03, 0.06, w, 0, 0.2, 0.06);
      const leaves = [0x2f7a45, 0x3d9658, 0x267040];
      for (let i = 0; i < 18; i++) {
        const a = (i / 18) * Math.PI * 2;
        ball(0.055, mat(leaves[i % 3]), Math.cos(a) * 0.17, 0.46 + Math.sin(a) * 0.17, 0.08, 1, 1, 0.6);
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 + 0.3;
        ball(0.022, mat(0xd8433a), Math.cos(a) * 0.19, 0.46 + Math.sin(a) * 0.19, 0.12);
      }
      for (const s of [-1, 1]) {
        const lobe = cone(0.06, 0.12, mat(0xd8433a), s * 0.06, 0.3, 0.13, 10);
        lobe.rotation.z = s * Math.PI / 2;
      }
      ball(0.03, mat(0xb02a24), 0, 0.3, 0.14);
      break;
    }
    case 'xm_snowman': {
      // ⛄ 揮手雪人：兩顆雪球＋紅帽子、綠圍巾、紅蘿蔔鼻子；有人走近就舉起樹枝手揮一揮
      const snow = mat(0xfbfdff);
      ball(0.2, snow, 0, 0.19, 0);
      ball(0.15, snow, 0, 0.47, 0);
      face(0, 0.5, 0, 0.15, { spread: 0.33 });
      cone(0.025, 0.1, mat(0xf08a3c), 0, 0.48, 0.17, 6).rotation.x = Math.PI / 2;
      const hat = cone(0.12, 0.2, mat(0xd8433a), 0, 0.68, -0.01, 10);
      hat.rotation.x = -0.15;
      ball(0.03, snow, 0, 0.78, -0.03);
      add(new THREE.TorusGeometry(0.11, 0.02, 6, 14), mat(0xfbfdff), 0, 0.6, 0).rotation.x = Math.PI / 2;
      add(new THREE.TorusGeometry(0.13, 0.03, 6, 16), mat(0x2f7a45), 0, 0.36, 0).rotation.x = Math.PI / 2;
      box(0.05, 0.12, 0.02, mat(0x2f7a45), 0.08, 0.28, 0.13).rotation.z = 0.2;
      for (const y of [0.24, 0.13]) ball(0.018, mat(0x3a2a1a), 0, y, 0.195);
      const stick = (s) => {
        const arm = new THREE.Group();
        arm.position.set(s * 0.17, 0.4, 0);
        g.add(arm);
        const b = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.015, 0.24, 5), mat(0x6a4a30));
        b.position.set(s * 0.1, 0.06, 0);
        b.rotation.z = s * -1.1;
        arm.add(b);
        return arm;
      };
      stick(-1);
      const wave = stick(1);
      g.userData.tick = (dt, t) => {
        const want = g.userData.near ? 1 : 0.5; // 作者 11/27「揮手雪人根本沒在揮手」：平常也輕輕揮，有人走近揮更大
        g.userData.w = (g.userData.w ?? 0) + (want - (g.userData.w ?? 0)) * Math.min(1, dt * 4);
        wave.rotation.z = g.userData.w * (0.9 + Math.sin(t * 8) * 0.35);
      };
      break;
    }
    case 'xm_reindeer': {
      // 🦌 麋鹿搖搖馬：木頭弧形底座上一隻胖胖小麋鹿，紅鼻子、紅馬鞍；坐上去會前後搖（homeRoom 的小搖椅那套）
      const wood = mat(0xc08a5a);
      for (const s of [-1, 1]) {
        const rk = torus(0.7, 0.022, wood, s * 0.16, 0.72, 0, 0.9, 8);
        rk.rotation.set(0, Math.PI / 2, -Math.PI / 2 - 0.45);
      }
      for (const z of [-0.2, 0.2]) box(0.36, 0.03, 0.04, wood, 0, 0.06, z);
      const fur = mat(0xa8784e);
      ball(0.17, fur, 0, 0.3, 0, 1, 0.8, 1.4);
      for (const [x, z] of [[-0.09, -0.15], [0.09, -0.15], [-0.09, 0.15], [0.09, 0.15]]) cyl(0.03, 0.03, 0.14, fur, x, 0.14, z, 6);
      ball(0.11, fur, 0, 0.48, 0.24);
      ball(0.035, glow(0xff5a4a), 0, 0.47, 0.35);
      face(0, 0.5, 0.24, 0.11, { spread: 0.4 });
      for (const s of [-1, 1]) {
        const an = cyl(0.012, 0.012, 0.16, mat(0x6a4a30), s * 0.06, 0.62, 0.22, 5);
        an.rotation.z = s * -0.4;
        const tip = cyl(0.01, 0.01, 0.08, mat(0x6a4a30), s * 0.11, 0.68, 0.22, 5);
        tip.rotation.z = s * 0.6;
      }
      box(0.22, 0.05, 0.22, mat(0xd8433a), 0, 0.42, -0.02);
      ball(0.04, mat(0xfbfdff), 0, 0.33, -0.25);
      break;
    }
    case 'xm_sleighchair': {
      // 🛷 聖誕雪橇椅：兩格寬的紅色雪橇，金色滑板往前捲起，裡面奶油色坐墊，兩個人可以一起坐
      const cx = 0.4;
      const red = mat(0xc8322c);
      const gold = mat(0xe0b44a, { metalness: 0.5, roughness: 0.35 });
      box(1.12, 0.18, 0.46, red, cx, 0.2, -0.02);
      box(1.12, 0.36, 0.08, red, cx, 0.36, -0.22);
      for (const s of [-1, 1]) box(0.06, 0.26, 0.46, red, cx + s * 0.56, 0.3, -0.02);
      box(1.02, 0.06, 0.38, mat(0xfff1d0), cx, 0.31, 0.0);
      for (const z of [-0.16, 0.16]) {
        box(1.2, 0.025, 0.03, gold, cx, 0.03, z);
        const curl = torus(0.08, 0.015, gold, cx + 0.62, 0.11, z, Math.PI * 1.2, 10);
        curl.rotation.z = -0.6;
        for (const x of [-0.35, 0.35]) box(0.025, 0.1, 0.025, gold, cx + x, 0.08, z);
      }
      box(1.14, 0.03, 0.09, gold, cx, 0.55, -0.22);
      for (const x of [-0.3, 0.3]) ball(0.06, mat(0x2f7a45), cx + x, 0.56, -0.24, 1.2, 0.8, 0.6);
      ball(0.03, mat(0xd8433a), cx, 0.58, -0.2);
      break;
    }
    case 'xm_arch': {
      // 💡 燈串拱門：細細的木拱門（走得過去），掛綠葉和一串暖色小燈，燈慢慢變亮變暗
      const w = mat(0x8a6a4a);
      for (const s of [-1, 1]) cyl(0.025, 0.03, 0.9, w, s * 0.36, 0.45, 0, 6);
      const top = torus(0.36, 0.025, w, 0, 0.9, 0, Math.PI, 14);
      top.rotation.z = 0;
      const leaf = [0x2f7a45, 0x3d9658];
      const bulbs = [];
      for (let i = 0; i <= 16; i++) {
        const a = (i / 16) * Math.PI;
        ball(0.04, mat(leaf[i % 2]), Math.cos(a) * 0.36, 0.9 + Math.sin(a) * 0.36, 0, 1, 1, 0.7);
        if (i % 2) {
          const b = ball(0.022, new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xff9a9a, 0xb8e4ff, 0xa8f0b0][i % 4] }), Math.cos(a) * 0.34, 0.86 + Math.sin(a) * 0.34, 0.05);
          b.userData.base = b.material.color.clone();
          b.userData.ph = i * 0.5;
          bulbs.push(b);
        }
      }
      for (const s of [-1, 1]) for (let k = 0; k < 4; k++) ball(0.035, mat(leaf[k % 2]), s * 0.37, 0.2 + k * 0.2, 0.02, 1, 1, 0.7);
      g.userData.tick = (dt, t) => {
        for (const b of bulbs) b.material.color.copy(b.userData.base).multiplyScalar(0.55 + 0.45 * (0.5 + 0.5 * Math.sin(t * 1.2 + b.userData.ph))); // 慢慢變亮變暗
      };
      break;
    }
    case 'box12_lux': {
      // 🌟 豪華聖誕樹（贊助大件，作者 11/16：要比一般的更高級、燈會閃）：比一般的大一圈、枝頭有雪、金色彩帶繞圈、
      //    40 顆燈一閃一閃（按 E 換燈色）、頂端星星發光慢慢轉、樹下禮物盒輕輕跳
      const h = 0.06;
      cyl(0.3, 0.34, 0.06, mat(0xc9a24a, { metalness: 0.5, roughness: 0.35 }), 0, 0.03);
      cyl(0.06, 0.07, 0.2, mat(0x6a4a30), 0, h + 0.1);
      const greens = [0x23683b, 0x2b7845, 0x34884f, 0x3d9658];
      const tiers = [[0.66, 0.6, h + 0.16], [0.54, 0.55, h + 0.52], [0.42, 0.5, h + 0.86], [0.29, 0.44, h + 1.16]];
      tiers.forEach(([r, hh, y], i) => {
        cone(r, hh, mat(greens[i]), 0, y + hh / 2, 0, 12);
        // 枝頭積雪：每層下緣一圈小白點
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2 + i * 0.4;
          ball(0.03, mat(0xffffff), Math.sin(a) * r * 0.93, y + 0.03, Math.cos(a) * r * 0.93, 1.4, 0.5, 1.4);
        }
      });
      const top = h + 1.62;
      // 金色彩帶（一圈一圈往上繞）
      const pts = [];
      for (let i = 0; i <= 80; i++) {
        const k = i / 80;
        const a = k * Math.PI * 7;
        const r = 0.62 - k * 0.5 + 0.03;
        pts.push(new THREE.Vector3(Math.sin(a) * r, h + 0.22 + k * 1.3, Math.cos(a) * r));
      }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.012, 5), mat(0xf2c14e, { metalness: 0.6, roughness: 0.3, emissive: 0x6a4a10 }));
      const ornCols = [0xd8433a, 0xf2c14e, 0x6aa8e0, 0xffffff, 0xb06ad8, 0xff8fb8];
      for (let i = 0; i < 22; i++) {
        const k = i / 22;
        const a = i * 2.4;
        const r = 0.6 - k * 0.48;
        ball(0.045, mat(ornCols[i % 6], { metalness: 0.45, roughness: 0.25 }), Math.sin(a) * r, h + 0.28 + k * 1.2, Math.cos(a) * r);
      }
      const bulbs = [];
      for (let i = 0; i < 40; i++) {
        const k = i / 40;
        const a = k * Math.PI * 9 + 1;
        const r = 0.6 - k * 0.5 + 0.025;
        const b = ball(0.026, new THREE.MeshBasicMaterial({ color: [0xffd27a, 0xff8a8a, 0x9ad0ff, 0xa8f0b0][i % 4] }), Math.sin(a) * r, h + 0.24 + k * 1.28, Math.cos(a) * r);
        b.userData.bulb = i % 4;
        b.userData.ph = Math.random() * 6;
        bulbs.push(b);
      }
      const sh = new THREE.Shape();
      for (let i = 0; i < 10; i++) {
        const a = Math.PI / 2 + (i / 10) * Math.PI * 2;
        const rr = i % 2 ? 0.07 : 0.16;
        sh[i ? 'lineTo' : 'moveTo'](Math.cos(a) * rr, Math.sin(a) * rr);
      }
      const star = add(new THREE.ExtrudeGeometry(sh, { depth: 0.04, bevelEnabled: true, bevelSize: 0.01, bevelThickness: 0.01, bevelSegments: 1 }), glow(0xffe066), 0, top + 0.08, -0.02);
      const shine = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowDot(), color: 0xffe9a0, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      shine.position.set(0, top + 0.08, 0);
      shine.scale.setScalar(0.5);
      g.add(shine);
      // 樹下的禮物盒（會輕輕跳）
      const gifts = [];
      for (const [x, z, s, c, rb] of [[0.38, 0.3, 0.16, 0xd8433a, 0xf2c14e], [-0.36, 0.32, 0.13, 0x6aa8e0, 0xffffff], [0.05, 0.45, 0.11, 0xf2c14e, 0xd8433a], [-0.42, -0.1, 0.12, 0xb06ad8, 0xfffaf2]]) {
        const gb = new THREE.Group();
        gb.position.set(x, 0, z);
        g.add(gb);
        const m1 = new THREE.Mesh(new THREE.BoxGeometry(s, s, s), mat(c));
        m1.position.y = s / 2;
        gb.add(m1);
        const r1 = new THREE.Mesh(new THREE.BoxGeometry(s * 1.02, s * 1.02, s * 0.2), mat(rb));
        r1.position.y = s / 2;
        gb.add(r1);
        const r2 = new THREE.Mesh(new THREE.BoxGeometry(s * 0.2, s * 1.02, s * 1.02), mat(rb));
        r2.position.y = s / 2;
        gb.add(r2);
        gifts.push(gb);
      }
      g.userData.tick = (dt, t) => {
        star.rotation.y = t * 0.8;
        shine.material.opacity = 0.7 + Math.sin(t * 2.4) * 0.3;
        for (const b of bulbs) b.visible = Math.sin(t * 2.6 + b.userData.ph) > -0.35; // 燈泡一閃一閃
        gifts.forEach((gb, i) => (gb.position.y = Math.max(0, Math.sin(t * 2 + i * 1.7)) * 0.03));
      };
      break;
    }
    case 'box12_globe': {
      // ❄️ 會下雪的水晶球：木頭底座＋玻璃球，裡面一棵小樹和小雪人，雪花一直飄（按 E 搖一搖，雪下得很大）
      cyl(0.17, 0.2, 0.12, mat(0x8a5a34), 0, 0.06, 0, 16);
      cyl(0.18, 0.18, 0.02, mat(0xc9a24a, { metalness: 0.5, roughness: 0.35 }), 0, 0.12, 0, 16);
      add(new THREE.SphereGeometry(0.15, 16, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat(0xffffff), 0, 0.12, 0).scale.y = 0.2;
      cone(0.06, 0.16, mat(0x2f7a45), -0.04, 0.22, -0.02, 8);
      ball(0.035, mat(0xffffff), 0.06, 0.16, 0.03);
      ball(0.025, mat(0xffffff), 0.06, 0.21, 0.03);
      add(new THREE.SphereGeometry(0.18, 20, 14), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0.1, depthWrite: false }), 0, 0.27, 0);
      const flakes = [];
      for (let i = 0; i < 26; i++) {
        const f = ball(0.008, glow(0xffffff), 0, 0, 0);
        f.userData.s = [Math.random() * 6.28, Math.random() * 0.13, Math.random()];
        flakes.push(f);
      }
      g.userData.shake = 0;
      g.userData.tick = (dt, t) => {
        g.userData.shake = Math.max(0, g.userData.shake - dt * 0.25);
        const sp = 0.06 + g.userData.shake * 0.5;
        for (const f of flakes) {
          const [a, r] = f.userData.s;
          f.userData.s[2] = (f.userData.s[2] - dt * sp + 1) % 1;
          const y = f.userData.s[2];
          f.position.set(Math.sin(a + t * 0.3) * r, 0.14 + y * 0.26, Math.cos(a + t * 0.3) * r);
        }
      };
      break;
    }
    case 'box12_train': {
      // 🚂 聖誕小火車：一圈小軌道，紅色火車頭拉兩節載禮物的車廂一直繞圈，煙囪冒小煙
      const ring = torus(0.3, 0.012, mat(0x8a8a8a), 0, 0.012, 0, Math.PI * 2, 32);
      ring.rotation.x = Math.PI / 2;
      const ring2 = torus(0.36, 0.012, mat(0x8a8a8a), 0, 0.012, 0, Math.PI * 2, 32);
      ring2.rotation.x = Math.PI / 2;
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        const tie = box(0.1, 0.012, 0.025, mat(0x6a4a30), Math.cos(a) * 0.33, 0.006, Math.sin(a) * 0.33);
        tie.rotation.y = -a;
      }
      cone(0.1, 0.24, mat(0x2f7a45), 0, 0.12, 0, 8);
      ball(0.02, glow(0xffe066), 0, 0.25, 0);
      const train = new THREE.Group();
      g.add(train);
      const car = (a, body, load) => {
        const c = new THREE.Group();
        c.position.set(Math.cos(a) * 0.33, 0, Math.sin(a) * 0.33);
        c.rotation.y = -a;
        train.add(c);
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.06, 0.12), mat(body));
        b.position.y = 0.05;
        c.add(b);
        for (const z of [-0.04, 0.04]) for (const x of [-0.04, 0.04]) {
          const wl = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.01, 10), mat(0x2a2a2a));
          wl.rotation.z = Math.PI / 2;
          wl.position.set(x, 0.022, z);
          c.add(wl);
        }
        if (load) {
          const l = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.05, 0.05), mat(load));
          l.position.y = 0.105;
          c.add(l);
        }
        return c;
      };
      const loco = car(0, 0xd8433a);
      const chim = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.06, 8), mat(0x2a2a2a));
      chim.position.set(0, 0.11, 0.035);
      loco.add(chim);
      const cab = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.06, 0.045), mat(0x2f7a45));
      cab.position.set(0, 0.105, -0.035);
      loco.add(cab);
      car(-0.42, 0x2f7a45, 0xf2c14e);
      car(-0.84, 0xf2c14e, 0x6aa8e0);
      const puffs = [];
      for (let i = 0; i < 4; i++) {
        const p = ball(0.02, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8, depthWrite: false }), 0, 0, 0);
        p.userData.k = i / 4;
        puffs.push(p);
      }
      const v = new THREE.Vector3();
      g.userData.tick = (dt, t) => {
        train.rotation.y = -t * 0.6;
        chim.getWorldPosition(v);
        g.worldToLocal(v);
        for (const p of puffs) {
          const k = (p.userData.k + t * 0.6) % 1;
          p.position.set(v.x, v.y + 0.04 + k * 0.18, v.z);
          p.scale.setScalar(0.6 + k * 1.4);
          p.material.opacity = 0.8 * (1 - k);
        }
      };
      break;
    }
    case 'box12_fire': {
      // 🔥 聖誕壁爐：紅磚壁爐＋白色爐台，上面掛三隻聖誕襪和一圈綠葉，裡面的火一直燒（坐旁邊暖暖的，跟小暖爐一樣）
      const brick = mat(0xb5523c);
      box(0.66, 0.56, 0.24, brick, 0, 0.28, -0.08);
      box(0.74, 0.05, 0.3, mat(0xfffaf2), 0, 0.585, -0.06);
      box(0.36, 0.3, 0.02, mat(0x2a1a14), 0, 0.17, 0.045);
      for (let y = 0.06; y < 0.56; y += 0.08) for (let x = -0.3; x < 0.31; x += 0.15) box(0.13, 0.006, 0.005, mat(0x9a4030), x + ((y * 12.5) % 2 ? 0.07 : 0), y, 0.042);
      for (const s of [-1, 1]) box(0.08, 0.34, 0.04, mat(0xfffaf2), s * 0.22, 0.17, 0.05);
      // 木柴＋火
      for (const r of [-0.25, 0.25]) {
        const log = cyl(0.03, 0.03, 0.26, mat(0x6a4a30), 0, 0.05, 0.0, 8);
        log.rotation.set(0, r, Math.PI / 2);
      }
      const flames = [];
      for (const [x, s, c] of [[0, 1, 0xff9a3a], [-0.06, 0.7, 0xffc04a], [0.06, 0.75, 0xff7a2a], [0, 0.45, 0xffe08a]]) {
        const f = cone(0.05 * s, 0.18 * s, glow(c), x, 0.08 + 0.09 * s, 0.0, 7);
        f.userData.fl = Math.random() * 6;
        flames.push(f);
      }
      const fl = new THREE.PointLight(0xff9a4a, 0.6, 2.2);
      fl.position.set(0, 0.2, 0.2);
      g.add(fl);
      // 爐台上的綠葉＋襪子
      for (let i = 0; i < 9; i++) ball(0.04, mat(i % 2 ? 0x2f7a45 : 0x3d9658), -0.32 + i * 0.08, 0.6, 0.06, 1, 0.8, 0.8);
      for (const [x, c] of [[-0.2, 0xd8433a], [0, 0x2f7a45], [0.2, 0xd8433a]]) {
        box(0.07, 0.12, 0.03, mat(c), x, 0.5, 0.1);
        box(0.08, 0.03, 0.035, mat(0xfffaf2), x, 0.565, 0.1);
        box(0.06, 0.04, 0.03, mat(c), x + 0.03, 0.44, 0.1);
      }
      g.userData.tick = (dt, t) => {
        for (const f of flames) f.scale.set(1, 0.8 + Math.abs(Math.sin(t * 7 + f.userData.fl)) * 0.35, 1);
        fl.intensity = 0.5 + Math.sin(t * 9) * 0.12 + Math.sin(t * 13.7) * 0.08;
      };
      break;
    }
    case 'sp_nest': {
      // 🧺 小精靈小窩：編織籃＋粉紅軟墊＋上面一道小拱門掛著發光小月亮
      const rattan = mat(0xc8955a, { side: THREE.DoubleSide });
      add(new THREE.CylinderGeometry(0.3, 0.25, 0.16, 16, 1, true), rattan, 0, 0.08, 0);
      cyl(0.25, 0.25, 0.02, mat(0xb07a44), 0, 0.01, 0, 16);
      torus(0.3, 0.035, mat(0xb07a44), 0, 0.16, 0, Math.PI * 2, 20).rotation.x = Math.PI / 2;
      cyl(0.26, 0.26, 0.07, mat(0xf3c6d6), 0, 0.08, 0, 16);
      torus(0.25, 0.025, mat(0xf6e7c8), 0, 0.16, -0.12, Math.PI, 14);
      ball(0.055, glow(0xffe28a), 0, 0.44, -0.12);
      g.userData.spSpot = { x: 0, y: 0.26, z: 0.02 };
      break;
    }
    case 'sp_swing': {
      // 🪢 小精靈鞦韆：小木架＋兩條繩子＋粉紅小木板，頂端兩顆小毛球
      const w = mat(0x8a5a34);
      for (const x of [-0.28, 0.28]) cyl(0.025, 0.03, 0.82, w, x, 0.41, 0);
      for (const x of [-0.28, 0.28]) box(0.05, 0.03, 0.3, w, x, 0.015, 0);
      cyl(0.022, 0.022, 0.62, w, 0, 0.82, 0).rotation.z = Math.PI / 2;
      ball(0.035, mat(0xff9ec4), -0.2, 0.86, 0.02);
      ball(0.035, mat(0xa8e0ff), 0.2, 0.86, 0.02);
      const n0 = g.children.length;
      for (const x of [-0.12, 0.12]) cyl(0.007, 0.007, 0.52, mat(0xe8d8b8), x, 0.56, 0, 4);
      box(0.3, 0.03, 0.13, mat(0xf2b8c8), 0, 0.3, 0);
      const seat = new THREE.Group();
      seat.position.set(0, 0.82, 0);
      seat.userData.spSwing = true;
      for (const o of g.children.slice(n0)) {
        o.position.sub(seat.position);
        seat.add(o);
      }
      g.add(seat);
      g.userData.spSpot = { x: 0, y: 0.44, z: 0 };
      break;
    }
    case 'sp_toys': {
      // 🧸 小精靈玩具：毛線球（拖一條線）、條紋小皮球、三塊積木
      const yarn = mat(0xff8aa8);
      add(new THREE.IcosahedronGeometry(0.1, 1), yarn, -0.05, 0.1, 0.05);
      torus(0.15, 0.008, yarn, 0.08, 0.01, 0.1, Math.PI * 1.3, 18).rotation.x = Math.PI / 2;
      ball(0.08, mat(0x7fd0ff), 0.2, 0.08, -0.15);
      torus(0.08, 0.014, mat(0xffffff), 0.2, 0.08, -0.15, Math.PI * 2, 14);
      for (const [x, y, c] of [[-0.24, 0.045, 0xffd24a], [-0.24, 0.135, 0x8ad07a], [-0.15, 0.045, 0xff9a5a]]) box(0.09, 0.09, 0.09, mat(c), x, y, -0.12);
      g.userData.spSpot = { x: 0.05, y: 0.3, z: 0.02 };
      break;
    }
    // ================= 🎫 月票新家具（作者 11/22：月票商品再多一點）=================
    case 'pass_tv': {
      // 📺 LED 大電視（作者 11/22：不要復古）：低矮木頭電視櫃＋超薄黑框大螢幕，螢幕輪流播營火／小魚／星空
      const wood = mat(0xd8b48a); // 作者 11/22：電視櫃可以換色（抽屜跟櫃子同色，換色時一起變）
      box(1.3, 0.3, 0.38, wood, 0, 0.15, 0);
      for (const sx of [-1, 1]) box(0.6, 0.24, 0.012, wood, sx * 0.32, 0.15, 0.19);
      for (const sx of [-1, 1]) box(0.6, 0.008, 0.016, mat(0x3a2a22), sx * 0.32, 0.275, 0.19);
      for (const sx of [-1, 1]) box(0.08, 0.012, 0.012, mat(0x8a8a90, { metalness: 0.6 }), sx * 0.32, 0.2, 0.205);
      box(0.3, 0.02, 0.12, mat(0x2a2a30), 0, 0.31, -0.02);
      cyl(0.02, 0.02, 0.06, mat(0x2a2a30), 0, 0.35, -0.02);
      box(1.2, 0.7, 0.035, mat(0x18181c), 0, 0.73, -0.02);
      const scr = typeof document !== 'undefined' ? document.createElement('canvas') : null;
      let tex = null;
      if (scr) {
        scr.width = 192;
        scr.height = 108;
        tex = new THREE.CanvasTexture(scr);
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      const screen = add(new THREE.PlaneGeometry(1.14, 0.64), tex ? new THREE.MeshBasicMaterial({ map: tex }) : glow(0x88ccff), 0, 0.73, 0.0);
      screen.castShadow = false;
      ball(0.008, glow(0x7af0a0), 0.55, 0.39, 0.0);
      g.userData.on = true;
      let last = -1;
      g.userData.tick = (_dt, t) => {
        if (!tex) return;
        const fr = Math.floor(t * 8);
        if (fr === last) return;
        last = fr;
        const x = scr.getContext('2d');
        const W = 192, H = 108;
        if (!g.userData.on) {
          x.fillStyle = '#101014';
          x.fillRect(0, 0, W, H);
          tex.needsUpdate = true;
          return;
        }
        const ch = Math.floor(t / 6) % 3; // 6 秒換一台
        if (ch === 0) {
          const gr = x.createLinearGradient(0, 0, 0, H);
          gr.addColorStop(0, '#1a1036');
          gr.addColorStop(1, '#3a1a3a');
          x.fillStyle = gr;
          x.fillRect(0, 0, W, H);
          x.fillStyle = '#5a3420';
          x.fillRect(66, 90, 60, 8);
          for (let i = 0; i < 6; i++) {
            const h = 40 + Math.sin(t * 9 + i * 1.7) * 10;
            x.fillStyle = ['#ff6a2a', '#ff9a3a', '#ffd06a'][i % 3];
            x.beginPath();
            x.ellipse(78 + i * 7, 90 - h / 2, 8, h / 2, 0, 0, Math.PI * 2);
            x.fill();
          }
        } else if (ch === 1) {
          const gr = x.createLinearGradient(0, 0, 0, H);
          gr.addColorStop(0, '#5ac8f0');
          gr.addColorStop(1, '#1a6aa8');
          x.fillStyle = gr;
          x.fillRect(0, 0, W, H);
          for (let i = 0; i < 4; i++) {
            const fx = ((t * (20 + i * 7) + i * 60) % 230) - 20;
            const fy = 22 + i * 22 + Math.sin(t * 2 + i) * 5;
            x.fillStyle = ['#ffb04a', '#ff7aa0', '#ffe06a', '#ffffff'][i];
            x.beginPath();
            x.ellipse(fx, fy, 12, 7, 0, 0, Math.PI * 2);
            x.fill();
            x.beginPath();
            x.moveTo(fx - 11, fy);
            x.lineTo(fx - 20, fy - 7);
            x.lineTo(fx - 20, fy + 7);
            x.fill();
          }
        } else {
          x.fillStyle = '#0e1430';
          x.fillRect(0, 0, W, H);
          for (let i = 0; i < 30; i++) {
            const a = 0.4 + 0.6 * Math.abs(Math.sin(t * 2 + i * 1.3));
            x.fillStyle = `rgba(255,240,200,${a})`;
            x.fillRect((i * 37) % 188, (i * 23) % 80, 2, 2);
          }
          x.fillStyle = '#ffe9a0';
          x.beginPath();
          x.arc(150, 28, 13, 0, Math.PI * 2);
          x.fill();
          x.fillStyle = '#0e1430';
          x.beginPath();
          x.arc(157, 24, 12, 0, Math.PI * 2);
          x.fill();
        }
        tex.needsUpdate = true;
      };
      break;
    }
    case 'pass_speaker': {
      // 🔊 木頭喇叭一對：圓形喇叭單體會一縮一放，上面飄音符（作者 11/22：要能換色 → 淺木色，換色看得出來）
      const wood = mat(0xd8b48a);
      const notes = [];
      for (const s of [-1, 1]) {
        box(0.24, 0.5, 0.22, wood, s * 0.22, 0.25, 0);
        box(0.2, 0.46, 0.01, mat(0x3a2a22), s * 0.22, 0.25, 0.11);
        const woofer = cyl(0.075, 0.075, 0.02, mat(0x1e1e22), s * 0.22, 0.17, 0.12, 18);
        woofer.rotation.x = Math.PI / 2;
        const cone = cyl(0.035, 0.035, 0.024, mat(0xd9a84a, { metalness: 0.5 }), s * 0.22, 0.17, 0.125, 12);
        cone.rotation.x = Math.PI / 2;
        const tw = cyl(0.035, 0.035, 0.02, mat(0x1e1e22), s * 0.22, 0.36, 0.12, 14);
        tw.rotation.x = Math.PI / 2;
        notes.push(cone);
      }
      const noteMat = glow(0xffd06a);
      const ns = [0, 1, 2].map((i) => {
        const n = new THREE.Group();
        const head = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 6), noteMat);
        head.scale.set(1.2, 0.9, 0.6);
        const st = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.09, 0.008), noteMat);
        st.position.set(0.03, 0.045, 0);
        n.add(head, st);
        g.add(n);
        return n;
      });
      g.userData.on = true;
      g.userData.tick = (_dt, t) => {
        const on = g.userData.on !== false;
        const k = on ? 1 + Math.abs(Math.sin(t * 8)) * 0.35 : 1;
        for (const c of notes) c.scale.set(k, 1, k);
        ns.forEach((n, i) => {
          const p = (t * 0.45 + i / 3) % 1;
          n.visible = on;
          n.position.set((i - 1) * 0.22 + Math.sin(t * 2 + i) * 0.05, 0.55 + p * 0.5, 0);
          n.scale.setScalar(p < 0.15 ? p / 0.15 : p > 0.8 ? (1 - p) / 0.2 : 1);
        });
      };
      break;
    }
    case 'pass_starlamp': {
      // 🪩 星空投影燈：小圓球燈座，打開後上方一圈星星慢慢轉
      cyl(0.14, 0.17, 0.08, mat(0x3a3a6a), 0, 0.04, 0, 20);
      const orb = add(new THREE.SphereGeometry(0.15, 20, 14), glass(0xbfd8ff, 0.5), 0, 0.22, 0);
      orb.material = glass(0xbfd8ff, 0.5);
      ball(0.06, glow(0xfff0b0), 0, 0.2, 0);
      const sky = new THREE.Group();
      sky.position.y = 1.6;
      g.add(sky);
      const starM = glow(0xfff4c0);
      for (let i = 0; i < 26; i++) {
        const a = i * 2.399;
        const r = 0.25 + (i % 7) * 0.12;
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.025 + (i % 3) * 0.01), starM);
        st.position.set(Math.cos(a) * r, (i % 4) * 0.06, Math.sin(a) * r);
        sky.add(st);
      }
      g.userData.on = true;
      g.userData.tick = (_dt, t) => {
        sky.visible = g.userData.on !== false;
        sky.rotation.y = t * 0.15;
        sky.children.forEach((s, i) => s.scale.setScalar(0.6 + 0.4 * Math.abs(Math.sin(t * 1.5 + i))));
      };
      break;
    }
    case 'pass_coffee': {
      // ☕ 義式咖啡機（作者 11/22 參考圖）：奶油白機身、上面一片亮銀色面板＋兩顆按鈕＋三個小燈、
      //    側邊銀色旋鈕、木頭把手的沖煮把手、玻璃杯放在滴水盤上、旁邊蒸氣管、後面透明水箱
      const cream = mat(0xf1e8d8);
      const chrome = mat(0xd8dce2, { metalness: 0.8, roughness: 0.25 });
      box(0.34, 0.06, 0.3, cream, 0, 0.03, 0.02); // 底座
      box(0.28, 0.012, 0.2, chrome, 0, 0.066, 0.06); // 滴水盤
      box(0.32, 0.46, 0.16, cream, 0, 0.29, -0.08); // 機身
      box(0.33, 0.1, 0.26, cream, 0, 0.47, 0.0); // 上面突出的頭
      box(0.33, 0.012, 0.26, chrome, 0, 0.526, 0.0); // 銀色頂板
      box(0.33, 0.07, 0.01, chrome, 0, 0.47, 0.13); // 正面銀色條
      for (const [x, c] of [[-0.06, 0x7af0c0], [0, 0xff7a7a], [0.06, 0xb0a0ff]]) ball(0.008, glow(c), x, 0.535, 0.09);
      for (const x of [-0.06, 0.06]) cyl(0.022, 0.022, 0.01, mat(0x4a4a50, { metalness: 0.6 }), x, 0.535, 0.03, 14);
      const knob = cyl(0.04, 0.04, 0.035, chrome, 0.18, 0.38, -0.04, 18);
      knob.rotation.z = Math.PI / 2;
      cyl(0.03, 0.03, 0.03, chrome, 0, 0.41, 0.07, 14); // 沖煮頭
      const handle = cyl(0.016, 0.02, 0.17, mat(0x5a3420), -0.1, 0.38, 0.16, 10); // 木頭把手
      handle.rotation.set(Math.PI / 2 - 0.15, 0, 0.9);
      cyl(0.006, 0.006, 0.14, chrome, 0.11, 0.33, 0.1); // 蒸氣管
      add(new THREE.CylinderGeometry(0.045, 0.042, 0.09, 16, 1, true), glass(0xeef6ff, 0.45), 0, 0.12, 0.08); // 玻璃杯
      cyl(0.042, 0.042, 0.04, mat(0x5a3420), 0, 0.095, 0.08, 16); // 咖啡
      cyl(0.042, 0.042, 0.008, mat(0xe8c89a), 0, 0.118, 0.08, 16);
      const tank = box(0.1, 0.36, 0.14, glass(0xe0f0ff, 0.35), 0.1, 0.24, -0.22); // 透明水箱
      tank.castShadow = false;
      const steam = [0, 1, 2].map(() => ball(0.02, mat(0xffffff, { transparent: true, opacity: 0.6 }), 0, 0.16, 0.08));
      g.userData.tick = (_dt, t) => steam.forEach((sm, i) => {
        const p = (t * 0.5 + i / 3) % 1;
        sm.position.set(Math.sin(t * 3 + i) * 0.015, 0.16 + p * 0.18, 0.08);
        sm.scale.setScalar(0.6 + p);
        sm.material.opacity = 0.55 * (1 - p);
      });
      break;
    }
    case 'pass_bathtub': {
      // 🛁 泡泡浴缸：白色貓腳浴缸，滿滿泡泡、小黃鴨（可以躺）
      const white = mat(0xfbf6ee);
      const tub = add(new THREE.CylinderGeometry(0.34, 0.3, 0.36, 24, 1, true), mat(0xfbf6ee, { side: THREE.DoubleSide }), 0, 0.3, 0);
      tub.scale.x = 1.6;
      const bottom = cyl(0.3, 0.3, 0.04, white, 0, 0.14, 0, 24);
      bottom.scale.x = 1.6;
      const rim = torus(0.34, 0.03, white, 0, 0.48, 0, Math.PI * 2, 28);
      rim.rotation.x = Math.PI / 2;
      rim.scale.x = 1.6;
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) ball(0.05, mat(0xd9a84a, { metalness: 0.5, roughness: 0.4 }), sx * 0.38, 0.06, sz * 0.18, 1, 1.4, 1);
      const water = cyl(0.32, 0.32, 0.02, mat(0x9fd8f0, { transparent: true, opacity: 0.97 }), 0, 0.42, 0, 24);
      water.scale.x = 1.6;
      const foam = [];
      for (let i = 0; i < 16; i++) {
        const a = i * 2.4;
        const r = 0.1 + (i % 4) * 0.07;
        foam.push(ball(0.06 + (i % 3) * 0.02, mat(0xffffff), Math.cos(a) * r * 1.6, 0.46, Math.sin(a) * r));
      }
      const duck = new THREE.Group();
      duck.add(new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), mat(0xffd84a)));
      const dh = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 8), mat(0xffd84a));
      dh.position.set(0.035, 0.04, 0);
      duck.add(dh);
      const bk = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.03, 6), mat(0xff8a3a));
      bk.rotation.z = -Math.PI / 2;
      bk.position.set(0.07, 0.04, 0);
      duck.add(bk);
      duck.position.set(0.25, 0.47, 0.08);
      g.add(duck);
      const bubbles = [0, 1, 2, 3].map(() => ball(0.025, glass(0xdff4ff, 0.55), 0, 0.5, 0));
      g.userData.tick = (_dt, t) => {
        foam.forEach((f, i) => f.scale.setScalar(1 + Math.sin(t * 2 + i) * 0.08));
        duck.position.y = 0.47 + Math.sin(t * 2) * 0.012;
        duck.rotation.y = Math.sin(t * 0.7) * 0.6;
        bubbles.forEach((b, i) => {
          const p = (t * 0.35 + i / 4) % 1;
          b.position.set(-0.3 + i * 0.2 + Math.sin(t + i) * 0.04, 0.5 + p * 0.6, Math.cos(i) * 0.1);
          b.scale.setScalar(p > 0.85 ? (1 - p) / 0.15 : 1);
        });
      };
      // 作者 11/22：人泡進去頭會穿出去 → 整個浴缸放大一點（長 ×1.2、寬 ×1.35，高度不變）
      const big = new THREE.Group();
      big.add(...g.children);
      big.scale.set(1.2, 1, 1.35);
      g.add(big);
      break;
    }
    case 'pass_vanity': {
      // 🪞 化妝台：奶油白小桌＋圓鏡子（鏡框一圈小燈泡）＋小凳子
      const cream = mat(0xf6ecdc);
      box(0.7, 0.05, 0.36, cream, 0, 0.5, 0);
      for (const s of [-1, 1]) box(0.2, 0.44, 0.32, cream, s * 0.24, 0.24, 0);
      for (const s of [-1, 1]) ball(0.018, mat(0xd9a84a, { metalness: 0.5 }), s * 0.24, 0.3, 0.165);
      const mirror = cyl(0.2, 0.2, 0.02, mat(0xdff0f8, { metalness: 0.7, roughness: 0.1 }), 0, 0.82, -0.12, 28);
      mirror.rotation.x = Math.PI / 2;
      const frame = torus(0.21, 0.025, mat(0xf0c8d0), 0, 0.82, -0.11, Math.PI * 2, 28);
      const bulbs = [];
      for (let i = 0; i < 10; i++) {
        const a = (i / 10) * Math.PI * 2;
        bulbs.push(ball(0.018, glow(0xfff0c0), Math.cos(a) * 0.235, 0.82 + Math.sin(a) * 0.235, -0.09));
      }
      frame.castShadow = false;
      ball(0.03, mat(0xff8aa8), -0.18, 0.55, 0.06);
      cyl(0.02, 0.025, 0.08, mat(0xb08ad8), 0.16, 0.565, 0.04);
      cyl(0.022, 0.022, 0.05, mat(0xffffff), 0.22, 0.55, 0.06);
      // 小圓凳（作者 11/22：化妝台＋椅子一組），坐下面向鏡子
      cyl(0.16, 0.14, 0.08, mat(0xf0c8d0), 0, 0.27, 0.38, 18);
      for (const [sx, sz] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) cyl(0.015, 0.015, 0.24, mat(0xd9a84a, { metalness: 0.5 }), sx * 0.09, 0.12, 0.38 + sz * 0.09);
      g.userData.tick = (_dt, t) => bulbs.forEach((b, i) => b.scale.setScalar(0.8 + 0.25 * Math.abs(Math.sin(t * 2 + i * 0.6))));
      break;
    }
    case 'pass_bunny': {
      // 🐰 巨大兔兔抱枕（作者 11/22：泰迪熊本來就有，換不一樣的）：軟綿綿白兔，長耳朵垂一邊，抱著小胡蘿蔔，可以靠著坐
      const fur = mat(0xfbf6ef, { flatShading: false });
      const pink = mat(0xffc0cc, { flatShading: false });
      ball(0.34, fur, 0, 0.34, -0.1, 1.05, 1, 0.9);
      ball(0.27, fur, 0, 0.8, -0.14);
      for (const s of [-1, 1]) {
        ball(0.13, fur, s * 0.2, 0.1, 0.18, 0.9, 0.6, 1.3);
        ball(0.06, pink, s * 0.2, 0.1, 0.34, 1, 1, 0.35);
        ball(0.1, fur, s * 0.24, 0.42, 0.14, 0.9, 1.3, 0.9);
        ball(0.04, mat(0x2a1a14), s * 0.1, 0.84, 0.1);
        ball(0.04, mat(0xffa3ad), s * 0.16, 0.76, 0.08, 1, 0.6, 0.4);
      }
      ball(0.025, pink, 0, 0.78, 0.13);
      // 耳朵：一隻立著、一隻垂下來
      const e1 = ball(0.08, fur, -0.1, 1.17, -0.16, 0.75, 2.2, 0.55);
      e1.rotation.z = 0.12;
      ball(0.045, pink, -0.1, 1.17, -0.12, 0.6, 1.9, 0.3).rotation.z = 0.12;
      const e2 = ball(0.08, fur, 0.2, 1.06, -0.12, 0.75, 2.0, 0.55);
      e2.rotation.z = -1.1;
      // 抱著的胡蘿蔔抱枕
      const car = cone(0.07, 0.3, mat(0xff9a3a), 0, 0.4, 0.22, 10);
      car.rotation.z = Math.PI / 2 + 0.3;
      cone(0.04, 0.08, mat(0x6ac25a), 0.17, 0.45, 0.22, 6).rotation.z = -Math.PI / 2 + 0.3;
      break;
    }
    case 'pass_moonhammock': {
      // 🌙 月亮吊床：彎彎的月亮掛在木架上，裡面鋪軟墊、掛小星星，會輕輕晃
      const wood = mat(0x8a5a36);
      for (const s of [-1, 1]) {
        const leg = cyl(0.03, 0.035, 1.5, wood, s * 0.55, 0.72, 0);
        leg.rotation.z = s * 0.12;
        box(0.08, 0.04, 0.5, wood, s * 0.64, 0.02, 0);
      }
      cyl(0.03, 0.03, 1.26, wood, 0, 1.45, 0).rotation.z = Math.PI / 2;
      const swing = new THREE.Group();
      swing.position.y = 1.45;
      g.add(swing);
      // 尖尖的彎月（作者 11/22）：外弧＋內弧在兩端交在一起，兩頭是尖的
      const moonShape = new THREE.Shape();
      const R1 = 0.55, R2 = 0.5, off = 0.2;
      const ang = Math.acos((R1 * R1 - R2 * R2 + off * off) / (2 * R1 * off)); // 兩個圓的交點
      moonShape.absarc(0, 0, R1, -Math.PI / 2 - (Math.PI - ang), -Math.PI / 2 + (Math.PI - ang), false);
      const a2 = Math.atan2(R1 * Math.sin(-Math.PI / 2 + (Math.PI - ang)) - off, R1 * Math.cos(-Math.PI / 2 + (Math.PI - ang)));
      moonShape.absarc(0, off, R2, a2, Math.PI - a2, true);
      const moon = new THREE.Mesh(new THREE.ExtrudeGeometry(moonShape, { depth: 0.34, bevelEnabled: true, bevelSize: 0.012, bevelThickness: 0.02, curveSegments: 28 }), mat(0xffe39a, { flatShading: false }));
      moon.position.set(0, -0.5, -0.17);
      swing.add(moon);
      // 月亮裡鋪軟墊和兩顆小枕頭
      const cushion = mat(0xc8b8f0, { flatShading: false });
      for (const [x, y, sx] of [[0, -0.74, 2.4], [-0.25, -0.66, 0.9], [0.27, -0.64, 0.9]]) {
        const c = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 10), cushion);
        c.position.set(x, y, 0);
        c.scale.set(sx, 0.45, 1.4);
        swing.add(c);
      }
      for (const s of [-1, 1]) {
        const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.6, 6), mat(0xf3ead8));
        rope.position.set(s * 0.42, -0.25, 0);
        swing.add(rope);
      }
      for (const [x, y] of [[-0.25, -0.12], [0.2, -0.05], [0.05, -0.2]]) {
        const st = new THREE.Mesh(new THREE.OctahedronGeometry(0.035), glow(0xfff0b0));
        st.position.set(x, y, 0.18);
        swing.add(st);
      }
      swing.userData.sway = true; // 🌙 跟吊籃椅一樣：平常輕輕晃，有人躺著晃大一點（homeRoom 用 occupied 算，大家都看得到）
      break;
    }
    case 'pass_jelly': {
      // 🪼 水母燈：玻璃圓柱裡兩隻發光水母慢慢上下飄、會換顏色
      // 作者 11/22：蓋子、底座不要黑色，用能換色的顏色（預設粉色，小舖選顏色會跟著變）
      const capM = mat(0xf2b4c4);
      cyl(0.16, 0.18, 0.08, capM, 0, 0.04, 0, 20);
      cyl(0.17, 0.16, 0.04, capM, 0, 0.74, 0, 20);
      torus(0.165, 0.012, mat(0xd9a84a, { metalness: 0.5, roughness: 0.4 }), 0, 0.08, 0, Math.PI * 2, 24).rotation.x = Math.PI / 2;
      torus(0.165, 0.012, mat(0xd9a84a, { metalness: 0.5, roughness: 0.4 }), 0, 0.72, 0, Math.PI * 2, 24).rotation.x = Math.PI / 2;
      add(new THREE.CylinderGeometry(0.15, 0.15, 0.62, 24, 1, true), glass(0xd8f0ff, 0.18), 0, 0.39, 0);
      const jm = [new THREE.MeshBasicMaterial({ color: 0xff9ad8, transparent: true, opacity: 0.85 }), new THREE.MeshBasicMaterial({ color: 0x9ad8ff, transparent: true, opacity: 0.85 })];
      const jellies = jm.map((m, i) => {
        const j = new THREE.Group();
        const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), m);
        j.add(bell);
        for (let k = 0; k < 4; k++) {
          const tn = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.1, 4), m);
          tn.position.set(Math.cos(k * 1.57) * 0.03, -0.05, Math.sin(k * 1.57) * 0.03);
          j.add(tn);
        }
        j.position.set(i ? 0.05 : -0.05, 0.3, i ? -0.03 : 0.03);
        g.add(j);
        return j;
      });
      g.userData.tick = (_dt, t) => jellies.forEach((j, i) => {
        j.position.y = 0.35 + Math.sin(t * 0.8 + i * 2) * 0.15;
        const s = 1 + Math.sin(t * 3 + i) * 0.12;
        j.scale.set(s, 2 - s, s);
        jm[i].color.setHSL((t * 0.05 + i * 0.4) % 1, 0.75, 0.75);
      });
      break;
    }
    case 'pass_photowall': {
      // 📷 照片網牆（作者 11/22 參考圖）：灰色石牆上掛一大片漁網，小夾子夾著很多相框照片，上面一串小燈
      box(1.06, 1.36, 0.04, mat(0x9a9590), 0, 0.68, -0.44);
      let tex = null;
      if (typeof document !== 'undefined') {
        const cv = document.createElement('canvas');
        cv.width = cv.height = 256;
        const x = cv.getContext('2d');
        x.strokeStyle = '#efe4c8';
        x.lineWidth = 3;
        for (let i = -256; i <= 512; i += 32) {
          x.beginPath();
          x.moveTo(i, 0);
          x.lineTo(i + 256, 256);
          x.stroke();
          x.beginPath();
          x.moveTo(i, 256);
          x.lineTo(i + 256, 0);
          x.stroke();
        }
        tex = new THREE.CanvasTexture(cv);
        tex.colorSpace = THREE.SRGBColorSpace;
      }
      const netGeo = new THREE.PlaneGeometry(1.0, 1.2, 10, 10);
      const pos = netGeo.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const px = pos.getX(i);
        const py = pos.getY(i);
        pos.setZ(i, Math.sin((px + 0.5) * Math.PI) * 0.02); // 中間微微鼓起
        pos.setY(i, py - Math.sin((px + 0.5) * Math.PI) * 0.05 * (0.6 - py)); // 下面垂一點
      }
      netGeo.computeVertexNormals();
      const netM = new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.3, side: THREE.DoubleSide, roughness: 1 });
      if (tex) {
        // 線以外透明：用亮度當 alpha
        netM.alphaMap = tex;
      }
      const netMesh = add(netGeo, netM, 0, 0.72, -0.41);
      netMesh.castShadow = false;
      const frameC = [0xc8a070, 0x3a2a22, 0xf3ead8];
      const photoC = [0x8ac8e8, 0xffc890, 0x9ad08a, 0xf0a0b8, 0xc8b0f0, 0xffe08a];
      const spots = [[-0.36, 1.12], [-0.12, 1.16], [0.14, 1.1], [0.36, 1.15], [-0.26, 0.88], [0.0, 0.9], [0.26, 0.85], [-0.38, 0.62], [-0.12, 0.64], [0.12, 0.6], [0.36, 0.63], [-0.24, 0.38], [0.04, 0.36], [0.28, 0.4]];
      spots.forEach(([x, y], i) => {
        const tilt = (((i * 37) % 7) - 3) * 0.04;
        const fr = box(0.15, 0.18, 0.012, mat(frameC[i % 3]), x, y, -0.39);
        fr.rotation.z = tilt;
        const ph = box(0.11, 0.12, 0.004, mat(photoC[i % 6]), x, y + 0.01, -0.382);
        ph.rotation.z = tilt;
        box(0.02, 0.03, 0.012, mat(0xb08a5a), x, y + 0.1, -0.385);
      });
      const lights = [];
      for (let i = 0; i < 12; i++) {
        const x = -0.48 + (i / 11) * 0.96;
        lights.push(ball(0.018, glow(0xfff0b0), x, 1.3 - Math.sin((i / 11) * Math.PI) * 0.08, -0.38));
      }
      g.userData.tick = (_dt, t) => lights.forEach((l, i) => l.scale.setScalar(0.7 + 0.4 * Math.abs(Math.sin(t * 2.5 + i))));
      break;
    }
    case 'pass_bouncebed': {
      // 🛏️ 彈簧床：圓圓的彈跳床，粉藍網面、彩色護墊，彈簧看得到；有人站上去會一直彈
      const pad = mat(0xffb0c8);
      const net = mat(0x7fc8e8);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        cyl(0.025, 0.025, 0.26, mat(0x9a9aa8, { metalness: 0.5 }), Math.cos(a) * 0.5, 0.13, Math.sin(a) * 0.5);
      }
      const surf = cyl(0.46, 0.46, 0.03, net, 0, 0.27, 0, 28);
      const ring = torus(0.5, 0.05, pad, 0, 0.28, 0, Math.PI * 2, 32);
      ring.rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = ((i + 0.5) / 8) * Math.PI * 2;
        const sp = torus(0.02, 0.006, mat(0xc0c0c8, { metalness: 0.6 }), Math.cos(a) * 0.47, 0.27, Math.sin(a) * 0.47, Math.PI * 2, 8);
        sp.rotation.y = -a;
        sp.scale.y = 2.2;
      }
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        ball(0.02, mat([0xffd84a, 0x8ad07a, 0xff8a6a][i % 3]), Math.cos(a) * 0.5, 0.33, Math.sin(a) * 0.5);
      }
      g.userData.tick = (_dt, t) => {
        const b = g.userData.bounce ? Math.max(0, Math.sin(t * 6)) : 0;
        surf.position.y = 0.27 - b * 0.05;
        surf.scale.set(1, 1 + b, 1);
      };
      break;
    }
    case 'q_cabinet': {
      // 🏆 獎盃展示牆（作者 11/22）：兩格寬、靠牆的 3×3 格子櫃，深色木框＋暖色背板，每格上面一顆小燈
      const frame = mat(0x6a4a32);
      const back = mat(0xe8d6b8);
      const X = 0.4;
      box(1.52, 0.06, 0.34, frame, X, 0.03, 0);
      for (const y of [0.56, 1.08]) box(1.46, 0.03, 0.32, mat(0x8a6644), X, y, 0);
      box(1.52, 0.06, 0.36, frame, X, 1.62, 0);
      for (const dx of [-0.75, -0.24, 0.24, 0.75]) box(dx === -0.75 || dx === 0.75 ? 0.05 : 0.03, 1.62, 0.34, frame, X + dx, 0.81, 0);
      box(1.5, 1.6, 0.02, back, X, 0.81, -0.16);
      for (const y of [0.52, 1.04, 1.58]) for (const dx of [-0.46, 0, 0.46]) ball(0.016, mat(0xfff2c0, { emissive: 0xffd88a, emissiveIntensity: 0.8 }), X + dx, y, -0.12);
      box(0.4, 0.08, 0.01, mat(0xc9a14a, { metalness: 0.4 }), X, 1.62, 0.185); // 金色小牌子
      break;
    }
    case 'dry_tray': {
      // 🧺 12/19 竹篩曬盤：矮矮的木頭小架子上放一張圓竹篩（編織紋），上面攤著幾隻橘色小蝦和幾顆貝；曬好了冒 ✨
      const wood = mat(0x9a6a40);
      for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) cyl(0.018, 0.02, 0.16, wood, x, 0.08, z, 6);
      box(0.5, 0.02, 0.04, wood, 0, 0.15, -0.2);
      box(0.5, 0.02, 0.04, wood, 0, 0.15, 0.2);
      cyl(0.3, 0.29, 0.03, mat(0xd8b878), 0, 0.18, 0, 24); // 竹篩
      torus(0.3, 0.016, mat(0xb89058), 0, 0.2, 0, Math.PI * 2, 24).rotation.x = Math.PI / 2; // 竹篩邊
      for (const r of [0.1, 0.18, 0.25]) torus(r, 0.004, mat(0xc4a064), 0, 0.197, 0, Math.PI * 2, 20).rotation.x = Math.PI / 2; // 編織圈
      const shrimpM = mat(0xf08a5a);
      for (const [x, z, a] of [[-0.12, 0.05, 0.4], [0.06, -0.1, 2], [0.14, 0.1, 4.2]]) {
        const sh = torus(0.03, 0.012, shrimpM, x, 0.21, z, Math.PI * 1.2, 8);
        sh.rotation.set(Math.PI / 2, 0, a);
      }
      for (const [x, z] of [[-0.05, -0.15], [0.02, 0.14]]) ball(0.026, mat(0xd8c8a8), x, 0.205, z, 1, 0.45, 1);
      if (opts.ready) ball(0.035, mat(0xffe27a, { emissive: 0xffc83a, emissiveIntensity: 0.9 }), 0, 0.36, 0);
      break;
    }
    case 'jelly_glow': {
      // 🪼 12/19 水母夜光燈（手作 3 隻水母）：木頭圓底座＋透明玻璃圓頂，裡面一隻發光小水母慢慢飄、觸手擺動，顏色粉→藍→綠慢慢換
      const wood = mat(0x8a5a34);
      cyl(0.16, 0.18, 0.06, wood, 0, 0.03, 0, 20);
      torus(0.155, 0.012, mat(0xd9a84a, { metalness: 0.5, roughness: 0.4 }), 0, 0.065, 0, Math.PI * 2, 24).rotation.x = Math.PI / 2;
      add(new THREE.SphereGeometry(0.15, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass(0xe0f4ff, 0.16), 0, 0.065, 0).scale.y = 1.6;
      const jm = new THREE.MeshStandardMaterial({ color: 0xff9ccc, emissive: 0xff9ccc, emissiveIntensity: 1.1, transparent: true, opacity: 0.85, roughness: 0.4 }); // 自己一份（會一直換顏色，不能用共用的）
      const j = new THREE.Group();
      const bell = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2), jm);
      j.add(bell);
      const tents = [];
      for (let k = 0; k < 5; k++) {
        const tn = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.002, 0.1, 4), jm);
        tn.position.set(Math.cos(k * 1.26) * 0.035, -0.05, Math.sin(k * 1.26) * 0.035);
        j.add(tn);
        tents.push(tn);
      }
      j.position.y = 0.17;
      g.add(j);
      const cols = [new THREE.Color(0xff9ccc), new THREE.Color(0x8fd4ff), new THREE.Color(0x7dffc8)];
      const tmp = new THREE.Color();
      g.userData.tick = (_dt, t) => {
        j.position.y = 0.17 + Math.sin(t * 0.9) * 0.035;
        const s = 1 + Math.sin(t * 3) * 0.1;
        bell.scale.set(s, 1 / s, s);
        tents.forEach((tn, k) => (tn.rotation.z = Math.sin(t * 2.4 + k) * 0.35));
        const f = (t * 0.12) % 3;
        const i = Math.floor(f);
        tmp.copy(cols[i]).lerp(cols[(i + 1) % 3], f - i);
        jm.color.copy(tmp);
        if (jm.emissiveIntensity > 0) jm.emissive.copy(tmp);
      };
      break;
    }
    case 'mz_sapling': {
      // 🌱 12/20 迷霧迷宮的發光小樹苗（終點那棵大樹的縮小版）：陶盆＋細樹幹＋三團發暖光的樹冠＋幾顆小燈籠
      cyl(0.11, 0.08, 0.14, mat(0xb9714a), 0, 0.07, 0, 14);
      cyl(0.1, 0.1, 0.015, mat(0x5a3e2a), 0, 0.14, 0, 14);
      cyl(0.012, 0.018, 0.22, mat(0x6b4a32), 0, 0.25, 0, 6);
      const cm = new THREE.MeshStandardMaterial({ color: 0xffe7a3, emissive: 0xffc860, emissiveIntensity: 0.9, roughness: 0.9 });
      for (const [x, y, z, r] of [[0, 0.42, 0, 0.11], [0.08, 0.37, 0.02, 0.07], [-0.08, 0.38, -0.01, 0.075]]) add(new THREE.IcosahedronGeometry(r, 1), cm, x, y, z);
      const lm = new THREE.MeshBasicMaterial({ color: 0xffc56a });
      for (const [x, y, z] of [[0.1, 0.3, 0.05], [-0.09, 0.31, -0.06], [0.02, 0.32, -0.1]]) add(new THREE.SphereGeometry(0.014, 8, 6), lm, x, y, z);
      break;
    }
    case 'mer_crabnet': {
      // 🦀 12/19 熊老闆海鮮箱的螃蟹浮球網架：兩根木樁拉一張漁網，網上掛紅白浮球、一隻紅色大螃蟹玩偶和幾顆貝殼
      const wood = mat(0x7a5232);
      for (const x of [-0.42, 0.42]) {
        cyl(0.04, 0.045, 0.9, wood, x, 0.45, 0, 8);
        ball(0.045, wood, x, 0.92, 0);
      }
      box(0.88, 0.03, 0.03, mat(0xc8a86a), 0, 0.82, 0); // 上面的麻繩
      const netM = mat(0x5a6a5a);
      for (let i = 0; i < 7; i++) box(0.006, 0.6, 0.006, netM, -0.36 + i * 0.12, 0.52, 0.01);
      for (let i = 0; i < 6; i++) box(0.8, 0.006, 0.006, netM, 0, 0.26 + i * 0.11, 0.01);
      for (const [x, y, c] of [[-0.3, 0.68, 0xd83a2a], [0.28, 0.4, 0xffffff], [-0.12, 0.32, 0xd83a2a]]) {
        ball(0.055, mat(c), x, y, 0.05);
        ball(0.056, mat(c === 0xffffff ? 0xd83a2a : 0xffffff), x, y, 0.05, 1, 0.3, 1);
      }
      // 螃蟹玩偶
      const crab = mat(0xe0502e);
      ball(0.1, crab, 0.08, 0.6, 0.07, 1.25, 0.7, 0.8);
      for (const s of [-1, 1]) {
        ball(0.045, crab, 0.08 + s * 0.15, 0.68, 0.08, 1.1, 0.8, 0.8);
        ball(0.02, mat(0xffffff), 0.08 + s * 0.04, 0.68, 0.14);
        ball(0.01, mat(0x222222), 0.08 + s * 0.04, 0.68, 0.157);
      }
      for (const [x, y] of [[0.3, 0.7], [-0.25, 0.45]]) ball(0.03, mat(0xf0d8b8), x, y, 0.04, 1, 0.5, 0.7);
      break;
    }
    case 'pickle_jar': {
      // 🏺 醃鹹蛋陶缸（作者 12/15 藍圖）：圓胖深咖啡陶甕、上半一圈米白釉（往下流的釉痕）、圓木蓋壓鵝卵石、甕口麻繩＋紅紙「鹹蛋」
      const clay = mat(0x6a3e24);
      const glaze = mat(0xefe4cc);
      ball(0.2, clay, 0, 0.2, 0, 1.1, 1.05, 1.1); // 胖甕身
      cyl(0.13, 0.15, 0.05, clay, 0, 0.02, 0, 16); // 甕底
      const sh = ball(0.2, glaze, 0, 0.215, 0, 1.115, 1.0, 1.115); // 上半一圈白釉（只露出上半）
      sh.scale.y = 0.6;
      sh.position.y = 0.3;
      for (const a of [0.3, 1.5, 2.6, 3.7, 4.9, 5.8]) {
        const drip = ball(0.03, glaze, Math.cos(a) * 0.205, 0.27, Math.sin(a) * 0.205, 1, 2.2, 0.7); // 流下來的釉痕
        drip.rotation.y = -a;
      }
      cyl(0.14, 0.16, 0.04, clay, 0, 0.42, 0, 16); // 甕口
      cyl(0.17, 0.17, 0.035, mat(0x9a6a3c), 0, 0.455, 0, 16); // 圓木蓋
      ball(0.055, mat(0x8a8a86), 0.02, 0.49, 0.01, 1.2, 0.7, 1); // 壓蓋的鵝卵石
      torus(0.15, 0.012, mat(0xc8a86a), 0, 0.41, 0).rotation.x = Math.PI / 2; // 麻繩
      const tag = box(0.09, 0.12, 0.006, mat(0xd83a2a), 0.06, 0.33, 0.215); // 垂下來的紅紙
      tag.rotation.z = -0.08;
      if (opts.ready) {
        // ✨ 醃好了：蓋子上一顆小黃星（會跟著 homeRoom 的 ready 重建）
        const star = ball(0.035, mat(0xffe27a, { emissive: 0xffc83a, emissiveIntensity: 0.9 }), 0, 0.62, 0);
      }
      break;
    }
    case 'bug_house': // 🦋 2/22 蟲屋（furnitureBugs.js）
      buildBugHouse(g, opts.bugs ?? [], markShared);
      break;
    case 'fish_mount': {
      // 🐟 魚拓標本牆（作者 11/29；「太樸素」→ 改豪華）：深色胡桃木框＋墨綠絨布底板＋金邊；上面拱形招牌、兩支交叉的小釣竿；
      //   三塊金邊橢圓木牌，每塊上面一盞暖色小燈照著魚；下面黃銅名牌；左下角掛漁網和紅白浮球
      const X = 0.4;
      const walnut = mat(0x4a2e1c);
      const felt = mat(0x2c5a44);
      const gold = mat(0xd8b24a, { metalness: 0.55, roughness: 0.35 });
      for (const dx of [-0.77, 0.77]) {
        box(0.08, 1.62, 0.08, walnut, X + dx, 0.81, -0.12);
        ball(0.05, gold, X + dx, 1.66, -0.12);
      }
      box(1.42, 0.92, 0.04, felt, X, 1.1, -0.11);
      // 外框（上下左右）＋內圈金線
      box(1.52, 0.07, 0.08, walnut, X, 1.6, -0.1);
      box(1.52, 0.07, 0.08, walnut, X, 0.6, -0.1);
      for (const dx of [-0.73, 0.73]) box(0.07, 1.06, 0.08, walnut, X + dx, 1.1, -0.1);
      box(1.38, 0.012, 0.01, gold, X, 1.555, -0.085);
      box(1.38, 0.012, 0.01, gold, X, 0.645, -0.085);
      for (const dx of [-0.69, 0.69]) box(0.012, 0.92, 0.01, gold, X + dx, 1.1, -0.085);
      // 拱形招牌（半圓木板＋金邊）
      {
        const sh = new THREE.Shape();
        sh.absarc(0, 0, 0.34, 0, Math.PI, false);
        sh.lineTo(0.34, 0);
        const arch = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.06, bevelEnabled: false, curveSegments: 24 }), walnut);
        arch.scale.set(1, 0.45, 1);
        arch.position.set(X, 1.63, -0.14);
        g.add(arch);
        const archRim = new THREE.Mesh(new THREE.TorusGeometry(0.31, 0.012, 6, 28, Math.PI), gold);
        archRim.scale.set(1, 0.45, 1);
        archRim.position.set(X, 1.63, -0.075);
        g.add(archRim);
      }
      // 交叉的兩支小釣竿（在招牌後面）
      for (const sgn of [-1, 1]) {
        const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.014, 0.95, 6), mat(0x8a5a32));
        rod.position.set(X, 1.72, -0.14);
        rod.rotation.z = sgn * 1.05;
        g.add(rod);
        const reel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.02, 10), gold);
        reel.rotation.x = Math.PI / 2;
        reel.position.set(X + sgn * 0.33, 1.53, -0.13);
        g.add(reel);
      }
      {
        const cv = document.createElement('canvas');
        cv.width = 256;
        cv.height = 64;
        const c2 = cv.getContext('2d');
        c2.fillStyle = '#4a2e1c';
        c2.fillRect(0, 0, 256, 64);
        c2.fillStyle = '#f2d27a';
        c2.font = 'bold 34px sans-serif';
        c2.textAlign = 'center';
        c2.fillText(t('🎣 我的大魚'), 128, 44);
        const tx = new THREE.CanvasTexture(cv);
        tx.colorSpace = THREE.SRGBColorSpace;
        const sign = new THREE.Mesh(new THREE.PlaneGeometry(0.4, 0.1), new THREE.MeshStandardMaterial({ map: tx, roughness: 0.6 }));
        sign.position.set(X, 1.69, -0.074);
        g.add(sign);
      }
      const mounts = Array.isArray(opts.mounts) ? opts.mounts : [];
      const bulbMat = mat(0xfff2c0, { emissive: 0xffd27a, emissiveIntensity: 1.1 });
      for (let i = 0; i < 3; i++) {
        const cx = X + (i - 1) * 0.46;
        // 金邊橢圓木牌
        const plaque = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.03, 28), mat(0x6a4226));
        plaque.rotation.x = Math.PI / 2;
        plaque.scale.set(1, 1, 0.74);
        plaque.position.set(cx, 1.14, -0.075);
        g.add(plaque);
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.012, 6, 32), gold);
        rim.scale.set(1, 0.74, 1);
        rim.position.set(cx, 1.14, -0.058);
        g.add(rim);
        // 小燈：黃銅燈臂＋燈罩＋暖暖的燈泡
        box(0.012, 0.012, 0.09, gold, cx, 1.47, -0.06);
        const shade = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.05, 12, 1, true), gold);
        shade.position.set(cx, 1.45, -0.01);
        shade.material.side = THREE.DoubleSide;
        g.add(shade);
        ball(0.018, bulbMat, cx, 1.435, -0.01);
        const m = mounts[i];
        const card = document.createElement('canvas');
        card.width = 256;
        card.height = 96;
        const cx2 = card.getContext('2d');
        const grad = cx2.createLinearGradient(0, 0, 0, 96);
        grad.addColorStop(0, '#f6dc8a');
        grad.addColorStop(1, '#c99a3a');
        cx2.fillStyle = grad;
        cx2.fillRect(0, 0, 256, 96);
        cx2.strokeStyle = '#7a5a1a';
        cx2.lineWidth = 5;
        cx2.strokeRect(4, 4, 248, 88);
        cx2.fillStyle = '#3a240c';
        cx2.textAlign = 'center';
        if (m && FISH[m.f]) {
          const f = createFishMesh(m.f, !!m.sh);
          const bb = new THREE.Box3().setFromObject(f);
          const w = Math.max(0.01, bb.max.x - bb.min.x);
          const k = Math.min(0.33 / w, 0.3 / Math.max(0.01, bb.max.y - bb.min.y)); // 🐟 高高的魚（翻車魚）也要放得進框
          f.scale.setScalar(k);
          f.position.set(cx - ((bb.max.x + bb.min.x) / 2) * k, 1.14 - ((bb.max.y + bb.min.y) / 2) * k, -0.03);
          f.rotation.z = 0.12; // 微微往上翹，像在跳
          g.add(f);
          const txt = `${FISH[m.f].name} ${m.s} cm`;
          let fs = 34;
          do cx2.font = `bold ${fs}px sans-serif`;
          while (cx2.measureText(txt).width > 236 && (fs -= 2) > 16);
          cx2.fillText(txt, 128, 44);
          cx2.font = '26px sans-serif';
          cx2.fillText(String(m.d ?? '').replaceAll('-', '/'), 128, 80);
          // 👑 皇冠尺寸（作者 12/1）：金框亮起來＋木牌頂上一頂小皇冠
          if (isCrown(m.f, m.s)) {
            rim.material = mat(0xffd76a, { emissive: 0xffb020, emissiveIntensity: 0.6, metalness: 0.6, roughness: 0.3 });
            rim.scale.set(1.06, 0.79, 1.6);
            const cg = mat(0xffd76a, { emissive: 0xffb020, emissiveIntensity: 0.5, metalness: 0.6, roughness: 0.3 });
            const band = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.025, 12, 1, true), cg);
            band.material.side = THREE.DoubleSide;
            band.position.set(cx, 1.305, -0.05);
            g.add(band);
            for (let k = 0; k < 5; k++) {
              const a = (k / 5) * Math.PI * 2;
              const sp = new THREE.Mesh(new THREE.ConeGeometry(0.011, 0.03, 4), cg);
              sp.position.set(cx + Math.sin(a) * 0.04, 1.33, -0.05 + Math.cos(a) * 0.04);
              g.add(sp);
            }
            ball(0.01, mat(0xe84a5a, { emissive: 0xa01020, emissiveIntensity: 0.4 }), cx, 1.305, -0.006);
          }
          if ((FISH[m.f].rarity ?? 0) >= 4) {
            // ★4 以上的稀有魚：名牌旁邊一顆小星星
            const star = new THREE.Mesh(new THREE.OctahedronGeometry(0.025), mat(0xffe27a, { emissive: 0xffc83a, emissiveIntensity: 0.8 }));
            star.position.set(cx + 0.17, 1.28, -0.04);
            g.add(star);
          }
        } else {
          cx2.font = 'bold 40px sans-serif';
          cx2.fillText('?', 128, 62);
        }
        const tex = new THREE.CanvasTexture(card);
        tex.colorSpace = THREE.SRGBColorSpace;
        const label = new THREE.Mesh(new THREE.PlaneGeometry(0.38, 0.14), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.4, metalness: 0.25 }));
        label.position.set(cx, 0.8, -0.085);
        g.add(label);
      }
      // 左上角掛一小片漁網＋兩顆紅白浮球（不擋到標本和名牌）
      const netMat = mat(0xe8dcc0);
      for (let k = 0; k < 4; k++) {
        const v = box(0.006, 0.2 - k * 0.04, 0.006, netMat, X - 0.67 + k * 0.045, 1.46 + k * 0.02, -0.075);
        v.rotation.z = 0.15;
        box(0.18 - k * 0.045, 0.006, 0.006, netMat, X - 0.6 - k * 0.022, 1.53 - k * 0.045, -0.075);
      }
      for (const [dx, dy] of [[-0.64, 1.36], [-0.55, 1.4]]) {
        ball(0.035, mat(0xe8443a), X + dx, dy, -0.05);
        ball(0.036, mat(0xffffff), X + dx, dy + 0.01, -0.05, 1, 0.45, 1);
      }
      break;
    }
    case 'q_tro_silver':
    case 'q_tro_wk4':
    case 'q_tro_museum':
    case 'q_tro_wk12':
    case 'q_tro_heart':
    case 'q_tro_fish':
    case 'q_tro_garden':
    case 'q_tro_hen':
    case 'q_tro_leaf':
    case 'q_tro_duck':
    case 'q_tro_cook':
    case 'q_tro_camp':
    case 'q_tro_clean':
    case 'q_tro_eggfest':
    case 'q_tro_fishfest':
    case 'q_tro_cookday':
    case 'q_tro_forest':
    case 'q_tro_river':
    case 'q_tro_game':
    case 'q_tro_friend':
    case 'q_tro_xmas':
    case 'q_trophy': {
      // 🏆 任務獎盃（作者 11/22：要多幾種）：同一個杯子，顏色和杯子上面的小圖案不一樣
      const TRO = {
        q_trophy: [0xf2c14a, 'seal'], q_tro_silver: [0xd4d8de, 'star'], q_tro_wk4: [0xf5c040, 'star'], q_tro_wk12: [0xc8b4ff, 'star'], q_tro_museum: [0x8fc8e8, 'stone'], q_tro_heart: [0xf2a8b4, 'heart'], q_tro_fish: [0x7cc8de, 'fish'],
        q_tro_garden: [0x9ccf72, 'carrot'], q_tro_hen: [0xf6ead2, 'egg'], q_tro_leaf: [0x7fbf6a, 'leaf'], q_tro_duck: [0xf6d84a, 'duck'],
        q_tro_cook: [0xd8935a, 'pan'], q_tro_camp: [0xf2a050, 'flame'], q_tro_clean: [0x8fd0c0, 'broom'], q_tro_eggfest: [0xf3b6d0, 'pegg'], q_tro_fishfest: [0x5a9ad8, 'rod'], q_tro_cookday: [0xf0c070, 'pot'],
        q_tro_forest: [0xa8d088, 'mush'], q_tro_river: [0x9ab8c8, 'stone'], q_tro_game: [0xc8a0e0, 'dice'], q_tro_friend: [0xf8b8a8, 'letter'], q_tro_xmas: [0xe05a4a, 'xtree'],
      };
      const [cc, top] = TRO[id] ?? TRO.q_trophy;
      const cup = mat(cc, id === 'q_tro_wk12' ? { metalness: 0.25, roughness: 0.35, emissive: 0x6a50c0, emissiveIntensity: 0.35 } : { metalness: 0.25, roughness: 0.35 });
      box(0.24, 0.06, 0.18, mat(0x7a5236), 0, 0.03);
      box(0.18, 0.06, 0.13, mat(0x8f6440), 0, 0.09);
      cyl(0.025, 0.04, 0.08, cup, 0, 0.16);
      add(new THREE.LatheGeometry([[0.0, 0], [0.05, 0.0], [0.09, 0.05], [0.1, 0.12], [0.095, 0.14], [0.0, 0.14]].map(([x, y]) => new THREE.Vector2(x, y)), 18), cup, 0, 0.2, 0);
      for (const sx of [-1, 1]) {
        const ear = add(new THREE.TorusGeometry(0.035, 0.01, 6, 12, Math.PI), cup, sx * 0.1, 0.29, 0);
        ear.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
      }
      box(0.1, 0.02, 0.005, mat(0xf2e6c8), 0, 0.09, 0.068); // 名牌
      // 🥇🌈 12/9 全勤升級獎盃：金的星星是金色；彩虹的杯口一圈彩虹小珠子＋會發光
      if (id === 'q_tro_wk12') {
        const RB = [0xff5a5a, 0xffa040, 0xffe050, 0x6ad86a, 0x50a8ff, 0xa070ff];
        for (let k = 0; k < 12; k++) {
          const a = (k / 12) * Math.PI * 2;
          const bm = mat(RB[k % 6], { emissive: RB[k % 6], emissiveIntensity: 0.5 });
          ball(0.016, bm, Math.cos(a) * 0.1, 0.335, Math.sin(a) * 0.1);
        }
      }
      // 杯子上面的小圖案（看得出是哪一種獎盃）
      const y = 0.38;
      if (top === 'seal') ball(0.04, mat(0xd8443a), 0, y, 0, 1, 1, 0.35);
      else if (top === 'star') stand(star(0.05), 0.02, mat(id === 'q_tro_wk4' ? 0xffd24a : id === 'q_tro_wk12' ? 0xfff0a0 : 0x6a9ad8), 0, y, 0);
      else if (top === 'heart') stand(heart(0.04), 0.02, mat(0xe8506a), 0, y, 0);
      else if (top === 'fish') {
        ball(0.045, mat(0x4a8ad0), 0, y, 0, 1.4, 0.8, 0.5);
        const tail = add(new THREE.ConeGeometry(0.03, 0.05, 4), mat(0x4a8ad0), -0.075, y, 0);
        tail.rotation.z = Math.PI / 2;
      } else if (top === 'carrot') {
        const c = add(new THREE.ConeGeometry(0.03, 0.1, 8), mat(0xf08a3c), 0, y - 0.01, 0);
        c.rotation.z = Math.PI;
        for (const a of [-0.4, 0, 0.4]) ball(0.015, mat(0x5aa84a), Math.sin(a) * 0.02, y + 0.05, 0, 0.6, 1.6, 0.6).rotation.z = a;
      } else if (top === 'egg') ball(0.04, mat(0xfff8ea), 0, y, 0, 0.85, 1.1, 0.85);
      else if (top === 'leaf') ball(0.05, mat(0x4f9a44), 0, y, 0, 0.6, 1.1, 0.25).rotation.z = 0.5;
      else if (top === 'duck') {
        ball(0.035, mat(0xffd23f), 0, y - 0.01, 0, 1.2, 0.9, 1);
        ball(0.025, mat(0xffd23f), 0.03, y + 0.03, 0);
        ball(0.012, mat(0xf08a3c), 0.058, y + 0.028, 0, 1.4, 0.6, 0.8);
      } else if (top === 'pan') {
        cyl(0.045, 0.045, 0.012, mat(0x3a3a3a), 0, y - 0.03, 0, 14);
        ball(0.02, mat(0xffd23f), 0, y - 0.02, 0, 1, 0.5, 1);
      } else if (top === 'broom') {
        // 🧹 大掃除：小掃把斜斜插著
        const st = cyl(0.007, 0.007, 0.13, mat(0x9a6a3a), 0, y + 0.02, 0, 6);
        st.rotation.z = 0.35;
        const br = add(new THREE.ConeGeometry(0.035, 0.06, 8), mat(0xe8c86a), 0.03, y - 0.04, 0);
        br.rotation.z = 0.35;
      } else if (top === 'rod') {
        // 🎣 釣魚大會：小釣竿＋掛一條金魚
        const rod = cyl(0.005, 0.007, 0.16, mat(0x9a6a3a), -0.02, y + 0.03, 0, 6);
        rod.rotation.z = -0.5;
        ball(0.022, mat(0xf2c14a, { metalness: 0.3 }), 0.05, y - 0.02, 0, 1.4, 0.8, 0.5);
      } else if (top === 'pot') {
        // 🍳 料理日：小湯鍋冒一點蒸氣
        cyl(0.04, 0.035, 0.04, mat(0x8a8f96, { metalness: 0.4 }), 0, y - 0.02, 0, 12);
        ball(0.015, mat(0xffffff, { transparent: true, opacity: 0.7 }), 0.01, y + 0.03, 0);
        ball(0.012, mat(0xffffff, { transparent: true, opacity: 0.6 }), -0.012, y + 0.055, 0);
      } else if (top === 'mush') {
        cyl(0.012, 0.016, 0.04, mat(0xf6ead2), 0, y - 0.03, 0, 8);
        ball(0.04, mat(0xe8504a), 0, y + 0.0, 0, 1, 0.6, 1);
        for (const [dx, dz] of [[0.015, 0.02], [-0.02, 0.012], [0.0, -0.022]]) ball(0.008, mat(0xffffff), dx, y + 0.018, dz);
      } else if (top === 'stone') {
        ball(0.045, mat(0x8a9aa4), 0, y - 0.015, 0, 1.3, 0.45, 1);
        ball(0.03, mat(0xb8c4cc), 0.01, y + 0.012, 0, 1.2, 0.45, 1);
      } else if (top === 'dice') {
        const dc = box(0.06, 0.06, 0.06, mat(0xffffff), 0, y, 0);
        dc.rotation.set(0.4, 0.6, 0.2);
        for (const [dx, dy] of [[0, 0]]) ball(0.009, mat(0xd8443a), dx, y + 0.035, dy);
      } else if (top === 'xtree') {
        // 🎄 聖誕交換禮物：小聖誕樹＋金星
        add(new THREE.ConeGeometry(0.045, 0.09, 8), mat(0x2f8a4a), 0, y, 0);
        stand(star(0.022), 0.01, mat(0xf2c14a), 0, y + 0.06, 0);
      } else if (top === 'letter') {
        box(0.08, 0.055, 0.008, mat(0xfff4e0), 0, y, 0);
        stand(heart(0.016), 0.006, mat(0xe8506a), 0, y - 0.005, 0.006);
      } else if (top === 'pegg') {
        // 🥚 雞蛋節：粉紅彩蛋＋兩條花紋
        ball(0.042, mat(0xffc8dc), 0, y, 0, 0.85, 1.1, 0.85);
        for (const dy of [-0.012, 0.016]) cyl(0.037, 0.037, 0.008, mat(dy < 0 ? 0x8fd0f0 : 0xffe07a), 0, y + dy, 0, 14);
      } else if (top === 'flame') {
        add(new THREE.ConeGeometry(0.035, 0.09, 7), mat(0xff8a3a, { emissive: 0xff6a1a, emissiveIntensity: 0.5 }), 0, y, 0);
        add(new THREE.ConeGeometry(0.018, 0.05, 6), mat(0xffe08a, { emissive: 0xffd060, emissiveIntensity: 0.6 }), 0, y - 0.01, 0.012);
      }
      break;
    }
    case 'q_broom': {
      // 🧹 小掃帚組（假日大掃除）：靠在小水桶旁的掃把＋畚箕
      cyl(0.07, 0.06, 0.12, mat(0x7cb8d8), -0.06, 0.06, 0, 12);
      cyl(0.072, 0.072, 0.012, mat(0x5a98bc), -0.06, 0.12, 0, 12);
      const handle = cyl(0.009, 0.009, 0.42, mat(0xb07a46), 0.07, 0.24, -0.02, 6);
      handle.rotation.z = 0.18;
      const head = add(new THREE.ConeGeometry(0.06, 0.12, 10), mat(0xe8c86a), 0.11, 0.06, -0.02);
      head.rotation.z = 0.18;
      cyl(0.04, 0.04, 0.02, mat(0xd8443a), 0.105, 0.12, -0.02, 8).rotation.z = 0.18;
      box(0.12, 0.01, 0.1, mat(0xf2c14a), 0.02, 0.006, 0.09);
      box(0.12, 0.05, 0.01, mat(0xf2c14a), 0.02, 0.03, 0.04);
      break;
    }
    case 'q_rodrack': {
      // 🎣 小釣竿架（假日釣魚大會）：木架上靠兩支小釣竿＋小魚簍
      box(0.3, 0.03, 0.08, mat(0x8f6440), 0, 0.015, 0);
      box(0.3, 0.025, 0.03, mat(0x8f6440), 0, 0.32, -0.03);
      for (const sx of [-1, 1]) box(0.025, 0.34, 0.025, mat(0x7a5236), sx * 0.13, 0.17, -0.03);
      for (const [x, c] of [[-0.06, 0x5a9ad8], [0.05, 0xd8443a]]) {
        const r = cyl(0.006, 0.009, 0.5, mat(c), x, 0.25, 0.0, 6);
        r.rotation.x = -0.12;
        cyl(0.016, 0.016, 0.02, mat(0xc0c4ca, { metalness: 0.5 }), x, 0.12, 0.02, 10).rotation.z = Math.PI / 2;
      }
      cyl(0.05, 0.045, 0.08, mat(0xc89a5a), 0.1, 0.07, 0.06, 10);
      break;
    }
    case 'q_minipot': {
      // 🍲 迷你湯鍋（假日料理日）：小火爐上一鍋湯、冒蒸氣
      cyl(0.09, 0.1, 0.06, mat(0x5a5048), 0, 0.03, 0, 12);
      ball(0.04, mat(0xff8a3a, { emissive: 0xff6a1a, emissiveIntensity: 0.6 }), 0, 0.06, 0, 1.4, 0.5, 1.4);
      cyl(0.085, 0.075, 0.1, mat(0xd8443a), 0, 0.12, 0, 16);
      cyl(0.078, 0.078, 0.01, mat(0xf2c870), 0, 0.17, 0, 16);
      for (const sx of [-1, 1]) box(0.03, 0.015, 0.02, mat(0x3a3a3a), sx * 0.1, 0.15, 0);
      for (const [x, y] of [[0.01, 0.22], [-0.02, 0.26], [0.015, 0.3]]) ball(0.02, mat(0xffffff, { transparent: true, opacity: 0.55 }), x, y, 0);
      break;
    }
    case 'q_mushlamp': {
      // 🍄 蘑菇小夜燈（森林尋寶日）：會發光的大小兩朵蘑菇
      for (const [x, s, c] of [[-0.04, 1, 0xf28a6a], [0.06, 0.65, 0xf6c86a]]) {
        cyl(0.025 * s, 0.035 * s, 0.14 * s, mat(0xfff4e0, { emissive: 0xffe0a0, emissiveIntensity: 0.3 }), x, 0.07 * s, 0, 10);
        ball(0.09 * s, mat(c, { emissive: c, emissiveIntensity: 0.45 }), x, 0.15 * s, 0, 1, 0.6, 1);
        for (const a of [0.3, 2.2, 4.1]) ball(0.015 * s, mat(0xffffff, { emissive: 0xffffff, emissiveIntensity: 0.4 }), x + Math.cos(a) * 0.05 * s, 0.185 * s, Math.sin(a) * 0.05 * s);
      }
      cyl(0.14, 0.15, 0.02, mat(0x7a5236), 0.01, 0.01, 0, 14);
      break;
    }
    case 'q_stonejar': {
      // 🪨 打水漂石頭罐（河畔同樂日）：玻璃罐裝滿扁石頭
      cyl(0.08, 0.08, 0.2, glass(0xd8eef4, 0.4), 0, 0.1, 0, 16); // 🐛 12/13 玩家：某些角度透過罐子看到一樓 → 跟其他玻璃一樣不寫深度
      cyl(0.085, 0.085, 0.03, mat(0xb08446), 0, 0.215, 0, 16);
      const sc = [0x9aa8b0, 0xc8ccc8, 0x7a8890, 0xb8a898, 0xa0b0b8];
      for (let i = 0; i < 9; i++) ball(0.032, mat(sc[i % sc.length]), Math.cos(i * 2.4) * 0.035, 0.03 + i * 0.018, Math.sin(i * 2.4) * 0.035, 1.3, 0.45, 1).rotation.y = i;
      break;
    }
    case 'q_dice': {
      // 🎲 迷你桌遊組（桌遊同樂會）：小棋盤＋兩顆骰子＋棋子
      box(0.26, 0.02, 0.26, mat(0xf2e6c8), 0, 0.01, 0);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if ((i + j) % 2) box(0.06, 0.004, 0.06, mat(0x8a6a4a), -0.09 + i * 0.06, 0.022, -0.09 + j * 0.06);
      for (const [x, z, r] of [[0.06, 0.05, 0.3], [-0.03, 0.08, 1.1]]) {
        const d = box(0.05, 0.05, 0.05, mat(0xffffff), x, 0.05, z);
        d.rotation.y = r;
        ball(0.008, mat(0xd8443a), x, 0.077, z);
      }
      for (const [x, z, c] of [[-0.07, -0.06, 0xd8443a], [0.03, -0.07, 0x4a8ad0]]) {
        cyl(0.015, 0.02, 0.04, mat(c), x, 0.045, z, 10);
        ball(0.014, mat(c), x, 0.075, z);
      }
      break;
    }
    case 'q_snowglobe': {
      // 🔮 聖誕雪花水晶球（聖誕交換禮物）：木底座＋透明玻璃球＋裡面一棵小聖誕樹和雪
      cyl(0.11, 0.12, 0.07, mat(0x8f6440), 0, 0.035, 0, 16);
      cyl(0.1, 0.1, 0.012, mat(0xd8433a), 0, 0.07, 0, 16);
      add(new THREE.ConeGeometry(0.045, 0.1, 8), mat(0x2f8a4a), 0, 0.14, 0);
      ball(0.018, mat(0xfafafa), -0.05, 0.09, 0.03, 1.6, 0.6, 1.2);
      for (const [x, y, z] of [[0.04, 0.17, 0.03], [-0.03, 0.2, -0.04], [0.05, 0.12, -0.03], [-0.06, 0.15, 0.02], [0.01, 0.23, 0.05]]) ball(0.007, mat(0xffffff), x, y, z);
      add(new THREE.SphereGeometry(0.1, 20, 14), new THREE.MeshStandardMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.28, roughness: 0.05, metalness: 0.1, depthWrite: false }), 0, 0.16, 0);
      break;
    }
    case 'q_letterbox': {
      // 💌 小信箱（交朋友日）：紅色小信箱插著一封愛心信
      cyl(0.015, 0.015, 0.2, mat(0x8f6440), 0, 0.1, 0, 8);
      box(0.16, 0.12, 0.1, mat(0xe8605a), 0, 0.26, 0);
      add(new THREE.CylinderGeometry(0.05, 0.05, 0.16, 14, 1, false, 0, Math.PI), mat(0xe8605a), 0, 0.32, 0).rotation.z = Math.PI / 2;
      box(0.012, 0.06, 0.012, mat(0xf2c14a), 0.085, 0.31, 0.02);
      box(0.08, 0.06, 0.006, mat(0xfff4e0), 0, 0.36, 0.0).rotation.x = -0.2;
      stand(heart(0.014), 0.006, mat(0xe8506a), 0, 0.36, 0.012);
      break;
    }
    case 'q_eggbasket': {
      // 🧺 彩蛋小籃子（假日雞蛋節）：藤籃＋草＋三顆彩蛋
      add(new THREE.LatheGeometry([[0.0, 0], [0.09, 0], [0.12, 0.05], [0.13, 0.1], [0.12, 0.1], [0.0, 0.02]].map(([x, y]) => new THREE.Vector2(x, y)), 18), mat(0xc89a5a, { side: THREE.DoubleSide }), 0, 0, 0);
      const hd = add(new THREE.TorusGeometry(0.12, 0.01, 6, 20, Math.PI), mat(0xb08446), 0, 0.1, 0);
      hd.scale.y = 1.2;
      cyl(0.115, 0.115, 0.015, mat(0x8fcf6a), 0, 0.09, 0, 14);
      for (const [x, z, c, r] of [[-0.04, 0.02, 0xffc8dc, 0.3], [0.04, -0.01, 0x9ad8f0, -0.2], [0.0, 0.05, 0xffe07a, 0.1]]) ball(0.035, mat(c), x, 0.12, z, 0.85, 1.1, 0.85).rotation.z = r;
      break;
    }
    case 'q_plant': {
      // 🪴 每週小盆栽：小陶盆＋三片圓葉子＋一朵小花，盆子上貼一張小章
      cyl(0.09, 0.07, 0.12, mat(0xc8754a), 0, 0.06);
      cyl(0.095, 0.095, 0.02, mat(0xb4653e), 0, 0.12);
      cyl(0.085, 0.085, 0.01, mat(0x5a4030), 0, 0.136); // 🐛 12/21 轉視角閃：土頂原本跟盆口頂同高（0.13）兩片搶著顯示 → 土往上 1 公分
      const leaf = mat(0x6cbf5a);
      for (const [a, h] of [[0, 0.26], [2.1, 0.22], [4.2, 0.24]]) {
        const st = cyl(0.008, 0.008, h - 0.12, mat(0x4f8f3e), Math.cos(a) * 0.02, 0.13 + (h - 0.12) / 2, Math.sin(a) * 0.02, 5);
        st.rotation.set(Math.sin(a) * 0.3, 0, -Math.cos(a) * 0.3);
        ball(0.05, leaf, Math.cos(a) * 0.06, h, Math.sin(a) * 0.06, 1.2, 0.35, 0.8).rotation.y = -a;
      }
      for (let k = 0; k < 5; k++) {
        const a = (k / 5) * Math.PI * 2;
        ball(0.022, mat(0xffb3c8), Math.cos(a) * 0.025, 0.31, Math.sin(a) * 0.025);
      }
      ball(0.018, mat(0xffd23f), 0, 0.315, 0);
      const seal = add(new THREE.CircleGeometry(0.022, 14), mat(0xd8443a), 0, 0.065, 0.088);
      seal.rotation.x = -0.15;
      break;
    }
    default:
      // 🎆 12/6 跨年：迷你桌面煙火筒等新家具放在 furnitureNY.js（這個檔已經很大，規範 14）
      // 🐻 12/11 招財熊老闆系列在 furnitureMerJan.js
      // 🧧 12/11 2027/1 新年家具在 furnitureNY27.js
      // 🦐 12/11 蝦蟹缸在 furnitureAqua.js
      if (!buildSea(id, g) && !buildOnsenFurn(id, g) && !buildMerFeb(id, g) && !buildSakura(id, g) && !buildRain(id, g) && !buildGoal(id, g, { box, cyl, mat }) && !buildBath(id, g, { box, cyl, ball, add, mat, torus, merge: mergeByMat }) && !buildMerJan(id, g, { box, cyl, ball, add, mat, cone, torus }) && !buildAquaTank(id, g, { box, cyl, ball, cone, mat, glass }, opts) && !buildNY27(id, g, { box, cyl, ball, add, mat, cone, torus }) && !buildKotatsu(id, g, { box, cyl, ball, add, mat, torus, shared: markShared }) && !buildJan15(id, g, { box, cyl, ball, add, mat, glow, shared: markShared }) && !buildExtraFurniture(id, g, { box, cyl, ball, add, mat }) && !buildEnnichiFurniture(id, g, { box, cyl, ball, cone, mat, glass }, opts)) box(0.3, 0.3, 0.3, mat(0xffffff));
  }
  // 兩格寬的月票新家具：模型是以中心畫的，往右挪半格（跟雙人沙發一樣從第一格往右佔一格）
  if (['pass_tv', 'pass_bathtub', 'pass_moonhammock', 'pass_photowall'].includes(id)) for (const ch of g.children) ch.position.x += 0.4;
  g.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
      // 🐛 12/13 玩家「石頭罐某些角度罐體消失」：玻璃不寫深度，又跟半透明的二樓地板比誰先畫（照距離排，角度一變順序就換）
      //   → 地板後畫就把玻璃蓋掉；不寫深度的玻璃一律晚一點畫（地板 0、二樓格線 5）
      const m = o.material;
      if (m && !Array.isArray(m) && m.transparent && m.depthWrite === false && !o.renderOrder) o.renderOrder = 3;
    }
  });
  fixCoplanar(g); // 🐛 12/10 玩家「家具表面閃爍」：兩塊貼在同一面的方塊搶著畫 → 小的那塊往外推 2 公釐
  if (opts.color) tint(g, FURNITURE_COLORS[opts.color] ?? PASS_COLORS.find((c) => c.id === opts.color));
  return g;
}

const GOLDFISH_I = 24; // fishData.js 的金魚
/** 🐠 魚缸裡的魚（y：游的高度、range：左右游多遠、k：大小、half：缸子半寬、tall：裡面多高）
 *   12/24 作者「魚類魚缸內圖案一起更新嗎」：跟圖鑑、舉在頭上的同一條；太大的縮到放得下，游的範圍也跟著變小，不會穿出玻璃 */
function tankFish(index, y, range, k0, half, tall) {
  const f = FISH[index];
  if (!f || f.junk) return null;
  const k = k0 * (f.legend ? 1.5 : f.rarity >= 5 ? 1.3 : f.rarity >= 4 ? 1.15 : 1);
  const m = createFishMesh(index);
  const bb = new THREE.Box3().setFromObject(m);
  const w = bb.max.x - bb.min.x;
  const s = Math.min((0.3 * k) / w, tall / (bb.max.y - bb.min.y), (half * 1.7) / w);
  m.scale.setScalar(s);
  m.position.set((-(bb.max.x + bb.min.x) / 2) * s, (-(bb.max.y + bb.min.y) / 2) * s, 0);
  const fish = new THREE.Group();
  fish.add(m);
  fish.position.set(0, y, 0);
  fish.userData.swim = { y, range: Math.max(0.01, Math.min(range, half - (w * s) / 2)) }; // homeRoom 會讓牠游來游去
  fish.userData.tail = m.userData.tail;
  return fish;
}

/** 🎨 換家具的配色：有顏色的部分換成這一組的色調（木頭、白色、黑色保留） */
const tintCache = new Map();
/**
 * 🎨 作者 11/19：這件家具換顏色看不看得出來（有沒有「會被換色」的部分）。
 *   換色只換有顏色的地方（木頭色、灰白、透明的不換），全身都是這些的家具選了顏色也不會變 → 小舖標「固定顏色」、不帶顏色買
 */
const tintableCache = new Map();
export function canTint(id) {
  if (tintableCache.has(id)) return tintableCache.get(id);
  let ok = false;
  try {
    const g = buildFurniture(id);
    const hsl = {};
    g.traverse((o) => {
      if (ok || !o.isMesh || o.userData.noTint || !o.material?.isMeshStandardMaterial) return;
      o.material.color.getHSL(hsl);
      const wood = hsl.h > 0.03 && hsl.h < 0.13 && hsl.l < 0.42;
      if (!(hsl.s < 0.15 || wood || o.material.transparent)) ok = true;
    });
  } catch {
    ok = true;
  }
  tintableCache.set(id, ok);
  return ok;
}
function tint(g, cv) {
  if (!cv?.hue && cv?.hue !== 0) return;
  const hsl = {};
  // 🎫 跳色：這件家具「面積最大」的顏色用主色，其他有顏色的小部分（坐墊、抽屜、床墊）用第二個顏色
  let mainMat = null;
  if (cv.duo) {
    const area = new Map();
    g.traverse((o) => {
      if (!o.isMesh || o.userData.noTint || !o.material?.isMeshStandardMaterial) return;
      o.geometry.computeBoundingSphere();
      const r = o.geometry.boundingSphere.radius * Math.max(o.scale.x, o.scale.y, o.scale.z);
      area.set(o.material, (area.get(o.material) ?? 0) + r * r);
    });
    let best = -1;
    for (const [m, a] of area) {
      m.color.getHSL(hsl);
      const wood = hsl.h > 0.03 && hsl.h < 0.13 && hsl.l < 0.42;
      if (hsl.s < 0.15 || wood || m.transparent) continue;
      if (a > best) [best, mainMat] = [a, m];
    }
  }
  g.traverse((o) => {
    if (!o.isMesh || o.userData.noTint || !o.material?.isMeshStandardMaterial) return; // noTint：指定不換色的零件（浴室的木頭）
    const m = o.material;
    const role = cv.duo ? (m === mainMat ? 'p' : 'g') : '';
    const key = `${m.uuid}|${cv.id}|${role}`;
    if (!tintCache.has(key)) {
      m.color.getHSL(hsl);
      const wood = hsl.h > 0.03 && hsl.h < 0.13 && hsl.l < 0.42;
      if (hsl.s < 0.15 || wood || m.transparent) tintCache.set(key, share(m));
      else {
        const c = m.clone();
        c.color.setHSL(cv.hue, Math.max(cv.sat, hsl.s * 0.7), Math.min(0.85, Math.max(0.15, hsl.l + cv.light)));
        // 🎫 月票跳色：固定的顏色（保留一點原本的深淺，看得出立體）
        const shade = (h, sa, l) => c.color.setHSL(h, sa, Math.min(0.94, Math.max(0.2, l + (hsl.l - 0.6) * 0.35)));
        if (cv.l != null) shade(cv.hue, cv.sat, cv.l);
        if (cv.duo && role === 'g') shade(cv.duo.hue, cv.duo.sat, cv.duo.l);
        tintCache.set(key, share(c));
      }
    }
    o.material = tintCache.get(key);
  });
}

