import * as THREE from 'three';

/**
 * 🐙 12/21 船上拔河、夜釣的小特效（作者：「臉上黑黑可以，但可愛感，淋黑黑的往下流的感覺」）
 *   💧 拔河用力（pose 'tugPull'）：頭的右上方冒一顆藍色小汗滴
 *   🖤 被章魚噴墨：c.inkFace(秒) → 額頭一團亮亮的黑墨，3 條圓圓的墨滴慢慢往下流，最後淡掉
 *   模型第一次用到才做（大家共用材質），不用時整組藏起來
 */
let mats = null;
const getMats = () =>
  (mats ??= {
    sweat: new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.15, transparent: true, opacity: 0.9 }),
    ink: new THREE.MeshStandardMaterial({ color: 0x15131c, roughness: 0.18, metalness: 0.1, transparent: true }),
    shine: new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 }),
  });

function buildSweat(head) {
  const m = getMats();
  const g = new THREE.Group();
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), m.sweat);
  drop.scale.set(0.8, 1, 0.8);
  const tip = new THREE.Mesh(new THREE.ConeGeometry(0.035, 0.06, 8), m.sweat);
  tip.position.y = 0.055;
  g.add(drop, tip);
  g.position.set(0.3, 0.3, 0.12);
  g.visible = false;
  head.add(g);
  return g;
}

/** 額頭一團墨＋3 條往下流的墨（每條＝細長的身體＋底下一顆圓圓的墨滴） */
function buildInk(head) {
  const m = { ...getMats(), ink: getMats().ink.clone() }; // 每個人自己的墨（淡掉的時間不一樣）
  const g = new THREE.Group();
  const blob = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), m.ink);
  blob.scale.set(1.35, 0.6, 0.5);
  blob.position.set(0, 0.22, 0.31);
  const shine = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 6), m.shine);
  shine.position.set(-0.06, 0.245, 0.36);
  shine.scale.setScalar(0.7);
  g.add(blob, shine);
  const drips = [];
  for (const [x, len, d] of [[-0.09, 0.09, 0], [0.015, 0.15, 0.3], [0.1, 0.07, 0.6]]) {
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 1, 8), m.ink);
    const ball = new THREE.Mesh(new THREE.SphereGeometry(0.026, 10, 8), m.ink);
    body.position.set(x, 0.2, 0.355);
    ball.position.set(x, 0.2, 0.36);
    g.add(body, ball);
    drips.push({ body, ball, x, len, d });
  }
  g.visible = false;
  head.add(g);
  return { g, drips, blob, mat: m.ink };
}

export function octoFxUpdate(c, dt, t) {
  const pulling = c.pose === 'tugPull';
  if (pulling && !c._sweat) c._sweat = buildSweat(c.head);
  if (c._sweat) {
    c._sweat.visible = pulling;
    if (pulling) c._sweat.position.y = 0.3 - ((t * 0.9) % 1) * 0.12; // 一直往下滑
  }
  if (!(c._inkT > 0)) {
    if (c._ink?.g.visible) c._ink.g.visible = false;
    return;
  }
  c._inkT -= dt;
  const k = c._ink;
  const age = k.dur - c._inkT;
  const fade = Math.min(1, c._inkT / 1.2); // 最後 1.2 秒淡掉
  k.g.visible = true;
  k.mat.opacity = fade;
  k.blob.scale.set(1.35, 0.6 + Math.sin(age * 3) * 0.02, 0.5);
  for (const p of k.drips) {
    const u = Math.max(0, Math.min(1, (age - p.d) / 2.2)); // 慢慢流下來
    const L = 0.02 + p.len * (1 - (1 - u) * (1 - u));
    const y = 0.19 - L;
    p.body.scale.y = L;
    p.body.position.y = 0.19 - L / 2;
    p.ball.position.y = y;
    p.ball.position.z = 0.36 - L * 0.12; // 順著臉的弧度
    p.body.position.z = 0.36 - L * 0.06;
    p.ball.scale.setScalar(0.85 + u * 0.3 + Math.sin(t * 6 + p.d * 9) * 0.04); // 墨滴在底下晃晃的
  }
}

/** 噴墨：臉上墨汁流幾秒 */
export function inkFace(c, sec = 5) {
  c._ink ??= buildInk(c.head);
  c._ink.dur = sec;
  c._inkT = sec;
}

/**
 * 🐙🦑 12/21 拉上來舉在頭上的小章魚／小管（作者 4：「釣上來跟舉魚一樣舉在頭上」）
 *   kind：'octo'｜'squid'；color：那一種的顏色（src/game/octopus.js）
 */
export function buildHeldAqua(kind, color) {
  const g = new THREE.Group();
  const body = new THREE.MeshStandardMaterial({ color, roughness: 0.55 });
  const eyeW = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const eyeB = new THREE.MeshBasicMaterial({ color: 0x1a1a22 });
  const eye = (x, y, z) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), eyeW);
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.02, 8, 6), eyeB);
    w.position.set(x, y, z);
    b.position.set(x, y, z + 0.022);
    g.add(w, b);
  };
  if (kind === 'squid') {
    // 小管：長長的身體尖頭朝上、兩片小鰭、下面一束腳
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.09, 0.42, 10), body);
    m.position.y = 0.16;
    const fin = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), body);
    fin.scale.set(1.6, 0.45, 0.3);
    fin.position.y = 0.33;
    g.add(m, fin);
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.008, 0.2, 5), body);
      leg.position.set(Math.cos(a) * 0.04, -0.12, Math.sin(a) * 0.04);
      leg.rotation.set(Math.sin(a) * 0.25, 0, -Math.cos(a) * 0.25);
      g.add(leg);
    }
    eye(-0.05, -0.01, 0.07);
    eye(0.05, -0.01, 0.07);
  } else {
    // 章魚：圓圓的頭、8 隻捲起來的腳
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 10), body);
    head.scale.set(1, 1.15, 1);
    head.position.y = 0.1;
    g.add(head);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2;
      const leg = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.022, 6, 10, Math.PI * 1.3), body);
      leg.position.set(Math.cos(a) * 0.12, -0.06, Math.sin(a) * 0.12);
      leg.rotation.set(0, -a, Math.PI * 0.6);
      g.add(leg);
    }
    eye(-0.06, 0.08, 0.14);
    eye(0.06, 0.08, 0.14);
  }
  g.traverse((o) => o.isMesh && (o.castShadow = true));
  return g;
}
