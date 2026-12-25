import * as THREE from 'three';
import { C, F, R, TAU, add, bodyR, grp, lat, line, mix, regWear, sleeve, sp } from './outfitPass.js';

/**
 * ☂️ 4 月一般造型「雨天」（大家都能買；作者 12/23 看過模擬圖說可；原始檔 docs/設計_4月春雨繡球花.js.txt）
 *   雨衣（連帽是一張小青蛙臉）、雨帽（往後戴、露出瀏海）、繡球花透明雨傘（拿在右手）
 *   ⚡ 跟月票造型一樣：整件烤成一塊、同一件同一色大家共用
 */
const INK = 0x4a3426;
const LEAF = 0x5a9c62;
const ring = (g, r, t, m, x, y, z, arc = TAU) => add(g, new THREE.TorusGeometry(r, t, 6, 28, arc), m, x, y, z);

/** 一小束繡球花（貼在衣服、帽子上） */
function posy(g, x, y, z, r, c, rot) {
  const o = grp(g, x, y, z);
  o.rotation.set(...rot);
  sp(o, r * 0.72, C(mix(c, 0, 0.12)), 0, 0, 0, 1, 1, 0.6);
  for (let i = 0; i < 13; i++) {
    const q = i < 8 ? r * 0.78 : i < 12 ? r * 0.4 : 0;
    const a = i < 8 ? (i / 8) * TAU : (i / 4) * TAU + 0.4;
    const e = grp(o, Math.cos(a) * q, Math.sin(a) * q, r * (i < 8 ? 0.22 : 0.5));
    const m = C(mix(c, 0xffffff, (i % 3) * 0.12));
    for (let k = 0; k < 4; k++) add(e, new THREE.SphereGeometry(r * 0.18, 5, 4), m, Math.cos(k * F + i) * r * 0.13, Math.sin(k * F + i) * r * 0.13, 0, 1, 1, 0.4);
    sp(e, r * 0.055, C(0xfff6d8), 0, 0, r * 0.06);
  }
  for (const s of [-1, 1]) sp(o, r * 0.42, C(LEAF), s * r * 0.95, -r * 0.55, 0, 1.4, 0.6, 0.2).rotation.z = s * -0.5;
}

/* ── 雨衣 ── */
function coat(g, o, face = true) {
  const m = C(o.c1);
  const d = C(o.d);
  add(g, new THREE.SphereGeometry(R + 0.02, 40, 14, 0, TAU, 0.62, 1.13), m, 0, 0.36, 0, 1.02, 0.88, 1);
  lat(g, [[0.445, 0.115], [0.415, 0.19], [bodyR(0.29) + 0.04, 0.29], [bodyR(0.34) + 0.021, 0.345]], m, 1);
  lat(g, [[0.44, 0.1], [0.455, 0.112], [0.44, 0.13]], d, 1);
  const cz = (y) => (y > 0.33 ? bodyR(y) / 1.02 + 0.024 : 0.378 + (0.33 - y) * 0.3);
  line(g, [0.56, 0.47, 0.38, 0.3, 0.2, 0.12].map((y) => [0.03, y, cz(y) + 0.002]), 0.007, d);
  for (const y of [0.48, 0.39, 0.3, 0.21]) sp(g, 0.02, C(0xffffff), -0.012, y, cz(y) + 0.012, 1, 1, 0.6);
  for (const s of [-1, 1]) {
    const a = s * 0.75;
    const k = grp(g, Math.sin(a) * 0.408, 0.215, Math.cos(a) * 0.402, 1, a);
    add(k, new THREE.CapsuleGeometry(0.05, 0.03, 4, 12), d, 0, -0.01, 0, 1.1, 0.8, 0.2);
    add(k, new THREE.BoxGeometry(0.125, 0.035, 0.022), m, 0, 0.034, 0.01);
  }
  posy(g, 0.2, 0.47, 0.31, 0.066, o.h, [-0.2, 0.75, 0]);
  posy(g, 0.275, 0.4, 0.29, 0.05, o.h2, [-0.1, 0.95, 0]);
  // 領子＋背後的連帽：一張小青蛙臉
  lat(g, [[0.235, 0.56], [0.242, 0.6], [0.215, 0.635], [0.2, 0.63]], m, 1);
  if (!face) return;
  const h = grp(g, 0, 0.535, -0.25);
  sp(h, 0.19, m, 0, -0.01, -0.02, 1.15, 0.75, 0.62).rotation.x = 0.35;
  ring(h, 0.17, 0.024, d, 0, 0.06, 0.015).rotation.x = F + 0.12;
  for (const s of [-1, 1]) {
    sp(h, 0.056, m, s * 0.105, 0.085, -0.095);
    sp(h, 0.042, C(0xffffff), s * 0.107, 0.092, -0.122);
    sp(h, 0.025, C(INK), s * 0.107, 0.092, -0.15);
    sp(h, 0.02, C(0xffa6a0), s * 0.135, 0, -0.125, 1.2, 0.7, 0.5);
  }
  add(h, new THREE.TorusGeometry(0.045, 0.007, 5, 12, Math.PI), C(INK), 0, 0.02, -0.142).rotation.z = Math.PI;
}

