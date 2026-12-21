import * as THREE from 'three';

/**
 * 🐙 12/21 船上拔河、夜釣的小特效（作者：「臉上黑黑可以，但可愛感，淋黑黑的往下流的感覺」）
 *   💧 拔河用力（pose 'tugPull'）：頭的右上方冒一顆藍色小汗滴
 *   🖤 被章魚噴墨：c.inkFace(秒) → 臉的外圍幾塊不規則的墨漬，慢慢往下流，最後淡掉（見下面）
 *   模型第一次用到才做（大家共用材質），不用時整組藏起來
 */
let mats = null;
const getMats = () =>
  (mats ??= {
    sweat: new THREE.MeshStandardMaterial({ color: 0x9fd8ff, roughness: 0.15, transparent: true, opacity: 0.9 }),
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

/**
 * 🖤 墨漬（作者 12/21：「不要反光、不要橢圓，不規則像污漬；滴下來要自然流體感、不要遮到臉部表情；戴假髮、帽子也要考慮」）
 *   做法：在臉那一塊球面上再蓋一層一樣形狀的透明貼圖（跟著臉的弧度；帽子、瀏海本來就蓋在外面）
 *   墨漬只畫在臉的外圍（額頭兩角、臉頰外側、額頭上緣），眼睛、嘴巴那一圈留空，往下流的墨碰到就停；0.1 秒重畫一次
 *   貼圖座標跟臉的貼圖一樣（512 → 這裡 256）：眼睛約 (75,123)(183,123)、嘴巴 (128,178)
 */
const INK_S = 256;
const SAFE = [[75, 123, 30], [183, 123, 30], [128, 180, 36]]; // 眼睛、嘴巴：墨不要畫進這幾個圓
const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
function inkPlan(seed) {
  const r = rng(seed);
  const all = [
    [22 + r() * 22, 34 + r() * 30], // 左上額角
    [212 + r() * 22, 38 + r() * 30], // 右上額角
    [14 + r() * 16, 140 + r() * 30], // 左臉頰外側
    [226 + r() * 16, 146 + r() * 30], // 右臉頰外側
    [104 + r() * 48, 22 + r() * 18], // 額頭上緣（瀏海會蓋住一點也沒關係）
  ];
  for (let i = all.length - 1; i > 0; i--) {
    const k = Math.floor(r() * (i + 1));
    [all[i], all[k]] = [all[k], all[i]];
  }
  const spots = all.slice(0, 3 + Math.floor(r() * 2)).map(([x, y]) => ({
    x,
    y,
    rad: 14 + r() * 12,
    pts: Array.from({ length: 13 }, () => 0.55 + r() * 0.6),
    dots: Array.from({ length: 3 }, () => [r() * 6.28, 1.35 + r() * 0.6, 1.5 + r() * 2.5]),
  }));
  const drips = [];
  for (const s of spots)
    for (let k = 0, n = 1 + Math.floor(r() * 2); k < n; k++)
      drips.push({ x: s.x + (r() - 0.5) * s.rad, y: s.y + s.rad * 0.45, w: 3 + r() * 2.6, len: 16 + r() * 36, d: r() * 1.1, wob: r() * 6.28 });
  return { spots, drips };
}
const blocked = (x, y) => SAFE.some(([sx, sy, sr]) => Math.hypot(x - sx, y - sy) < sr);
const dripX = (d, yy) => d.x + Math.sin(d.wob + yy * 0.09) * 1.6;
function drawInk(g, plan, age) {
  g.clearRect(0, 0, INK_S, INK_S);
  g.fillStyle = 'rgba(26, 22, 32, 0.92)';
  const grow = Math.min(1, age / 0.25); // 噴上去的那一下「啪」地變大
  for (const s of plan.spots) {
    // 不規則的一灘：一圈點、半徑忽大忽小，用曲線連起來；旁邊再噴幾滴小點
    const R = s.rad * (0.6 + 0.4 * grow);
    const P = s.pts.map((m, i) => {
      const a = (i / s.pts.length) * Math.PI * 2;
      return [s.x + Math.cos(a) * R * m, s.y + Math.sin(a) * R * m * 0.9];
    });
    g.beginPath();
    for (let i = 0; i <= P.length; i++) {
      const p = P[i % P.length];
      const q = P[(i + 1) % P.length];
      const mx = (p[0] + q[0]) / 2;
      const my = (p[1] + q[1]) / 2;
      if (i === 0) g.moveTo(mx, my);
      else g.quadraticCurveTo(p[0], p[1], mx, my);
    }
    g.fill();
    for (const [a, k, rr] of s.dots) {
      g.beginPath();
      g.arc(s.x + Math.cos(a) * R * k, s.y + Math.sin(a) * R * k, rr, 0, Math.PI * 2);
      g.fill();
    }
  }
  // 往下流：一開始快、後來慢；越往下越細、微微彎；尾巴一顆圓圓的墨滴；碰到眼睛嘴巴那一圈就停
  for (const d of plan.drips) {
    const u = Math.max(0, Math.min(1, (age - d.d) / 2.8));
    let L = d.len * (1 - (1 - u) ** 3);
    for (let yy = 0; yy < L; yy += 2)
      if (blocked(dripX(d, yy), d.y + yy)) {
        L = yy;
        break;
      }
    if (L < 2) continue;
    const N = 12;
    const half = (i) => (d.w * (1 - 0.5 * (i / N))) / 2;
    g.beginPath();
    for (let i = 0; i <= N; i++) g.lineTo(dripX(d, (L * i) / N) - half(i), d.y + (L * i) / N);
    for (let i = N; i >= 0; i--) g.lineTo(dripX(d, (L * i) / N) + half(i), d.y + (L * i) / N);
    g.closePath();
    g.fill();
    g.beginPath();
    g.arc(dripX(d, L), d.y + L, d.w * 0.6, 0, Math.PI * 2);
    g.fill();
  }
}

function buildInk(c) {
  const cv = document.createElement('canvas');
  cv.width = cv.height = INK_S;
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, transparent: true, depthWrite: false, roughness: 1, metalness: 0, polygonOffset: true, polygonOffsetFactor: -3 });
  const mesh = new THREE.Mesh(c.faceMesh.geometry, mat);
  mesh.scale.copy(c.faceMesh.scale).multiplyScalar(1.004);
  mesh.position.copy(c.faceMesh.position);
  mesh.renderOrder = 2;
  mesh.visible = false;
  c.faceMesh.parent.add(mesh);
  return { mesh, mat, tex, g: cv.getContext('2d'), plan: null, acc: 0, dur: 5 };
}

