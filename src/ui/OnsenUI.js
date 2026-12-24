import { t } from '../i18n/i18n.js';
import { ONSEN_CAP, ONSEN_STEPS, ONSEN_TOTAL, onsenWorth, onsenRare } from '../game/onsen.js';
import { saltOn, EGG_MAX, EGG_TO, MILKS, MILK_PRICE, WARM_MS } from '../game/onsen.js';
import { bathWear, tickBathWear } from '../scene/bathWear.js';
import { openSalts } from './BathPanel.js';
import { materialOf } from '../game/materials.js';
import { DISH_BY_ID } from '../game/cooking.js';
import { FISH } from '../fishing/fishData.js';
import { CATALOG_BY_ID, ALL_COLORS } from '../game/furnitureCatalog.js';

/**
 * ♨️ 溫泉谷捐贈・畫面（作者 12/24）。規則 game/onsen.js、伺服器 server/handlers/onsen.js、場景 rooms/onsenRoom.js
 *   走到捐贈箱按 E → 進度＋「今天還能捐幾格」；上面選哪一種，點一下選數量
 */
const CSS = `
.on-bar { position: relative; height: 34px; border-radius: 17px; background: rgba(255,245,230,.14); overflow: hidden; }
.on-bar i { position: absolute; inset: 0 auto 0 0; width: 0; border-radius: 17px 0 0 17px; background: linear-gradient(#6fd2ca, #3fa9a2); transition: width .7s ease-out; }
.on-bar u { position: absolute; top: 0; bottom: 0; width: 2px; background: rgba(40,24,12,.45); }
.on-bar b { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; font-size: 16px; text-shadow: 0 1px 3px rgba(0,0,0,.5); }
.on-steps { position: relative; height: 24px; margin-top: 6px; font-size: 13px; }
.on-steps span { position: absolute; transform: translateX(-50%); opacity: .65; white-space: nowrap; }
.on-steps .ok { opacity: 1; color: #8fe0b0; }
.on-steps .now { opacity: 1; color: #ffcf8a; font-weight: 700; }
.on-left { margin: 10px 0; text-align: center; font-size: 16px; }
.on-left b { color: #ffd98a; font-size: 19px; }
.on-tabs { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6px; margin-bottom: 10px; }
.on-tabs button { min-height: 50px; padding: 6px 2px; border: 2px solid transparent; border-radius: 13px; background: rgba(255,245,230,.1); color: inherit; font: inherit; font-size: 13px; line-height: 1.3; cursor: pointer; }
.on-tabs button i { display: block; font-style: normal; font-size: 19px; }
.on-tabs .on { border-color: #f0a050; background: rgba(240,160,80,.22); }
.on-pc { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; }
.on-pc button { min-height: 64px; border: 0; border-radius: 16px; background: #e8934f; color: #fff; font: inherit; font-size: 18px; font-weight: 700; cursor: pointer; }
.on-pc button:disabled { opacity: .4; }
.on-pc small { display: block; font-size: 12px; font-weight: 400; opacity: .9; }
.on-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(92px, 1fr)); gap: 8px; }
.on-it { position: relative; min-height: 104px; padding: 8px 4px; border: 0; border-radius: 14px; background: rgba(255,245,230,.1); color: inherit; font: inherit; font-size: 13px; line-height: 1.35; cursor: pointer; overflow-wrap: anywhere; }
.on-it i { display: block; font-style: normal; font-size: 28px; line-height: 1.3; }
.on-it img { display: block; width: 46px; height: 46px; margin: 0 auto 3px; border-radius: 10px; }
.on-it em { display: block; font-style: normal; color: #8fe0d8; font-size: 12px; }
.on-it u { position: absolute; right: 5px; top: 4px; padding: 0 6px; border-radius: 8px; background: rgba(0,0,0,.4); font-size: 11px; text-decoration: none; }
.on-pick { text-align: center; }
.on-pick .big { font-size: 56px; line-height: 1.2; }
.on-pick .big img { width: 110px; height: 110px; border-radius: 16px; }
.on-n { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 10px 0; font-size: 26px; font-weight: 800; color: #ffd98a; }
.on-n button { width: 48px; height: 48px; border: 0; border-radius: 50%; background: rgba(255,245,230,.14); color: inherit; font-size: 24px; cursor: pointer; }
.on-n span { min-width: 80px; }
.on-egg { display: flex; align-items: center; gap: 10px; margin-top: 8px; padding: 8px 12px; border-radius: 14px; background: rgba(255,245,230,.1); }
.on-egg i { font-style: normal; font-size: 28px; }
.on-egg div { flex: 1; font-size: 15px; line-height: 1.35; }
.on-egg small { display: block; opacity: .75; font-size: 12px; }
.on-egg button { width: 42px; height: 42px; border: 0; border-radius: 50%; background: rgba(255,245,230,.16); color: inherit; font-size: 22px; cursor: pointer; }
.on-egg b { min-width: 26px; text-align: center; font-size: 19px; color: #ffd98a; }
.on-names { display: grid; grid-template-columns: repeat(auto-fill, minmax(96px, 1fr)); gap: 6px; }
.on-names span { padding: 8px 4px; border-radius: 10px; background: rgba(255,245,230,.09); text-align: center; font-size: 13px; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.on-names .me { background: #e8934f; color: #fff; font-weight: 700; }
.on-warn { margin: 6px 0; color: #ffb48a; font-size: 14px; }
`;
const STEP_ZH = ['清碎石', '挖池子', '蓋湯屋'];
const TABS = [['pc', '🌰', '松果'], ['bk', '🧺', '採集'], ['fk', '🐟', '魚'], ['dish', '🍲', '料理'], ['furn', '🪑', '家具']];

