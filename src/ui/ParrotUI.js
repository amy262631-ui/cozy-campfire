/**
 * 🦜 鸚鵡：前端接線（規則 game/parrots.js、模型 player/parrotModels.js；3/15 開）
 *   main.js 只呼叫一次 setupParrots(...)，回傳 { open 打開鸚鵡面板, setMine 進來時, headOf 說話泡泡的位置, greet 棲木 }
 *   說話不用伺服器廣播：每個人的手機用同一個時間表算「現在輪到哪一句」（talkAt）
 */
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { PARROTS, PARROT_BY_ID, FEED_DAY, FEED_EXTRA, LEVELS, WORD_LEN, BASE_WORDS, wordsMax, levelOf, talkAt, parrotOpen } from '../game/parrots.js';
import { GATHER_BY_ID, GATHER_ITEMS } from '../game/gathering.js';
import { materialOf } from '../game/materials.js';
import { smallIcon } from './itemPic.js';

const pic = (k) => `/pics/b/prt_${k}.webp`;
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function setupParrots({ net, hud, audio, player, remotes, bubbles, modal, confirmBuy, tipOnce, getCoins, setCoins, getBasket, setBasket, roomId, frame }) {
  let mine = null; // 伺服器給的整份（view）
  let pt = null; // 自己身上那隻（跟別人看到的一樣）
  let sel = null;
  const nameOf = (k) => t(PARROT_BY_ID[k].zh);
  const nice = (id) => {
    const x = GATHER_BY_ID[id] ?? materialOf(id);
    return `${x?.icon ?? ''} ${t(x?.zh ?? '')}`;
  };
  const wear = () => player.character.setParrot(parrotOpen() ? pt : null);
  const setMine = (p) => ((pt = p ?? null), wear());
  net.on('parrot', ({ id, pt: p }) => id !== net.id && remotes.setParrot(id, p));

  let home = null; // 🏠 朋友帳篷裡正在說話的那隻
  let heardN = 0;
  let hearing = false;
  // ---------- 說話 ----------
  const last = new Map();
  const say = (key, id, fox, p) => {
    if (!fox?.parrot || !p || p[3] == null) return last.delete(key);
    const words = p[3].length ? p[3] : BASE_WORDS;
    const { k, i } = talkAt(id, p[2], words.length);
    const old = last.get(key);
    last.set(key, k);
    if (old == null || old === k) return; // 剛看到這個人：等下一次才說
    fox.parrot.talk = 1.6;
    bubbles.show(`prt:${key}`, `🦜 ${p[3].length ? words[i] : t(words[i])}`);
    if (key === 'self') audio.sfx('ding');
  };
  setInterval(() => {
    if (!parrotOpen()) return;
    const f = player.character;
    if ((f.parrot?.k ?? null) !== (pt?.[0] ?? null)) wear(); // 換了動物：重新站上來
    if (document.hidden || roomId() === 'tent_focus') return; // 專注帳篷：安靜
    say('self', net.id, f, pt);
    const m = player.position;
    for (const [id, r] of remotes.players) if (Math.hypot(r.pos.x - m.x, r.pos.z - m.z) < 14) say(id, id, r.character, r.pt);
    for (const k of last.keys()) if (k !== 'self' && !remotes.players.has(k)) last.delete(k);
  }, 1000);
  /** 泡泡跟著鸚鵡走；不是鸚鵡的泡泡回傳 null */
  const headOf = (id, out) => {
    if (!String(id).startsWith('prt:')) return null;
    const key = id.slice(4);
    if (key === 'home') {
      if (!home?.obj.parent || roomId() !== 'home') return false;
      home.obj.getWorldPosition(out);
      out.y -= 0.42;
      return true;
    }
    const f = key === 'self' ? player.character : remotes.get(key)?.character;
    if (!f?.parrot) return false;
    f.parrot.obj.getWorldPosition(out);
    out.y -= f.parrot.where === 'head' ? 0.2 : 0.42; // 泡泡本來會畫在頭上 0.88 的地方
    if (f.parrot.where !== 'head') out.x += 0;
    return true;
  };

  // ---------- 面板 ----------
  const apply = (r) => {
    if (!r?.ok) return false;
    mine = r;
    if (r.basket) setBasket(r.basket);
    if (r.pc != null) setCoins(r.pc);
    pt = r.pt ?? null;
    wear();
    return true;
  };
  const act = async (ev, data, why = {}) => {
    const r = await net.request(ev, data);
    if (!apply(r)) hud.toast(why[r?.reason] ?? t('沒有成功，再試一次'));
    return r?.ok ? r : null;
  };
  const draw = () => {
    const own = mine.b;
    sel = sel && PARROT_BY_ID[sel] ? sel : (mine.on ?? Object.keys(own)[0] ?? 'green');
    const cells = PARROTS.map((x) => {
      const b = own[x.id];
      return `<button type="button" class="prt-cell${x.id === sel ? ' on' : ''}${b ? '' : ' no'}" data-prt="${x.id}"><img src="${pic(x.id)}" alt=""><small>${t(x.zh)}</small><em>${b ? `❤️ ${b.lv}${mine.on === x.id ? '・🎒' : ''}` : `🌰 ${mine.price}`}</em></button>`;
    }).join('');
    const b = own[sel];
    let html = `<div class="prt-row">${cells}</div>`;
    if (!b) html += `<div class="dex-note">${t('愛聊天的小夥伴：站在你頭上或肩膀上，你教牠什麼，牠就說什麼')}</div><button type="button" class="shop-buy-tent" id="prt-buy">${t('帶{name}回家 🌰 {p}', { name: nameOf(sel), p: mine.price })}</button>`;
    else {
      const next = LEVELS[b.lv];
      const from = LEVELS[b.lv - 1];
      const out = mine.on === sel;
      const pos = [['auto', t('自動')], ['head', t('頭頂')], ['shoulder', t('肩膀')]];
      const bk = getBasket() ?? {};
      const food = [...GATHER_ITEMS.filter((x) => x.type === 'fruit').map((x) => x.id), ...FEED_EXTRA].filter((id) => bk[id] > 0).sort((a, c) => (c === PARROT_BY_ID[sel].fav) - (a === PARROT_BY_ID[sel].fav));
      const max = wordsMax(b.lv);
      html += `<div class="prt-lv"><b>❤️ ${t('親密 {n} 級', { n: b.lv })}</b><i><u style="width:${next ? Math.round(((b.xp - from) / (next - from)) * 100) : 100}%"></u></i><small>${next ? `${b.xp}／${next}` : t('最親了')}</small></div>
        <div class="yard-opts"><button type="button" class="mini-btn${out ? '' : ' ghost'}" id="prt-out">${out ? t('🎒 帶著牠（按一下放回家）') : t('🏠 在家（按一下帶出門）')}</button><button type="button" class="mini-btn${mine.q ? '' : ' ghost'}" id="prt-q">${mine.q ? t('🤫 安靜中') : t('🗣️ 會說話')}</button></div>
        <div class="prt-h">${t('站哪裡')}</div><div class="prt-seg">${pos.map(([id, l]) => `<button type="button" data-pos="${id}" class="${mine.pos === id ? 'on' : ''}">${l}</button>`).join('')}</div>
        <div class="prt-h">${t('🗣️ 教牠說話（{n}／{m}）', { n: b.w.length, m: max })}</div>
        ${b.w.map((w, i) => `<div class="prt-w"><span>${esc(w)}</span><button type="button" data-del="${i}" aria-label="${t('刪掉')}">✕</button></div>`).join('')}
        ${b.w.length < max ? `<div class="prt-in"><input class="join-input" id="prt-word" maxlength="${WORD_LEN}" placeholder="${t('想讓牠說什麼？')}"><button type="button" class="mini-btn" id="prt-teach">${t('教牠')}</button></div>` : `<div class="dex-note">${b.lv < LEVELS.length ? t('學滿了；再親一點，就能多學一句') : t('學滿了；刪掉一句才能教新的')}</div>`}
        <div class="prt-h">${t('🍎 餵水果（今天還能餵 {n} 次）', { n: b.left })}</div>
        <div class="dex-note">${t('最愛 {x}，親密度加倍', { x: nice(PARROT_BY_ID[sel].fav) })}</div>
        ${food.length ? `<div class="prt-food">${food.map((id) => `<button type="button" data-feed="${id}" ${b.left ? '' : 'disabled'}>${smallIcon(GATHER_BY_ID[id] ?? materialOf(id))}<em>${bk[id]}</em>${id === PARROT_BY_ID[sel].fav ? '<b>💕</b>' : ''}</button>`).join('')}</div>` : `<div class="dex-note">${t('採集籃沒有水果。去 🍄 迷霧森林採一些回來吧')}</div>`}`;
    }
    const box = frame ? frame('parrot') : null;
    const top = document.querySelector('.prt')?.closest('.bag2-list')?.scrollTop ?? 0;
    modal.open(t('🦜 我的鸚鵡'), box ? box.wrap(`<div class="prt">${html}</div>`) : `<div class="prt">${html}</div>`, (body) => {
      box?.bind(body);
      const sc = body.querySelector('.bag2-list');
      if (sc) sc.scrollTop = top;
      const on = (q, f) => body.querySelector(q)?.addEventListener('click', f);
      for (const c of body.querySelectorAll('[data-prt]')) c.addEventListener('click', () => ((sel = c.dataset.prt), draw()));
      on('#prt-buy', buy);
      on('#prt-out', async () => {
        const out = mine.on === sel;
        if (await act('parrotSet', { on: out ? '' : sel })) audio.sfx('tap'), draw();
      });
      on('#prt-q', async () => (await act('parrotSet', { q: !mine.q })) && draw());
      for (const c of body.querySelectorAll('[data-pos]')) c.addEventListener('click', async () => (await act('parrotSet', { pos: c.dataset.pos })) && draw());
      for (const c of body.querySelectorAll('[data-del]')) c.addEventListener('click', async () => (await act('parrotForget', { k: sel, i: Number(c.dataset.del) })) && draw());
      for (const c of body.querySelectorAll('[data-feed]')) c.addEventListener('click', () => feed(c.dataset.feed));
      const inp = body.querySelector('#prt-word');
      inp?.addEventListener('keydown', (e) => (e.stopPropagation(), e.key === 'Enter' && !e.isComposing && teach(inp.value)));
      on('#prt-teach', () => teach(inp.value));
    });
  };
  async function buy() {
    const k = sel;
    if (!(await confirmBuy().ask({ icon: '🦜', name: nameOf(k), price: mine.price, img: pic(k), desc: t('買了就會站到你身上；之後每多養一種 {p} 🌰', { p: 600 }), coins: getCoins() }))) return;
    const r = await act('parrotBuy', { k }, { poor: t('松果不夠喔 🌰') });
    if (!r) return;
    audio.sfx('bell');
    hud.toast(t('🦜 {name}來了！教牠說一句話吧', { name: nameOf(k) }), 4500);
    draw();
    const w = document.getElementById('prt-word');
    w?.closest('.prt-in')?.classList.add('glow'); // 💡 亮燈帶一步：教第一句
  }
  async function teach(text) {
    if (!String(text).trim()) return;
    const r = await act('parrotTeach', { k: sel, text }, { bad: t('🦜 這句牠不想學，換一句吧'), link: t('🦜 連結、電話、帳號不能教喔'), same: t('🦜 這句牠已經會了'), max: t('學滿了；刪掉一句才能教新的'), mute: t('你現在被禁言，不能教牠說話') });
    if (!r) return;
    audio.sfx('ding');
    if (player.character.parrot && mine.on === sel && !mine.q) (player.character.parrot.talk = 1.6), bubbles.show('prt:self', `🦜 ${r.text}`);
    hud.toast(t('🦜 學會了！牠會常常說給大家聽'), 2600);
    draw();
  }
  async function feed(id) {
    const r = await act('parrotFeed', { k: sel, id }, { full: t('🦜 今天吃飽了，明天再餵') });
    if (!r) return;
    audio.sfx(r.up ? 'bell' : 'tap');
    if (player.character.parrot && mine.on === sel) (player.character.parrot.talk = 1.2), bubbles.show('prt:self', r.fav ? '💕' : '❤️', { emoji: true });
    hud.toast(r.up ? t('❤️ 更親了！現在可以學 {n} 句話', { n: wordsMax(levelOf(mine.b[sel].xp)) }) : r.fav ? t('💕 是牠最愛的 {x}！親密度加倍', { x: nice(id) }) : t('🍎 牠吃得好開心'), 2800);
    draw();
  }
  async function open(k) {
    if (!net.online) return hud.toast(t('連上伺服器才能用'));
    const r = await net.request('parrotInfo', {});
    if (!r?.ok) return hud.toast(t('還沒連上伺服器，等一下再試'));
    if (k) sel = k;
    mine = r;
    draw();
    if (Object.keys(r.b).length) tipOnce('parrot', t('🦜 餵水果會越來越親，越親學會越多句話'));
  }
  return {
    open,
    setMine,
    headOf,
    /** 帳篷的棲木、鳥籠：自己的打開面板；別人家的說主人教過的句子（12/31），一次一句輪著說 */
    async greet(isMine, pop, g) {
      if (isMine) return open();
      const birds = g?.mesh?.userData.birds ?? [];
      if (!birds.length) return hud.toast(t('🦜 鸚鵡現在不在家，晚點再來看看'), 2600);
      if (hearing) return;
      hearing = true;
      const n = heardN++;
      const b = birds[n % birds.length]; // 兩隻輪流
      const r = net.online ? await net.request('parrotHear', { k: b.k }) : null;
      hearing = false;
      if (!b.obj.parent) return; // 問的時候離開了
      const list = r?.ok && r.w.length ? r.w : BASE_WORDS.map((x) => t(x));
      home = b;
      b.b.talk = 1.6;
      audio.sfx('ding');
      bubbles.show('prt:home', `🦜 ${list[Math.floor(n / birds.length) % list.length]}`);
    },
    FEED_DAY,
  };
}
