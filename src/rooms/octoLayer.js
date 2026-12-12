import * as THREE from 'three';
import { OCTO_POTS, OCTO_NEAR, SQ_R, octoOpen } from '../game/octopus.js';
import { buildCephalopod, disposeOcto, buildOctoPot } from './octoModels.js';

/**
 * 🐙 湖中間的章魚壺（12/12；1/8 開；規則在 game/octopus.js）
 *   每個壺一顆紅白浮標＋往下的繩子；壺裡有章魚：浮標旁邊冒泡泡、偶爾一隻觸手探出水面
 *   有人在拉：浮標用力晃、水花
 *   自己拉的時候：繩子從手拉到浮標、章魚照拉的進度從水裡慢慢上來；拉上來轉一圈、噴墨的話水面一團黑
 *
 *   🦑 晚上：湖面幾團集魚燈光（亮亮的一圈＋水裡一群小管繞圈游）；自己夜釣：線從手垂到水裡，小管照收線的距離慢慢上來
 *
 *   createOctoLayer(group, waterY) → { setPots(view), near(pos), nearSchool(pos), pull, update(dt, t, hand) }
 *     pull.begin(at {x,z}, item, potIndex = -1) / pull.set(v, amp) / pull.caught() / pull.ink() / pull.cancel()
 */
const BUB = 6;

