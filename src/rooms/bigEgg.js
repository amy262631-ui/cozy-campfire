import * as THREE from 'three';
import { kit } from '../scene/bakeColors.js';
import { eggShell, eggProfile, bigEggMat } from '../scene/eggArt.js';
import { eggTuft } from './eggFestModels.js';
import { buildChick } from './chickModel.js';

/**
 * 🪺 營火旁的大彩蛋（彩蛋節）：全營地找到越多顆裂得越開；3/28 晚上 8 點孵出小雞
 *   stage(0～3) 裂到哪；hatch(幾秒前孵的)：剛好在場的人看得到整段，晚到的直接是孵好的樣子
 */
const TAU = Math.PI * 2;
const R = 0.62;
const BASE = 0.1; // 蛋放在窩裡多高
const MAT = () => (MAT.m ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.8, side: THREE.DoubleSide }));
/** 蛋殼上一條鋸齒裂縫：從哪個方向、多高開始 */
const crack = (k, a, h, n, w = 0.007) => {
  const pt = () => {
    const v = Math.acos(Math.max(-1, Math.min(1, 1 - h / 1.27))) / Math.PI;
    const r = eggProfile(v)[0] * R * 1.004;
    return new THREE.Vector3(Math.sin(a) * r, h * R, Math.cos(a) * r);
  };
  let p = pt();
  for (let i = 0; i < n; i++) {
    a += 0.13;
    h += (i % 2 ? 1 : -1) * (0.11 + 0.04 * Math.sin(i * 5 + n));
    const q = pt();
    k.add(new THREE.TubeGeometry(new THREE.LineCurve3(p, q), 1, w, 4), 0x7a5a48);
    p = q;
  }
};

