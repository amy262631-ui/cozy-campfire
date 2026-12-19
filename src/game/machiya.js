import * as THREE from 'three';

/**
 * 🏯 二層町屋（營地緣日商品，作者 12/19 10:24 確認示意圖；800 🌰，1/14 開賣）
 *   外面：深色木格子窗（一樓前面）、門口藍色暖簾＋一盞紅燈籠、一樓和二樓之間一圈瓦片小屋簷、二樓白牆＋直條木窗、最上面兩片瓦屋頂
 *   屋裡：跟雙層小木屋一樣的格局（樓梯、二樓閣樓，tentShapes 的 buildCabin），窗戶換成紙拉門的白
 *   W、D＝半寬、半深（跟船屋一樣）
 */
const M = {};
const mat = (k, color, extra = {}) => (M[k] ??= new THREE.MeshStandardMaterial({ color, roughness: 0.85, ...extra }));
let lanternTex = null;
let norenTex = null;
function lanternMap() {
  if (lanternTex) return lanternTex;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#e8342c';
  g.fillRect(0, 0, 128, 128);
  g.fillStyle = '#2a0a08';
  g.font = 'bold 70px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('祭', 64, 68);
  lanternTex = new THREE.CanvasTexture(c);
  lanternTex.colorSpace = THREE.SRGBColorSpace;
  lanternTex.wrapS = THREE.RepeatWrapping;
  lanternTex.repeat.x = 2;
  return lanternTex;
}
function norenMap() {
  if (norenTex) return norenTex;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#2f5f9a';
  g.fillRect(0, 0, 256, 128);
  g.fillStyle = '#f3efe6';
  g.beginPath();
  g.arc(128, 62, 30, 0, Math.PI * 2);
  g.fill();
  g.fillStyle = '#2f5f9a';
  g.font = 'bold 40px serif';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('緣', 128, 64);
  norenTex = new THREE.CanvasTexture(c);
  norenTex.colorSpace = THREE.SRGBColorSpace;
  return norenTex;
}

