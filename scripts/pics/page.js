/**
 * 📸 商品實物圖（作者 12/23「小舖都要有銷售模擬圖」）：先拍好存成小圖檔，玩家手機只要讀圖，不用現場畫 3D
 *   跑法看 run.py；有新造型就重跑一次（npm run check 會提醒哪一件還沒拍）
 */
import * as THREE from 'three';
import { ProceduralFox } from '../../src/player/characters/ProceduralFox.js';
import { buildOutfit } from '../../src/player/outfit3d.js';
import { OUTFITS } from '../../src/game/outfits.js';
import { buildFurniture } from '../../src/game/furniture.js';
import { buildYard } from '../../src/rooms/yardModels.js';
import { buildLantern } from '../../src/rooms/lanternYard.js';
import { buildTentShell } from '../../src/game/tentShapes.js';
import { styleOf, tentTexture } from '../../src/game/tentStyles.js';
import { createFishingRod } from '../../src/player/props.js';
import { buildLampBug, bugYaw } from '../../src/rooms/lampBugModels.js';
import { GATHER_ITEMS } from '../../src/game/gathering.js';
import { buildAquaCreature } from '../../src/rooms/aquaModels.js';
import { buildMush, MUSH_MODELS } from '../../src/rooms/mushModels.js';
import { createFishMesh } from '../../src/fishing/fishModel.js';
import { buildPlant, PLANT_IDS } from '../../src/rooms/plantModels.js';
import { buildTrinket, TRINKET_IDS } from '../../src/rooms/trinketModels.js';
import { buildTrashModel } from '../../src/rooms/trashLayer.js';
import { buildParrot } from '../../src/player/parrotModels.js';
import { PRODUCE_IDS, buildProduce, produceView } from './produce.js';
import { DISH_VIEW, buildDish } from './dishes.js';
import { picKeys } from './keys.js';

const S = 176;
const R = new THREE.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true, alpha: true });
R.setSize(S * 2, S * 2, false);
R.outputColorSpace = THREE.SRGBColorSpace;
const out = document.createElement('canvas');
out.width = out.height = S;
const cx = out.getContext('2d');
cx.imageSmoothingQuality = 'high';

