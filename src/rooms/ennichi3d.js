import * as THREE from 'three';
import { lowpoly } from './shared.js';
import { GlowLight } from '../scene/GlowLight.js';
import { makeRadialTexture } from '../scene/textures.js';
import { t } from '../i18n/i18n.js';
import { ennichiNow, nextEnnichi, ENNICHI_FROM, ENNICHI_PATH, ENNICHI_STALLS, ENNICHI_BOARD, ENNICHI_LANTERNS, ENNICHI_PHOTO, isLongEnn } from '../game/ennichi.js';

/**
 * 🏮 營地緣日的場地（第 1 批：新小路、紅燈籠、燈串、兩間攤位、看板）
 *   作者 12/19「攤販處要有燈火明亮熱鬧感」→ 燈籠、燈泡、布簾、招牌自己會亮＋地上暖光暈；
 *   全部用假的光（GlowLight），不加真的點光源（手機才不卡）
 *   新小路一直都在（廣場平常也開著）；燈籠、攤位只在緣日晚上出現；看板 1/14 起出現（寫下一場日期）
 */
const WARM = 0xffd27a;
const LANTERN_TOP = 2.35;

function textCanvas(w, h, draw) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  draw(c.getContext('2d'), w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return { c, tex };
}

/** 從營火繞過湖北邊的新小路：一顆一顆扁扁的踏腳石 */
function buildPath() {
  const pts = [];
  for (let k = 0; k < ENNICHI_PATH.length - 1; k++) {
    const a = ENNICHI_PATH[k];
    const b = ENNICHI_PATH[k + 1];
    const n = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.8);
    for (let i = 0; i < n; i++) pts.push({ x: a.x + ((b.x - a.x) * i) / n, z: a.z + ((b.z - a.z) * i) / n });
  }
  const mesh = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.3, 0.34, 0.1, 7), lowpoly(0x6e6658), pts.length);
  const o = new THREE.Object3D();
  pts.forEach((p, i) => {
    const s = 0.8 + ((i * 37) % 7) * 0.05;
    o.position.set(p.x + Math.sin(i * 2.3) * 0.18, 0.04, p.z + Math.cos(i * 1.7) * 0.18);
    o.rotation.set(0, i * 1.3, 0);
    o.scale.set(s, 1, s);
    o.updateMatrix();
    mesh.setMatrixAt(i, o.matrix);
  });
  mesh.receiveShadow = true;
  return mesh;
}

/** 紅燈籠：木柱＋小橫桿＋紅紙燈籠（上下黑框、寫「緣」） */
function buildLanterns(group) {
  const n = ENNICHI_LANTERNS.length;
  const post = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.05, 0.065, LANTERN_TOP + 0.25, 6).translate(0, (LANTERN_TOP + 0.25) / 2, 0), lowpoly(0x5a3c24), n);
  const arm = new THREE.InstancedMesh(new THREE.BoxGeometry(0.06, 0.06, 0.5).translate(0, LANTERN_TOP + 0.2, 0.22), lowpoly(0x5a3c24), n);
  const { tex } = textCanvas(128, 128, (g, w, h) => {
    g.fillStyle = '#e8342c';
    g.fillRect(0, 0, w, h);
    g.fillStyle = '#2a0a08';
    g.font = 'bold 74px serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText('緣', w / 2, h / 2 + 4);
  });
  tex.wrapS = THREE.RepeatWrapping;
  tex.repeat.x = 2; // 球的貼圖繞一圈：前後各一個「緣」（不然字會被切一半）
  const paper = new THREE.InstancedMesh(
    new THREE.SphereGeometry(0.2, 10, 8).scale(1, 1.3, 1).translate(0, LANTERN_TOP - 0.18, 0.42),
    new THREE.MeshBasicMaterial({ map: tex, color: 0xffb0a0 }), // 自己會亮（不吃燈光）
    n,
  );
  const cap = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.05, 10), lowpoly(0x1e1e1e), n * 2);
  const o = new THREE.Object3D();
  const glows = [];
  ENNICHI_LANTERNS.forEach((p, i) => {
    const face = Math.atan2(-p.x, -p.z); // 燈籠掛在朝營火那一邊
    o.position.set(p.x, 0, p.z);
    o.rotation.set(0, face, 0);
    o.scale.set(1, 1, 1);
    o.updateMatrix();
    post.setMatrixAt(i, o.matrix);
    arm.setMatrixAt(i, o.matrix);
    paper.setMatrixAt(i, o.matrix);
    const hx = p.x + Math.sin(face) * 0.42;
    const hz = p.z + Math.cos(face) * 0.42;
    for (const [k, dy] of [[0, 0.1], [1, -0.47]]) {
      o.position.set(hx, LANTERN_TOP + dy - 0.06, hz);
      o.rotation.set(0, 0, 0);
      o.updateMatrix();
      cap.setMatrixAt(i * 2 + k, o.matrix);
    }
    const gl = new GlowLight(0xff6a4a, 2.2, 3.2);
    gl.position.set(hx, LANTERN_TOP - 0.18, hz);
    group.add(gl);
    glows.push(gl);
    p.top = { x: hx, y: LANTERN_TOP + 0.05, z: hz };
  });
  for (const m of [post, arm, cap]) m.castShadow = true;
  group.add(post, arm, paper, cap);
  return glows;
}