/* ── 雨帽：往後戴，瀏海露出來 ── */
function hat(g0, o) {
  // 12/25 作者「有點高大」：帽身矮一截、帽簷縮小、往下戴
  const g = grp(g0, 0, 0.05, -0.035);
  g.rotation.x = -0.38; // 往後戴：瀏海露出來
  const m = C(o.c1);
  const d = C(o.d);
  lat(g, [[0.392, 0.08], [0.388, 0.15], [0.368, 0.235], [0.326, 0.305], [0.255, 0.357], [0.165, 0.387], [0.08, 0.399], [0, 0.402]], m, 1.04).scale.x = 1.1;
  lat(g, [[0.382, 0.085], [0.43, 0.045], [0.485, -0.005], [0.498, -0.005], [0.494, 0.008], [0.438, 0.06], [0.394, 0.1]], m, 1.02).scale.x = 1.08;
  ring(g, 0.496, 0.011, d, 0, 0, 0).rotation.x = F;
  const rb = ring(g, 0.396, 0.017, C(o.ln), 0, 0.112, 0); // 帽圈緞帶
  rb.rotation.x = Math.PI / 2;
  rb.scale.set(1.095, 1.04, 1);
  posy(g, 0.295, 0.165, 0.28, 0.075, o.h, [-0.15, 0.8, 0]);
  posy(g, 0.39, 0.13, 0.155, 0.048, o.h2, [-0.1, 1.15, 0]);
}

/* ── 透明雨傘：右手拿著，傘面看得到後面 ── */
const N = 8;
const RR = 0.56;
function brolly(g, o) {
  const u = grp(g, 0, 0, 0.03);
  u.rotation.set(0.06, 0, -0.17); // 往外斜一點，不會壓到頭
  const white = C(0xfff6e4);
  add(u, new THREE.CylinderGeometry(0.011, 0.011, 1.12, 7), white, 0, 0.5, 0);
  add(u, new THREE.TorusGeometry(0.045, 0.012, 6, 14, Math.PI), C(o.c1), 0.045, -0.07, 0).rotation.z = Math.PI;
  const c = grp(u, 0, 1, 0);
  const pos = [];
  const ix = [];
  for (let r = 0; r <= 6; r++)
    for (let i = 0; i <= 40; i++) {
      const t = (i / 40) * TAU;
      const k = r / 6;
      const w = Math.abs(Math.sin((t * N) / 2));
      const q = RR * k * (1 - 0.055 * k * w);
      pos.push(Math.cos(t) * q, 0.26 * (1 - k * k) + 0.012 * k * w - 0.02, Math.sin(t) * q);
    }
  for (let r = 0; r < 6; r++)
    for (let i = 0; i < 40; i++) {
      const a = r * 41 + i;
      const b = a + 41;
      ix.push(a, a + 1, b, b, a + 1, b + 1);
    }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setIndex(ix);
  geo.computeVertexNormals();
  add(c, geo, C(mix(o.c1, 0xffffff, 0.2), { transparent: true, opacity: 0.55 })); // 12/24 傘面跟顏色名字一樣（原本是花的顏色：薄荷綠看起來是粉紅）
  for (let i = 0; i < N; i++) {
    const t = (i / N) * TAU;
    line(c, [[0, 0.245, 0], [Math.cos(t) * 0.3, 0.17, Math.sin(t) * 0.3], [Math.cos(t) * RR, -0.02, Math.sin(t) * RR]], 0.0055, white, 8);
    sp(c, 0.014, C(o.c1), Math.cos(t) * RR, -0.022, Math.sin(t) * RR);
  }
  const up = new THREE.Vector3(0, 0, 1);
  for (let i = 0; i < N; i++) {
    const t = ((i + 0.5) / N) * TAU;
    const e = grp(c, Math.cos(t) * RR * 0.68, 0.26 * (1 - 0.68 * 0.68) - 0.01, Math.sin(t) * RR * 0.68);
    e.quaternion.setFromUnitVectors(up, new THREE.Vector3(Math.cos(t) * 0.62, 1, Math.sin(t) * 0.62).normalize());
    const m = C(i % 2 ? o.h : o.h2);
    for (let j = 0; j < 5; j++) {
      const q = j ? 0.041 : 0;
      for (let v = 0; v < 4; v++) add(e, new THREE.SphereGeometry(0.017, 5, 3), m, Math.cos(j * F) * q + Math.cos(v * F + 0.78) * 0.014, Math.sin(j * F) * q + Math.sin(v * F + 0.78) * 0.014, 0.004, 1, 1, 0.35);
    }
  }
  sp(c, 0.02, C(o.c1), 0, 0.27, 0);
}

const P = [
  { c1: 0xffd45e, d: 0xeab63c, h: 0x8fb4f0, h2: 0xb39ae6, ln: 0xfff3cc },
  { c1: 0x9fd6cf, d: 0x7dbdb5, h: 0xf4a6c6, h2: 0xf9c6d8, ln: 0xe6f7f3 },
  { c1: 0xf5a9bd, d: 0xdf8aa2, h: 0x8fb4f0, h2: 0xcdb4f2, ln: 0xffe6ec },
];
regWear('raincoat', coat, P, (g, o) => sleeve(g, o.c1, o.d));
regWear('raincoat_l', (g, o) => coat(g, o, false), P); // 長髮蓋住背後時用
regWear('rainhat', hat, P);
regWear('brolly', brolly, P);