function shoot(obj, { yaw = 0.45, up = 0.22, zoom = 1, focus = null }) {
  const sc = new THREE.Scene();
  sc.background = new THREE.Color(obj.userData.picBg ?? 0xf3e6d2); // picBg：🪩 星空投影燈用夜空底，光點才看得清楚
  sc.add(new THREE.HemisphereLight(0xffffff, 0xd8c0a0, 1.7), obj);
  const L = new THREE.DirectionalLight(0xffffff, 1.9);
  L.position.set(2, 4, 4);
  sc.add(L);
  obj.updateMatrixWorld(true);
  const box = new THREE.Box3();
  (focus ?? obj).traverseVisible((o) => o.isMesh && o.geometry && (o.geometry.computeBoundingBox(), box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))));
  const c = box.getCenter(new THREE.Vector3());
  const r = box.getBoundingSphere(new THREE.Sphere()).radius / (obj.userData.picZoom ?? zoom);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.01, 60);
  const d = r / Math.sin((12 * Math.PI) / 180);
  cam.position.set(c.x + Math.sin(yaw) * d, c.y + d * up, c.z + Math.cos(yaw) * d);
  cam.lookAt(c);
  R.render(sc, cam);
  cx.clearRect(0, 0, S, S);
  cx.drawImage(R.domElement, 0, 0, S, S);
  return out.toDataURL('image/webp', 0.82);
}
/** 🍲 料理：透明底（底色在 style.css 的 .dish-pic），剛好放滿、置中 */
function shootDish(id) {
  const m = buildDish(id);
  const [yaw, up] = DISH_VIEW[id] ?? [0.3, 0.62];
  const sc = new THREE.Scene();
  const L = new THREE.DirectionalLight(0xffffff, 1.9);
  L.position.set(2, 4, 4);
  sc.add(new THREE.HemisphereLight(0xffffff, 0xd8c0a0, 1.7), L, m);
  const b = new THREE.Box3().setFromObject(m);
  const c = b.getCenter(new THREE.Vector3());
  const d = b.getBoundingSphere(new THREE.Sphere()).radius / Math.sin((12 * Math.PI) / 180);
  const cam = new THREE.PerspectiveCamera(24, 1, 0.01, 60);
  cam.position.set(c.x + Math.sin(yaw) * d, c.y + d * up, c.z + Math.cos(yaw) * d);
  cam.lookAt(c);
  cam.updateMatrixWorld();
  const p = m.geometry.attributes.position;
  const v = new THREE.Vector3();
  const q = new THREE.Box2();
  for (let i = 0; i < p.count; i++) q.expandByPoint(v.fromBufferAttribute(p, i).project(cam));
  const f = 1.86 / Math.max(q.max.x - q.min.x, q.max.y - q.min.y);
  cam.projectionMatrix.premultiply(new THREE.Matrix4().set(f, 0, 0, (-f * (q.min.x + q.max.x)) / 2, 0, f, 0, (-f * (q.min.y + q.max.y)) / 2, 0, 0, 1, 0, 0, 0, 0, 1));
  R.setClearColor(0, 0);
  R.render(sc, cam);
  cx.clearRect(0, 0, S, S);
  cx.drawImage(R.domElement, 0, 0, S, S);
  return out.toDataURL('image/webp', 0.85);
}
const FOIL = { yaw: 0.2, up: 0.04, zoom: 1.1 }; // 🎈
const VIEW = {
  head: { up: 0.24, zoom: 1.12, yaw: 0.4 }, back: { yaw: Math.PI + 0.5, zoom: 1.12 }, hand: { yaw: 0.6, zoom: 1.12 },
};
/** 穿在小動物身上拍（衣服、頭髮、臉、圍巾、鞋子）：看哪一塊 [中心高, 半徑, 角度] */
const ON = { hair: [0.9, 0.5, 0.45], face: [0.79, 0.33, 0.12], neck: [0.55, 0.33, 0.25], coat: [0.4, 0.43, 0.35], apron: [0.38, 0.42, 0.25], feet: [0.13, 0.26, 0.5], clip: [0.95, 0.34, -0.62], head: [1.0, 0.52, 0.4], bag: [0.36, 0.44, 0.75], suit: [0.7, 0.52, 0.4], merm: [0.42, 0.52, 0.42] };
const HEAD_ON = ['mhead', 'earmuff', 'antlers', 'ny2027']; // 髮箍類單獨看不出來，戴在頭上拍
function onFox(o, key, at = o.slot) {
  const f = new ProceduralFox({ fur: 2, species: 1 });
  f.setOutfit({ [o.slot]: key });
  for (let i = 0; i < 20; i++) f.update(0.05, 0, 0);
  const g = new THREE.Group();
  g.add(f.root);
  const [y, r, yaw0] = ON[at];
  const yaw = yaw0;
  if (o.st === 'raincoat') g.rotation.y = Math.PI + 0.75; // 🐸 青蛙臉在背後的連帽上：轉過身拍背面
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, 8, 6));
  m.position.y = y;
  if (o.kind === 'clip') {
    // 📎 12/24 作者「右邊髮夾展示要改方向」：夾在右前側的，鏡頭轉到髮夾那一邊、靠近一點拍
    g.updateMatrixWorld(true);
    const b = new THREE.Box3().setFromObject(f.outfit.clip);
    const c = b.getCenter(new THREE.Vector3());
    m.position.set(c.x * 0.75, c.y * 0.85 + 0.95 * 0.15 - 0.02, c.z * 0.75);
    m.scale.setScalar(Math.min(0.33, Math.max(0.27, b.getSize(new THREE.Vector3()).length() * 0.42)) / r);
    m.updateMatrixWorld(true);
    return shoot(g, { yaw: o.clip === 'curler' ? 0.3 : 0.72, up: 0.2, zoom: 1, focus: m });
  }
  m.updateMatrixWorld(true);
  return shoot(g, { yaw, up: 0.16, zoom: 1, focus: m });
}
window.list = picKeys();
const tent = (id) => {
  const sh = picKeys.shape(id);
  const st = styleOf(sh.style ?? 'classic');
  const tex = tentTexture(st);
  const M = (o) => new THREE.MeshStandardMaterial({ roughness: 1, ...o });
  return buildTentShell(id, {
    canvas: M({ color: tex ? 0xffffff : st.canvas, map: tex, side: THREE.DoubleSide }), accent: M({ color: st.accent, flatShading: true }), accentDouble: M({ color: st.accent, side: THREE.DoubleSide }),
    wood: M({ color: 0x7a5236, flatShading: true }), trim: M({ color: 0xf3ead8, side: THREE.DoubleSide }), gills: M({ color: 0xead9bd }), gold: M({ color: 0xf2c14e, roughness: 0.5, metalness: 0.3 }), window: new THREE.MeshBasicMaterial({ color: 0xffd98a }),
  }, { outside: true });
};
window.take = (path) => {
  const [dir, key] = path.split('/');
  const g = new THREE.Group();
  if (dir === 'o') {
    const o = OUTFITS.find((x) => x.id === key.split('~')[0]);
    if (o.st === 'parrotCape') return onFox(o, key, 'suit'); // 🦜 連帽也要拍到
    if (o.kind === 'bugsuit') return onFox(o, key, 'suit'); // 🐛 整隻都是衣服
    if (o.st === 'mermaid' || o.st === 'seaPrince') return onFox(o, key, 'merm'); // 🧜‍♀️ 魚尾也要拍到
    if (o.kind === 'pbag') return onFox(o, key, 'bag'); // 👜 側背包：背在身上、從包包那一側拍
    if (o.kind === 'pshoe') {
      // 👟 有靴筒的鞋子：單獨拍一雙（穿在身上會被肚子擋住）
      for (const s of [-1, 1]) {
        const b = buildOutfit(key);
        b.position.x = s * 0.14;
        b.rotation.y = s * 0.1;
        g.add(b);
      }
      return shoot(g, { yaw: 0.45, up: 0.42, zoom: 1.12 });
    }
    if (o.grow) return g.add(buildOutfit(`${o.id}~4`)), shoot(g, VIEW.head); // 🪴 盆栽帽：拍開花的樣子
    if (o.slot === 'head' ? HEAD_ON.includes(o.kind) : ON[o.slot]) return onFox(o, key);
    g.add(buildOutfit(key));
    g.traverse((x) => x.userData.strap && (x.visible = false)); // 背帶單獨看很怪，不拍
    if (o.kind === 'shell' || o.kind === 'pinepack') return (g.rotation.y = Math.PI), shoot(g, { yaw: o.kind === 'shell' ? 1.05 : 0.5, zoom: 1.12 }); // 轉過來對著光，顏色才亮
    return shoot(g, (o.kind === 'foil' ? FOIL : VIEW[o.slot]) ?? {});
  }
  if (dir === 'd') return shootDish(key);
  if (dir === 'f') return g.add(buildFurniture(key, key === 'bug_house' ? { bugs: [{ id: 'blue_morpho' }, { id: 'rhino' }, { id: 'ladybug' }, { id: 'snail' }] } : {})), g.children[0].userData.show?.(), g.children[0].userData.tick?.(0.05, 0.5), Object.assign(g.userData, { picBg: g.children[0].userData.picBg, picZoom: g.children[0].userData.picZoom }), shoot(g, { yaw: 0.6, up: 0.4, zoom: 1.12 });
  if (dir === 'y') return g.add(key.startsWith('lan_') ? buildLantern(key) : buildYard(key)), shoot(g, { yaw: 0.55, up: 0.3, zoom: 1.12 });
  if (dir === 'b' && PRODUCE_IDS.includes(key)) return g.add(buildProduce(key)), shoot(g, produceView(key)); // 🥕🥚 蔬菜、蛋、加工食材
  if (dir === 'b' && MUSH_MODELS.includes(key)) return g.add(buildMush(key).obj), shoot(g, { yaw: 0.12, up: key === 'earthstar' ? 0.62 : 0.3, zoom: 1.15 });
  if (dir === 'b' && key.startsWith('prt_')) {
    const b = buildParrot(key.slice(4));
    b.pose({ tilt: 0.12 });
    return g.add(b.obj), shoot(g, { yaw: 0.35, up: 0.14, zoom: 1.2 }); // 🦜
  }
  if (dir === 'b' && key.startsWith('fish')) return g.add(createFishMesh(parseInt(key.slice(4), 10), key.endsWith('~s'))), shoot(g, key.startsWith('fish66') ? { yaw: 0.75, up: 0.95, zoom: 1.14 } : { yaw: 0.42, up: 0.16, zoom: 1.14 }); // 🐟（🌌 魟魚扁扁的 → 從上面拍）
  if (dir === 'b' && PLANT_IDS.includes(key)) {
    const q = buildPlant(key);
    return g.add(q.base, q.ripe), shoot(g, { yaw: 0.12, up: 0.3, zoom: 1.28 }); // 🌼🍓
  }
  if (dir === 'b' && TRINKET_IDS.includes(key)) return g.add(buildTrinket(key).obj), shoot(g, { yaw: 0.12, up: 0.3, zoom: 1.2 }); // 🪨🐚✨
  if (dir === 'b' && key.startsWith('tr_')) return g.add(buildTrashModel(key.slice(3))), shoot(g, { yaw: 0.12, up: 0.5, zoom: 1.18 }); // ♻️
  const sea = dir === 'b' && GATHER_ITEMS.find((x) => x.id === key && x.aq);
  if (sea) {
    const yaw = { shrimp: 0.62, pondshrimp: 0.62, clam: 0.35, tideshell: 0.35, tidebig: 0.7, oyster: 0.35, crab: 0.2, tiderock: 0.6 }[sea.type] ?? 0.3;
    return g.add(buildAquaCreature(sea)), shoot(g, { yaw, up: { jelly: 0.12, octo: 0.32, squid: 0.1, crab: 0.5 }[sea.type] ?? 0.42, zoom: 1.12 });
  }
  if (dir === 'b') return g.add(buildLampBug(key.split('~')[0], key.endsWith('~s') ? 1 : 0).obj), key.startsWith('snail') && (g.children[0].rotation.x = -Math.PI / 2), shoot(g, { yaw: bugYaw(key.split('~')[0]), up: 0.08, zoom: 1.08 });
  if (dir === 't') return g.add(tent(key)), shoot(g, { yaw: 0.45, up: 0.22, zoom: 1.12 });
  if (dir === 'r') {
    const r = createFishingRod(key === 'wood' ? '' : key);
    r.group.scale.set(3.2, 3.2, 1);
    r.group.rotation.set(-0.55, Math.atan2(1.55, -1.15), 0);
    g.add(r.group);
    return shoot(g, { yaw: 0.64, up: 0.4, zoom: 1.1 });
  }
};
document.title = 'ok';