export function buildMachiya(sh, mats, add, outside, buildCabin) {
  const shoji = mat('shoji', 0xf6efe0, { emissive: 0xffd9a0, emissiveIntensity: 0.25, side: THREE.DoubleSide });
  if (!outside) {
    // 屋裡：白色土牆（mats 照帳篷風格）＋紙拉門窗
    buildCabin(sh, { ...mats, window: shoji, windowIn: shoji }, add, false);
    return;
  }
  const { W, D } = sh;
  const wood = mat('wood', 0x3e2a1e);
  const plaster = mat('plaster', 0xefe6d6, { side: THREE.DoubleSide });
  const tile = mat('tile', 0x3a3e48, { roughness: 0.6, side: THREE.DoubleSide });
  const box = (w, h, d, m, x, y, z) => add(new THREE.BoxGeometry(w, h, d), m, x, y, z);
  const T = 0.12;
  const F1 = 2.4; // 一樓高
  const F2 = 2.0; // 二樓高
  const Y2 = F1 + 0.25; // 二樓牆底（中間有小屋簷）
  const TOP = Y2 + F2;
  const DOOR = 0.75;
  const DOOR_H = 2.0;
  // 一樓：深色木牆（前面留門）
  box(T, F1, D * 2, wood, W, F1 / 2, 0);
  box(T, F1, D * 2, wood, -W, F1 / 2, 0);
  box(W * 2, F1, T, wood, 0, F1 / 2, -D);
  box(W - DOOR, F1, T, wood, -(W + DOOR) / 2, F1 / 2, D);
  box(W - DOOR, F1, T, wood, (W + DOOR) / 2, F1 / 2, D);
  box(DOOR * 2, F1 - DOOR_H, T, wood, 0, DOOR_H + (F1 - DOOR_H) / 2, D);
  // 一樓前面的木格子窗（門左右兩邊）：淺色紙＋一根一根直的細木條
  for (const sx of [-1, 1]) {
    const cx = sx * (DOOR + (W - DOOR) / 2);
    const w = W - DOOR - 0.5;
    box(w, 1.3, 0.04, shoji, cx, 1.25, D + 0.07);
    for (let i = 0; i <= 12; i++) box(0.05, 1.36, 0.06, wood, cx - w / 2 + (w * i) / 12, 1.25, D + 0.1);
    box(w + 0.1, 0.07, 0.08, wood, cx, 1.93, D + 0.1);
    box(w + 0.1, 0.07, 0.08, wood, cx, 0.57, D + 0.1);
  }
  // 門口暖簾（三片布，中間有「緣」）
  const nm = new THREE.MeshStandardMaterial({ map: norenMap(), side: THREE.DoubleSide, roughness: 0.9 });
  for (let i = 0; i < 3; i++) {
    const p = add(new THREE.PlaneGeometry(0.47, 0.8), nm, -0.49 + i * 0.49, DOOR_H - 0.4, D + 0.12);
    const uv = p.geometry.attributes.uv;
    for (let k = 0; k < uv.count; k++) uv.setX(k, (i + uv.getX(k)) / 3);
  }
  box(DOOR * 2 + 0.2, 0.05, 0.05, wood, 0, DOOR_H + 0.02, D + 0.12);
  // 門口紅燈籠（自己會亮）
  const lamp = add(new THREE.SphereGeometry(0.22, 12, 10), new THREE.MeshBasicMaterial({ map: lanternMap(), color: 0xffb0a0 }), DOOR + 0.45, 1.75, D + 0.45);
  lamp.scale.y = 1.3;
  for (const y of [1.75 + 0.3, 1.75 - 0.3]) box(0.28, 0.05, 0.28, mat('black', 0x1e1e1e), DOOR + 0.45, y, D + 0.45);
  box(0.05, 0.05, 0.4, wood, DOOR + 0.45, 2.15, D + 0.25);
  // 一樓和二樓之間的小瓦屋簷（四邊一圈、往外斜）
  const eave = (len, x, z, ry) => {
    const e = add(new THREE.BoxGeometry(len, 0.08, 0.7), tile, x, F1 + 0.12, z);
    e.rotation.y = ry;
    e.rotateX(0.3);
    return e;
  };
  eave(W * 2 + 0.8, 0, D + 0.3, 0);
  eave(W * 2 + 0.8, 0, -D - 0.3, Math.PI);
  eave(D * 2 + 0.8, W + 0.3, 0, -Math.PI / 2);
  eave(D * 2 + 0.8, -W - 0.3, 0, Math.PI / 2);
  // 二樓：白土牆＋深色木框
  box(T, F2, D * 2, plaster, W, Y2 + F2 / 2, 0);
  box(T, F2, D * 2, plaster, -W, Y2 + F2 / 2, 0);
  box(W * 2, F2, T, plaster, 0, Y2 + F2 / 2, -D);
  box(W * 2, F2, T, plaster, 0, Y2 + F2 / 2, D);
  for (const [x, z] of [[W, D], [-W, D], [W, -D], [-W, -D]]) box(0.16, F1 + F2 + 0.3, 0.16, wood, x, (F1 + F2 + 0.3) / 2, z);
  box(W * 2 + 0.16, 0.12, 0.16, wood, 0, TOP - 0.06, D);
  box(W * 2 + 0.16, 0.12, 0.16, wood, 0, Y2 + 0.06, D);
  // 二樓前面的直條木窗（蟲籠窗）：三扇
  for (const x of [-2.1, 0, 2.1]) {
    box(1.2, 0.8, 0.04, shoji, x, Y2 + 1.05, D + 0.07);
    for (let i = 0; i <= 8; i++) box(0.06, 0.86, 0.07, wood, x - 0.6 + i * 0.15, Y2 + 1.05, D + 0.1);
  }
  // 兩側二樓各一扇小窗
  for (const sx of [-1, 1]) {
    const w = add(new THREE.PlaneGeometry(0.9, 0.7), shoji, sx * (W + 0.07), Y2 + 1.05, -0.4);
    w.rotation.y = (sx * Math.PI) / 2;
  }
  // 最上面：兩片瓦屋頂（前後斜，屋脊左右走）＋兩端的屋脊
  const RH = 1.3;
  const O = 0.55;
  const roofPiece = (sz) => {
    const geo = new THREE.BufferGeometry();
    const ze = sz * (D + O);
    const ye = TOP - (O * RH) / D;
    const p = sz > 0
      ? [[-W - O, ye, ze], [W + O, ye, ze], [W + O, TOP + RH, 0], [-W - O, TOP + RH, 0]]
      : [[W + O, ye, ze], [-W - O, ye, ze], [-W - O, TOP + RH, 0], [W + O, TOP + RH, 0]];
    geo.setAttribute('position', new THREE.Float32BufferAttribute([...p[0], ...p[1], ...p[2], ...p[0], ...p[2], ...p[3]], 3));
    geo.computeVertexNormals();
    add(geo, tile);
    // 一條一條的瓦片線
    for (let i = 1; i < 6; i++) {
      const k = i / 6;
      const y = ye + (TOP + RH - ye) * k;
      const z = ze * (1 - k);
      box(W * 2 + O * 2, 0.05, 0.08, mat('tile2', 0x2c2f38), 0, y + 0.03, z);
    }
  };
  roofPiece(1);
  roofPiece(-1);
  box(W * 2 + O * 2 + 0.2, 0.22, 0.26, mat('tile2', 0x2c2f38), 0, TOP + RH + 0.06, 0);
  // 左右兩面山牆（白）
  const tri = new THREE.Shape();
  tri.moveTo(-D, 0);
  tri.lineTo(D, 0);
  tri.lineTo(0, RH);
  tri.closePath();
  for (const sx of [-1, 1]) {
    const m = add(new THREE.ShapeGeometry(tri), plaster, sx * W, TOP, 0);
    m.rotation.y = (sx * Math.PI) / 2;
  }
  // 門前的石板
  box(1.8, 0.08, 0.8, mat('stone', 0x8a857a), 0, 0.04, D + 0.5);
}
