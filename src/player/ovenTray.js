import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

/**
 * 🥧 穿廚師造型、用小烤箱烤好（作者 12/24 11:00「圍裙 動作可以」）：
 *   戴隔熱手套（跟圍裙同色）→ 端出烤盤 → 小跳兩下 → 舉高展示；金黃版冒 ✨、烤焦冒黑煙；4 秒，做完全部清掉
 *   fox：ProceduralFox；q：1 普通、2 金黃版、3 烤焦；apron：{ c1, c2, deco }
 *   回傳跟 makeStir 一樣的 { update(dt) → false 表示做完了 }，多一個 hands／e（兩隻手要放哪、放多少）
 */
const DUR = 4;
const ease = (k) => k * k * (3 - 2 * k);
const step = (t, a, b) => ease(Math.min(1, Math.max(0, (t - a) / (b - a))));

export function makeTray(fox, q = 1, apron = {}) {
  const arms = fox.arms;
  if (!arms?.[1]) return null;
  const body = arms[1].parent;
  const trash = [];
  const keep = (x) => (trash.push(x), x);
  const mat = (color, more) => keep(new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...more }));
  const burnt = q === 3;

  // 烤盤：底＋四邊，合成一個
  const box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z);
  const parts = [box(0.32, 0.014, 0.21, 0, 0, 0), box(0.34, 0.035, 0.014, 0, 0.01, 0.105), box(0.34, 0.035, 0.014, 0, 0.01, -0.105), box(0.014, 0.035, 0.21, 0.165, 0.01, 0), box(0.014, 0.035, 0.21, -0.165, 0.01, 0)];
  const trayG = keep(mergeGeometries(parts));
  parts.forEach((g) => g.dispose());
  const tray = new THREE.Group();
  tray.add(new THREE.Mesh(trayG, mat(0x4a4d55, { roughness: 0.45, metalness: 0.4 })));

  // 小甜點：派皮＋鼓鼓的上面＋一顆莓果
  const crust = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.085, 0.068, 0.045, 18)), mat(burnt ? 0x2c211b : 0xb9793a));
  crust.position.y = 0.03;
  const top = new THREE.Mesh(keep(new THREE.SphereGeometry(0.078, 18, 8, 0, Math.PI * 2, 0, Math.PI / 2)), mat(burnt ? 0x1a1512 : q === 2 ? 0xffc247 : 0xf0b558));
  top.position.y = 0.05;
  top.scale.y = 0.55;
  const berry = new THREE.Mesh(keep(new THREE.SphereGeometry(0.02, 10, 8)), mat(burnt ? 0x120e0c : 0xc8324a, { roughness: 0.4 }));
  berry.position.y = 0.1;
  tray.add(crust, top, berry);
  tray.position.set(0, 0.3, 0.3);
  body.add(tray);

  // 隔熱手套：跟圍裙同色（格紋圍裙就是格紋手套），手腕一圈配色邊
  let tex = null;
  if (apron.deco === 'check') {
    const cv = document.createElement('canvas');
    cv.width = cv.height = 32;
    const c = cv.getContext('2d');
    c.fillStyle = `#${new THREE.Color(apron.c1).getHexString()}`;
    c.fillRect(0, 0, 32, 32);
    c.fillStyle = 'rgba(255,255,255,0.45)';
    c.fillRect(0, 0, 16, 32);
    c.fillRect(0, 0, 32, 16);
    tex = keep(new THREE.CanvasTexture(cv));
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 4);
  }
  const cloth = mat(tex ? 0xffffff : apron.c1 ?? 0xc9a27e, { map: tex, roughness: 0.95 });
  const trim = mat(apron.c2 ?? 0x8a6a48, { roughness: 0.95 });
  const palmG = keep(new THREE.SphereGeometry(0.092, 14, 10));
  const thumbG = keep(new THREE.SphereGeometry(0.036, 10, 8));
  const cuffG = keep(new THREE.TorusGeometry(0.066, 0.02, 8, 18));
  const gloves = arms.slice(0, 2).map((a, i) => {
    const g = new THREE.Group();
    const s = i ? -1 : 1; // 大拇指朝內、扣在烤盤上面
    const palm = new THREE.Mesh(palmG, cloth);
    palm.scale.set(0.9, 0.85, 1.12);
    const thumb = new THREE.Mesh(thumbG, cloth);
    thumb.position.set(s * 0.05, 0.062, 0.03);
    const cuff = new THREE.Mesh(cuffG, trim);
    cuff.position.set(-s * 0.02, -0.015, -0.07);
    g.add(palm, thumb, cuff);
    g.scale.set(1 / a.scale.x, 1 / a.scale.y, 1 / a.scale.z); // 手是壓扁的球，抵銷
    a.add(g);
    return g;
  });

  // 熱氣（烤焦＝黑煙）、金黃版的小星星
  const puffG = keep(new THREE.SphereGeometry(0.03, 8, 6));
  const starG = keep(new THREE.OctahedronGeometry(0.022));
  const puffs = Array.from({ length: 5 }, (_, i) => {
    const m = new THREE.Mesh(puffG, keep(new THREE.MeshBasicMaterial({ color: burnt ? 0x2a2522 : 0xffffff, transparent: true, opacity: 0, depthWrite: false })));
    m.userData = { p: i / 5, x: ((i * 7) % 5) / 5 - 0.4 };
    tray.add(m);
    return m;
  });
  const starM = q === 2 ? keep(new THREE.MeshBasicMaterial({ color: 0xffe27a })) : null;
  const stars = starM ? Array.from({ length: 6 }, () => tray.add(new THREE.Mesh(starG, starM)) && tray.children[tray.children.length - 1]) : [];

  const hands = [new THREE.Vector3(), new THREE.Vector3()];
  const hops = burnt ? [] : [0.8, 1.4]; // 烤焦就不跳了
  let t = 0;
  const me = {
    hands,
    e: 0,
    update(dt) {
      t += dt;
      const out = step(t, 0, 0.5); // 端出來
      const up = step(t, 1.9, 2.4) * (1 - step(t, 3.5, 3.9)); // 舉高展示
      const end = step(t, 3.7, DUR); // 收起來
      me.e = step(t, 0, 0.3) * (1 - end);
      const shake = burnt ? Math.sin(t * 22) * 0.006 : 0;
      tray.position.set(shake, 0.36 + up * 0.13, 0.36 + out * 0.17 + up * 0.03);
      tray.rotation.x = 0.12 + up * 0.38; // 舉高時往前斜，給大家看
      tray.scale.setScalar(Math.max(0.01, step(t, 0, 0.25) * (1 - end)));
      hands.forEach((h, i) => h.set((i ? 0.19 : -0.19) + shake, tray.position.y - 0.02, tray.position.z - 0.03));
      const gs = Math.max(0.01, step(t, 0, 0.2) * (1 - end));
      gloves.forEach((g, i) => g.scale.set(gs / arms[i].scale.x, gs / arms[i].scale.y, gs / arms[i].scale.z));
      if (hops.length && t >= hops[0]) {
        hops.shift();
        fox.hop?.();
      }
      for (const m of puffs) {
        const f = (t * 0.7 + m.userData.p) % 1;
        m.position.set(m.userData.x * 0.12 + Math.sin(f * 6 + m.userData.p * 9) * 0.02, 0.1 + f * 0.26, 0);
        m.scale.setScalar(0.7 + f * (burnt ? 1.9 : 1.2));
        m.material.opacity = (burnt ? 0.75 : 0.5) * Math.sin(f * Math.PI) * (1 - end);
      }
      stars.forEach((m, i) => {
        const a = (i / 6) * Math.PI * 2 + t * 1.6;
        m.position.set(Math.cos(a) * 0.17, 0.12 + Math.sin(t * 4 + i * 2) * 0.05, Math.sin(a) * 0.12);
        m.scale.setScalar(0.4 + Math.abs(Math.sin(t * 5 + i * 1.7)));
        m.rotation.y = t * 3;
      });
      if (t < DUR) return true;
      tray.removeFromParent();
      gloves.forEach((g) => g.removeFromParent());
      for (const x of trash) x.dispose(); // 🧹 烤很多次也不會越來越占記憶體
      return false;
    },
  };
  return me;
}
