import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 📎 2027/1 月票髮夾 3 款（作者 12/6 定案；clip3d.js 只接線，規範 14 另開新檔）
 *   tassel：🎀 雙色流蘇飄帶髮夾：紅＋金兩條緞帶，尾巴綁小流蘇，角色走路、跳舞時會跟著甩（會晃的部分不合併）
 *   curler：🌀 韓系空氣瀏海髮捲：夾在瀏海正前方的粉紅魔鬼氈髮捲，捲在裡面那撮頭髮跟著玩家的頭髮顏色
 *   kimono：🌺 成人式華麗和風髮飾：大朵紅山茶花＋紅色大蝴蝶結＋金鈴鐺＋紫白繩結＋垂下來的流蘇（流蘇也會晃）
 * buildExtraClip(kind, g, { add, std, hairColor })：是這裡的就做好回傳 true
 * animateClip(g, dt)：每幀讓會晃的部分跟著頭的移動甩動（簡單的彈簧：頭往哪邊動，緞帶往反方向落後一點再彈回來）
 */
const DYN = (o) => {
  o.traverse((x) => (x.userData.dyn = true)); // mergeStatic 不要合併這些（不然不會動）
  return o;
};

/** 一條會甩的緞帶：好幾節串起來（每節一個 pivot），最後一節綁流蘇 */
function ribbon(color, len, n, w, tassel) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: 0.45, side: THREE.DoubleSide });
  const root = new THREE.Group();
  let parent = root;
  const joints = [];
  const seg = len / n;
  for (let i = 0; i < n; i++) {
    const j = new THREE.Group();
    if (i) j.position.y = -seg;
    parent.add(j);
    // 緞帶不是平板：左右微微彎成弧形，每一節再扭一點點（像真的緞帶）
    const geo = new THREE.PlaneGeometry(w * (1 - i * (0.35 / n)), seg * 1.08, 4, 2);
    const pa = geo.attributes.position;
    for (let k = 0; k < pa.count; k++) {
      const x = pa.getX(k) / (w * 0.5);
      pa.setZ(k, -x * x * w * 0.06); // 只微微彎一點（太彎會像一節一節竹子）
    }
    geo.computeVertexNormals();
    const strip = new THREE.Mesh(geo, m);
    strip.position.y = -seg / 2;
    j.add(strip);
    j.rotation.x = i ? 0.035 : 0; // 自然垂下來往外飄一點點（一節一點，加起來是一條順順的弧線）
    j.userData.rx0 = j.rotation.x;
    joints.push(j);
    parent = j;
  }
  if (tassel) {
    const end = new THREE.Group();
    end.position.y = -seg;
    parent.add(end);
    const tm = new THREE.MeshStandardMaterial({ color: tassel, roughness: 0.6 });
    end.add(Object.assign(new THREE.Mesh(new THREE.SphereGeometry(w * 0.45, 10, 8), tm)));
    // 流蘇的鬚：中間一根＋外圈 8 根，微微散開、長短不一（合成一塊）
    const ths = [];
    for (let k = 0; k < 9; k++) {
      const a = (k / 8) * Math.PI * 2;
      const r = k < 8 ? 1 : 0;
      const h = 0.05 + (k % 3) * 0.005;
      const geo = new THREE.CylinderGeometry(0.0027, 0.0019, h, 4).translate(0, -h / 2, 0);
      geo.rotateZ(Math.cos(a) * 0.1 * r).rotateX(-Math.sin(a) * 0.1 * r);
      ths.push(geo.translate(Math.cos(a) * w * 0.2 * r, -0.006, Math.sin(a) * w * 0.2 * r));
    }
    end.add(new THREE.Mesh(mergeGeometries(ths), tm));
    ths.forEach((x) => x.dispose());
    joints.push(end); // 流蘇自己也是一節：會垂、會晃
  }
  return { root: DYN(root), joints, seg };
}