export function createOctoLayer(group, waterY) {
  const root = new THREE.Group();
  root.visible = false;
  group.add(root);
  const red = new THREE.MeshStandardMaterial({ color: 0xe8503a, roughness: 0.5 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf4f0e8, roughness: 0.5 });
  const ropeM = new THREE.MeshStandardMaterial({ color: 0xc8a878, roughness: 0.9 });
  const bubM = new THREE.MeshBasicMaterial({ color: 0xdff4ff, transparent: true, opacity: 0.75, depthWrite: false });
  const tentM = new THREE.MeshStandardMaterial({ color: 0xc8604a, roughness: 0.5 });
  const ringM = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0, depthWrite: false });
  const ballGeo = new THREE.SphereGeometry(0.2, 14, 10);
  const bandGeo = new THREE.CylinderGeometry(0.205, 0.205, 0.1, 14);
  const poleGeo = new THREE.CylinderGeometry(0.015, 0.015, 0.55, 5);
  const flagGeo = new THREE.PlaneGeometry(0.22, 0.14);
  const ropeGeo = new THREE.CylinderGeometry(0.012, 0.012, 1.2, 4);
  const bubGeo = new THREE.SphereGeometry(0.045, 6, 5);
  const tentGeo = new THREE.CylinderGeometry(0.035, 0.05, 0.16, 6).translate(0, 0.08, 0);
  const tipGeo = new THREE.ConeGeometry(0.035, 0.13, 6).translate(0, 0.065, 0);
  const ringGeo = new THREE.RingGeometry(0.3, 0.38, 24).rotateX(-Math.PI / 2);
  const flagM = new THREE.MeshStandardMaterial({ color: 0xe8503a, side: THREE.DoubleSide });

  const pots = OCTO_POTS.map((p, i) => {
    const g = new THREE.Group();
    g.position.set(p.x, waterY, p.z);
    const buoy = new THREE.Group();
    buoy.add(new THREE.Mesh(ballGeo, red));
    buoy.add(new THREE.Mesh(bandGeo, white));
    const pole = new THREE.Mesh(poleGeo, ropeM);
    pole.position.y = 0.4;
    buoy.add(pole);
    const flag = new THREE.Mesh(flagGeo, flagM);
    flag.position.set(0.11, 0.6, 0);
    buoy.add(flag);
    // 旗子上一個小章魚圖案（白色小圓頭＋三隻腳）
    const mark = new THREE.Mesh(new THREE.CircleGeometry(0.035, 10), white);
    mark.position.set(0.11, 0.615, 0.002);
    buoy.add(mark);
    g.add(buoy);
    const rope = new THREE.Mesh(ropeGeo, ropeM);
    rope.position.set(0.05, -0.6, 0);
    g.add(rope);
    // 泡泡（壺裡有章魚的時候）
    const bubs = [];
    for (let k = 0; k < BUB; k++) {
      const b = new THREE.Mesh(bubGeo, bubM);
      b.visible = false;
      g.add(b);
      bubs.push({ m: b, t: Math.random() * 2, x: 0, z: 0 });
    }
    // 探出水面的一隻觸手（3 節＋尖端）
    const tent = new THREE.Group();
    tent.position.set(-0.42, -0.05, 0.18);
    let par = tent;
    const tj = [];
    for (let k = 0; k < 4; k++) {
      const j = new THREE.Group();
      if (k) j.position.y = 0.15;
      j.scale.setScalar(1 - k * 0.15);
      j.add(new THREE.Mesh(k === 3 ? tipGeo : tentGeo, tentM));
      par.add(j);
      tj.push(j);
      par = j;
    }
    tent.visible = false;
    g.add(tent);
    const ring = new THREE.Mesh(ringGeo, ringM.clone());
    ring.position.y = 0.02;
    g.add(ring);
    root.add(g);
    return { i, g, buoy, bubs, tent, tj, ring, st: 0, peek: 0, splash: 0, seed: i * 1.7 };
  });

  // 自己拉的時候：繩子（手 → 浮標）、拉上來的章魚、墨汁
  const lineGeo = new THREE.BufferGeometry();
  lineGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(6), 3));
  const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xe8d8b0 }));
  line.frustumCulled = false;
  line.visible = false;
  root.add(line);
  const inkM = new THREE.MeshBasicMaterial({ color: 0x14101a, transparent: true, opacity: 0, depthWrite: false });
  const ink = new THREE.Mesh(new THREE.CircleGeometry(1, 28).rotateX(-Math.PI / 2), inkM);
  ink.visible = false;
  root.add(ink);
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a5a3a, roughness: 0.9, side: THREE.DoubleSide });
  const pot = buildOctoPot(potMat);
  pot.visible = false;
  root.add(pot);
  const P = { i: -1, at: null, o: null, v: 0, show: 0, amp: 0.3, done: null, t: 0, inkT: -1 };
  const clearOcto = () => {
    if (P.o) root.remove(P.o), disposeOcto(P.o);
    P.o = null;
  };

  const pull = {
    begin(at, item, i = -1) {
      clearOcto();
      P.i = i;
      P.at = { x: at.x, z: at.z };
      P.v = 0;
      P.show = 0;
      P.done = null;
      P.t = 0;
      P.o = buildCephalopod(item, i >= 0 ? 0.55 : 0.45);
      root.add(P.o);
      line.visible = true;
      pot.visible = i >= 0; // 🦑 夜釣沒有壺
    },
    /** v：拉上來多少（0～1）；amp：扭得多用力 */
    set(v, amp = 0.4) {
      P.v = v;
      P.amp = amp;
      if (P.i >= 0) pots[P.i].splash = 1;
    },
    caught() {
      P.done = 'up';
      P.t = 0;
    },
    ink() {
      P.done = 'ink';
      P.t = 0;
      P.inkT = 0;
      ink.position.set(P.at.x, waterY + 0.03, P.at.z);
      ink.visible = true;
    },
    cancel() {
      P.done = 'down';
      P.t = 0;
    },
    get active() {
      return !!P.at;
    },
  };

  // 🦑 集魚燈光（最多 4 團，先建好重複用）
  const haloGeo = new THREE.PlaneGeometry(SQ_R * 2.4, SQ_R * 2.4).rotateX(-Math.PI / 2);
  // 柔柔的一圈光（中間亮、外面淡掉），不是一整片白盤子
  const haloTex = (() => {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 128;
    const x = cv.getContext('2d');
    const gr = x.createRadialGradient(64, 64, 4, 64, 64, 64);
    gr.addColorStop(0, 'rgba(220,245,255,0.95)');
    gr.addColorStop(0.35, 'rgba(150,215,255,0.55)');
    gr.addColorStop(0.7, 'rgba(90,170,255,0.18)');
    gr.addColorStop(1, 'rgba(60,140,255,0)');
    x.fillStyle = gr;
    x.fillRect(0, 0, 128, 128);
    return new THREE.CanvasTexture(cv);
  })();
  const sqFishGeo = new THREE.ConeGeometry(0.05, 0.26, 5).rotateZ(Math.PI / 2);
  const sqFishM = new THREE.MeshBasicMaterial({ color: 0xf6e2d0, transparent: true, opacity: 0.75 });
  const schools = Array.from({ length: 4 }, () => {
    const g = new THREE.Group();
    g.visible = false;
    const halo = new THREE.Mesh(haloGeo, new THREE.MeshBasicMaterial({ map: haloTex, transparent: true, opacity: 0.5, depthWrite: false, blending: THREE.AdditiveBlending, fog: false }));
    halo.position.y = 0.03;
    g.add(halo);
    const fish = [];
    for (let k = 0; k < 7; k++) {
      const f = new THREE.Mesh(sqFishGeo, sqFishM);
      g.add(f);
      fish.push(f);
    }
    root.add(g);
    return { g, halo, fish, k: 0 };
  });
  let schoolList = [];

  let canPull = octoOpen();
  let chk = 0;
  return {
    root,
    pull,
    /** 伺服器的清單 { on, pots: [0／1／2] } */
    setPots(v) {
      canPull = !!v?.on;
      root.visible = canPull;
      (v?.pots ?? []).forEach((s, i) => pots[i] && (pots[i].st = s));
      schoolList = v?.night ? (v.sq ?? []) : [];
      schools.forEach((sc, i) => {
        const x = schoolList[i];
        sc.g.visible = !!x;
        if (x) (sc.k = x[0]), sc.g.position.set(x[1], waterY, x[2]);
      });
    },
    /** 🦑 船在哪一團集魚燈光裡（→ k） */
    nearSchool(pos) {
      if (!root.visible) return null;
      for (const x of schoolList) if (Math.hypot(pos.x - x[1], pos.z - x[2]) <= SQ_R) return x[0];
      return null;
    },
    /** 船上的人：最近的壺（OCTO_NEAR 以內）→ { i, st } */
    near(pos) {
      if (!root.visible) return null;
      let best = null;
      let bd = OCTO_NEAR;
      for (const p of pots) {
        const d = Math.hypot(pos.x - p.g.position.x, pos.z - p.g.position.z);
        if (d < bd) (bd = d), (best = p);
      }
      return best ? { i: best.i, st: best.st } : null;
    },
    /** hand：自己的位置（拉的時候繩子從手的高度出去） */
    update(dt, t, hand) {
      if ((chk -= dt) < 0) (chk = 30), (root.visible = canPull && octoOpen());
      if (!root.visible) return;
      for (const p of pots) {
        const busy = p.st === 2 || P.i === p.i;
        const k = busy ? 3.2 : 1;
        p.buoy.position.y = Math.sin(t * 1.3 * k + p.seed) * 0.04 * k;
        p.buoy.rotation.z = Math.sin(t * 0.9 * k + p.seed) * 0.08 * k;
        p.buoy.rotation.x = Math.cos(t * 1.1 * k + p.seed) * 0.06 * k;
        // 有章魚：冒泡泡
        const live = p.st === 1;
        for (const b of p.bubs) {
          b.t += dt;
          if (b.t > 1.6) (b.t = Math.random() * 0.4), (b.x = (Math.random() - 0.5) * 0.7), (b.z = (Math.random() - 0.5) * 0.7);
          b.m.visible = live && b.t < 1.2;
          b.m.position.set(b.x, -0.15 + b.t * 0.25, b.z);
          b.m.scale.setScalar(0.6 + b.t * 0.5);
        }
        // 偶爾一隻觸手探出水面（8 秒一次，出來 3 秒）
        const ph = (t + p.seed * 3) % 8;
        const up = live && P.i !== p.i ? Math.max(0, Math.min(1, ph < 3 ? Math.min(ph, 3 - ph) * 2 : 0)) : 0;
        p.tent.visible = up > 0.02;
        if (p.tent.visible) {
          p.tent.position.y = -0.4 + up * 0.36;
          for (let j = 0; j < 4; j++) p.tj[j].rotation.z = Math.sin(t * 3 + j * 0.9) * 0.35 + j * 0.18;
        }
        // 水花圈（有人在拉）
        if (busy) p.splash = Math.max(p.splash, p.st === 2 && P.i !== p.i ? 0.6 : 0);
        p.splash = Math.max(0, p.splash - dt * 1.4);
        p.ring.material.opacity = p.splash * 0.6;
        p.ring.scale.setScalar(1 + (1 - p.splash) * 1.6);
      }
      // 🦑 集魚燈光
      for (const sc of schools) {
        if (!sc.g.visible) continue;
        sc.halo.material.opacity = 0.45 + Math.sin(t * 2 + sc.k) * 0.08;
        for (let k = 0; k < sc.fish.length; k++) {
          const a = t * (0.9 + (k % 3) * 0.25) + k * 1.3;
          const r = 0.6 + (k % 4) * 0.35;
          const f = sc.fish[k];
          f.position.set(Math.cos(a) * r, -0.25 - (k % 3) * 0.12, Math.sin(a) * r);
          f.rotation.y = -a;
        }
      }
      // 自己在拉
      if (P.at) {
        const at = P.at;
        P.t += dt;
        P.show += ((P.done === 'down' ? -0.2 : P.v) - P.show) * Math.min(1, dt * 5);
        if (P.o) {
          let y = P.i >= 0 ? waterY - 0.5 + P.show * 0.85 : waterY - 1.0 + P.show * 1.05; // 一開始就看得到頭頂，越拉越上來
          let spin = 0;
          if (P.done === 'up') (y += Math.min(1, P.t / 0.8) * 1.3), (spin = P.t * 7);
          if (P.done === 'ink') y -= P.t * 0.8;
          P.o.position.set(at.x - (P.i >= 0 ? 0.35 : 0), y, at.z + (P.i >= 0 ? 0.2 : 0));
          P.o.rotation.y = spin + Math.sin(t * 2) * 0.3;
          P.o.userData.wiggle(t, P.done === 'up' ? 1 : P.amp);
          P.o.userData.blush(P.show * 1.2);
          P.o.userData.flap(t);
          pot.position.set(at.x - 0.35, y - 0.38, at.z + 0.2);
          pot.rotation.z = Math.sin(t * 5) * 0.08 * P.amp;
        }
        const a = lineGeo.attributes.position;
        if (hand) a.setXYZ(0, hand.x, hand.y + 0.95, hand.z); // hand＝自己的位置（腳底），繩子從手的高度出去
        a.setXYZ(1, P.o?.position.x ?? at.x, (P.o?.position.y ?? waterY) + (P.i >= 0 ? 0.6 : 0.5), P.o?.position.z ?? at.z);
        a.needsUpdate = true;
        if (P.done && P.t > (P.done === 'up' ? 1.6 : 1.2)) {
          clearOcto();
          P.i = -1;
          P.at = null;
          line.visible = false;
          pot.visible = false;
        }
      }
      // 墨汁：散開、慢慢淡掉
      if (P.inkT >= 0) {
        P.inkT += dt;
        const u = P.inkT / 3.2;
        ink.scale.setScalar(0.4 + Math.min(1, P.inkT * 1.5) * 1.6);
        inkM.opacity = Math.max(0, 0.85 * (1 - u));
        if (u >= 1) (P.inkT = -1), (ink.visible = false);
      }
    },
  };
}