export function createBigEgg() {
  const g = new THREE.Group();
  // 稻草窩
  const n = kit();
  n.cyl(0.62, 0.58, 0.1, 0xd6ab63, 0, 0.06, 0, { seg: 26 });
  for (let i = 0; i < 34; i++) {
    const a = (i / 34) * TAU;
    const q = 0.57 + (i % 3) * 0.055;
    const at = (b, r, y) => new THREE.Vector3(Math.sin(a + b) * r, y, Math.cos(a + b) * r);
    n.add(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(at(0, q, 0.08 + (i % 4) * 0.04), at(0.35, q + 0.07, 0.15 + (i % 3) * 0.03), at(0.7, q, 0.1 + (i % 4) * 0.035)), 4, 0.024, 5), [0xe3bf7c, 0xd6ab63, 0xefd29a][i % 3]);
  }
  const nest = new THREE.Mesh(n.geo(), MAT());
  g.add(nest);
  for (let i = 0; i < 4; i++) {
    const q = eggTuft();
    const a = (i / 4) * TAU + 0.5;
    q.position.set(Math.sin(a) * 0.82, 0, Math.cos(a) * 0.82);
    q.rotation.y = a;
    g.add(q);
  }
  // 整顆的
  const whole = new THREE.Group();
  whole.position.y = BASE;
  const shell = new THREE.Mesh(eggShell(R, { U: 40, V: 26 }), bigEggMat());
  const cracks = [
    [[-0.5, 1.72, 7]],
    [[0.55, 1.5, 7], [-1.6, 1.55, 8]],
    [[1.6, 1.7, 8], [2.7, 1.5, 8], [-0.2, 1.3, 5], [0.9, 1.9, 5]],
  ].map((L) => {
    const k = kit();
    for (const c of L) crack(k, ...c);
    const m = new THREE.Mesh(k.geo(), MAT());
    m.visible = false;
    whole.add(m);
    return m;
  });
  whole.add(shell);
  g.add(whole);
  // 孵開的
  const open = new THREE.Group();
  open.position.y = BASE;
  open.visible = false;
  const bowl = new THREE.Mesh(eggShell(R, { v1: 0.5, zig: 0.045, U: 66, V: 14 }), bigEggMat());
  const cap = new THREE.Mesh(eggShell(R * 0.62, { v0: 0.68, zig: 0.05, U: 55, V: 8 }).translate(0, -0.72, 0), bigEggMat());
  const chick = buildChick('shell');
  chick.scale.setScalar(1.95);
  open.add(bowl, chick);
  g.add(open, cap);
  cap.visible = false;
  g.traverse((o) => o.isMesh && ((o.castShadow = true), (o.receiveShadow = true)));
  // 蹦出來的花瓣
  const N = 46;
  const bits = new THREE.InstancedMesh(new THREE.CircleGeometry(0.06, 6), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), N);
  const col = [0xffdf8a, 0xf7a3b4, 0xa9d3f0, 0xbfe0b4, 0xffffff];
  const V = Array.from({ length: N }, (_, i) => {
    bits.setColorAt(i, new THREE.Color(col[i % 5]));
    const a = i * 2.4;
    const r = 0.5 + ((i * 7) % 11) / 8;
    return [Math.sin(a) * r, 2.6 + ((i * 5) % 9) / 5, Math.cos(a) * r, i * 1.3];
  });
  bits.visible = false;
  bits.frustumCulled = false;
  g.add(bits);

  let st = -1;
  let hatched = false;
  let poke = 0;
  let cheer = 0;
  const o = new THREE.Object3D();
  return {
    group: g,
    get hatched() {
      return hatched;
    },
    stage(s) {
      if (s === st) return;
      st = s;
      cracks.forEach((m, i) => (m.visible = i < s));
    },
    /** 摸一摸 */
    poke() {
      poke = 1;
      cheer = 1.4;
    },
    /** ago＝孵出來幾秒了（負的＝還沒；-12 秒開始一直晃） */
    update(dt, time, ago) {
      poke = Math.max(0, poke - dt * 1.1);
      cheer = Math.max(0, cheer - dt);
      if (ago < 0) {
        const soon = ago > -12 ? 1 - ago / -12 : 0;
        const beat = Math.max(0, Math.sin(time * 1.1)) ** 8 * 0.02 * Math.max(0, st); // 裂開以後，偶爾自己動一下
        whole.rotation.z = Math.sin(time * 17) * (poke * 0.07 + soon * 0.09 + beat);
        whole.rotation.x = Math.sin(time * 13) * soon * 0.05;
        whole.visible = true;
        open.visible = cap.visible = bits.visible = hatched = false;
        return;
      }
      hatched = true;
      whole.visible = false;
      open.visible = cap.visible = true;
      // 上半顆蛋殼飛出去、落在旁邊
      const u = Math.min(1, ago / 1.1);
      cap.position.set(0.98 * u, 1.0 * (1 - u) + 0.05 * u + Math.sin(u * Math.PI) * 1.2, 0.42 * u);
      cap.rotation.set(0.5 * u, 0, -0.5 * u - Math.sin(u * Math.PI) * 2);
      // 小雞彈出來
      const q = Math.min(1, ago / 0.9);
      const spring = q < 1 ? 1 - Math.cos(q * Math.PI * 2.5) * (1 - q) : 1;
      const hop = cheer > 0 ? Math.abs(Math.sin(cheer * 9)) * 0.09 : 0;
      chick.position.set(0, -0.25 + 0.72 * spring + hop + Math.sin(time * 2) * 0.008, 0.02);
      const flap = ago < 3.5 || cheer > 0 ? Math.abs(Math.sin(time * 15)) * 0.9 : Math.max(0, Math.sin(time * 0.8)) ** 12 * 0.8;
      const { head, wings } = chick.userData;
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
      head.rotation.set(Math.sin(time * 1.7) * 0.05, Math.sin(time * 0.6) * 0.3, Math.sin(time * 0.9) * 0.08);
      bits.visible = ago < 5;
      if (bits.visible) {
        for (let i = 0; i < N; i++) {
          const [x, y, z, r] = V[i];
          const t = ago;
          o.position.set(x * Math.min(t, 1.6), Math.max(0.03, 0.9 + y * t - 1.9 * t * t * (t < 1.2 ? 1 : 0.62)), z * Math.min(t, 1.6));
          o.rotation.set(r + t * 4, r + t * 3, 0);
          o.scale.setScalar(Math.max(0.001, Math.min(1, (5 - t) * 1.5)));
          o.updateMatrix();
          bits.setMatrixAt(i, o.matrix);
        }
        bits.instanceMatrix.needsUpdate = true;
      }
    },
  };
}
