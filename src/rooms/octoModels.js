import * as THREE from 'three';

/**
 * 🐙 章魚模型（12/12；湖中間章魚壺、章魚家具用）
 *   buildOcto(item, s) → Group（頭頂到觸手尖大約 s 高；原點在觸手根部、頭朝 +y）
 *     userData.wiggle(time, amp)：八隻觸手一節一節擺動（amp 0～1；拉的時候大力扭）
 *     userData.blush(v)：白章魚緊張變紅（0～1）
 *     userData.flap(time)：小飛象章魚拍耳朵
 *   每節觸手共用同一個幾何，材質每隻一份（拿掉時 disposeOcto）
 *   buildOctoPot() → 陶土章魚壺（口朝 +y）
 */
const lam = (c, o = {}) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.55, flatShading: false, ...o });
const SEG = 7;

export function buildOcto(item, s = 0.5) {
  const g = new THREE.Group();
  const id = item?.id;
  const col = item?.color ?? 0xc8604a;
  const m = lam(col, id === 'oc_bluedot' ? { roughness: 0.4 } : {});
  const inner = lam(new THREE.Color(col).lerp(new THREE.Color(0xfff0e0), 0.45).getHex());
  // 頭（圓圓長長的）
  const head = new THREE.Mesh(new THREE.SphereGeometry(0.27 * s, 16, 12), m);
  head.scale.set(1, 1.2, 1);
  head.position.y = 0.5 * s;
  g.add(head);
  // 眼睛（兩顆大大的）
  const eyeW = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.3 });
  const eyeB = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.2 });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.075 * s, 10, 8), eyeW);
    e.position.set(sx * 0.13 * s, 0.4 * s, 0.22 * s);
    g.add(e);
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.042 * s, 8, 6), eyeB);
    p.position.set(sx * 0.13 * s, 0.4 * s, 0.28 * s);
    g.add(p);
  }
  // 嘴（小小的管子）
  const mouth = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * s, 0.04 * s, 0.07 * s, 8), inner);
  mouth.rotation.x = Math.PI / 2;
  mouth.position.set(0, 0.3 * s, 0.25 * s);
  g.add(mouth);
  // 藍點章魚：身上一圈一圈發光的藍點
  if (id === 'oc_bluedot') {
    const ring = new THREE.MeshStandardMaterial({ color: 0x3a8aff, emissive: 0x2a6aff, emissiveIntensity: 0.9 });
    for (let k = 0; k < 14; k++) {
      const a = k * 2.4;
      const y = 0.4 + (k % 5) * 0.07;
      const r = Math.sqrt(Math.max(0.01, 1 - ((y - 0.5) / 0.33) ** 2)) * 0.27;
      const d = new THREE.Mesh(new THREE.TorusGeometry(0.03 * s, 0.009 * s, 4, 10), ring);
      d.position.set(Math.sin(a) * r * s, y * s, Math.cos(a) * r * s);
      d.lookAt(0, y * s, 0);
      g.add(d);
    }
  }
  // 小飛象章魚：頭上兩片耳朵
  const ears = [];
  if (id === 'oc_dumbo') {
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13 * s, 10, 8), m);
      ear.scale.set(1, 0.7, 0.25);
      ear.position.set(sx * 0.26 * s, 0.68 * s, 0);
      ear.rotation.z = sx * 0.5;
      g.add(ear);
      ears.push(ear);
    }
  }
  // 作者 12/12「章魚腳怪怪的，不夠像」：原本 4 節粗短、往內縮，看起來像刺 →
  //   八隻腳從頭底下的「裙邊」往外攤開，7 節越來越細、關節用小圓球接（彎起來是順的），尖端往上捲，底面一排淺色吸盤
  const skirt = new THREE.Mesh(new THREE.SphereGeometry(0.2 * s, 16, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), m);
  skirt.scale.y = 0.45;
  skirt.position.y = 0.3 * s;
  g.add(skirt);
  const legs = [];
  const LEN = 0.085 * s; // 一節多長
  const rad = (j) => (0.05 - j * 0.0062) * s; // 越往尖端越細
  const segGeos = [];
  const ballGeos = [];
  for (let j = 0; j < SEG; j++) {
    segGeos.push(new THREE.CylinderGeometry(rad(j + 1), rad(j), LEN, 8).translate(0, -LEN / 2, 0));
    ballGeos.push(new THREE.SphereGeometry(rad(j), 8, 6));
  }
  const tipGeo = new THREE.SphereGeometry(rad(SEG), 6, 4);
  const suckGeo = new THREE.SphereGeometry(0.016 * s, 6, 4);
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
    const root = new THREE.Group();
    root.position.set(Math.sin(a) * 0.13 * s, 0.26 * s, Math.cos(a) * 0.13 * s);
    root.rotation.y = a;
    g.add(root);
    let parent = root;
    const joints = [];
    for (let j = 0; j < SEG; j++) {
      const jt = new THREE.Group();
      if (j) jt.position.y = -LEN;
      jt.add(new THREE.Mesh(ballGeos[j], m));
      jt.add(new THREE.Mesh(segGeos[j], m));
      if (j >= 1 && j <= SEG - 2) {
        // 吸盤：腳的底面（往外攤開時朝下的那一面＝這一節的 -z）
        const sk = new THREE.Mesh(suckGeo, inner);
        sk.position.set(0, -LEN / 2, -rad(j) * 0.85);
        sk.scale.set(1, 1, 0.5);
        jt.add(sk);
      }
      parent.add(jt);
      joints.push(jt);
      parent = jt;
    }
    const tip = new THREE.Mesh(tipGeo, m);
    tip.position.y = -LEN;
    parent.add(tip);
    legs.push(joints);
  }
  const ROOT_X = -1.05; // 第一節往外下方攤開（負的＝往外）
  const CURL = -0.32; // 後面每一節再往上捲一點
  const pose = (time, amp) => {
    for (let k = 0; k < 8; k++) {
      const L = legs[k];
      const ph = time * (2.2 + amp * 3) + k * 0.85;
      L[0].rotation.x = ROOT_X + Math.sin(time * 1.8 + k) * 0.18 * amp;
      for (let j = 1; j < SEG; j++) {
        L[j].rotation.x = CURL + Math.sin(ph - j * 0.7) * (0.12 + amp * 0.32);
        L[j].rotation.z = Math.sin(ph * 0.7 - j * 0.5) * 0.08 * amp;
      }
    }
  };
  pose(0, 0.2);
  const base = new THREE.Color(col);
  const red = new THREE.Color(0xd84a3a);
  g.userData.legs = legs;
  g.userData.mats = [m, inner, eyeW, eyeB];
  g.userData.wiggle = (time, amp = 0.3) => {
    pose(time, amp);
    head.scale.y = 1.2 + Math.sin(time * 1.6) * 0.04;
  };
  g.userData.blush = (v) => {
    if (id !== 'oc_white') return;
    m.color.copy(base).lerp(red, Math.max(0, Math.min(1, v)));
  };
  g.userData.flap = (time) => {
    for (let k = 0; k < ears.length; k++) ears[k].rotation.z = (k ? 1 : -1) * (0.5 + Math.sin(time * 6) * 0.35);
  };
  if (id === 'oc_giant') g.scale.setScalar(1.5);
  return g;
}

