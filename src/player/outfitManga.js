import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 💢 漫畫符號髮夾（作者 12/24 13:37 看模擬圖挑的 3 款：怒筋、冷汗、打瞌睡 Zzz；1/1 起一般玩家都能買）
 *   放在髮夾那一格；會輕輕動：怒筋一跳一跳、冷汗慢慢滑下來、Zzz 往上飄
 *   ⚡ 形狀和材質大家共用一份（userData.shared），戴幾個人都不多占
 *   戴帽子：高度不變、貼在帽子外面（作者 12/24 13:45）；Zzz 飄在帽子上面 → 都在 ProceduralFox 擺
 */
const V = (p) => new THREE.Vector3(...p);
const CACHE = {};
const once = (k, make) => (CACHE[k] ??= make());
const mat = (k, color, o) => once(`m_${k}`, () => Object.assign(new THREE.MeshStandardMaterial({ color, roughness: 0.4, ...o }), { userData: { shared: true } }));
const ball = (r, p, s = [1, 1, 1]) => new THREE.SphereGeometry(r, 14, 10).scale(...s).translate(...p);
const merge = (list) => {
  const g = mergeGeometries(list);
  list.forEach((x) => x.dispose());
  return g;
};
const mesh = (g, geo, m) => {
  const e = new THREE.Mesh(geo, m);
  e.userData.shared = true;
  g.add(e);
  return e;
};
/** 頭上的一點（side 左右、up 高度，弧度）→ 朝外的一格 */
function spot(g, side, up, out, tilt = 0) {
  const d = new THREE.Vector3(Math.sin(side) * Math.cos(up), Math.sin(up), Math.cos(side) * Math.cos(up));
  const e = new THREE.Group();
  e.position.set(d.x * 0.407, d.y * 0.3515, d.z * 0.37).addScaledVector(d, out);
  e.lookAt(e.position.clone().add(d));
  e.rotateZ(tilt);
  e.userData.dir = d;
  e.userData.out = out;
  g.add(e);
  (g.userData.spots ??= []).push(e);
  return e;
}
const BEND = 1.25;
const angryGeo = () => {
  const L = [];
  for (let i = 0; i < 4; i++) {
    const c = new THREE.CatmullRomCurve3([[0.022, 0.1, 0], [0.026, 0.045, 0.004], [0.045, 0.026, 0.004], [0.1, 0.022, 0]].map(V));
    const q = [new THREE.TubeGeometry(c, 16, 0.0145, 8), ball(0.0145, [0.022, 0.1, 0]), ball(0.0145, [0.1, 0.022, 0])];
    q.forEach((x) => x.rotateZ((i * Math.PI) / 2 + 0.2));
    L.push(...q);
  }
  const g = merge(L);
  // 順著頭的弧度微微彎（平平一片的話，邊邊會翹在空中）
  const pa = g.attributes.position;
  for (let i = 0; i < pa.count; i++) pa.setZ(i, pa.getZ(i) - BEND * (pa.getX(i) ** 2 + pa.getY(i) ** 2));
  g.computeVertexNormals();
  return g;
};
const dropGeo = () => merge([ball(0.047, [0, -0.03, 0], [1, 1.08, 0.75]), new THREE.ConeGeometry(0.0405, 0.1, 18).scale(1, 1, 0.75).translate(0, 0.044, 0)]);
const zGeo = () => {
  const bar = (len, y, rz) => new THREE.CapsuleGeometry(0.0135, len, 4, 8).rotateZ(rz).translate(0, y, 0);
  return merge([bar(0.07, 0.04, Math.PI / 2), bar(0.07, -0.04, Math.PI / 2), bar(0.105, 0, -0.72)]);
};