/** 燈串：兩排燈籠之間來回拉（像夜市頭上那種），每條垂一點點 */
function buildStrings(group) {
  const rows = [0, 1].map((r) => ENNICHI_LANTERNS.filter((p) => p.row === r).sort((a, b) => a.i - b.i));
  const pairs = [];
  const m = Math.max(rows[0].length, rows[1].length);
  for (let i = 0; i < m - 1; i++) {
    const a = rows[i % 2][Math.min(i, rows[i % 2].length - 1)];
    const b = rows[(i + 1) % 2][Math.min(i + 1, rows[(i + 1) % 2].length - 1)];
    if (a && b && a !== b) pairs.push([a.top, b.top]);
  }
  const PER = 11;
  const bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.055, 6, 5), new THREE.MeshBasicMaterial({ color: WARM }), pairs.length * PER);
  const linePts = [];
  const o = new THREE.Object3D();
  let k = 0;
  const colors = [0xffd27a, 0xff9a6a, 0xfff0b0, 0xffb84a];
  const col = new THREE.Color();
  const glows = [];
  for (const [a, b] of pairs) {
    const at = (u) => new THREE.Vector3(a.x + (b.x - a.x) * u, a.y + (b.y - a.y) * u - Math.sin(Math.PI * u) * 0.45, a.z + (b.z - a.z) * u);
    for (let s = 0; s < 16; s++) linePts.push(at(s / 16), at((s + 1) / 16));
    for (let j = 0; j < PER; j++) {
      o.position.copy(at((j + 0.5) / PER));
      o.updateMatrix();
      bulbs.setMatrixAt(k, o.matrix);
      bulbs.setColorAt(k, col.setHex(colors[(k * 7) % colors.length]));
      k++;
    }
    const gl = new GlowLight(WARM, 1.6, 4);
    gl.position.copy(at(0.5));
    group.add(gl);
    glows.push(gl);
  }
  const line = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(linePts), new THREE.LineBasicMaterial({ color: 0x2a2018 }));
  group.add(line, bulbs);
  return { bulbs, glows };
}

