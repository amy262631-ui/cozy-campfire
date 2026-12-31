/**
 * ☕ 請新朋友喝熱可可（規則 game/cocoa.js、伺服器 handlers/cocoa.js）
 *   老朋友看得到：今天剛來的新朋友頭上有 ☕，走近變成「☕ 請他喝」；按了兩個人一起捧著喝、冒 💕
 *   main.js 只呼叫一次 setupCocoa(...)，每幀 update()
 */
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { COCOA_NEAR } from '../game/cocoa.js';

const SEE = 9; // 多遠看得到頭上的 ☕

export function setupCocoa({ camera, bubbles, net, hud, audio, player, remotes, actions, isNew, walking, tipOnce }) {
  const V = new THREE.Vector3();
  const given = new Set(); // 這次進來請過的人（伺服器也會擋）
  let near = [];
  let nextAt = 0;
  let busy = false;

  const give = async (id) => {
    if (busy) return;
    busy = true;
    const r = await net.request('cocoaGive', { to: id });
    busy = false;
    if (r?.ok) return given.add(id);
    if (r?.reason === 'again' || r?.reason === 'full') given.add(id);
    const why = { again: t('你今天請過他了 ☕'), full: t('他今天喝飽了，下次再請別的新朋友 ☕'), far: t('再走近一點 ☕') };
    hud.toast(why[r?.reason] ?? t('等一下再試'), 2500);
  };

  const pills = [0, 1, 2].map(() => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hand-join cocoa-pill';
    b.hidden = true;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => (e.stopPropagation(), b._id && b._close && give(b._id)));
    document.getElementById('ui').appendChild(b);
    return b;
  });

  const dist = (r) => Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z);
  const pick = () => {
    if (isNew() || !['free', 'sofa'].includes(actions.state)) return (near = []);
    near = [...remotes.players.values()].filter((r) => r.cf > 0 && !given.has(r.id) && dist(r) < SEE).sort((a, b) => dist(a) - dist(b)).slice(0, 3);
    if (near.length) tipOnce('cocoa', t('☕ 頭上有 ☕ 的是今天剛來的新朋友，走近請他喝一杯熱可可吧'));
  };

  function update() {
    const now = performance.now();
    if (now > nextAt) {
      nextAt = now + 300;
      pick();
    }
    pills.forEach((b, i) => {
      const r = near[i];
      let show = !!r?.group.parent && !given.has(r.id);
      if (show) {
        // 跟「🤝 加入」同一個位置：名字、稱號上面，說話時再放到泡泡上面
        V.copy(r.group.position);
        V.y += (r.tag.position.y + r.tag.scale.y / 2) * r.group.scale.y + (r.ht ? 0.34 : 0.07);
        const say = bubbles?.items.get(r.id);
        if (say) V.y = Math.max(V.y, say.sprite.position.y + say.sprite.scale.y / 2 + 0.05);
        V.project(camera);
        if (((1 - V.y) / 2) * innerHeight < 175) V.copy(r.group.position).setY(r.group.position.y - 0.35).project(camera); // 太靠近上面的選單：改放腳邊
        show = V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95;
      }
      if (b.hidden === show) b.hidden = !show;
      if (!show) return;
      const close = dist(r) < COCOA_NEAR;
      if (b._close !== close || !b._l) {
        b._close = close;
        b.textContent = b._l = close ? t('☕ 請他喝') : '☕';
        b.classList.toggle('far', !close);
      }
      b._id = r.id;
      b.style.transform = `translate(${((V.x + 1) / 2) * innerWidth}px, ${((1 - V.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    });
  }

  net.on('cocoa', ({ from, to, fn, tn, left } = {}) => {
    const r = remotes.get(to);
    if (r) r.cf = left;
    const me = net.id === to ? from : net.id === from ? to : null;
    for (const id of [from, to]) {
      const ch = id === net.id ? player.character : remotes.get(id)?.character;
      ch?.sipCocoa?.();
      setTimeout(() => (id === net.id || remotes.get(id)) && bubbles.show(id === net.id ? 'self' : id, '💕', { emoji: true }), 1500);
    }
    if (!me) return;
    // 正在走路帶路、釣魚、烤棉花糖：不打斷，只說一聲
    if (['free', 'sofa'].includes(actions.state) && !walking()) {
      const o = remotes.get(me);
      if (o && actions.state === 'free') player.rotationY = Math.atan2(o.pos.x - player.position.x, o.pos.z - player.position.z); // 面對面喝
      actions.eatDish(0x6a3f26);
      player.character.sipCocoa?.();
    }
    audio.sfx('plop');
    hud.toast(net.id === to ? t('☕ {name} 請你喝熱可可，歡迎來到營地！', { name: fn }) : t('☕ 你請 {name} 喝了熱可可', { name: tn }), 4500);
  });

  return { update };
}
