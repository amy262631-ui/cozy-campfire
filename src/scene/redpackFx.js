import * as THREE from 'three';
import { goldPineconeGeo, goldPineconeMat } from './goldPinecone.js';

/**
 * 🧧 撒松果的特效（作者 12/1：撒的時候金主身上噴金松果＋亮片）
 *   - 頭上一直噴出小金松果，往上飛再掉下來
 *   - 身邊閃金色亮片
 *   - 腳下一圈金光
 * ⚡ 全部只畫 3 次（金松果一組 InstancedMesh、亮片一組 Points、腳下一圈光），金松果用低面數；時間到就整個收起來。
 */
const PINE_N = 36;
const GLIT_N = 40;

function glitterTex() {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d');
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,230,1)');
  g.addColorStop(0.3, 'rgba(255,215,90,0.9)');
  g.addColorStop(1, 'rgba(255,190,60,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  // 四芒星
  x.fillStyle = 'rgba(255,255,240,0.95)';
  x.fillRect(15, 2, 2, 28);
  x.fillRect(2, 15, 28, 2);
  return new THREE.CanvasTexture(c);
}

export function createRedPackFx(scene) {
  const root = new THREE.Group();
  root.visible = false;
  scene.add(root);
  // ⚡ 金松果：一個 InstancedMesh，36 顆只畫一次
  const pines = new THREE.InstancedMesh(goldPineconeGeo(), goldPineconeMat(), PINE_N);
  pines.frustumCulled = false;
  pines.count = 0;
  root.add(pines);
  const pine = Array.from({ length: PINE_N }, () => ({ on: false, p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), spin: 0, life: 0 }));
  const tmpM = new THREE.Matrix4();
  const tmpQ = new THREE.Quaternion();
  const ONE = new THREE.Vector3(0.24, 0.24, 0.24);
  // ⚡ 亮片：一組 Points，40 片只畫一次（顏色變暗＝慢慢消失，用加亮混色）
  const gTex = glitterTex();
  const gPos = new Float32Array(GLIT_N * 3);
  const gCol = new Float32Array(GLIT_N * 3);
  const gGeo = new THREE.BufferGeometry();
  gGeo.setAttribute('position', new THREE.BufferAttribute(gPos, 3));
  gGeo.setAttribute('color', new THREE.BufferAttribute(gCol, 3));
  const glitPts = new THREE.Points(gGeo, new THREE.PointsMaterial({ map: gTex, size: 0.22, vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  glitPts.frustumCulled = false;
  root.add(glitPts);
  const glits = Array.from({ length: GLIT_N }, () => ({ on: false, base: new THREE.Vector3(), a: 0, r: 0, y: 0, vy: 0, life: 0, max: 1 }));
  // 腳下一圈金光
  const ringC = document.createElement('canvas');
  ringC.width = ringC.height = 128;
  const rx = ringC.getContext('2d');
  const rg = rx.createRadialGradient(64, 64, 20, 64, 64, 64);
  rg.addColorStop(0, 'rgba(255,210,90,0)');
  rg.addColorStop(0.55, 'rgba(255,210,90,0.75)');
  rg.addColorStop(1, 'rgba(255,190,60,0)');
  rx.fillStyle = rg;
  rx.fillRect(0, 0, 128, 128);
  const ring = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.8), new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(ringC), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  ring.rotation.x = -Math.PI / 2;
  root.add(ring);

  // 🎉 作者 12/2：搶到的那一下，金松果從金主頭上飛到搶的人身上（一組 InstancedMesh，24 顆只畫一次），到了閃一下
  const FLY_N = 24;
  const flyMesh = new THREE.InstancedMesh(goldPineconeGeo(), goldPineconeMat(), FLY_N);
  flyMesh.frustumCulled = false;
  flyMesh.count = 0;
  root.add(flyMesh);
  const flyers = Array.from({ length: FLY_N }, () => ({ on: false, a: new THREE.Vector3(), b: new THREE.Vector3(), t: 0, dur: 0.6, spin: 0 }));
  const flyP = new THREE.Vector3();
  const flyE = new THREE.Euler();
  const FLY_S = new THREE.Vector3(0.2, 0.2, 0.2);
  const pop = (at) => {
    for (let i = 0; i < 5; i++) {
      const u = glits.find((x) => !x.on);
      if (!u) break;
      u.on = true;
      u.base.copy(at);
      u.a = Math.random() * Math.PI * 2;
      u.r = 0.1 + Math.random() * 0.25;
      u.y = Math.random() * 0.2;
      u.vy = 0.6 + Math.random() * 0.6;
      u.life = u.max = 0.4 + Math.random() * 0.3;
    }
  };
  /** 正在噴的：{ get: () => 角色（有 getHeadWorldPosition、root）, until } */
  const emitters = [];
  let acc = 0;
  let gacc = 0;
  const head = new THREE.Vector3();
  const feet = new THREE.Vector3();

  return {
    root,
    /** 開始噴（getChar 每一幀拿角色，角色換房間不見了就停） */
    start(getChar, ms) {
      emitters.length = 0;
      emitters.push({ get: getChar, until: performance.now() + ms });
      root.visible = true;
    },
    stop() {
      emitters.length = 0;
    },
    /** 🎉 金松果從 from 角色頭上飛到 to 角色頭上（拋物線） */
    fly(from, to) {
      const f = flyers.find((x) => !x.on);
      if (!f || !from || !to) return;
      from.getHeadWorldPosition(f.a);
      to.getHeadWorldPosition(f.b);
      f.a.y += 0.3;
      f.b.y += 0.15;
      f.on = true;
      f.t = 0;
      f.dur = 0.45 + Math.random() * 0.25;
      f.spin = (Math.random() - 0.5) * 14;
      root.visible = true;
    },
    update(dt) {
      if (!root.visible) return;
      const now = performance.now();
      const em = emitters.find((e) => e.until > now);
      const ch = em?.get?.();
      if (em && ch) {
        ch.getHeadWorldPosition(head);
        ch.root.getWorldPosition(feet);
        ring.visible = true;
        ring.position.set(feet.x, feet.y + 0.04, feet.z);
        ring.material.opacity = 0.7 + Math.sin(now / 160) * 0.3;
        ring.rotation.z += dt * 1.5;
        acc += dt * 16; // 每秒噴 16 顆
        while (acc >= 1) {
          acc -= 1;
          const p = pine.find((x) => !x.on);
          if (!p) break;
          p.on = true;
          p.p.set(head.x + (Math.random() - 0.5) * 0.15, head.y + 0.35, head.z + (Math.random() - 0.5) * 0.15);
          const a = Math.random() * Math.PI * 2;
          const sp = 1.2 + Math.random() * 1.4;
          p.v.set(Math.cos(a) * sp, 3.2 + Math.random() * 1.6, Math.sin(a) * sp);
          p.life = 1.6;
          p.spin = (Math.random() - 0.5) * 12;
          p.r.set(Math.random(), Math.random(), Math.random());
        }
        gacc += dt * 22;
        while (gacc >= 1) {
          gacc -= 1;
          const u = glits.find((x) => !x.on);
          if (!u) break;
          u.on = true;
          u.base.copy(feet);
          u.a = Math.random() * Math.PI * 2;
          u.r = 0.35 + Math.random() * 0.5;
          u.y = 0.1 + Math.random() * 1.6;
          u.vy = 0.3 + Math.random() * 0.6;
          u.life = u.max = 0.7 + Math.random() * 0.7;
        }
      } else {
        ring.visible = false;
      }
      let alive = !!(em && ch);
      let n = 0;
      for (const p of pine) {
        if (!p.on) continue;
        alive = true;
        p.v.y -= 7 * dt;
        p.p.addScaledVector(p.v, dt);
        p.r.x += p.spin * dt;
        p.r.z += p.spin * 0.7 * dt;
        p.life -= dt;
        if (p.life <= 0 || p.p.y < feet.y - 0.2) {
          p.on = false;
          continue;
        }
        tmpM.compose(p.p, tmpQ.setFromEuler(p.r), ONE);
        pines.setMatrixAt(n++, tmpM);
      }
      pines.count = n;
      pines.instanceMatrix.needsUpdate = true;
      let fn = 0;
      for (const f of flyers) {
        if (!f.on) continue;
        alive = true;
        f.t += dt;
        const k = Math.min(1, f.t / f.dur);
        flyP.lerpVectors(f.a, f.b, k);
        flyP.y += Math.sin(k * Math.PI) * 1.2; // 拋物線
        if (k >= 1) {
          f.on = false;
          pop(f.b);
          continue;
        }
        tmpM.compose(flyP, tmpQ.setFromEuler(flyE.set(f.t * f.spin, 0, f.t * f.spin * 0.6)), FLY_S);
        flyMesh.setMatrixAt(fn++, tmpM);
      }
      flyMesh.count = fn;
      flyMesh.instanceMatrix.needsUpdate = true;
      glits.forEach((u, i) => {
        if (!u.on) {
          gCol[i * 3] = gCol[i * 3 + 1] = gCol[i * 3 + 2] = 0;
          return;
        }
        alive = true;
        u.a += dt * 2.2;
        u.y += u.vy * dt;
        gPos[i * 3] = u.base.x + Math.cos(u.a) * u.r;
        gPos[i * 3 + 1] = u.base.y + u.y;
        gPos[i * 3 + 2] = u.base.z + Math.sin(u.a) * u.r;
        const k = Math.sin((u.life / u.max) * Math.PI) * (0.75 + 0.25 * Math.sin(now / 60 + u.a * 5));
        gCol[i * 3] = k;
        gCol[i * 3 + 1] = k * 0.9;
        gCol[i * 3 + 2] = k * 0.6;
        u.life -= dt;
        if (u.life <= 0) u.on = false;
      });
      gGeo.attributes.position.needsUpdate = true;
      gGeo.attributes.color.needsUpdate = true;
      if (!alive) root.visible = false;
    },
  };
}
