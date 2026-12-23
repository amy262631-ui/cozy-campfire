import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { GlowLight } from '../scene/GlowLight.js';
import { mergeStatic } from '../scene/mergeStatic.js';
import { makeSign, SIGNS, NEAR_FADE } from './shared.js';
import { CT_STAGE, ctStageOn } from '../game/contest.js';

/**
 * 👗 穿搭比賽的小舞台（作者 12/23 看過模擬圖：粉紅＋奶油布幕、木台、暖黃小燈；台上的角色照原本比例，不放大）
 *   ⚡ 整座舞台合成一塊、小燈泡一塊；2/22 才蓋；前 3 名展示的時候才放角色（不會動、每隻合併過），展示完就丟掉
 */
const SX = 1.4;
const SY = 1.35;
const SZ = 1.2;
const FLOOR = 0.2 * SY;

function buildStage() {
  const k = kit();
  const wood = 0x9a6a42;
  for (let i = 0; i < 9; i++) k.box(0.32, 0.2, 2, i % 2 ? 0xd3a570 : 0xc79661, -1.28 + i * 0.32, 0.1, 0);
  k.box(1.1, 0.1, 0.35, 0xb98652, 0, 0.05, 1.15);
  for (const x of [-1.4, 1.4]) k.cyl(0.055, 0.065, 2.35, wood, x, 1.17, -0.8, { seg: 10 });
  k.box(3.0, 0.1, 0.1, wood, 0, 2.38, -0.8);
  for (let i = 0; i < 23; i++) k.cyl(0.075, 0.085, 2.05, i % 2 ? 0xf3c5c8 : 0xf8d6d5, -1.27 + i * 0.1155, 1.25, -0.76 + (i % 2) * 0.02, { seg: 8 });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.cyl(0.06, 0.1, 1.9, 0xfbf0de, s * (1.32 - i * 0.09), 1.2, -0.6, { seg: 8 });
  for (let i = 0; i < 7; i++) k.add(new THREE.SphereGeometry(0.24, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2), i % 2 ? 0xfbf0de : 0xe99aa5, -1.29 + i * 0.43, 2.36, -0.64, { s: [1, 0.8, 0.35], r: [Math.PI, 0, 0] });
  for (const x of [-1.16, 1.16]) {
    k.cyl(0.15, 0.12, 0.24, 0xb77a4e, x, 0.32, 0.6, { seg: 12 });
    for (let i = 0; i < 12; i++) {
      const a = i * 2.4;
      const r = (i % 3) + 1;
      k.ball(0.065, [0xf7a9bd, 0xfff0c2, 0xf28b82, 0x7fae6d][i % 4], x + (Math.cos(a) * 0.13 * r) / 3, 0.49 + (i % 3) * 0.07, 0.6 + Math.sin(a) * 0.11, { seg: 8, seg2: 6 });
    }
  }
  const body = k.done(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, side: THREE.DoubleSide }));
  body.castShadow = body.receiveShadow = true;
  const b = kit();
  for (let i = 0; i <= 12; i++) b.ball(0.04, 0xffffff, -1.4 + i * 0.233, 2.26 - 0.34 * Math.sin((i / 12) * Math.PI), -0.42, { seg: 7, seg2: 5 });
  for (let i = 0; i < 10; i++) b.ball(0.04, 0xffffff, -1.3 + i * 0.29, 0.12, 1.02, { seg: 7, seg2: 5 });
  const bulbs = new THREE.Mesh(b.geo(), new THREE.MeshBasicMaterial({ color: 0xffd27a }));
  const g = new THREE.Group();
  g.add(body, bulbs);
  g.scale.set(SX, SY, SZ);
  return { g, body, bulbs };
}

/** occluders：舞台會擋鏡頭的時候讓鏡頭往前靠 */
export function createContestStage(group, world, occluders) {
  const root = new THREE.Group();
  root.position.set(CT_STAGE.x, 0, CT_STAGE.z);
  root.rotation.y = CT_STAGE.a + Math.PI; // 正面朝營火
  group.add(root);
  let S = null;
  const cs = Math.cos(root.rotation.y);
  const sn = Math.sin(root.rotation.y);
  const cols = [-1.35, -0.45, 0.45, 1.35].map((x) => ({ x: CT_STAGE.x + cs * x, z: CT_STAGE.z - sn * x, r: 1.0 }));
  const check = () => {
    if (S || !ctStageOn()) return;
    S = buildStage();
    root.add(S.g);
    const glow = new GlowLight(0xffc27a, 2.2, 7);
    glow.position.set(0, 1.9, 0.5);
    root.add(glow);
    world.colliders.push(...cols);
    occluders.push(S.body);
  };
  check();
  setInterval(check, 60 * 1000); // 開著過半夜也會蓋好

  let sign = null;
  let signText = '';
  const dropSign = (s) => {
    if (!s) return;
    s.parent?.remove(s);
    SIGNS.delete(s);
    NEAR_FADE.delete(s);
    s.material.map?.dispose();
    s.material.dispose();
  };
  let show = []; // 台上展示的 { root, sign }
  let showKey = '';
  const clearShow = () => {
    for (const s of show) {
      root.remove(s.root);
      s.root.traverse((o) => o.isMesh && !o.userData.shared && o.geometry.dispose());
      dropSign(s.sign);
    }
    show = [];
  };
  return {
    get on() {
      return !!S;
    },
    pos: CT_STAGE.front,
    near: (p) => !!S && Math.hypot(p.x - CT_STAGE.front.x, p.z - CT_STAGE.front.z) < 1.7,
    /** 舞台上面那塊牌子 */
    setSign(text) {
      check();
      if (!S || text === signText) return;
      signText = text;
      dropSign(sign);
      sign = text ? makeSign(text) : null;
      if (sign) sign.position.set(0, 3.62, -0.6), root.add(sign);
    },
    /** 前 3 名站上台：list = [{ make: () => 角色, label }]（第 1 名在中間） */
    setShow(key, list) {
      check();
      if (!S || key === showKey) return;
      showKey = key;
      clearShow();
      list.forEach(({ make, label }, i) => {
        const fox = make();
        // 角色身上平常藏起來的道具（毯子、釣竿、石頭…）先拿掉，不然合併後會跑出來
        const hide = [];
        fox.root.traverse((o) => !o.visible && hide.push(o));
        for (const o of hide) o.traverse((m) => m.isMesh && !m.userData.shared && m.name !== 'pass' && m.geometry.dispose()), o.parent?.remove(o);
        fox.root.updateMatrixWorld(true);
        mergeStatic(fox.root);
        const x = [0, -1.12, 1.12][i];
        fox.root.position.set(x, FLOOR, i ? 0.1 : 0.45);
        fox.root.rotation.y = [0, 0.18, -0.18][i];
        root.add(fox.root);
        const s = makeSign(label, { height: 0.2 });
        s.position.set(x, FLOOR + 1.62, i ? 0.1 : 0.45);
        root.add(s);
        show.push({ root: fox.root, sign: s, x, i });
      });
    },
    update(time) {
      if (!S) return;
      S.bulbs.material.color.setHex(0xffd27a).multiplyScalar(0.86 + Math.sin(time * 2.1) * 0.14);
      for (const s of show) s.root.rotation.y = [0, 0.18, -0.18][s.i] + Math.sin(time * 0.7 + s.i * 1.7) * 0.22; // 慢慢左右轉，看得到整套
    },
  };
}