/** 🧢 高度不變，整個符號往外推到帽子、頭髮的表面外面（從外面往頭照幾條線，看最凸的地方在哪） */
export function stickOut(g, covers) {
  const head = g.parent;
  covers = covers.filter((x) => x?.parent);
  if (!head || !covers.length) return;
  head.updateWorldMatrix(true, true);
  const rc = new THREE.Raycaster();
  const FAR = 0.7;
  for (const e of g.userData.spots ?? []) {
    const d = e.userData.dir;
    const [w, up, down] = e.userData.r;
    const ux = new THREE.Vector3(1, 0, 0).applyQuaternion(e.quaternion);
    const uy = new THREE.Vector3(0, 1, 0).applyQuaternion(e.quaternion);
    const aim = head.localToWorld(d.clone()).sub(head.localToWorld(new THREE.Vector3())).normalize().negate();
    // 💧 寬帽簷下面的小水滴：往下躲到帽簷下面貼著臉，不要被推到帽簷外面掛在空中
    if (e.userData.duck) {
      const top = (dy) => {
        let m = 0;
        for (const y of [up, up / 2, 0, -down]) {
          const p = e.position.clone().addScaledVector(uy, y - dy).addScaledVector(d, FAR);
          rc.set(head.localToWorld(p.clone()), aim);
          const hit = rc.intersectObjects(covers, true).find((h) => h.object.visible && !h.object.userData.fluff);
          if (hit) m = Math.max(m, FAR - head.worldToLocal(hit.point.clone()).distanceTo(p));
        }
        return m;
      };
      if (top(0) > 0.12) for (const dy of [0.03, 0.06, 0.09, 0.12]) if (top(dy) < 0.08) { e.position.addScaledVector(uy, -dy); break; }
    }
    // 量符號底下每一點的表面有多高（h＝比符號中心高多少；沒東西就用頭皮）
    const pts = [];
    let hits = 0;
    for (let i = -2; i <= 2; i++)
      for (let j = -2; j <= 2; j++) {
        if (i * i + j * j > 5) continue; // 四個角沒有圖案
        const x = (i / 2) * w;
        const y = (j / 2) * (j > 0 ? up : down);
        const p = e.position.clone().addScaledVector(ux, x).addScaledVector(uy, y).addScaledVector(d, FAR);
        rc.set(head.localToWorld(p.clone()), aim);
        const hit = rc.intersectObjects(covers, true).find((h) => h.object.visible && !h.object.userData.fluff);
        // 沒有頭髮的地方＝頭皮；bend＝符號自己彎下去的量
        const h = hit ? FAR - head.worldToLocal(hit.point.clone()).distanceTo(p) : -e.userData.out - (x * x + y * y) * 1.3;
        hits += hit ? 1 : 0;
        pts.push([x, y, h + (e.userData.bend ?? 0) * (x * x + y * y)]);
      }
    if (!hits) continue;
    const on = pts;
    const lift = (a, b) => Math.max(...on.map(([x, y, h]) => h - a * x - b * y));
    // 🩹 12/30 作者 21:00「跟其他髮品也都要檢查」：一片平平的只有一個角碰到、其他地方懸空 → 順著表面的斜度轉一下再貼（比較貼的那種才用）
    const M = (f) => on.reduce((t, q) => t + f(q), 0) / on.length;
    const [mx, my, mh] = [M((q) => q[0]), M((q) => q[1]), M((q) => q[2])];
    const sxx = M((q) => (q[0] - mx) ** 2), syy = M((q) => (q[1] - my) ** 2), sxy = M((q) => (q[0] - mx) * (q[1] - my));
    const sxh = M((q) => (q[0] - mx) * (q[2] - mh)), syh = M((q) => (q[1] - my) * (q[2] - mh));
    const det = sxx * syy - sxy * sxy;
    let [a, b] = det > 1e-9 ? [(sxh * syy - syh * sxy) / det, (syh * sxx - sxh * sxy) / det] : [0, 0];
    const gap = (A, B) => lift(A, B) - M((q) => q[2] - A * q[0] - B * q[1]); // 平均離表面多遠
    if (Math.hypot(a, b) > 0.8 || gap(a, b) > gap(0, 0) - 0.004) a = b = 0;
    const push = Math.max(0, lift(a, b) + 0.016);
    if (a || b) e.quaternion.multiply(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), new THREE.Vector3(-a, -b, 1).normalize()));
    e.position.addScaledVector(d, Math.min(push, 0.42));
  }
}

export function buildManga(g, st) {
  if (st === 'angry') {
    const e = spot(g, -1.0, 0.36, 0.024);
    e.userData.bend = BEND;
    e.userData.r = [0.125, 0.125, 0.125]; // 符號多大：左右、往上、往下
    const m = mesh(e, once('angry', angryGeo), mat('angry', 0xe23a3a));
    const k0 = 1.05;
    // 噗通、噗通，跳兩下停一下
    g.userData.manga = (t) => {
      const c = t % 1.7;
      const p = c < 0.5 ? Math.abs(Math.sin((c / 0.5) * Math.PI * 2)) : 0;
      m.scale.setScalar(k0 * (1 + p * 0.16));
    };
  } else if (st === 'sweat') {
    const blue = mat('sweat', 0x72c4f6, { roughness: 0.1, transparent: true, opacity: 0.92 });
    const list = [[-0.98, 0.52, 1.25, 0], [-1.28, 0.28, 0.75, 1.3]].map(([s, u, k, p]) => {
      const e = spot(g, s, u, 0.045);
      e.userData.r = [0.05 * k, 0.1 * k, 0.09 * k + 0.063]; // 往下多算滑下去的那一段
      e.userData.duck = u < 0.4;
      const m = mesh(e, once('drop', dropGeo), blue);
      const w = new THREE.Mesh(once('shine', () => ball(0.011, [-0.018, -0.018, 0.031], [1, 1.6, 0.6])), mat('white', 0xffffff));
      w.userData.shared = true;
      m.add(w);
      return { m, k, p };
    });
    // 冒出來 → 慢慢滑下去一點 → 縮小、再冒一滴
    g.userData.manga = (t) => {
      for (const { m, k, p } of list) {
        const f = ((t + p) % 3.2) / 3.2;
        const grow = Math.min(1, f / 0.12) * Math.min(1, (1 - f) / 0.1);
        m.scale.setScalar(Math.max(0.02, k * grow));
        m.position.y = -Math.max(0, f - 0.3) * 0.09;
      }
    };
  } else if (st === 'zzz') {
    const vio = mat('zzz', 0x8f86d8);
    const zs = [0, 1, 2].map((i) => {
      const m = mesh(g, once('z', zGeo), vio);
      m.rotation.set(0, -0.5, 0.14);
      return m;
    });
    // 一個接一個從頭旁邊飄上去，越飄越大
    g.userData.manga = (t) => {
      zs.forEach((m, i) => {
        const f = (t / 4.5 + i / 3) % 1;
        m.position.set(-0.29 - f * 0.2 + Math.sin(f * 9) * 0.018, 0.27 + f * 0.27, 0.2 - f * 0.08);
        m.scale.setScalar(Math.max(0.02, (0.5 + f * 0.75) * Math.min(1, f / 0.1) * Math.min(1, (1 - f) / 0.14)));
      });
    };
  }
  g.userData.manga?.(1.05);
}
