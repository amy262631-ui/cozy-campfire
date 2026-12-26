/**
 * 🐿️ 4 月松鼠搗蛋：前端接線（規則 game/squirrel.js；4/2～4/5，4/6 起留一隻）
 *   main.js 只呼叫一次 setupSquirrels(...)；update 每幀、prompt／hint／interact 在松鼠旁邊時比房間自己的先
 */
import { t } from '../i18n/i18n.js';
import { sqOn, sqPetOn, sqNut, sqCount, SQ_ROOMS, SQ_THINGS, SQ_DAY, SQ_FLEE, SQ_THROW, SQ_RING } from '../game/squirrel.js';
import { createSquirrelLayer } from '../rooms/squirrelLayer.js';

const pic = (i) => `/pics/sq/${SQ_THINGS[i].id}.webp`;
const STUMP = 2.6; // 站在大樹樁多近可以聽牠們說話

export function setupSquirrels({ net, hud, audio, actions, player, scene, tipOnce, popEmoji, roomId, zone, busyRoom, groundY, getBasket, setBasket, holding, roomHas }) {
  const open = () => sqOn() || sqPetOn();
  let layer = null;
  let at = ''; // 現在的松鼠是哪個地方的
  let M = null; // { n 今天幾樣, g 拿過哪幾樣, camp, goal, fam }
  let fed = false;
  let busy = false;
  let wait = 0;
  let nearT = 0;
  let sayN = 0;

  // ---------- 找回一樣：下面跳一張小卡 ----------
  const card = document.createElement('div');
  card.className = 'sq-card';
  card.hidden = true;
  (document.getElementById('ui') ?? document.body).append(card);
  let cardT = 0;
  const show = (i) => {
    const c = sqCount(M.g);
    card.innerHTML = `<b>${i == null ? t('🐿️ 松鼠偷走的東西') : t('🐿️ 找回{name}了！', { name: t(SQ_THINGS[i].zh) })}</b>
      <div class="sq-row">${SQ_THINGS.map((x, k) => `<i class="${M.g & (1 << k) ? 'on' : ''}${k === i ? ' new' : ''}"><img src="${pic(k)}" alt=""></i>`).join('')}</div>
      <small>${c >= SQ_THINGS.length ? t('8 樣都找回來了') : t('找回 {n}／8 樣，集滿有稱號', { n: c })}　·　${t('今天 {n}／{m}', { n: M.n, m: SQ_DAY })}</small>
      <div class="sq-camp"><span style="width:${Math.min(100, (M.camp / M.goal) * 100)}%"></span><em>${t('全營地一起 {n}／{m}', { n: Math.min(M.camp, M.goal), m: M.goal })}</em></div>`;
    card.hidden = false;
    clearTimeout(cardT);
    cardT = setTimeout(() => (card.hidden = true), 6500);
  };
  card.addEventListener('click', () => (card.hidden = true));
  const got = (i, me) => {
    const was = sqCount(M?.g ?? 0);
    M = me;
    audio.sfx(sqCount(M.g) >= 8 && was < 8 ? 'daikichi' : 'bell');
    popEmoji('🐿️');
    show(i);
  };

  // ---------- 進到一張地圖：拿一次清單 ----------
  const key = () => `${roomId()}|${roomId() === 'campground' ? zone() : ''}`;
  async function load(force = false) {
    const k = key();
    if (!open() || !net.online || busyRoom() || (k === at && !force)) return;
    at = k;
    layer ??= createSquirrelLayer(scene, groundY);
    layer.clear();
    const id = roomId();
    const need = (sqOn() && SQ_ROOMS[id]) || (sqPetOn() && id === 'forest_main');
    if (!need) return;
    const r = await net.request('sqInfo').catch(() => null);
    if (key() !== k) return;
    if (!r?.ok || r.room !== id) return void (at = '');
    M = r.me;
    fed = r.fed;
    layer.enter(id);
    if (r.on) {
      layer.rows(r.l);
      tipOnce('sq1', t('🐿️ 松鼠把營地的東西偷走了！看到扛著紅包袱的松鼠，走過去看看'));
    }
    layer.family(id === 'mist_forest' && M.fam);
    layer.pet(id === 'forest_main' && sqPetOn());
  }
  net.on('sq', ({ l, end } = {}) => {
    if (!layer?.room) return;
    if (end) return void ((at = ''), layer.clear());
    layer.rows(l ?? []);
  });
  net.on('sqGot', ({ i, me } = {}) => me && got(i, me));
  net.on('sqHappy', ({ x, z } = {}) => roomId() === 'forest_main' && layer?.happy({ x, z }));
  net.on('joined', () => (at = ''));

  // ---------- 按 E ----------
  const why = (k) =>
    ({
      full: t('🐿️ 今天找回 {n} 樣了，明天再來追', { n: SQ_DAY }),
      need: t('🌰 身上沒有堅果。去 🍄 迷霧森林採橡實，或牽著朋友的手一起圍住牠'),
      gone: t('🐿️ 牠跑掉了，再試一次'),
      far: t('再靠近一點'),
      alone: t('🤝 牽著手的朋友也要在旁邊'),
    })[k] ?? t('沒有成功，再試一次');
  const face = (o) => Math.atan2(o.x - player.position.x, o.z - player.position.z);
  async function nut(o) {
    if (M?.n >= SQ_DAY) return hud.toast(why('full'), 3000);
    if (!sqNut(getBasket())) return hud.toast(why('need'), 4500);
    if (!actions.perform('snowCheer', 0.7, face(o))) return;
    busy = true;
    const r = await net.request('sqNut', { k: o.k }).catch(() => null);
    if (!r?.ok) return (busy = false), hud.toast(why(r?.reason), 3000);
    setBasket(r.basket);
    audio.sfx('tap');
    layer.toss(player.position, o);
    setTimeout(() => ((busy = false), got(r.i, r.me)), 1500);
  }
  async function ring(o) {
    if (!actions.perform('snowCheer', 0.9, face(o))) return;
    busy = true;
    const r = await net.request('sqRing', { k: o.k }).catch(() => null);
    busy = false;
    if (!r?.ok) return hud.toast(why(r?.reason), 3000);
    if (r.i == null) return (M = r.me), hud.toast(t('🤝 圍住牠了！你今天已經找回 {n} 樣，這次幫朋友拿', { n: SQ_DAY }), 3500);
    got(r.i, r.me);
  }
  async function feed() {
    if (!sqNut(getBasket())) return hud.toast(t('🌰 身上沒有堅果。去 🍄 迷霧森林採橡實來餵牠'), 3500);
    if (!actions.perform('snowCheer', 0.7, face(layer.petPos))) return;
    busy = true;
    const r = await net.request('sqFeed').catch(() => null);
    busy = false;
    if (!r?.ok) return hud.toast(r?.reason === 'full' ? t('🐿️ 今天餵過了，牠肚子圓圓的') : why(r?.reason), 2500);
    fed = true;
    setBasket(r.basket);
    audio.sfx('catch');
    hud.toast(t('🐿️ 牠好開心，轉了好幾圈！'), 3000);
  }
  const say = () => {
    const L = [t('🐿️「對不起，拿了大家的東西⋯⋯」'), t('🐿️「我們只是想幫寶寶蓋一個溫暖的家。」'), t('🐿️「東西都還你們了，以後可以當朋友嗎？」')];
    hud.toast(L[sayN++ % L.length], 4500);
    if (sayN % L.length === 0) setTimeout(() => show(null), 1500);
    audio.sfx('tap');
  };
  /** 現在按下去會做什麼：[圖示, 手機按鈕的字, 提示, 動作] */
  function can() {
    if (busy || !layer?.room || actions.state !== 'free') return null;
    const p = player.position;
    if (layer.hasFamily && Math.hypot(p.x, p.z) < STUMP && !roomHas()) return ['🐿️', t('聽牠說'), t('<kbd>E</kbd> 🐿️ 聽松鼠一家說話'), say];
    if (!fed && layer.petNear(p) < 1.9) return ['🌰', t('餵松鼠'), t('<kbd>E</kbd> 🌰 餵松鼠一顆堅果'), feed];
    if (!SQ_ROOMS[layer.room] || !layer.live.size) return null;
    const hand = holding();
    const q = layer.near(p, hand ? SQ_RING + 0.4 : SQ_THROW);
    if (!q || q.o.run) return null;
    if (hand) return ['🤝', t('圍住牠'), t('<kbd>E</kbd> 🤝 一起圍住松鼠'), () => ring(q.o)];
    if (M?.n >= SQ_DAY || roomHas()) return null; // 旁邊有別的東西可以按（添柴、採集、釣魚）：那個優先
    return ['🌰', t('丟堅果'), t('<kbd>E</kbd> 🌰 丟一顆堅果給松鼠'), () => nut(q.o)];
  }

  return {
    prompt: () => can()?.[2] ?? null,
    hint: () => can()?.slice(0, 2) ?? null,
    interact() {
      const c = can();
      if (!c) return false;
      c[3]();
      return true;
    },
    update(dt, time) {
      if ((wait += dt) > 0.7) {
        wait = 0;
        if (key() !== at && open()) load();
        if (layer?.room === 'mist_forest' && M) layer.family(M.fam);
      }
      if (!layer?.room) return;
      layer.update(dt, time, player.position);
      // 靠太近：牠跑走（牽著手牠會嚇呆，不跑）
      if ((nearT += dt) < 0.35 || !layer.live.size) return;
      nearT = 0;
      const q = layer.near(player.position, SQ_THROW);
      if (!q || q.o.run) return;
      if (holding()) return void tipOnce('sq3', t('🤝 牽著手，松鼠嚇呆了不會跑！一起走過去圍住牠'));
      tipOnce('sq2', t('🐿️ 靠太近牠會跑走：丟一顆堅果，或牽著朋友的手一起圍住牠'));
      if (q.d < SQ_FLEE && !busy) net.socket?.emit('sqNear', { k: q.o.k }), audio.sfx('escape');
    },
  };
}