export function buildExtraClip(kind, g, { add, std, hairColor = 0x5a3a2a, c1, c2 }) {
  // 作者 12/6：飄帶、和風髮飾出好幾種顏色（outfits.js 每款自己的 c1、c2；沒寫就是原本的紅色）
  const swing = [];
  if (kind === 'tassel') {
    // 🎀 結：紅色小蝴蝶結，下面垂紅、金兩條緞帶
    const A = c1 ?? 0xd2302f;
    const B = c2 ?? 0xf2c14e;
    const red = std(A, { roughness: 0.45 });
    g.userData.s = 1.15;
    for (const sx of [-1, 1]) {
      const loop = add(new THREE.SphereGeometry(0.034, 14, 10), red, sx * 0.036, 0.006, 0);
      loop.scale.set(1.25, 0.8, 0.45);
      loop.rotation.z = sx * 0.25;
    }
    add(new THREE.SphereGeometry(0.017, 10, 8), std(0xffd24a, { metalness: 0.6, roughness: 0.3 }), 0, 0, 0.012);
    const a = ribbon(A, 0.18, 7, 0.034, A);
    a.root.position.set(-0.018, -0.01, 0.006);
    a.root.rotation.z = 0.12;
    g.add(a.root);
    const b = ribbon(B, 0.15, 7, 0.03, B);
    b.root.position.set(0.022, -0.01, 0.002);
    b.root.rotation.z = -0.32;
    g.add(b.root);
    swing.push(...a.joints.map((j, i) => ({ j, k: 0.22, i, n: 8 })), ...b.joints.map((j, i) => ({ j, k: 0.2, i, n: 8, ph: 1.3 })));
    g.userData.drape = [{ ...a, side: -0.1 }, { ...b, side: 0.16 }];
  } else if (kind === 'curler') {
    // 🌀 粉紅魔鬼氈髮捲（橫的），一撮頭髮從頭上捲上去（頭髮顏色跟玩家一樣）
    g.userData.fit = 'front';
    g.userData.s = 1.1;
    const roll = add(new THREE.CylinderGeometry(0.038, 0.038, 0.13, 20, 1, true), std(0xffa8c8, { roughness: 0.85, side: THREE.DoubleSide }), 0, 0.01, 0.01);
    roll.rotation.z = Math.PI / 2;
    // 魔鬼氈的小刺刺（點點）
    const dots = new THREE.MeshStandardMaterial({ color: 0xff8ab4, roughness: 1 });
    for (let k = 0; k < 24; k++) {
      const a = (k / 8) * Math.PI * 2;
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.006, 5, 4), dots);
      d.position.set(-0.05 + (k % 3) * 0.05, 0.01 + Math.cos(a) * 0.04, 0.01 + Math.sin(a) * 0.04);
      g.add(d);
    }
    const hm = std(hairColor, { roughness: 0.5 });
    // 捲在髮捲上的頭髮：幾條細細的髮絲繞在外面（看得到粉紅髮捲，也看得到頭髮捲在上面）
    for (let k = 0; k < 5; k++) {
      const band = add(new THREE.TorusGeometry(0.043, 0.006, 6, 24, Math.PI * 1.5), hm, -0.05 + k * 0.025, 0.01, 0.01);
      band.rotation.y = Math.PI / 2;
      band.rotation.x = -0.3 + k * 0.4;
    }
    // 從額頭往上捲上來的那一撮（扁扁一片，接到髮捲下面）
    const lock = add(new THREE.BoxGeometry(0.11, 0.05, 0.012), hm, 0, -0.03, -0.028);
    lock.rotation.x = -0.6;
    g.userData.hairMat = hm;
  } else if (kind === 'kimono') {
    // 🌺 成人式髮飾：後面紅色大蝴蝶結、前面大朵紅山茶花、金鈴鐺、紫白繩結、垂下來的流蘇
    g.userData.s = 1.25;
    const bowM = std(c2 ?? 0xc8202a, { roughness: 0.4 });
    for (const sx of [-1, 1]) {
      const w = add(new THREE.SphereGeometry(0.05, 14, 10), bowM, sx * 0.06, 0.02, -0.025);
      w.scale.set(1.3, 0.75, 0.35);
      w.rotation.z = sx * 0.35;
      const tail = add(new THREE.BoxGeometry(0.03, 0.07, 0.006), bowM, sx * 0.035, -0.05, -0.03);
      tail.rotation.z = sx * 0.4;
    }
    // 紫白繩結（兩條繩繞成結）
    for (const [c, oz] of [[0x8a5ad0, 0], [0xffffff, 0.006]]) {
      const knot = add(new THREE.TorusKnotGeometry(0.02, 0.004, 40, 6, 2, 3), std(c, { roughness: 0.5 }), -0.055, -0.035, 0.005 + oz);
      knot.scale.setScalar(0.9);
    }
    // 山茶花：三層紅色花瓣＋黃色花蕊
    const petal = std(c1 ?? 0xe02838, { roughness: 0.5 });
    for (const [n, r, z, s] of [[6, 0.042, 0, 1], [5, 0.028, 0.012, 0.8], [4, 0.014, 0.022, 0.6]]) {
      for (let i = 0; i < n; i++) {
        const a = (i / n) * Math.PI * 2 + z * 30;
        const p = add(new THREE.SphereGeometry(0.03 * s, 12, 8), petal, Math.cos(a) * r, Math.sin(a) * r, z);
        p.scale.set(1, 0.85, 0.4);
        p.rotation.z = a;
      }
    }
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      add(new THREE.SphereGeometry(0.0055, 6, 5), std(0xffd54a, { emissive: 0x6a4a00, emissiveIntensity: 0.3 }), Math.cos(a) * 0.012, Math.sin(a) * 0.012, 0.036);
    }
    // 小葉子
    const leaf = add(new THREE.SphereGeometry(0.025, 10, 6), std(0x2f7a45), 0.055, -0.035, -0.005);
    leaf.scale.set(1.4, 0.5, 0.3);
    leaf.rotation.z = -0.5;
    // 金鈴鐺＋流蘇（會晃）
    const gold = std(0xf2c14a, { metalness: 0.7, roughness: 0.25, emissive: 0x4a3000, emissiveIntensity: 0.3 });
    const hang = DYN(new THREE.Group());
    hang.position.set(0.035, -0.045, 0.01);
    g.add(hang);
    const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.003, 0.003, 0.05, 4), std(0x8a5ad0));
    cord.position.y = -0.025;
    hang.add(cord);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.016, 12, 10), gold);
    bell.position.y = -0.058;
    hang.add(bell);
    const slit = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.003, 0.004), std(0x5a3a00));
    slit.position.set(0, -0.064, 0.014);
    hang.add(slit);
    const t2 = ribbon(0xffffff, 0.1, 5, 0.016, 0x8a5ad0);
    t2.root.position.set(-0.03, -0.04, 0.004);
    g.add(t2.root);
    swing.push({ j: hang, k: 0.6, i: 0, n: 1 }, ...t2.joints.map((j, i) => ({ j, k: 0.25, i, n: 6 })));
    g.userData.drape = [{ ...t2, side: -0.12 }, { root: hang, joints: [hang], seg: 0.075, side: 0.08 }];
    hang.traverse((x) => (x.userData.dyn = true));
  } else return false;
  g.userData.swing = swing;
  return true;
}

