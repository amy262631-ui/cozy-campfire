import * as THREE from 'three';
import { OWL_PERCH } from '../game/owl.js';
import { mergeStatic } from './mergeStatic.js';

/**
 * 🦉 半夜的貓頭鷹（作者 12/3，隱藏彩蛋）
 *   半夜貓頭鷹飛來停在營火告示牌的屋簷上（不另外加樹），頭會轉過來看你、偶爾眨眼；
 *   滴鳥屎：一小坨白白的從貓頭鷹掉到某個人頭上 → 頭上頂一坨 💩、冒綠色臭煙，一分鐘後消失
 */
const polar = (a, r) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });

function stinkTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  const gr = g.createRadialGradient(32, 32, 2, 32, 32, 30);
  gr.addColorStop(0, 'rgba(190,220,120,0.9)');
  gr.addColorStop(0.5, 'rgba(150,190,90,0.45)');
  gr.addColorStop(1, 'rgba(120,160,70,0)');
  g.fillStyle = gr;
  g.fillRect(0, 0, 64, 64);
  const tx = new THREE.CanvasTexture(c);
  tx.colorSpace = THREE.SRGBColorSpace;
  return tx;
}

export function createOwl(scene) {
  const root = new THREE.Group();
  scene.add(root);

  // ---- 停的位置：營火告示牌屋簷的一端（不另外加樹，作者 12/3） ----
  const P = polar(OWL_PERCH.angle, OWL_PERCH.r);
  const toFire = Math.atan2(-P.x, -P.z); // 面向營火的方向
  const ry = OWL_PERCH.angle + Math.PI; // 告示牌的方向（跟 forestRoom 一樣）
  const perchW = new THREE.Vector3(P.x + Math.cos(ry) * OWL_PERCH.side, OWL_PERCH.y, P.z - Math.sin(ry) * OWL_PERCH.side);

  // ---- 🦉 貓頭鷹 ----
  const owl = new THREE.Group();
  const brown = new THREE.MeshStandardMaterial({ color: 0x8a6a4a, flatShading: true, roughness: 1 });
  const belly = new THREE.MeshStandardMaterial({ color: 0xe6d2b0, flatShading: true, roughness: 1 });
  const dark = new THREE.MeshBasicMaterial({ color: 0x1a120c });
  const eyeW = new THREE.MeshBasicMaterial({ color: 0xfff6d8 });
  const eyeY = new THREE.MeshBasicMaterial({ color: 0xffc23a });
  const beakM = new THREE.MeshStandardMaterial({ color: 0xd99a3a, flatShading: true });
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), brown);
  body.scale.set(1, 1.2, 0.95);
  body.position.y = 0.2;
  owl.add(body);
  const bel = new THREE.Mesh(new THREE.SphereGeometry(0.15, 12, 10), belly);
  bel.scale.set(1, 1.15, 0.6);
  bel.position.set(0, 0.18, 0.11);
  owl.add(bel);
  const head = new THREE.Group();
  head.position.y = 0.46;
  owl.add(head);
  const hd = new THREE.Mesh(new THREE.SphereGeometry(0.17, 12, 10), brown);
  hd.scale.set(1.1, 0.95, 1);
  head.add(hd);
  const lids = [];
  for (const s of [-1, 1]) {
    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.075, 14), eyeW);
    ring.position.set(s * 0.07, 0.01, 0.155);
    head.add(ring);
    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.05, 14), eyeY);
    iris.position.set(s * 0.07, 0.01, 0.158);
    head.add(iris);
    const pup = new THREE.Mesh(new THREE.CircleGeometry(0.028, 10), dark);
    pup.position.set(s * 0.07, 0.01, 0.161);
    head.add(pup);
    const lid = new THREE.Mesh(new THREE.CircleGeometry(0.078, 14), brown);
    lid.position.set(s * 0.07, 0.01, 0.164);
    lid.visible = false;
    head.add(lid);
    lids.push(lid);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.13, 5), brown);
    ear.position.set(s * 0.11, 0.15, 0);
    ear.rotation.z = -s * 0.35;
    head.add(ear);
  }
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.025, 0.06, 5), beakM);
  beak.rotation.x = Math.PI / 2 + 0.4;
  beak.position.set(0, -0.04, 0.17);
  head.add(beak);
  const wings = [-1, 1].map((s) => {
    const w = new THREE.Mesh(new THREE.SphereGeometry(0.12, 8, 6), brown);
    w.scale.set(0.45, 1.2, 0.9);
    w.position.set(s * 0.19, 0.22, -0.01);
    owl.add(w);
    return w;
  });
  // ⚡ 同材質的小零件合成一塊（頭一起轉、眼皮和翅膀會動的不合）：貓頭鷹來的時候少畫十幾次
  mergeStatic(head, (o) => lids.includes(o));
  const inHead = (o) => { for (let q = o; q; q = q.parent) if (q === head) return true; return false; };
  mergeStatic(owl, (o) => wings.includes(o) || inHead(o));
  owl.visible = false;
  root.add(owl);

  // ---- 💩 鳥屎：掉下來的小白點、頭上的一坨、綠色臭煙 ----
  const dropM = new THREE.MeshStandardMaterial({ color: 0xf2f2ea, roughness: 0.6 });
  const drop = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 6), dropM);
  drop.visible = false;
  root.add(drop);
  // 💩 作者 12/3：「不用白白的，這樣的意象」→ 圓圓的焦糖色便便＋小眼睛、張嘴笑（像表情符號那樣可愛）
  const poopM = new THREE.MeshStandardMaterial({ color: 0xc8873a, roughness: 0.65, emissive: 0x2a1405 });
  const faceM = new THREE.MeshBasicMaterial({ color: 0x3a2210 });
  const tongueM = new THREE.MeshBasicMaterial({ color: 0xf08a7a });
  const makePoop = () => {
    const g = new THREE.Group();
    const blob = (r, sy, y) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(r, 18, 12), poopM);
      m.scale.y = sy;
      m.position.y = y;
      g.add(m);
    };
    blob(0.14, 0.55, 0.06);
    blob(0.105, 0.6, 0.15);
    blob(0.07, 0.7, 0.222);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.038, 0.085, 12), poopM);
    tip.position.set(0.018, 0.285, 0);
    tip.rotation.z = -0.55; // 尖尖的頭歪一邊
    g.add(tip);
    // 臉（朝前面 +z，update 時整坨轉向鏡頭）
    for (const sx of [-1, 1]) {
      const e = new THREE.Mesh(new THREE.CircleGeometry(0.011, 10), faceM);
      e.position.set(sx * 0.034, 0.178, 0.097);
      g.add(e);
    }
    const mouth = new THREE.Mesh(new THREE.CircleGeometry(0.03, 14, Math.PI, Math.PI), faceM); // 下半圓＝張嘴笑
    mouth.position.set(0, 0.155, 0.104);
    g.add(mouth);
    const tongue = new THREE.Mesh(new THREE.CircleGeometry(0.015, 10, Math.PI, Math.PI), tongueM);
    tongue.position.set(0, 0.139, 0.1045);
    g.add(tongue);
    mergeStatic(g); // ⚡ 9 個零件合成 3 塊
    g.visible = false;
    root.add(g);
    return g;
  };
  const SMOKE_N = 10;
  const smokeMat = new THREE.PointsMaterial({ map: stinkTex(), size: 0.3, transparent: true, depthWrite: false, opacity: 0.9 });
  const MAXP = 3;
  const poops = Array.from({ length: MAXP }, () => {
    const pos = new Float32Array(SMOKE_N * 3);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const pts = new THREE.Points(geo, smokeMat);
    pts.frustumCulled = false;
    pts.visible = false;
    root.add(pts);
    return { g: makePoop(), pts, pos, ps: Array.from({ length: SMOKE_N }, (_, i) => ({ t: i / SMOKE_N, a: Math.random() * 6 })), get: null, until: 0, at: 0 };
  });

  let state = 'off'; // off／in（飛進來）／on／out（飛走）
  let st = 0;
  let until = 0;
  const from = new THREE.Vector3();
  const tmp = new THREE.Vector3();
  let blink = 3;
  let falling = null; // { t, to: () => Vector3, slot }
  let prep = null; // 準備滴：蹲下、扭屁股
  let proud = 0; // 滴完得意拍翅膀

  const api = {
    /** 伺服器說貓頭鷹來了／飛走了 */
    set(on, u = 0) {
      if (on) {
        until = u;
        if (state === 'on' || state === 'in') return;
        state = 'in';
        st = 0;
        from.set(perchW.x + Math.sin(toFire + Math.PI) * 6, perchW.y + 4, perchW.z + Math.cos(toFire + Math.PI) * 6);
        owl.visible = true;
      } else if (state !== 'off') {
        state = 'out';
        st = 0;
      }
    },
    /** 滴鳥屎：headOf() 每幀回傳那個人頭頂的世界座標（null＝看不到了） */
    // 動作（作者 12/3「滴鳥屎有其他動作嗎」）：貓頭鷹先「咕—咕」叫、往前蹲、屁股扭兩下（翅膀抖抖）→ 掉下去 →
    //   打中：那個人嚇一跳跳起來；貓頭鷹得意地拍兩下翅膀、眨眼
    poop(headOf, ms = 60000, { onRelease, onHit } = {}) {
      const slot = poops.find((p) => !p.get) ?? poops[0];
      slot.get = null;
      slot.g.visible = false;
      slot.pts.visible = false;
      prep = { t: owl.visible ? 1.1 : 0, headOf, slot, ms, onHit };
      onRelease?.();
    },
    update(dt, time, camPos) {
      if (state === 'in') {
        st += dt / 2.2;
        const k = Math.min(1, st);
        const e = 1 - (1 - k) ** 3;
        owl.position.lerpVectors(from, perchW, e);
        owl.position.y += Math.sin(k * Math.PI) * 0.6;
        for (const [i, w] of wings.entries()) w.rotation.z = (i ? -1 : 1) * (0.2 + Math.abs(Math.sin(time * 18)) * 1.1 * (1 - k));
        if (k >= 1) state = 'on';
      } else if (state === 'out') {
        st += dt / 2;
        const k = Math.min(1, st);
        owl.position.lerpVectors(perchW, from, k * k);
        for (const [i, w] of wings.entries()) w.rotation.z = (i ? -1 : 1) * (0.2 + Math.abs(Math.sin(time * 18)) * 1.1);
        if (k >= 1) {
          state = 'off';
          owl.visible = false;
        }
      } else if (state === 'on') {
        owl.position.copy(perchW);
        owl.position.y += Math.sin(time * 1.3) * 0.006;
        for (const [i, w] of wings.entries()) w.rotation.z = (i ? -1 : 1) * (0.12 + (proud > 0 ? Math.abs(Math.sin(time * 16)) * 0.9 : 0));
        if (until && Date.now() > until + 3000) api.set(false); // 伺服器沒說也自己飛走
      }
      if (owl.visible) {
        // 身體朝營火，頭轉過來看鏡頭（看你）
        owl.rotation.y = toFire;
        if (camPos) {
          tmp.copy(camPos).sub(owl.position);
          const want = Math.atan2(tmp.x, tmp.z) - toFire;
          const d = Math.atan2(Math.sin(want), Math.cos(want));
          head.rotation.y += (THREE.MathUtils.clamp(d, -1.9, 1.9) - head.rotation.y) * Math.min(1, dt * 2);
        }
        blink -= dt;
        const closed = blink < 0.12;
        for (const l of lids) l.visible = closed;
        if (blink < 0) blink = 2 + Math.random() * 4;
      }
      // 準備滴：往前蹲、屁股左右扭、翅膀抖
      body.rotation.x = 0;
      owl.rotation.z = 0;
      if (prep) {
        prep.t -= dt;
        const k = Math.max(0, prep.t);
        if (owl.visible) {
          body.rotation.x = 0.35;
          owl.rotation.z = Math.sin(time * 22) * 0.12 * Math.min(1, k * 2);
          for (const [i, w] of wings.entries()) w.rotation.z = (i ? -1 : 1) * (0.2 + Math.abs(Math.sin(time * 30)) * 0.3);
        }
        if (prep.t <= 0) {
          drop.position.copy(owl.visible ? owl.position : perchW);
          drop.visible = true;
          falling = { t: 0, headOf: prep.headOf, slot: prep.slot, ms: prep.ms, onHit: prep.onHit };
          prep = null;
        }
      }
      if (proud > 0) proud -= dt;
      // 掉下來的鳥屎
      if (falling) {
        falling.t += dt / 0.9;
        const target = falling.headOf();
        if (!target) {
          falling = null;
          drop.visible = false;
        } else {
          const k = Math.min(1, falling.t);
          const src = owl.visible ? owl.position : perchW;
          drop.position.lerpVectors(src, target, k);
          drop.position.y += Math.sin(k * Math.PI) * 0.5 - 0;
          if (k >= 1) {
            drop.visible = false;
            const s = falling.slot;
            s.get = falling.headOf;
            s.until = Date.now() + falling.ms;
            s.at = time;
            s.g.visible = true;
            s.pts.visible = true;
            falling.onHit?.();
            proud = 1.2; // 貓頭鷹得意拍翅膀
            blink = 0.05;
            falling = null;
          }
        }
      }
      for (const s of poops) {
        if (!s.get) continue;
        const p = Date.now() < s.until ? s.get() : null;
        if (!p) {
          s.get = null;
          s.g.visible = false;
          s.pts.visible = false;
          continue;
        }
        const pop = Math.min(1, (time - s.at) / 0.25);
        s.g.position.copy(p);
        s.g.scale.setScalar((0.6 + pop * 0.4 + Math.sin(Math.min(1, pop) * Math.PI) * 0.25) * 1.05); // 作者 12/3：小一點
        if (camPos) s.g.rotation.y = Math.atan2(camPos.x - p.x, camPos.z - p.z); // 臉一直朝向鏡頭
        s.g.rotation.z = Math.sin(time * 3) * 0.06; // 輕輕晃
        // 臭煙：一縷一縷往上飄、左右晃
        for (let i = 0; i < SMOKE_N; i++) {
          const q = s.ps[i];
          q.t += dt * 0.45;
          if (q.t > 1) (q.t -= 1), (q.a = Math.random() * 6);
          const y = 0.15 + q.t * 0.75;
          s.pos[i * 3] = p.x + Math.sin(q.a + time * 2 + q.t * 5) * (0.08 + q.t * 0.12);
          s.pos[i * 3 + 1] = p.y + y;
          s.pos[i * 3 + 2] = p.z + Math.cos(q.a + time * 1.7) * (0.06 + q.t * 0.1);
        }
        s.pts.geometry.attributes.position.needsUpdate = true;
      }
    },
  };
  return api;
}