export function initOnsen({ net, hud, audio, modal, pic, home, setHome, setCoins, setBasket, setDishes, setFish, room, tipOnce, actions, player, remotes, bubbles, popEmoji, goCraft }) {
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.appendChild(css);
  let v = null;
  let tab = 'pc';
  let busy = false;
  const say = (m, ms = 4000) => hud.toast(m, ms)?.classList?.add('wrap');
  const why = (r) => ({ cap: t('今天捐滿 {n} 格了，明天再來 ♨️', { n: ONSEN_CAP }), poor: t('松果不夠'), none: t('這個剛剛用掉了'), no: t('這個不能捐'), done: t('已經集滿了！'), later: t('溫泉谷還沒開工') })[r] ?? t('沒有成功，再試一次');

  /** 身上可以捐的：[{ k, id, c, n, w（1 個幾格）, icon, name, rare }]，便宜的排前面 */
  function items(k) {
    const out = [];
    if (k === 'bk') for (const [id, n] of Object.entries(v.bk)) {
      const w = n > 0 ? onsenWorth('bk', id) : 0;
      const m = materialOf(id);
      if (w) out.push({ k, id, n, w, icon: m.icon, name: t(m.zh), rare: onsenRare('bk', id) });
    }
    if (k === 'fk') for (const [id, n] of Object.entries(v.fk)) {
      const fish = FISH[id];
      const w = n > 0 ? onsenWorth('fk', id, { fish }) : 0;
      if (w) out.push({ k, id, n, w, icon: '🐟', name: fish.name, rare: onsenRare('fk', id, { fish }) });
    }
    if (k === 'dish') for (const [id, n] of Object.entries(v.dish)) {
      const dish = DISH_BY_ID[id];
      const w = n > 0 ? onsenWorth('dish', id, { dish }) : 0;
      if (w) out.push({ k, id, n, w, icon: dish.icon ?? '🍲', name: t(dish.zh ?? dish.name ?? '料理') });
    }
    if (k === 'furn') {
      const h = home();
      for (const [id, all] of Object.entries(h?.inv ?? {})) {
        const f = CATALOG_BY_ID[id];
        if (!f) continue;
        const placed = (c) => (h.items ?? []).filter((x) => x.i === id && (x.c ?? 0) === c).length;
        const add = (c, n) => {
          const w = n > 0 ? onsenWorth('furn', id, { c }) : 0;
          if (w) out.push({ k, id, c, n, w, img: () => pic(id, c), icon: f.icon, name: `${t(f.zh)}${c ? `・${t(ALL_COLORS[c]?.zh ?? '')}` : ''}`, rare: onsenRare('furn', id, { c }) });
        };
        let plain = all;
        for (const [q, n] of Object.entries(h.cinv ?? {})) {
          const [i, c] = q.split('~');
          if (i !== id || !(n > 0)) continue;
          plain -= n;
          add(Number(c), n - placed(Number(c)));
        }
        add(0, plain - placed(0));
      }
    }
    return out.sort((a, b) => a.w - b.w || b.n - a.n);
  }
  const top = () => {
    const p = (x) => (Math.min(x, ONSEN_TOTAL) / ONSEN_TOTAL) * 100;
    const mid = ONSEN_STEPS.map((s, i) => (p(s) + p(ONSEN_STEPS[i - 1] ?? 0)) / 2);
    return `<div class="on-bar"><i style="width:${p(v.n)}%"></i>${ONSEN_STEPS.slice(0, -1).map((s) => `<u style="left:${p(s)}%"></u>`).join('')}<b>${v.n.toLocaleString()}／${ONSEN_TOTAL.toLocaleString()}</b></div>
      <div class="on-steps">${STEP_ZH.map((zh, i) => `<span style="left:${mid[i]}%" class="${v.stage > i ? 'ok' : v.stage === i ? 'now' : ''}">${v.stage > i ? '✓ ' : ''}${t(zh)}</span>`).join('')}</div>
      <div class="on-left">${v.left ? t('今天還能捐 {n} 格', { n: `<b>${v.left}</b>` }) : t('今天捐滿了，謝謝你 ♨️')}${v.mine ? `<br><small>${t('你一共捐了 {n} 格', { n: v.mine.toLocaleString() })}</small>` : ''}</div>`;
  };
  function main() {
    let body = '';
    if (tab === 'pc') {
      const max = Math.min(v.left, v.pc);
      const opts = [10, 30, max].filter((n, i, a) => n > 0 && (i === 2 || n < max) && a.indexOf(n) === i);
      body = opts.length ? `<div class="on-pc">${opts.map((n) => `<button type="button" data-pc="${n}">${n} 🌰${n === max ? `<small>${v.left <= v.pc ? t('捐到滿') : t('全部')}</small>` : ''}</button>`).join('')}</div><div class="dex-note" style="margin-top:12px;text-align:center">${t('1 顆松果＝1 格。你有 {n} 🌰', { n: v.pc.toLocaleString() })}</div>` : `<div class="dex-note" style="text-align:center">${v.left ? t('身上沒有松果，捐用不到的東西也可以') : t('明天再來，今天先看水豚挖洞吧')}</div>`;
    } else {
      const list = items(tab);
      body = list.length ? `<div class="on-grid">${list.map((x, i) => `<button type="button" class="on-it" data-i="${i}"><u>×${x.n}</u>${x.img ? `<img src="${x.img()}" alt="">` : `<i>${x.icon}</i>`}${x.name}<em>${t('1 個＝{n} 格', { n: x.w })}</em></button>`).join('')}</div>` : `<div class="dex-note" style="text-align:center">${tab === 'furn' ? t('背包裡沒有可以捐的家具（擺在家裡的不會出現）') : t('這裡沒有可以捐的，看看別的')}</div>`;
    }
    modal.open(
      t('♨️ 一起蓋溫泉'),
      `${top()}<div class="on-tabs">${TABS.map(([k, ic, zh]) => `<button type="button" data-t="${k}" class="${tab === k ? 'on' : ''}"><i>${ic}</i>${t(zh)}</button>`).join('')}</div>${body}`,
      (el) => {
        for (const b of el.querySelectorAll('[data-t]')) b.addEventListener('click', () => ((tab = b.dataset.t), main()));
        for (const b of el.querySelectorAll('[data-pc]')) b.addEventListener('click', () => give({ k: 'pc', n: Number(b.dataset.pc) }));
        const list = tab === 'pc' ? [] : items(tab);
        for (const b of el.querySelectorAll('[data-i]')) b.addEventListener('click', () => (v.left ? pick(list[Number(b.dataset.i)]) : say(why('cap'))));
      },
    );
  }
  function pick(x) {
    const max = Math.max(1, Math.min(x.n, Math.ceil(v.left / x.w)));
    let n = x.rare || x.k === 'furn' ? 1 : max;
    modal.open(
      t('♨️ 一起蓋溫泉'),
      `<div class="on-pick"><div class="big">${x.img ? `<img src="${x.img()}" alt="">` : x.icon}</div><div class="ct-h">${x.name}</div>
        <div class="on-n"><button type="button" data-d="-1">－</button><span></span><button type="button" data-d="1">＋</button></div>
        <div class="dex-note" id="on-sum"></div>${x.rare ? `<div class="on-warn">${t('這個比較少見，捐出去就拿不回來喔')}</div>` : ''}
        <button type="button" class="ct-btn" id="on-ok">${t('捐出去')}</button><button type="button" class="ct-btn alt" id="on-no">${t('換一個')}</button></div>`,
      (el) => {
        const draw = () => {
          el.querySelector('.on-n span').textContent = `×${n}`;
          el.querySelector('#on-sum').textContent = t('一共 {n} 格', { n: Math.min(v.left, n * x.w) });
        };
        draw();
        for (const b of el.querySelectorAll('[data-d]')) {
          let timer = 0;
          const step = () => ((n = Math.max(1, Math.min(max, n + Number(b.dataset.d)))), draw());
          const stop = () => clearInterval(timer);
          b.addEventListener('pointerdown', () => (step(), stop(), (timer = setInterval(() => (el.isConnected ? step() : stop()), 130))));
          for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
          b.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), step()));
        }
        el.querySelector('#on-no').addEventListener('click', main);
        el.querySelector('#on-ok').addEventListener('click', () => give({ k: x.k, id: x.id, c: x.c ?? 0, n }));
      },
    );
  }
  function take(r) {
    v = { ...v, ...r, saltTo: Date.now() + (r.salt?.ms ?? 0) };
    setCoins(r.pc);
    setBasket(r.bk);
    setDishes(r.dish);
    setFish(r.fk);
    if (r.home) setHome(r.home);
    room().set(r);
  }
  async function give(d) {
    if (busy) return;
    busy = true;
    const r = await net.request('onsenGive', d);
    busy = false;
    if (!r?.ok) {
      say(r ? why(r.reason) : t('連上伺服器才能用'));
      return modal.isOpen ? open() : null;
    }
    take(r);
    audio.sfx('ding');
    room().cheer();
    if (r.stage >= 3) return modal.close();
    if (modal.isOpen) main();
    say(t('♨️ 謝謝你！捐了 {n} 格', { n: r.add }), 2500);
  }
  async function open() {
    const r = await net.request('onsenInfo');
    if (!r?.ok) return say(r ? why(r.reason) : t('連上伺服器才能用'));
    v = r;
    room().set(r);
    if (r.stage >= 3) return modal.close();
    main();
  }
  // ---------- ♨️ 開幕以後 ----------
  const mins = (ms) => `${Math.floor(ms / 60000)}:${String(Math.ceil((ms % 60000) / 1000) % 60).padStart(2, '0')}`;
  let eggTimer = 0;
  /** 蛋好了提醒一聲（人在別的地方也會） */
  const eggWatch = () => {
    clearTimeout(eggTimer);
    if (v?.egg?.ms > 0) eggTimer = setTimeout(() => (audio.sfx('ding'), say(t('🥚 溫泉蛋泡好了！回溫泉谷的竹籃拿'), 6000)), v.egg.ms + 500);
  };
  const farWhy = (r) => ({ far: t('再走近一點'), poor: t('松果不夠'), none: t('身上沒有蛋'), wait: t('還沒好，再等一下') })[r?.reason] ?? t('現在不能用，等一下再試');
  async function ask(ev, d) {
    if (busy) return null;
    busy = true;
    const r = await net.request(ev, d);
    busy = false;
    if (r?.pc != null) take(r);
    if (!r?.ok) r?.reason !== 'fast' && say(r ? farWhy(r) : t('連上伺服器才能用'), 2500);
    return r;
  }
  async function eggs() {
    const r = await net.request('onsenInfo');
    if (!r?.ok) return say(t('連上伺服器才能用'));
    take(r);
    if (r.egg) {
      const line = Object.entries(r.egg.m).map(([id, n]) => `${materialOf(id).icon} ×${n}`).join('　');
      if (r.egg.ms <= 0) {
        const g = await ask('onsenEggTake', {});
        if (!g?.ok) return null;
        audio.sfx('ding');
        room().cheer();
        return say(t('🥚 拿到了：{list}。在「🍲 料理」吃，撿松果會變快', { list: Object.entries(g.got).map(([id, n]) => `${t(DISH_BY_ID[id].zh)} ×${n}`).join('、') }), 6000);
      }
      const until = Date.now() + r.egg.ms;
      return modal.open(t('🥚 溫泉蛋'), `<div class="on-pick"><div class="big">🧺</div><div class="ct-h">${line}</div><div class="on-n"><span>${mins(r.egg.ms)}</span></div><div class="dex-note">${t('去泡個湯，好了會叫你')}</div></div>`, (el) => {
        const s = el.querySelector('.on-n span');
        const iv = setInterval(() => {
          const left = until - Date.now();
          if (!s.isConnected || !modal.isOpen) return clearInterval(iv);
          if (left <= 0) return clearInterval(iv), modal.close();
          s.textContent = mins(left);
        }, 500);
      });
    }
    const ids = Object.keys(EGG_TO).filter((id) => r.bk[id] > 0);
    if (!ids.length) return say(t('🥚 帶蛋來泡吧！雞蛋、鴨蛋、金蛋都可以'), 4500);
    const m = Object.fromEntries(ids.map((id) => [id, 0]));
    if (ids[0] !== 'gold_egg') m[ids[0]] = Math.min(EGG_MAX, r.bk[ids[0]]); // 金蛋比較少，不先幫他放
    const sum = () => ids.reduce((a, id) => a + m[id], 0);
    return modal.open(
      t('🥚 溫泉蛋'),
      `<div class="dex-note">${t('放進竹籃泡 5 分鐘，一次最多 {n} 顆', { n: EGG_MAX })}</div>
       ${ids.map((id) => `<div class="on-egg" data-e="${id}"><i>${materialOf(id).icon}</i><div>${t(materialOf(id).zh)} ×${r.bk[id]}<small>→ ${t(DISH_BY_ID[EGG_TO[id]].zh)}</small></div><button type="button" data-d="-1">－</button><b></b><button type="button" data-d="1">＋</button></div>`).join('')}
       <button type="button" class="ct-btn" id="on-ok" style="margin-top:14px"></button>`,
      (el) => {
        const ok = el.querySelector('#on-ok');
        const draw = () => {
          for (const q of el.querySelectorAll('.on-egg')) q.querySelector('b').textContent = m[q.dataset.e];
          ok.textContent = t('放進去（{n} 顆）', { n: sum() });
          ok.disabled = !sum();
        };
        draw();
        for (const q of el.querySelectorAll('.on-egg')) for (const b of q.querySelectorAll('button')) b.addEventListener('click', () => {
          const id = q.dataset.e;
          const n = m[id] + Number(b.dataset.d);
          if (n < 0 || n > r.bk[id] || sum() + Number(b.dataset.d) > EGG_MAX) return;
          m[id] = n;
          draw();
        });
        ok.addEventListener('click', async () => {
          const g = await ask('onsenEggPut', { m });
          if (!g?.ok) return;
          modal.close();
          eggWatch();
          audio.sfx('plop');
          say(t('🧺 蛋放好了，5 分鐘後來拿'), 3500);
        });
      },
    );
  }
  /** 🪵 開湯元老：入口木牌 */
  async function names() {
    const r = await net.request('onsenNames', {});
    if (!r?.ok) return say(t('連上伺服器才能用'));
    room().setNames(r);
    const li = document.createElement('div');
    li.className = 'on-names';
    r.list.forEach((s, i) => {
      const e = document.createElement('span');
      e.textContent = s; // 名字是玩家打的：當文字放
      if (i === r.me) e.className = 'me';
      li[i === r.me ? 'prepend' : 'append'](e);
    });
    return modal.open(t('♨️ 開湯元老'), `<div class="dex-note">${t('這 {n} 個人一起蓋了溫泉谷，謝謝你們', { n: r.n })}</div><div id="on-names" style="margin-top:10px"></div>`, (el) => el.querySelector('#on-names').append(li));
  }
  function milk() {
    modal.open(
      t('🥛 湯上牛奶'),
      `<div class="dex-note">${t('泡完湯來一瓶，咕嚕咕嚕')}</div><div class="on-pc" style="margin-top:10px">${Object.entries(MILKS).map(([k, x]) => `<button type="button" data-m="${k}">${x.icon}<small>${t(x.zh)}<br>${MILK_PRICE} 🌰</small></button>`).join('')}</div>`,
      (el) => {
        for (const b of el.querySelectorAll('[data-m]')) b.addEventListener('click', async () => {
          const r = await ask('onsenMilk', { k: b.dataset.m });
          if (!r?.ok) return;
          modal.close();
          audio.sfx('tap');
          actions.eatDish(MILKS[b.dataset.m].color);
        });
      },
    );
  }
  const salts = () => openSalts({ item: '', cell: null }, { modal, net, hud, audio, room: { saltAt: () => (v?.salt && v.saltTo > Date.now() ? v.salt.k : null) }, getHome: home, setMyHome: setHome, popEmoji, goCraft, pour: (k) => net.request('onsenSalt', { k }) });
  const charOf = (id) => (id === net.id ? player.character : remotes.get(id)?.character);
  net.on('onsenMilk', ({ id, k } = {}) => {
    const ch = charOf(id);
    if (!ch || !MILKS[k]) return;
    bathWear(ch).drink(MILKS[k].color);
    const who = id === net.id ? 'self' : id;
    setTimeout(() => bubbles.show(who, '😋💕', { emoji: true }), 1500);
    setTimeout(() => bubbles.show(who, t('嗝～')), 3600);
  });

  // 泡湯的樣子：自己、別人都用同一套（看坐在哪個位子），不多傳資料
  const warm = new WeakMap(); // 角色 → 熱氣冒到幾點
  let myPrev = null;
  let checkT = 0;
  function look(ch, seat, until) {
    if (seat) warm.set(ch, Date.now() + WARM_MS);
    const hot = Math.max(warm.get(ch) ?? 0, until ?? 0) > Date.now();
    if (!seat && !hot && !warm.has(ch)) return; // 沒泡過的人什麼都不做
    if (!hot) warm.delete(ch);
    bathWear(ch).set({ towel: !!seat && seat.kind !== 'foot', blush: !!seat || hot, steam: hot && !seat });
  }
  function update(dt, time) {
    tickBathWear(dt, time);
    checkT -= dt;
    if (checkT > 0) return;
    checkT = 0.25;
    const rm = room();
    const here = rm.group.visible !== false && !!rm.soaking;
    const mine = here ? rm.soaking() : null;
    if (myPrev && !mine) net.socket?.emit('onsenWarm');
    if (mine && !myPrev) tipOnce('onsenSoak', saltOn() ? t('♨️ 泡著就好，跟坐營火一樣會慢慢撿到松果。帶「入浴劑」來可以讓整池變色') : t('♨️ 泡著就好，跟坐營火一樣會慢慢撿到松果'));
    if (mine || myPrev) myPrev && !mine ? warm.set(player.character, Date.now() + WARM_MS) : null;
    myPrev = mine;
    look(player.character, mine);
    for (const r of remotes.players.values()) {
      if (r.npc) continue;
      const seat = here && (r.state === 'sofa' || r.state === 'eat') ? rm.seatAt(r.pos.x, r.pos.z) : null;
      look(r.character, seat, r.ow);
      if (seat && seat === mine && String(net.id) > String(r.id)) rm.moveSeat(actions); // 同時搶同一格：代號大的讓位
    }
  }
  net.on('onsen', (x) => {
    room().set(x);
    if (v) v = { ...v, ...x, saltTo: Date.now() + (x.salt?.ms ?? 0) };
  });
  net.on('onsenStep', ({ stage, who }) => {
    audio.sfx('bell');
    say(
      stage >= 3 ? t('♨️ 溫泉谷蓋好了！{n} 個人一起完成的，快去看看', { n: who }) : t('♨️ 溫泉谷的「{part}」完成了！{n} 個人一起幫忙', { part: t(STEP_ZH[stage - 1]), n: who }),
      7000,
    );
    room().cheer();
    if (stage >= 3) net.request('onsenNames', {}).then((q) => q?.ok && room().setNames(q));
  });
  return {
    open,
    eggs,
    milk,
    names,
    salts,
    update,
    /** 走進溫泉谷：拿最新進度、第一次來教一下 */
    async enter() {
      const r = await net.request('onsenInfo');
      if (!r?.ok) return;
      v = { ...r, saltTo: Date.now() + (r.salt?.ms ?? 0) };
      room().set(r);
      eggWatch();
      if (r.stage >= 3) {
        net.request('onsenNames', {}).then((q) => q?.ok && room().setNames(q));
        setTimeout(() => tipOnce('onsenOpen', t('♨️ 走到池子、足湯旁邊按 E（手機按右下角 ♨️）就能泡湯')), 2200);
      }
      if (r.stage < 3) setTimeout(() => tipOnce('onsen', t('♨️ 走到捐贈箱旁邊按 E（手機按右下角 🎁），松果、用不到的東西都能一起蓋溫泉')), 2200);
    },
  };
}
