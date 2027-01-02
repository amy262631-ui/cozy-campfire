/**
 * 🥚 3 月彩蛋節：前端接線（規則 game/eggFest.js；3/26～3/28）
 *   main.js 只呼叫一次 setupEggFest(...)；update 每幀、prompt／hint／interact 在蛋、桌子旁邊時比房間自己的先
 */
import { t } from '../i18n/i18n.js';
import { egOn, egKinds, egAgo, EG_ROOMS, EG_PAINT, EG_FIND, EG_NEAR, EG_PATTERNS, EG_COLORS } from '../game/eggFest.js';
import { createEggLayer } from '../rooms/eggFestLayer.js';
import { eggPic } from '../scene/eggArt.js';

export function setupEggFest({ net, hud, audio, actions, player, scene, modal, tipOnce, popEmoji, roomId, busyRoom, groundY, setBasket, tell }) {
  let layer = null;
  let at = '';
  let M = null; // 伺服器 view()
  let busy = false;
  let wait = 0;
  let pick = { k: 0, c: 0 };

  // ---------- 找到一顆：下面跳一張小卡 ----------
  const card = document.createElement('div');
  card.className = 'sq-card eg-card';
  card.hidden = true;
  (document.getElementById('ui') ?? document.body).append(card);
  card.addEventListener('click', () => (card.hidden = true));
  let cardT = 0;
  const kinds = (fresh = -1) => EG_PATTERNS.map((p, i) => `<i class="${M.g & (1 << i) ? 'on' : ''}${i === fresh ? ' new' : ''}"><img src="${eggPic(i, i === 7 ? 3 : i)}" alt="${t(p.zh)}"></i>`).join('');
  const campBar = () => `<div class="sq-camp"><span style="width:${Math.min(100, (M.camp / M.goal) * 100)}%"></span><em>${t('全營地一起 {n}／{m}', { n: Math.min(M.camp, M.goal), m: M.goal })}</em></div>`;
  function show(r) {
    const n = egKinds(M.g);
    card.innerHTML = `<img class="eg-big" src="${eggPic(r.k, r.c)}" alt=""><b>${r.name ? t('🥚 {name} 藏的彩蛋', { name: esc(r.name) }) : t('🥚 熊老闆藏的彩蛋')}</b>
      <div class="sq-row">${kinds(r.fresh ? r.k : -1)}</div>
      <small>${n >= EG_PATTERNS.length ? t('8 種花紋都找到了') : t('找到 {n}／8 種花紋，集滿送彩蛋展示架', { n })}　·　${t('今天 {n}／{m}', { n: M.f, m: EG_FIND })}</small>${campBar()}`;
    card.hidden = false;
    clearTimeout(cardT);
    cardT = setTimeout(() => (card.hidden = true), 6500);
  }
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

  // ---------- 手上有蛋：旁邊一顆「藏在這裡」（撿石頭、添柴的按鈕不會跟它搶） ----------
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'xev-chip eg-chip';
  chip.hidden = true;
  (document.getElementById('ui') ?? document.body).append(chip);
  chip.addEventListener('click', () => {
    if (busy) return;
    if (actions.state !== 'free') return hud.toast(t('先站起來，再藏彩蛋'), 2500);
    hide();
  });
  let shown = '';
  function setChip() {
    const b = egOn() && layer?.room && roomId() === layer.room ? M?.b ?? [] : [];
    const key = b.join('|');
    if (key === shown) return;
    shown = key;
    chip.hidden = !b.length;
    if (b.length) chip.innerHTML = `<img src="${eggPic(b[0][0], b[0][1])}" alt=""><span>${t('藏在這裡')}${b.length > 1 ? ` ×${b.length}` : ''}</span>`;
  }

  // ---------- 進到一張地圖：拿一次清單 ----------
  const glow = () => layer?.glow(!!M && !M.n && !M.p && !M.b.length);
  async function load() {
    const id = roomId();
    if (!egOn() || !net.online || busyRoom() || id === at) return;
    at = id;
    layer ??= createEggLayer(scene, groundY);
    layer.clear();
    if (!EG_ROOMS.includes(id)) return;
    const r = await net.request('egInfo').catch(() => null);
    if (roomId() !== id) return;
    if (!r?.ok || r.room !== id) return void (at = '');
    M = r.me;
    layer.enter(id);
    for (const e of r.l) layer.add(e, r.own.includes(e[0]));
    glow();
    layer.camp(M.camp);
    if (id === 'forest_main') tipOnce('eg1', t('🥚 彩蛋節開始了！營火後面的小桌子可以畫彩蛋，畫好藏起來給別人找'));
  }
  net.on('egAdd', ({ r, e } = {}) => layer?.room === r && setTimeout(() => layer.room === r && layer.add(e, hid.has(e[0])), 250)); // 等一下下：自己藏的先收到編號
  net.on('egGone', ({ r, i, by, n } = {}) => {
    if (M && n) (M.camp = n), layer?.camp(n);
    if (layer?.room === r && by !== net.id) layer.gone(i, !!by);
  });
  net.on('egCamp', ({ n } = {}) => M && ((M.camp = n), layer?.camp(n)));
  net.on('egEnd', () => (layer?.clear(), (at = '')));
  net.on('egFound', ({ name, k, c } = {}) => {
    const el = hud.toast(t('🥚 {name} 找到你藏的彩蛋了！', { name }), 4500);
    if (el && k != null) el.insertAdjacentHTML('afterbegin', `<img class="eg-mini" src="${eggPic(k, c)}" alt="">`);
    audio.sfx('bell');
  });
  net.on('joined', () => (at = ''));
  const hid = new Set(); // 我這次藏的編號

  // ---------- 畫蛋桌 ----------
  const why = (k) =>
    ({
      full: t('🎨 今天畫 {n} 顆了，明天再來畫', { n: EG_PAINT }),
      hold: t('🥚 手上的蛋先藏起來，再畫新的'),
      flower: t('🌼 還要 1 朵野花，去草地上採一朵吧'),
      egg: t('🥚 還要 1 顆雞蛋。養小肥雞會下蛋，明天也會再送你 1 顆白蛋'),
      spot: t('🔥 這裡太靠近營火或桌子，走遠一點再藏'),
      near: t('🥚 旁邊已經有一顆蛋了，換個地方藏'),
      crowd: t('🥚 這張地圖藏滿了，換一張地圖藏'),
      gone: t('🥚 被別人先撿走了'),
      far: t('再靠近一點'),
    })[k] ?? t('沒有成功，再試一次');
  const body = () => {
    const left = EG_PAINT - M.p;
    const ok = left > 0 && M.b.length < EG_PAINT && M.flower && (M.white || M.egg > 0);
    const need = !left ? why('full') : M.b.length >= EG_PAINT ? why('hold') : !M.flower ? why('flower') : !M.white && !M.egg ? why('egg') : M.white ? t('🎁 今天送你 1 顆白蛋，再用 1 朵野花調顏料') : t('用 1 顆雞蛋（你有 {n} 顆）＋1 朵野花', { n: M.egg });
    return `<div class="eg-ui"><div class="eg-top"><div class="eg-left"><img src="${eggPic(pick.k, pick.c)}" alt=""><button type="button" class="mini-btn eg-go" data-go ${ok ? '' : 'disabled'}>${t('🎨 畫好了')}</button>${left ? `<small>${t('今天還能畫 {n} 顆', { n: left })}</small>` : ''}</div>
      <div><b>${t('選花紋')}</b><div class="eg-pats">${EG_PATTERNS.map((p, i) => `<button type="button" data-k="${i}" class="${i === pick.k ? 'on' : ''}" aria-label="${t(p.zh)}"><img src="${eggPic(i, pick.c)}" alt=""></button>`).join('')}</div>
      <b>${t('選顏色')}</b><div class="eg-cols">${EG_COLORS.map((c, i) => `<button type="button" data-c="${i}" class="${i === pick.c ? 'on' : ''}" style="background:#${c.c[0].toString(16).padStart(6, '0')}" aria-label="${t(c.zh)}"></button>`).join('')}</div></div></div>
      <small class="eg-need">${need}</small>
      ${M.b.length ? `<div class="eg-hold">${M.b.map(([k, c]) => `<img src="${eggPic(k, c)}" alt="">`).join('')}<span>${t('手上 {n} 顆還沒藏：走到喜歡的地方，按「藏在這裡」', { n: M.b.length })}</span></div>` : ''}
      <div class="eg-book"><b>${t('我找到的花紋 {n}／8', { n: egKinds(M.g) })}</b><div class="sq-row">${kinds()}</div>${campBar()}</div></div>`;
  };
  async function openTable() {
    const r = await net.request('egInfo').catch(() => null);
    if (!r?.ok) return hud.toast(t('現在打不開，等一下再試'));
    M = r.me;
    const draw = (el) => {
      el.innerHTML = body();
      el.querySelectorAll('[data-k]').forEach((b) => b.addEventListener('click', () => ((pick.k = Number(b.dataset.k)), audio.sfx('tap'), draw(el))));
      el.querySelectorAll('[data-c]').forEach((b) => b.addEventListener('click', () => ((pick.c = Number(b.dataset.c)), audio.sfx('tap'), draw(el))));
      el.querySelector('[data-go]').addEventListener('click', async () => {
        if (busy) return;
        busy = true;
        const q = await net.request('egPaint', pick).catch(() => null);
        busy = false;
        if (!q?.ok) return hud.toast(why(q?.reason), 3500);
        M = q.me;
        setBasket(q.basket);
        audio.sfx('bell');
        glow();
        modal.close();
        popEmoji('🥚');
        hud.toast(t('🥚 畫好了！走到喜歡的地方，按「藏在這裡」給別人找'), 5000);
      });
    };
    modal.open(t('🎨 畫彩蛋'), '<div data-eg></div>', (el) => draw(el.querySelector('[data-eg]')));
    audio.sfx('tap');
  }

  // ---------- 按 E ----------
  async function hide() {
    if (!actions.perform('pick', 0.9)) return;
    busy = true;
    const r = await net.request('egHide').catch(() => null);
    busy = false;
    if (!r?.ok) return hud.toast(why(r?.reason), 3500);
    hid.add(r.i);
    M = r.me;
    audio.sfx('catch');
    hud.toast(M.b.length ? t('🤫 藏好了，還有 {n} 顆', { n: M.b.length }) : t('🤫 藏好了！有人找到的時候會告訴你'), 3500);
  }
  async function find(o) {
    if (M.f >= EG_FIND) return hud.toast(t('🥚 今天找到 {n} 顆了，剩下的留給別人找，明天再來', { n: EG_FIND }), 3500);
    if (!actions.perform('pick', 0.8, Math.atan2(o.x - player.position.x, o.z - player.position.z))) return;
    busy = true;
    const r = await net.request('egFind', { i: o.i }).catch(() => null);
    busy = false;
    if (!r?.ok) {
      if (r?.reason === 'gone') layer.gone(o.i);
      return hud.toast(why(r?.reason), 3000);
    }
    M = r.me;
    layer.gone(o.i, true);
    glow();
    audio.sfx(r.stand ? 'daikichi' : r.fresh ? 'bell' : 'catch');
    show(r);
    // 集滿 8 種：伺服器送展示架時本來就會跳通知（回帳篷按布置擺出來）
  }
  // ---------- 🪺 大彩蛋 ----------
  const pick1 = (a) => a[Math.floor(Math.random() * a.length)];
  function big() {
    if (!actions.perform('pick', 0.7)) return;
    layer.poke();
    popEmoji(layer.hatched ? '🐣' : '🥚');
    audio.sfx(layer.hatched ? 'bell' : 'tap');
    if (layer.hatched) return hud.toast(pick1([t('🐣 啾啾！牠好喜歡你'), t('🐣 小雞拍拍翅膀，跟你打招呼'), t('🐣 啾～謝謝大家一起孵我')]), 3000);
    const left = M.goal - M.camp;
    hud.toast(left > 0 ? t('🥚 裡面有東西在動！再找到 {n} 顆彩蛋就裂開了，3/28 晚上 8:15 會孵出來', { n: left }) : t('🥚 300 顆都找到了！3/28 晚上 8:15 就會孵出來'), 4500);
  }
  /** 孵蛋那天的提醒：10 分鐘前、1 分鐘前、孵出來（自己這邊照時間跳，不用等伺服器） */
  let ago0 = egAgo();
  function clock() {
    const a = egAgo();
    const pass = (s) => ago0 < s && a >= s && a < s + 30;
    if (pass(-600)) tell(t('🥚 再 10 分鐘，營火旁的大彩蛋就要孵出來了！'), 'bigegg');
    if (pass(-60)) tell(t('🥚 大彩蛋一直在晃，再 1 分鐘就孵出來了！'), 'bigegg');
    if (layer?.room === 'forest_main') {
      if (pass(-10)) audio.sfx('tap');
      if (pass(0)) audio.sfx('party'), setTimeout(() => audio.sfx('daikichi'), 900), setTimeout(() => (popEmoji('🐣'), hud.toast(t('🐣 小雞孵出來了！'), 6000), M && layer.camp(M.camp)), 1600);
    } else if (pass(0)) tell(t('🐣 營火旁的大彩蛋孵出小雞了，去看看牠'), 'bigegg');
    ago0 = a;
  }
  /** 現在按下去會做什麼：[圖示, 手機按鈕的字, 提示, 動作] */
  function can() {
    if (busy || !layer?.room || !M || actions.state !== 'free') return null;
    const p = player.position;
    const q = layer.near(p, EG_NEAR);
    if (q) return ['🥚', t('撿彩蛋'), t('<kbd>E</kbd> 🥚 撿起彩蛋'), () => find(q.o)];
    if (layer.bigNear(p) < 1.95) return layer.hatched ? ['🐣', t('小雞'), t('<kbd>E</kbd> 🐣 跟小雞打招呼'), big] : ['🥚', t('大彩蛋'), t('<kbd>E</kbd> 🥚 摸摸大彩蛋'), big];
    if (layer.tableNear(p) < 1.75) return ['🎨', t('畫彩蛋'), t('<kbd>E</kbd> 🎨 畫彩蛋'), openTable];
    return null;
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
        if (roomId() !== at) load();
        if (egOn()) clock();
      }
      setChip();
      if (!layer?.room) return;
      const p = player.position;
      layer.update(dt, time, p);
      if (layer.near(p, 4)) tipOnce('eg2', t('🥚 旁邊有東西在晃！走過去撿撿看'));
    },
  };
}
