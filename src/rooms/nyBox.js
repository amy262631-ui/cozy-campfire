import * as THREE from 'three';
import { NY_BOX_XZ, NY_SPARK_R } from '../game/newYear.js';
import { makeSign } from './shared.js';
import { t } from '../i18n/i18n.js';
import { glints, glintTick } from '../game/starSky.js';

/**
 * 🎆 跨年：營火旁的小木箱，插滿仙女棒（作者 12/6）。活動期間才出現；走過去按 E 拿一支／收起來
 * 模型很簡單（木箱＋幾支仙女棒＋一顆小燈），合在一個 Group，沒活動就藏起來
 */
export function createNyBox(group) {
  const g = new THREE.Group();
  g.position.set(NY_BOX_XZ.x, 0, NY_BOX_XZ.z);
  g.rotation.y = Math.atan2(-NY_BOX_XZ.x, -NY_BOX_XZ.z); // 正面朝營火
  g.visible = false;
  const wood = new THREE.MeshStandardMaterial({ color: 0xa8784a, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x6a4a2e, roughness: 0.9 });
  const box = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.5), wood);
  box.position.y = 0.21;
  box.castShadow = true;
  g.add(box);
  for (const y of [0.08, 0.34]) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.72, 0.05, 0.52), dark);
    slat.position.y = y;
    g.add(slat);
  }
  // 插著的仙女棒（細鐵絲＋上面一截灰色火藥）
  const wire = new THREE.MeshStandardMaterial({ color: 0x9a9a9a, metalness: 0.6, roughness: 0.4 });
  const powder = new THREE.MeshStandardMaterial({ color: 0x6a6460, roughness: 1 });
  for (let i = 0; i < 7; i++) {
    const x = -0.24 + (i % 4) * 0.16 + (i > 3 ? 0.08 : 0);
    const z = i > 3 ? 0.08 : -0.08;
    const tilt = (Math.random() - 0.5) * 0.3;
    const w = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.5, 4), wire);
    w.position.set(x, 0.62, z);
    w.rotation.z = tilt;
    g.add(w);
    const p = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.22, 6), powder);
    p.position.set(x - Math.sin(tilt) * 0.16, 0.73, z);
    p.rotation.z = tilt;
    g.add(p);
  }
  // 一顆暖黃小燈：晚上也找得到
  const glow = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd98a, toneMapped: false }));
  glow.position.set(0.3, 0.5, 0.2);
  g.add(glow);
  group.add(g);
  // ✨ 12/31 作者 05:39「讓箱子閃閃光芒，類似昨天星空投影」：同一種會閃的小鑽石，圍著箱子慢慢轉（整群只畫一次）
  let shine = null;
  const buildShine = () => {
    const L = [[0, 0.6, 0, 2.6, 0xffc870, 2], [0, 0.6, 0, 1.7, 0xffb050, 2], [0, 1.0, 0, 1.7, 0xff9fc8, 2]];
    const col = [0xffe08a, 0xffffff, 0xffc27a, 0xbfdcff, 0xffd3ea];
    for (let i = 0; i < 34; i++) {
      const a = i * 2.399;
      const h = (i * 0.7549) % 1; // 不能用 0.618：會跟角度同步，全擠成一條斜線
      const d = 0.88 - h * 0.36 + (i % 3) * 0.07; // 下面寬、上面收
      L.push([Math.cos(a) * d, 0.14 + h * 1.5, Math.sin(a) * d, i % 5 === 2 ? 0.66 : 0.26 + (i % 4) * 0.05, col[i % 5], 0]);
    }
    for (let i = 0; i < 40; i++) {
      const a = i * 2.399 + 1;
      const h = (i * 0.414) % 1;
      const d = 0.35 + ((i * 0.732) % 1) * 0.75;
      L.push([Math.cos(a) * d, 0.1 + h * 1.7, Math.sin(a) * d, 0.045 + (i % 3) * 0.02, col[i % 3], 1]);
    }
    const p = glints(L);
    p.renderOrder = 3;
    p.raycast = () => {};
    return p;
  };
  let sign = null; // 🪧 12/31 作者「目前樹下沒東西」：木箱太不顯眼 → 加名牌（活動期間才建）
  return {
    group: g,
    pos: NY_BOX_XZ,
    set(on) {
      g.visible = !!on;
      if (on && !sign) {
        sign = makeSign('🎇 ' + t('仙女棒'), { height: 0.24 });
        sign.position.y = 1.55;
        shine = buildShine();
        g.add(sign, shine);
      }
    },
    near(pos) {
      return g.visible && Math.hypot(pos.x - NY_BOX_XZ.x, pos.z - NY_BOX_XZ.z) < NY_SPARK_R;
    },
    update(dt, time) {
      if (!g.visible) return;
      glow.scale.setScalar(1 + 0.15 * Math.sin(time * 3));
      if (shine) {
        glintTick(time);
        shine.rotation.y = time * 0.25;
      }
    },
  };
}