/**
 * 🎀 12/30 作者 20:50「流蘇有點僵硬，是否能更自然往下」：緞帶原本照髮夾的角度往外伸 → 照重力往下垂，
 *   順著頭（頭髮）的弧度滑下來，過了最寬的地方就直直往下。戴上去的時候算一次，存成每一節平常的角度（q0），晃動加在上面
 */
export function drapeClip(g, hairObj) {
  const head = g.parent;
  if (!g.userData.drape || !head) return;
  head.updateWorldMatrix(true, true);
  g.updateMatrix();
  const rc = new THREE.Raycaster();
  const o0 = head.localToWorld(new THREE.Vector3());
  const V = () => new THREE.Vector3();
  /** 頭的中心往 d 方向，頭（或頭髮）的表面有多遠 */
  const surf = (d) => {
    let r = 1 / Math.hypot(d.x / 0.407, d.y / 0.3515, d.z / 0.37);
    if (hairObj?.parent) {
      rc.set(o0, head.localToWorld(d.clone()).sub(o0).normalize());
      for (const h of rc.intersectObject(hairObj, true)) if (h.object.visible) r = Math.max(r, head.worldToLocal(h.point.clone()).length());
    }
    return r;
  };
  const m4 = new THREE.Matrix4();
  for (const { root, joints, seg, side } of g.userData.drape) {
    if (root !== joints[0]) root.rotation.set(0, 0, 0);
    let p = root.position.clone().applyMatrix4(g.matrix);
    const L = seg * g.scale.x;
    let par = g.quaternion.clone();
    let dir = V();
    joints.forEach((j, i) => {
      const u = i / Math.max(1, joints.length - 1);
      const out = p.clone().setY(0).normalize();
      const sideways = V().crossVectors(new THREE.Vector3(0, 1, 0), out);
      const want = new THREE.Vector3(0, -1, 0).addScaledVector(sideways, side * (1 - u * 0.7)).normalize();
      const q = p.clone().addScaledVector(want, L);
      for (let k = 0; k < 5; k++) {
        const d = q.clone().normalize();
        const r = surf(d) + 0.016 + 0.018 * u;
        if (q.length() >= r) break;
        q.copy(d.multiplyScalar(r));
        q.sub(p).setLength(L).add(p);
      }
      const now = q.clone().sub(p).normalize();
      if (i) now.lerp(dir, 0.35).normalize(); // 前後兩節不要突然折一下
      dir = now;
      const y = dir.clone().negate();
      const x = V().crossVectors(y, out).normalize();
      const Q = new THREE.Quaternion().setFromRotationMatrix(m4.makeBasis(x, y, V().crossVectors(x, y)));
      j.userData.q0 = par.clone().invert().multiply(Q);
      par = Q;
      p = p.clone().addScaledVector(dir, L);
    });
  }
}

