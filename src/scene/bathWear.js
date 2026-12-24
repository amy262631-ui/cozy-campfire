import * as THREE from 'three';
import { kit, softBox } from './bakeColors.js';
import { makeRadialTexture } from './textures.js';

/**
 * ♨️ 泡湯的樣子（作者 12/24）：頭上頂毛巾、臉紅紅、身上冒熱氣；喝湯上牛奶時手上拿瓶子
 *   ⚡ 形狀、材質全部人共用一份；沒有人泡湯就什麼都不建
 *   bathWear(角色).set({ towel, blush, steam })、.drink(顏色)；每幀 tickBathWear(time) 一次
 */
let S = null;
const shared = () => {
  if (S) return S;
  const k = kit();
  k.add(softBox(0.17, 0.042, 0.14, 0.5, 14), 0xffffff, 0, 0, 0);
  k.add(softBox(0.16, 0.038, 0.13, 0.5, 14), 0xffffff, 0, 0.066, -0.004);
  k.box(0.035, 0.115, 0.29, 0x7fb6d8, -0.09, 0.034, 0);
  const map = makeRadialTexture([[0, 'rgba(255,255,255,0.95)'], [0.45, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']], 48);
  S = {
    towel: k.geo(),
    towelM: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1 }),
    cheek: new THREE.CircleGeometry(0.062, 14),
    cheekM: new THREE.MeshBasicMaterial({ color: 0xff7f7a, transparent: true, opacity: 0.55, depthWrite: false }),
    puffM: [0, 1, 2].map(() => new THREE.SpriteMaterial({ map, transparent: true, depthWrite: false, opacity: 0 })),
    all: new Set(),
  };
  return S;
};
function bottle(color) {
  const k = kit();
  k.cyl(0.052, 0.052, 0.13, color, 0, 0, 0, { seg: 12 });
  k.cyl(0.03, 0.052, 0.05, color, 0, 0.09, 0, { seg: 12 });
  k.cyl(0.033, 0.033, 0.018, 0x7fb6d8, 0, 0.122, 0, { seg: 12 });
  return k.done(shared().towelM);
}

class Wear {
  constructor(ch) {
    this.ch = ch;
    this.on = {};
  }
  set({ towel = false, blush = false, steam = false }) {
    const s = shared();
    const { ch, on } = this;
    if (towel !== !!on.towel) {
      if (towel) {
        on.towel = new THREE.Mesh(s.towel, s.towelM);
        on.towel.castShadow = true;
        ch.head.add(on.towel);
      } else {
        ch.head.remove(on.towel);
        on.towel = null;
        if (ch.outfit?.head) ch.outfit.head.visible = true;
        if (ch.accessory) ch.accessory.visible = true;
      }
    }
    if (blush !== !!on.blush) {
      if (blush) {
        on.blush = new THREE.Group();
        for (const q of [-1, 1]) {
          const m = new THREE.Mesh(s.cheek, s.cheekM);
          m.position.set(q * 0.205, -0.085, 0.312);
          m.rotation.set(0.16, q * 0.58, 0);
          m.scale.set(1.15, 0.75, 1);
          m.renderOrder = 1;
          on.blush.add(m);
        }
        ch.head.add(on.blush);
      } else ch.head.remove(on.blush), (on.blush = null);
    }
    if (steam !== !!on.steam) {
      if (steam) {
        on.steam = new THREE.Group();
        s.puffM.forEach((m) => on.steam.add(new THREE.Sprite(m)));
        ch.root.add(on.steam);
      } else ch.root.remove(on.steam), (on.steam = null);
    }
    on.towel || on.blush || on.steam || on.bottle ? s.all.add(this) : s.all.delete(this);
  }
  /** 🥛 拿著瓶子喝（配合吃東西的動作，2.4 秒） */
  drink(color) {
    if (this.on.bottle) return;
    this.on.bottle = bottle(color);
    this.ch.root.add(this.on.bottle);
    this.dt = 0;
    shared().all.add(this);
  }
  tick(dt) {
    const { ch, on } = this;
    if (on.towel) {
      // 帽子先拿下來；有頭髮就放在頭髮上面
      if (ch.outfit?.head) ch.outfit.head.visible = false;
      if (ch.accessory) ch.accessory.visible = false;
      on.towel.position.set(0, ch.outfit?.hair ? 0.4 : 0.34, 0);
    }
    if (on.bottle) {
      this.dt += dt;
      ch.eatMallow.visible = ch.eatBowl.visible = false;
      const p = Math.min(1, this.dt / 0.4);
      const up = this.dt > 1.9 ? 0 : p;
      on.bottle.position.copy(ch.arms[1].position);
      on.bottle.position.x *= 1 - up * 0.6;
      on.bottle.position.y += 0.06 - up * 0.05;
      on.bottle.position.z += 0.05 + up * 0.07;
      on.bottle.rotation.x = -up * 1.25; // 瓶底往上抬，咕嚕咕嚕
      if (this.dt > 2.4) {
        ch.root.remove(on.bottle);
        on.bottle.geometry.dispose();
        on.bottle = null;
        if (!on.towel && !on.blush && !on.steam) shared().all.delete(this);
      }
    }
  }
}
const list = new WeakMap();
export function bathWear(ch) {
  let w = list.get(ch);
  if (!w) list.set(ch, (w = new Wear(ch)));
  return w;
}
/** 每幀一次（沒有人泡湯就直接結束） */
export function tickBathWear(dt, time) {
  if (!S?.all.size) return;
  for (const w of S.all) {
    if (!w.ch.root.parent) {
      S.all.delete(w); // 人已經離開了
      continue;
    }
    w.tick(dt);
    w.on.steam?.children.forEach((s, i) => {
      const p = (time * 0.32 + i / 3) % 1;
      s.position.set((i - 1) * 0.36 + Math.sin(i * 2.4 + time * 0.8) * 0.08, 0.72 + p * 0.85, 0.16);
      s.scale.setScalar(0.4 + p * 0.55);
    });
  }
  S.puffM.forEach((m, i) => (m.opacity = Math.sin(((time * 0.32 + i / 3) % 1) * Math.PI) * 0.6));
}