/** 拿掉章魚：材質、觸手幾何（頭、眼睛的幾何跟著 traverse 一起） */
export function disposeOcto(o) {
  o.traverse((x) => x.isMesh && x.geometry?.dispose());
  for (const m of o.userData.mats ?? []) m.dispose();
  o.traverse((x) => x.isMesh && x.material?.dispose?.());
}

/** 陶土章魚壺（高約 0.42；口朝 +y） */
export function buildOctoPot(mat) {
  const pts = [];
  for (const [r, y] of [[0.02, 0], [0.16, 0.02], [0.2, 0.12], [0.19, 0.24], [0.13, 0.34], [0.09, 0.38], [0.11, 0.42]]) pts.push(new THREE.Vector2(r, y));
  const pot = new THREE.Mesh(new THREE.LatheGeometry(pts, 14), mat ?? lam(0x9a5a3a, { roughness: 0.9, side: THREE.DoubleSide }));
  return pot;
}

/**
 * 🦑 小管、透抽、魷魚（身體朝 +y，鰭在上面、腳在下面；長約 s）
 *   userData.wiggle(time, amp)：腳擺動、鰭拍動
 *   螢火魷身上的藍點會發光；大王魷魚大兩倍
 */
export function buildSquid(item, s = 0.5) {
  const g = new THREE.Group();
  const id = item?.id;
  const col = item?.color ?? 0xeac8b0;
  const clear = id === 'sq_neritic' || id === 'sq_small';
  const m = lam(col, clear ? { transparent: true, opacity: 0.82, roughness: 0.3 } : { roughness: 0.45 });
  const mantle = new THREE.Mesh(new THREE.CylinderGeometry(0.02 * s, 0.11 * s, 0.6 * s, 12), m);
  mantle.position.y = 0.42 * s;
  g.add(mantle);
  const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 12, 8), m);
  cap.scale.y = 0.6;
  cap.position.y = 0.12 * s;
  g.add(cap);
  // 鰭：軟絲是兩邊長長的裙擺，其他是頂端一對三角
  const finGeo = id === 'sq_bigfin' ? new THREE.SphereGeometry(0.1 * s, 10, 6) : new THREE.ConeGeometry(0.09 * s, 0.16 * s, 3);
  const fins = [];
  for (const sx of [-1, 1]) {
    const f = new THREE.Mesh(finGeo, m);
    if (id === 'sq_bigfin') f.scale.set(0.7, 3, 0.18), f.position.set(sx * 0.1 * s, 0.4 * s, 0);
    else f.scale.set(1, 1, 0.25), f.position.set(sx * 0.07 * s, 0.66 * s, 0), (f.rotation.z = -sx * 1.2);
    g.add(f);
    fins.push(f);
  }
  const eyeB = new THREE.MeshStandardMaterial({ color: 0x1a1210, roughness: 0.2 });
  for (const sx of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.035 * s, 8, 6), eyeB);
    e.position.set(sx * 0.085 * s, 0.1 * s, 0.04 * s);
    g.add(e);
  }
  // 腳：8 短＋2 長
  const arms = [];
  const armGeo = new THREE.CylinderGeometry(0.024 * s, 0.008 * s, 0.24 * s, 5).translate(0, -0.12 * s, 0);
  const longGeo = new THREE.CylinderGeometry(0.016 * s, 0.008 * s, 0.42 * s, 5).translate(0, -0.21 * s, 0);
  for (let k = 0; k < 10; k++) {
    const a = (k / 10) * Math.PI * 2;
    const arm = new THREE.Mesh(k % 5 === 0 ? longGeo : armGeo, m);
    arm.position.set(Math.sin(a) * 0.05 * s, 0.07 * s, Math.cos(a) * 0.05 * s);
    arm.rotation.set(Math.cos(a) * 0.25, 0, -Math.sin(a) * 0.25);
    g.add(arm);
    arms.push(arm);
  }
  const mats = [m, eyeB];
  if (id === 'sq_firefly') {
    const glow = new THREE.MeshBasicMaterial({ color: 0x8ad8ff });
    mats.push(glow);
    for (let k = 0; k < 16; k++) {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.012 * s, 5, 4), glow);
      const a = k * 2.3;
      const y = 0.15 + (k / 16) * 0.5;
      const r = (0.11 - (y - 0.12) * 0.17) * s;
      d.position.set(Math.sin(a) * r, y * s, Math.cos(a) * r);
      g.add(d);
    }
  }
  g.userData.mats = mats;
  g.userData.wiggle = (time, amp = 0.3) => {
    for (let k = 0; k < arms.length; k++) arms[k].rotation.x = Math.sin(time * (3 + amp * 4) + k) * (0.15 + amp * 0.35);
    for (let k = 0; k < fins.length; k++) fins[k].rotation.y = Math.sin(time * 5) * 0.3 * (k ? 1 : -1);
  };
  g.userData.blush = () => {};
  g.userData.flap = () => {};
  if (id === 'sq_giant') g.scale.setScalar(2);
  return g;
}

/** 章魚或小管（看 type） */
export const buildCephalopod = (item, s) => (item?.type === 'squid' || item?.id?.startsWith('sq_') ? buildSquid(item, s) : buildOcto(item, s));