/** 攤位（屋台）：木櫃台、四根柱子、斜屋頂、前面一排條紋布簾、亮亮的招牌、屋簷一排燈泡 */
function buildStall(def, groundTex) {
  const g = new THREE.Group();
  const gold = def.id === 'goldfish';
  const main = gold ? 0xd85a30 : 0x2f7fd0;
  const wood = lowpoly(0x8a5a36);
  const dark = lowpoly(0x6a4428);
  const counter = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.9, 0.7), wood);
  counter.position.set(0, 0.45, 0.35);
  g.add(counter);
  for (const x of [-1.25, 1.25]) {
    for (const z of [-0.6, 0.62]) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.45, 6), dark);
      p.position.set(x, 1.22, z);
      g.add(p);
    }
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(3.0, 0.1, 1.8), lowpoly(0x5e3e24));
  roof.position.set(0, 2.5, 0.02);
  roof.rotation.x = 0.16; // 前面低一點
  g.add(roof);
  // 布簾（暖簾）：紅白／藍白條紋，自己微微發亮
  const stripeA = new THREE.MeshStandardMaterial({ color: main, emissive: main, emissiveIntensity: 0.45, flatShading: true });
  const stripeB = new THREE.MeshStandardMaterial({ color: 0xf6f1e6, emissive: 0xf6f1e6, emissiveIntensity: 0.35, flatShading: true });
  for (let i = 0; i < 8; i++) {
    const s = new THREE.Mesh(new THREE.BoxGeometry(0.34, 0.42, 0.03), i % 2 ? stripeB : stripeA);
    s.position.set(-1.22 + i * 0.35, 2.17, 0.88);
    g.add(s);
  }
  // 招牌：屋頂上面，木框＋亮亮的字
  const { tex } = textCanvas(256, 96, (c, w, h) => {
    c.fillStyle = '#f6ecd2';
    c.fillRect(0, 0, w, h);
    c.strokeStyle = '#6a4428';
    c.lineWidth = 8;
    c.strokeRect(4, 4, w - 8, h - 8);
    c.fillStyle = gold ? '#c0392b' : '#1f5fa8';
    c.font = 'bold 54px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(gold ? t('🐠 撈金魚') : t('🎯 射的'), w / 2, h / 2 + 3);
  });
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(1.4, 0.52), new THREE.MeshBasicMaterial({ map: tex }));
  sign.position.set(0, 2.92, 0.62);
  g.add(sign);
  // 屋簷一排燈泡＋光暈
  const bulbMat = new THREE.MeshBasicMaterial({ color: WARM });
  for (let i = 0; i < 7; i++) {
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.07, 8, 6), bulbMat);
    b.position.set(-1.2 + i * 0.4, 1.9, 0.92);
    g.add(b);
  }
  for (const x of [-0.9, 0, 0.9]) {
    const gl = new GlowLight(WARM, 3.2, 4.5);
    gl.position.set(x, 1.85, 1.0);
    g.add(gl);
  }
  // 地上一圈暖光
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(6.5, 6.5).rotateX(-Math.PI / 2),
    new THREE.MeshBasicMaterial({ map: groundTex, color: 0xffa850, transparent: true, opacity: 0.55, depthWrite: false, blending: THREE.AdditiveBlending }),
  );
  glow.position.set(0, 0.06, 1.3);
  glow.renderOrder = 1;
  g.add(glow);

  const fish = [];
  if (gold) {
    // 櫃台上一個淺淺的水槽，金魚在裡面游
    const tub = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.14, 0.58), new THREE.MeshStandardMaterial({ color: 0x2f6fa8, emissive: 0x1a4a78, emissiveIntensity: 0.5, roughness: 0.3 }));
    tub.position.set(0, 0.97, 0.35);
    g.add(tub);
    const fishMat = [new THREE.MeshBasicMaterial({ color: 0xff6a2a }), new THREE.MeshBasicMaterial({ color: 0xffffff }), new THREE.MeshBasicMaterial({ color: 0x2a2a2a })];
    for (let i = 0; i < 7; i++) {
      const f = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 5).scale(1.7, 0.6, 1), fishMat[i % 5 === 3 ? 2 : i % 4 === 1 ? 1 : 0]);
      f.position.set(0, 1.05, 0.35);
      g.add(f);
      fish.push({ m: f, ph: i * 0.9, sp: 0.5 + (i % 3) * 0.18, rx: 0.9 - (i % 2) * 0.25, rz: 0.17 });
    }
  } else {
    // 後面三層架子擺獎品，櫃台上兩支軟木塞槍
    for (let r = 0; r < 3; r++) {
      const shelf = new THREE.Mesh(new THREE.BoxGeometry(2.3, 0.05, 0.3), wood);
      shelf.position.set(0, 1.0 + r * 0.42, -0.42);
      g.add(shelf);
      for (let i = 0; i < 6; i++) {
        const c = [0xff8ab0, 0xffd34a, 0x7fd0ff, 0xa0e070, 0xffffff, 0xd09aff][(i + r * 2) % 6];
        const pr = new THREE.Mesh(i % 2 ? new THREE.BoxGeometry(0.16, 0.2, 0.14) : new THREE.SphereGeometry(0.1, 7, 6), new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 0.25, flatShading: true }));
        pr.position.set(-0.95 + i * 0.38, 1.13 + r * 0.42, -0.42);
        g.add(pr);
      }
    }
    for (const x of [-0.5, 0.5]) {
      const gun = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.55), lowpoly(0x3a2a1a));
      gun.position.set(x, 0.95, 0.45);
      gun.rotation.y = x * 0.3;
      g.add(gun);
    }
  }
  g.traverse((o) => {
    if (o.isMesh && o.material.blending !== THREE.AdditiveBlending) o.castShadow = true;
  });
  g.position.set(def.x, 0, def.z);
  g.rotation.y = def.a + Math.PI; // 正面朝營火
  return { group: g, fish };
}