export function octoFxUpdate(c, dt, t) {
  const pulling = c.pose === 'tugPull';
  if (pulling && !c._sweat) c._sweat = buildSweat(c.head);
  if (c._sweat) {
    c._sweat.visible = pulling;
    if (pulling) c._sweat.position.y = 0.3 - ((t * 0.9) % 1) * 0.12; // 一直往下滑
  }
  if (!(c._inkT > 0)) {
    if (c._ink?.mesh.visible) c._ink.mesh.visible = false;
    return;
  }
  c._inkT -= dt;
  const k = c._ink;
  const age = k.dur - c._inkT;
  k.mesh.visible = true;
  k.mat.opacity = Math.min(1, c._inkT / 1.2); // 最後 1.2 秒淡掉
  if ((k.acc += dt) >= 0.1) {
    k.acc = 0;
    drawInk(k.g, k.plan, age);
    k.tex.needsUpdate = true;
  }
}

/** 噴墨：臉上墨漬流幾秒（每次形狀都不一樣） */
export function inkFace(c, sec = 5) {
  if (!c.faceMesh) return;
  c._ink ??= buildInk(c);
  c._ink.plan = inkPlan(1 + Math.floor(Math.random() * 1e6));
  c._ink.dur = sec;
  c._ink.acc = 1;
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
