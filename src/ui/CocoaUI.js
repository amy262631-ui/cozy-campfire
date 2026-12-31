/**
 * ☕ 請新朋友喝熱可可（規則 game/cocoa.js、伺服器 handlers/cocoa.js）
 *   老朋友看得到：今天剛來的新朋友（第一次來的這一趟）頭上有馬克杯，走近變成「☕ 請他喝」；按了兩個人一起捧著喝、冒 💕
 *   main.js 只呼叫一次 setupCocoa(...)，每幀 update()
 */
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { COCOA_NEAR, COCOA_WAIT } from '../game/cocoa.js';

const SEE = 9; // 多遠看得到頭上的馬克杯
/** 馬克杯圖案（作者 12/31 選 B：圓圈裡畫馬克杯；自己畫的，每支手機都長一樣） */
const MUG = `<svg viewBox="0 0 40 40" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round" stroke-width="2.2" opacity=".85"><path d="M13 9c-2.5-3 2-4 0-7"/><path d="M21 9c-2.5-3 2-4 0-7"/></g><path d="M29 18h3.5a5 5 0 0 1 0 11H28" fill="none" stroke="#e9bf86" stroke-width="3.2"/><path d="M5 15h25v14a7 7 0 0 1-7 7H12a7 7 0 0 1-7-7z" fill="#fff1d8" stroke="#a8703c" stroke-width="1.8"/><ellipse cx="17.5" cy="15" rx="12.5" ry="3.6" fill="#6a3f26" stroke="#a8703c" stroke-width="1.8"/><rect x="10" y="10.5" width="6.5" height="5.5" rx="1.8" fill="#fff" transform="rotate(-10 13 13)"/><rect x="18" y="10.8" width="6.2" height="5.2" rx="1.8" fill="#ffd9e2" transform="rotate(12 21 13)"/><path d="M17.5 31c-6-4-4.6-7.6-2.2-7.6 1.300 0 2.200 1.300 2.200 1.300s.9-1.300 2.200-1.300c2.400 0 3.800 3.600-2.200 7.600z" fill="#f0788c"/></svg>`;