/** 緣日看板：寫下一場日期、今晚時間 */
function buildBoard() {
  const g = new THREE.Group();
  const wood = lowpoly(0x6d4a2e);
  for (const x of [-0.6, 0.6]) {
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 6), wood);
    p.position.set(x, 0.85, 0);
    g.add(p);
  }
  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.08, 0.34), lowpoly(0x5e3e24));
  roof.position.set(0, 1.86, 0);
  g.add(roof);
  const cv = textCanvas(384, 256, () => {});
  const board = new THREE.Mesh(new THREE.PlaneGeometry(1.3, 0.86), new THREE.MeshBasicMaterial({ map: cv.tex }));
  board.position.set(0, 1.3, 0.04);
  g.add(board);
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.92, 0.04), wood);
  back.position.set(0, 1.3, 0);
  g.add(back);
  const lamp = new GlowLight(WARM, 2.4, 3.5);
  lamp.position.set(0, 1.75, 0.3);
  g.add(lamp);
  let last = '';
  const draw = (st) => {
    const nx = nextEnnichi();
    const key = `${st.on}|${st.night}|${nx?.[0]}`;
    if (key === last) return;
    last = key;
    const c = cv.c.getContext('2d');
    c.fillStyle = '#f6ecd2';
    c.fillRect(0, 0, 384, 256);
    c.fillStyle = '#b8322a';
    c.fillRect(0, 0, 384, 64);
    c.fillStyle = '#fff6e0';
    c.font = 'bold 38px sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    c.fillText(isLongEnn(nx) ? t('🧧 新春緣日') : t('🏮 營地緣日'), 192, 34);
    c.fillStyle = '#4a2e18';
    c.font = 'bold 30px sans-serif';
    const md = (d) => d && `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
    if (st.on) {
      c.fillText(isLongEnn(nx) ? t('今晚是第 {n} 晚', { n: st.night + 1 }) : st.night === 1 ? t('今晚是第二晚') : t('今晚是第一晚'), 192, 108);
      c.fillText(t('晚上 6 點～12 點'), 192, 156);
      c.font = '24px sans-serif';
      c.fillText(t('撈金魚・射的　一起來逛！'), 192, 208);
    } else if (nx) {
      c.fillText(t('下一場'), 192, 108);
      c.fillText(isLongEnn(nx) ? `${md(nx[0])}～${md(nx.at(-1))}` : t('{a}（五）～{b}（六）', { a: md(nx[0]), b: md(nx[1]) }), 192, 156);
      c.font = '24px sans-serif';
      c.fillText(t('晚上 6 點～12 點'), 192, 208);
    }
    cv.tex.needsUpdate = true;
  };
  g.position.set(ENNICHI_BOARD.x, 0, ENNICHI_BOARD.z);
  g.rotation.y = Math.atan2(-ENNICHI_BOARD.x, -ENNICHI_BOARD.z); // 正面朝營火（從小路走過來看得到）
  return { group: g, draw };
}

/** 📸 探頭拍照看板（作者 12/19 10:39 確認）：木板上畫狐狸和金魚、挖兩個洞（貼圖透明），人站後面臉從洞裡露出來 */
function buildPhotoBoard() {
  const g = new THREE.Group();
  const Wd = 2.2;
  const Hd = 1.55;
  const { tex } = textCanvas(440, 310, (c, w, h) => {
    const s = w / Wd;
    const hy = h - (ENNICHI_PHOTO.holeY - 0.12) * s; // 板子底邊離地 0.12
    c.fillStyle = '#f6ecd2';
    c.fillRect(0, 0, w, h);
    c.fillStyle = '#2f6fa8'; // 下面一片水
    c.fillRect(0, h * 0.78, w, h * 0.22);
    c.strokeStyle = '#cfeaf8';
    c.lineWidth = 3;
    for (let x = 10; x < w; x += 40) {
      c.beginPath();
      c.arc(x, h * 0.83, 12, Math.PI, 0);
      c.stroke();
    }
    const L = w / 2 + ENNICHI_PHOTO.holes[0] * s;
    const R = w / 2 + ENNICHI_PHOTO.holes[1] * s;
    const r = 0.26 * s;
    // 左：狐狸（耳朵在洞上面、法被身體在下面）
    c.fillStyle = '#f2a24a';
    for (const sx of [-1, 1]) {
      c.beginPath();
      c.moveTo(L + sx * r * 0.9, hy - r * 0.5);
      c.lineTo(L + sx * r * 1.1, hy - r * 1.9);
      c.lineTo(L + sx * r * 0.2, hy - r * 1.0);
      c.fill();
    }
    c.beginPath();
    c.arc(L, hy, r * 1.25, 0, Math.PI * 2);
    c.fill();
    c.fillStyle = '#26355a';
    c.fillRect(L - r * 1.2, hy + r * 1.05, r * 2.4, h * 0.78 - hy - r * 1.05);
    c.strokeStyle = '#c0392b';
    c.lineWidth = 8;
    c.beginPath();
    c.moveTo(L - r * 0.6, hy + r * 1.05);
    c.lineTo(L, hy + r * 1.9);
    c.lineTo(L + r * 0.6, hy + r * 1.05);
    c.stroke();
    // 右：大金魚（臉在金魚身上）
    c.fillStyle = '#ff6a2a';
    c.beginPath();
    c.ellipse(R, hy, r * 1.9, r * 1.35, 0, 0, Math.PI * 2);
    c.fill();
    c.beginPath();
    c.moveTo(R + r * 1.6, hy);
    c.lineTo(R + r * 2.6, hy - r * 1.1);
    c.lineTo(R + r * 2.6, hy + r * 1.1);
    c.fill();
    c.fillStyle = '#fff3ea';
    c.beginPath();
    c.ellipse(R - r * 0.2, hy + r * 1.0, r * 0.9, r * 0.35, 0, 0, Math.PI * 2);
    c.fill();
    // 上面的字
    c.fillStyle = '#b8322a';
    c.font = 'bold 30px sans-serif';
    c.textAlign = 'center';
    c.fillText(t('🏮 緣日紀念'), w / 2, 36);
    // 挖兩個洞（透明）
    c.globalCompositeOperation = 'destination-out';
    for (const x of [L, R]) {
      c.beginPath();
      c.arc(x, hy, r, 0, Math.PI * 2);
      c.fill();
    }
    c.globalCompositeOperation = 'source-over';
  });
  const board = new THREE.Mesh(new THREE.PlaneGeometry(Wd, Hd), new THREE.MeshStandardMaterial({ map: tex, transparent: true, alphaTest: 0.5, side: THREE.DoubleSide, roughness: 0.9 }));
  board.position.y = 0.12 + Hd / 2;
  g.add(board);
  const wood = lowpoly(0x6d4a2e);
  for (const x of [-Wd / 2 - 0.04, Wd / 2 + 0.04]) {
    const p = new THREE.Mesh(new THREE.BoxGeometry(0.08, Hd + 0.2, 0.08), wood);
    p.position.set(x, (Hd + 0.2) / 2, -0.04);
    g.add(p);
  }
  const top = new THREE.Mesh(new THREE.BoxGeometry(Wd + 0.2, 0.08, 0.1), wood);
  top.position.set(0, Hd + 0.2, -0.04);
  g.add(top);
  const lamp = new GlowLight(WARM, 2.2, 3.2);
  lamp.position.set(0, Hd + 0.3, 0.3);
  g.add(lamp);
  g.position.set(ENNICHI_PHOTO.x, 0, ENNICHI_PHOTO.z);
  g.rotation.y = Math.atan2(-ENNICHI_PHOTO.x, -ENNICHI_PHOTO.z); // 正面朝營火
  return g;
}
/** 洞後面站的位置（世界座標）和要面向哪邊 */
export function photoSpot(i) {
  const ry = Math.atan2(-ENNICHI_PHOTO.x, -ENNICHI_PHOTO.z);
  const lx = ENNICHI_PHOTO.holes[i];
  const lz = -0.32; // 板子後面
  return { x: ENNICHI_PHOTO.x + Math.cos(ry) * lx + Math.sin(ry) * lz, z: ENNICHI_PHOTO.z - Math.sin(ry) * lx + Math.cos(ry) * lz, ry };
}

/**
 * @param {THREE.Group} parent 森林房間
 * @param {{x:number,z:number,r:number}[]} colliders 森林的碰撞清單（攤位、看板、燈籠柱只在出現時擋人）
 */
export function createEnnichi(parent, colliders) {
  const root = new THREE.Group();
  root.name = 'ennichi';
  parent.add(root);
  root.add(buildPath()); // 新小路一直都在

  const fest = new THREE.Group(); // 緣日晚上才出現
  root.add(fest);
  const lanternGlows = buildLanterns(fest);
  const strings = buildStrings(fest);
  const groundTex = makeRadialTexture([
    [0, 'rgba(255,255,255,0.85)'],
    [0.45, 'rgba(255,255,255,0.3)'],
    [1, 'rgba(255,255,255,0)'],
  ]);
  const stalls = ENNICHI_STALLS.map((s) => ({ def: s, ...buildStall(s, groundTex) }));
  for (const s of stalls) fest.add(s.group);
  const board = buildBoard();
  root.add(board.group);
  fest.add(buildPhotoBoard()); // 📸 探頭拍照看板（緣日晚上才有）

  // 碰撞：沒出現的時候移到很遠（不擋人）
  const cols = [
    ...stalls.map((s) => ({ on: 'fest', x0: s.def.x, z0: s.def.z, c: { x: 9999, z: 9999, r: 1.35 } })),
    ...ENNICHI_LANTERNS.map((p) => ({ on: 'fest', x0: p.x, z0: p.z, c: { x: 9999, z: 9999, r: 0.12 } })),
    { on: 'board', x0: ENNICHI_BOARD.x, z0: ENNICHI_BOARD.z, c: { x: 9999, z: 9999, r: 0.55 } },
    ...[-1.15, 1.15].map((lx) => { const ry = Math.atan2(-ENNICHI_PHOTO.x, -ENNICHI_PHOTO.z); return { on: 'fest', x0: ENNICHI_PHOTO.x + Math.cos(ry) * lx, z0: ENNICHI_PHOTO.z - Math.sin(ry) * lx, c: { x: 9999, z: 9999, r: 0.15 } }; }), // 看板兩根柱子
  ];
  for (const k of cols) colliders.push(k.c);

  let state = { on: false };
  let showBoard = false;
  let checkIn = 0;
  const apply = () => {
    state = ennichiNow();
    showBoard = state.test || state.day >= ENNICHI_FROM;
    fest.visible = state.on;
    board.group.visible = showBoard;
    if (showBoard) board.draw(state);
    for (const k of cols) {
      const on = k.on === 'fest' ? state.on : showBoard;
      k.c.x = on ? k.x0 : 9999;
      k.c.z = on ? k.z0 : 9999;
    }
  };
  apply();

  /** 站在哪個攤位／看板前面（按 E 用）：'goldfish'｜'shoot'｜'board'｜null */
  const nearWhat = (pos) => {
    if (!pos) return null;
    if (state.on) for (const s of stalls) if (Math.hypot(pos.x - s.def.front.x, pos.z - s.def.front.z) < 1.9) return s.def.id;
    if (state.on && [0, 1].some((i) => { const p = photoSpot(i); return Math.hypot(pos.x - p.x, pos.z - p.z) < 1.3; })) return 'photo'; // 📸 走到拍照看板後面
    if (showBoard && Math.hypot(pos.x - ENNICHI_BOARD.x, pos.z - ENNICHI_BOARD.z) < 1.8) return 'board';
    return null;
  };
  return {
    group: root,
    stalls,
    nearWhat,
    get on() {
      return state.on;
    },
    update(dt, tm) {
      checkIn -= dt;
      if (checkIn <= 0) {
        checkIn = 2; // 12/28：20 → 2 秒看一次，6 點一到攤位馬上擺出來（沒變就不重畫看板）
        const n = ennichiNow();
        if (n.on !== state.on || n.day !== state.day) apply();
      }
      if (!fest.visible) return;
      for (const s of stalls) {
        for (const f of s.fish) {
          const u = tm * f.sp + f.ph;
          f.m.position.set(Math.sin(u) * f.rx, 1.05, 0.35 + Math.sin(u * 1.7) * f.rz);
          f.m.rotation.y = Math.atan2(Math.cos(u) * f.rx, Math.cos(u * 1.7) * 1.7 * f.rz) - Math.PI / 2;
        }
      }
      // 燈籠、燈串的光輕輕閃（像燭火）
      lanternGlows.forEach((gl, i) => (gl.intensity = 2.0 + Math.sin(tm * 3.1 + i * 1.7) * 0.25 + Math.sin(tm * 7.3 + i) * 0.12));
      strings.glows.forEach((gl, i) => (gl.intensity = 1.5 + Math.sin(tm * 2.2 + i * 2.1) * 0.2));
    },
  };
}