/** 每幀：頭往哪邊動，緞帶、流蘇往反方向甩一下再彈回來（每個人自己的，不用網路） */
const _p = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
export function animateClip(g, dt) {
  dt = Math.min(dt, 1 / 30); // 很卡的時候（一秒幾格）彈簧不要爆掉
  const sw = g.userData.swing;
  if (!sw?.length) return;
  const st = (g.userData.phys ??= { last: null, vx: 0, vy: 0, ax: 0, az: 0, wx: 0, wz: 0 });
  g.getWorldPosition(_p);
  if (st.last && dt > 0) {
    // 頭的移動換成髮夾自己的方向（左右、前後）
    const v = _p.clone().sub(st.last).divideScalar(Math.max(dt, 1 / 120));
    g.getWorldQuaternion(_q);
    v.applyQuaternion(_q.invert());
    const tx = THREE.MathUtils.clamp(v.x * 0.35, -0.9, 0.9);
    const tz = THREE.MathUtils.clamp(-v.z * 0.35, -0.9, 0.9) + THREE.MathUtils.clamp(-v.y * 0.15, -0.4, 0.4);
    // 彈簧＋阻尼
    st.wz += ((tx - st.az) * 60 - st.wz * 7) * dt;
    st.wx += ((tz - st.ax) * 60 - st.wx * 7) * dt;
    st.az += st.wz * dt;
    st.ax += st.wx * dt;
  }
  st.last = (st.last ?? new THREE.Vector3()).copy(_p);
  // 每一節自己一個彈簧，越尾巴越軟、越慢跟上（甩出去會像緞帶一樣一節一節彎，不是一根棍子）
  const t = performance.now() / 1000;
  for (const q of sw) {
    const soft = 1 - (q.i ?? 0) / Math.max(1, q.n ?? 1); // 根部 1 → 尾巴接近 0
    const stiff = 35 + 45 * soft;
    q.vz = (q.vz ?? 0) + ((st.az * q.k - (q.z ?? 0)) * stiff - (q.vz ?? 0) * 6) * dt;
    q.vx = (q.vx ?? 0) + ((st.ax * q.k - (q.x ?? 0)) * stiff - (q.vx ?? 0) * 6) * dt;
    q.z = (q.z ?? 0) + q.vz * dt;
    q.x = (q.x ?? 0) + q.vx * dt;
    // 沒在動的時候：一陣小風從根部往尾巴傳過去，輕輕飄
    const wave = Math.sin(t * 2.2 - (q.i ?? 0) * 0.8 + (q.ph ?? 0)) * 0.05 * (1.2 - soft);
    if (q.j.userData.q0) {
      if (q.x > 0.02) (q.x = 0.02), (q.vx = Math.min(0, q.vx)); // 往裡面甩會碰到頭 → 停住
      q.j.quaternion.setFromEuler(_e.set(q.x + Math.min(0, wave * 0.5), 0, q.z + wave)).premultiply(q.j.userData.q0);
      continue;
    }
    q.j.rotation.z = q.z + wave;
    q.j.rotation.x = (q.j.userData.rx0 ?? 0) + q.x + wave * 0.5;
  }
}