export function setupCocoa({ camera, bubbles, net, hud, audio, player, remotes, actions, isNew, walking, tipOnce, setHome, covered }) {
  const V = new THREE.Vector3();
  const can = new Map(); // 新朋友 id → 我還能不能請他（第一次看到時問伺服器一次）
  let sipAt = -1e9; // 上次被請喝是什麼時候
  let near = [];
  let nextAt = 0;
  let busy = false;

  const give = async (id) => {
    if (busy) return;
    busy = true;
    const r = await net.request('cocoaGive', { to: id });
    busy = false;
    if (r?.ok || r?.reason === 'again' || r?.reason === 'end') can.set(id, false);
    if (r?.ok) return;
    const why = { again: t('你請過他了 ☕'), far: t('再走近一點 ☕') };
    hud.toast(why[r?.reason] ?? t('等一下再試'), 2500);
  };

  const pills = [0, 1, 2].map(() => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hand-join cocoa-pill';
    b.hidden = true;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => (e.stopPropagation(), b._id && (b._close ? give(b._id) : hud.toast(t('再走近一點 ☕'), 2000))));
    document.getElementById('ui').appendChild(b);
    return b;
  });

  const dist = (r) => Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z);
  const pick = () => {
    if (isNew() || !['free', 'sofa'].includes(actions.state)) return (near = []);
    const news = [...remotes.players.values()].filter((r) => r.cf && dist(r) < SEE);
    for (const { id } of news)
      if (!can.has(id)) {
        can.set(id, false);
        net.request('cocoaCan', { to: id }).then((r) => (r ? can.set(id, !!r.ok) : can.delete(id)));
      }
    near = news.filter((r) => can.get(r.id)).sort((a, b) => dist(a) - dist(b)).slice(0, 3);
    if (near.length) tipOnce('cocoa', t('☕ 頭上有馬克杯的是第一次來的新朋友，走近請他喝一杯熱可可吧'));
  };

  function update() {
    const now = performance.now();
    if (now > nextAt) {
      nextAt = now + 300;
      pick();
      drinkLater(now);
    }
    pills.forEach((b, i) => {
      const r = near[i];
      let show = !!r?.group.parent && !!can.get(r.id);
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
      if (b._close !== close) {
        b._close = close;
        b.innerHTML = close ? `${MUG}<span>${t('請他喝')}</span>` : MUG;
        b.setAttribute('aria-label', t('請他喝'));
        b.classList.toggle('far', !close);
      }
      b._id = r.id;
      b.style.transform = `translate(${((V.x + 1) / 2) * innerWidth}px, ${((1 - V.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    });
  }

  net.on('cocoaOn', ({ id } = {}) => {
    const r = remotes.get(id);
    if (r) (r.cf = 1), can.delete(id); // 剛做完新手任務：重新問一次能不能請
  });
  /** 能好好喝的時候：沒在釣魚、烤東西、走路，也沒有視窗蓋著 */
  const calm = () => ['free', 'sofa'].includes(actions.state) && !walking() && !covered();
  let later = []; // 忙的時候被請：先記著，停下來再喝（作者 12/31 16:44：任務中、釣魚中被請沒感受）
  net.on('cocoa', (d = {}) => {
    if (d.to === net.id && !calm()) return void later.push({ d, end: performance.now() + COCOA_WAIT });
    drink(d);
  });
  function drinkLater(now) {
    if (!later.length) return;
    if (calm() || now > later[0].end) drink(later.shift().d);
  }
  const drink = ({ from, to, fn, tn, by }) => {
    const me = net.id === to ? from ?? 'bear' : net.id === from ? to : null; // 熊老闆不在這張地圖：from 是空的
    for (const id of [from, to]) {
      const ch = id === net.id ? player.character : remotes.get(id)?.character;
      ch?.sipCocoa?.();
      setTimeout(() => (id === net.id || remotes.get(id)) && bubbles.show(id === net.id ? 'self' : id, '💕', { emoji: true }), 1500);
    }
    if (!me) return;
    // 正在走路帶路、釣魚、烤棉花糖：不打斷，只說一聲
    // 很多人一起請的時候，8 秒內不重複喝（不然新朋友一直被定住不能走）
    if (['free', 'sofa'].includes(actions.state) && !walking() && (net.id === from || performance.now() - sipAt > 8000)) {
      if (net.id === to) sipAt = performance.now();
      const o = remotes.get(me);
      if (o && actions.state === 'free') player.rotationY = Math.atan2(o.pos.x - player.position.x, o.pos.z - player.position.z); // 面對面喝
      actions.eatDish(0x6a3f26);
      player.character.sipCocoa?.();
    }
    audio.sfx('plop');
    const LINE = {
      lulu: () => t('🏕️ 露露請你喝熱可可：「星星很亮，配熱的剛剛好」'),
      oak: () => t('🏕️ 小橡請你喝熱可可：「柴我來撿，你先暖暖手」'),
      bear: () => (from ? t('🐻 熊老闆請你喝熱可可：「第一次來吧？暖暖身子！」') : t('🐻 熊老闆託人送來一杯熱可可：「第一次來吧？暖暖身子！」')),
    }[by];
    if (LINE) return void hud.toast(LINE(), 5500);
    hud.toast(net.id === to ? t('☕ {name} 請你喝熱可可，歡迎來到營地！', { name: fn }) : t('☕ 你請 {name} 喝了熱可可', { name: tn }), 4500);
  };

  // 第一次被請：杯子留給他（喝完再說，不跟上一句疊在一起）
  net.on('cocoaMug', ({ home } = {}) => {
    if (home) setHome(home);
    const say = () => {
      if (later.length || performance.now() - sipAt < 5500) return void setTimeout(say, 2000); // 還沒喝到、剛喝：喝完再說
      audio.sfx('bell');
      hud.toast(home?.tent ? t('☕ 杯子送你留作紀念！回帳篷按「🛠️ 布置」擺出來') : t('☕ 杯子送你留作紀念！有了自己的帳篷，就能擺在家裡'), 6000);
    };
    setTimeout(say, 6000);
  });

  return { update };
}
