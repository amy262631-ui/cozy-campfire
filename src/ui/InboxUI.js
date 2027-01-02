/**
 * 📬 我的信箱（作者 12/27「有一個地方收納」）：留言、回覆、誰來過、漂流瓶、作者回信、公告、大活動
 *   伺服器：handlers/away.js（wal.ib，14 天）；公告、大活動是前端自己的（看過記在這台裝置）
 *   上線只說一句「有 N 件新消息」，不再把誰來過一條一條跳出來、也不寫進聊天紀錄（作者 13:50）
 *   好友邀請、密頻留在「👫 好友」，不收進來
 */
import { t } from '../i18n/i18n.js';
import { DISH_BY_ID, dishName } from '../game/cooking.js';
import { bigEvents } from '../game/inboxEvents.js';
import { createNoteReply } from './NoteReply.js';
import { bottleBook } from './BottleBook.js';
import { translateChatEx } from '../network/chatTranslate.js';

const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const EV_KEY = 'cc_ib_ev';
const NEWS_N = 5; // 公告列最近幾則
const TAB_OF = { mk: 'tent', reply: 'bottle', bottle: 'bottle', tent: 'tent', news: 'news', event: 'news' }; // 其他都是 msg

/** 3 個以內列名字，多的寫「等 N 人」 */
const who = (list = []) => (list.length > 3 ? t('{list} 等 {n} 人', { list: list.slice(0, 3).join(t('、')), n: list.length }) : list.join(t('、')));
const dayOf = (at) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Taipei' }).format(at);
function when(at) {
  const m = Math.floor((Date.now() - at) / 60000);
  if (dayOf(at) === dayOf(Date.now())) return m < 1 ? t('剛剛') : m < 60 ? t('{n} 分鐘前', { n: m }) : t('{n} 小時前', { n: Math.floor(m / 60) });
  if (dayOf(at) === dayOf(Date.now() - 86400e3)) return t('昨天');
  const [, mo, d] = dayOf(at).split('-');
  return `${Number(mo)}/${Number(d)}`;
}

export function setupInbox({ net, hud, audio, modal, updNews, replyNote, openSupport, openQuest, questLeft, market, goEvent, eventDone }) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.id = 'inbox-btn';
  btn.className = 'inbox-btn';
  btn.title = t('我的信箱');
  btn.innerHTML = '📬<i hidden></i>';
  document.getElementById('lang').prepend(btn); // 掛在 🌐 左邊，🌐 藏起來的畫面（小舖、試衣間）跟著藏
  const dot = btn.querySelector('i');

  let srvN = 0;
  let told = 0; // 上線那句講過幾件：手機斷線重連不會一直講
  let rows = [];
  let tab = 'all';
  let isUp = false;
  const evSeen = () => {
    try {
      return new Set(JSON.parse(localStorage.getItem(EV_KEY) || '[]'));
    } catch {
      return new Set();
    }
  };
  const newEvents = () => {
    const s = evSeen();
    return bigEvents().filter((e) => !s.has(e.id) && !eventDone?.(e.id));
  };
  let ready = false; // 進營地、公告日期都拿到了才算（剛進來的新朋友不會先閃一堆紅點）
  const total = () => !ready ? 0 : srvN + newEvents().length + updNews.list(NEWS_N).filter((x) => x.fresh).length + (market.payRow() ? 1 : 0); // 跟裡面「全部」的數字一樣
  const badge = () => {
    const n = total();
    dot.hidden = !n;
    dot.textContent = n > 99 ? '99+' : n;
  };
  net.on('inbox', ({ n = 0, hello } = {}) => {
    const more = n > srvN;
    srvN = n;
    ready ||= !!hello;
    badge();
    if (hello && n > told) {
      told = n;
      // 登入卡、更新公告先跳完，晚一點再說一句（不疊在一起）
      setTimeout(() => {
        if (!srvN) return; // 自己先打開看過了
        audio.sfx('bell');
        hud.toast(t('📬 你不在的時候有 {n} 件新消息，點右上角的信箱看', { n: total() }), 7000);
      }, 8000);
    } else if (more) btn.classList.remove('pop'), void btn.offsetWidth, btn.classList.add('pop');
  });
  badge();
  setInterval(badge, 10000); // 過了半夜，新活動的紅點會自己亮；看完公告自己消

  /** 公告＋大活動（前端自己有的） */
  function local() {
    const s = evSeen();
    const ev = bigEvents().map((e) => ({ k: 'event', id: e.id, at: e.at, icon: e.icon, b: e.raw ? t(e.zh) : t('{name}開始了！', { name: t(e.zh) }), s: eventDone?.(e.id) ? t('✔ 已經拿到了') : t(e.sub), go: eventDone?.(e.id) ? '' : e.go, new: !s.has(e.id) && !eventDone?.(e.id) }));
    const mk = market.payRow(); // 🛍️ 市集賣掉的：領了才會不見
    return [...(mk ? [{ k: 'mk', ...mk, new: true }] : []), ...ev, ...updNews.list(NEWS_N).map((x) => ({ k: 'news', at: x.at, page: x.page, icon: '📢', b: x.title, s: t('更新公告'), new: x.fresh }))];
  }
  /** 一列的 { icon, b 粗字, s 小字, act 按鈕 } */
  function look(r) {
    const q = (x) => t('「{text}」', { text: x });
    if (r.k === 'news') return { icon: r.icon, b: r.b, s: r.s, act: ['news', t('看')] };
    if (r.k === 'event') return { icon: r.icon, b: r.b, s: r.s, act: r.go ? ['go', t('去')] : null };
    if (r.k === 'mk') return { icon: '🛍️', b: t('市集賣掉 {n} 件', { n: r.n }), s: `${r.names}・${t('市集收 1 成，已經扣掉了')}`, act: ['mk', t('領 +{n} 🌰', { n: r.sum })] };
    if (r.k === 'note') return { icon: '📖', b: t('{name} 在你的帳篷留言', { name: r.n }), s: q(r.x), act: null };
    if (r.k === 'noteRe') return { icon: '↩️', b: t('{name} 回覆了你的留言', { name: r.n }), s: q(r.x), act: null };
    if (r.k === 'reply') return { icon: '✉️', b: t('{name} 回了你的漂流瓶', { name: r.n }), s: q(r.x), act: ['bottle', t('看')] };
    if (r.k === 'bottle') return { icon: '💌', b: t('你的漂流瓶收到 {n} 顆愛心', { n: r.names.length }), s: `${q(`${r.x}⋯`)} ${who(r.names)}`, act: ['bottle', t('看')] };
    if (r.k === 'egg') return { icon: '🥚', b: t('你藏的彩蛋被找到 {n} 顆', { n: r.n }), s: who(r.names), act: null };
    if (r.k === 'sup') return { icon: '🛠️', b: t('作者回覆你的來信了'), s: q(r.x), act: ['sup', t('看')] };
    // 🏕️ 帳篷：同一天的合成一則
    const bits = [];
    // 整天只有同一個人來（最常見）：名字只寫一次
    const all = new Set([...(r.visit ?? []), ...(r.like ?? []), ...(r.water ?? []), ...(r.flower ?? []), ...(r.dine ?? []).map((e) => e.n)]);
    if (all.size === 1) {
      if (r.like) bits.push(t('❤️ 按讚'));
      if (r.water) bits.push(t('💧 幫忙澆菜'));
      if (r.flower) bits.push(t('💐 拿了花車的花'));
      for (const e of r.dine?.slice(-3) ?? []) {
        const d = DISH_BY_ID[e.x];
        bits.push(t('🍽️ 吃了你的{icon} {dish}', { icon: d?.icon ?? '', dish: d ? dishName(d, t) : '' }));
      }
      return { icon: '🏕️', b: t('{name} 來過你的帳篷', { name: [...all][0] }), s: bits.join('・'), act: null };
    }
    if (r.visit?.length) bits.push(who(r.visit));
    if (r.like?.length) bits.push(t('❤️ {names} 按讚', { names: who(r.like) }));
    if (r.water?.length) bits.push(t('💧 {names} 幫忙澆菜', { names: who(r.water) }));
    if (r.flower?.length) bits.push(t('💐 {names} 拿了花車的花', { names: who(r.flower) }));
    for (const e of r.dine?.slice(-3) ?? []) {
      const d = DISH_BY_ID[e.x];
      bits.push(t('🍽️ {name} 吃了你的{icon} {dish}', { name: e.n, icon: d?.icon ?? '', dish: d ? dishName(d, t) : '' }));
    }
    return { icon: '🏕️', b: r.visit?.length ? t('{n} 個人來過你的帳篷', { n: r.visit.length }) : t('你的帳篷有新鮮事'), s: bits.join('・'), act: null };
  }

  async function open() {
    if (!net.online) return hud.toast(t('還沒連上伺服器，等一下再試'));
    const [r, left] = await Promise.all([net.request('inboxInfo', {}).catch(() => null), questLeft().catch(() => null)]);
    if (!r?.ok) return hud.toast(t('還沒連上伺服器，等一下再試'));
    if (updNews.visible) updNews.hide(); // 公告開著時按信箱：先關公告，不疊在後面
    audio.sfx('tap');
    rows = [...r.rows, ...local()].sort((a, b) => !!b.go - !!a.go || b.at - a.at); // 還沒去的活動排最上面，其他照時間
    tab = 'all';
    // 打開就算看過
    srvN = told = 0;
    updNews.seenList(NEWS_N);
    try {
      localStorage.setItem(EV_KEY, JSON.stringify([...new Set([...evSeen(), ...bigEvents().map((e) => e.id)])].slice(-40)));
    } catch {
      /* 無痕模式 */
    }
    badge();
    modal.open(
      t('📬 我的信箱'),
      `${left ? `<button type="button" class="ib-quest">${t('📒 今天的任務還剩 {n} 題', { n: `<b>${left}</b>` })}<span>${t('去看 ›')}</span></button>` : ''}<div class="ib-tabs"></div><div class="ib-list"></div><div class="dex-note ib-foot">${t('消息留 14 天，之後自動清掉（漂流瓶的信會一直留著）')}</div>`,
      (body) => {
        const list = body.querySelector('.ib-list');
        const tabs = body.querySelector('.ib-tabs');
        let reply = null;
        const book = bottleBook((e, d) => net.request(e, d)); // 📜 漂流瓶
        const draw = () => {
          const of = (x) => TAB_OF[x.k] ?? 'msg';
          tabs.innerHTML = [['all', t('📬 全部')], ['msg', t('💬 留言')], ['bottle', t('📜 漂流瓶')], ['tent', t('🏕️ 帳篷')], ['news', t('📢 公告')]]
            .map(([id, zh]) => {
              const [ic, ...nm] = zh.split(' ');
              const n = rows.filter((x) => x.new && (id === 'all' || of(x) === id)).length;
              return `<button type="button" data-ibt="${id}" class="${id === tab ? 'on' : ''}"><b>${ic}</b>${nm.join(' ')}${n ? `<i>${n}</i>` : ''}</button>`;
            })
            .join('');
          if (tab === 'bottle') {
            // 新的回信、愛心就寫在信上面；整本留著，不受 14 天限制
            list.innerHTML = '';
            const box = document.createElement('div');
            list.append(box);
            book.load().then(() => box.isConnected && book.draw(box));
            return;
          }
          const L = rows.map((x, i) => [x, i]).filter(([x]) => tab === 'all' || of(x) === tab);
          reply.keep(() => {
            list.innerHTML = L.length
              ? L.map(([x, i]) => {
                  const v = look(x);
                  return `<div class="ib-row${x.new ? ' new' : ''}" data-ib="${i}"><i>${v.icon}</i><div><b>${esc(v.b)}</b>${v.s ? `<small class="ib-s">${esc(v.s)}</small>` : ''}${x.k === 'event' ? '' : `<small class="ib-at">${when(x.at)}</small>`}${x.k === 'note' && x.can ? reply.html({ at: x.r, re: x.re }, true) : ''}</div>${v.act ? `<button type="button" class="mini-btn" data-iba="${v.act[0]}">${v.act[1]}</button>` : ''}</div>`;
                }).join('')
              : `<div class="dex-note ib-none">${tab === 'news' ? t('現在沒有公告') : t('還沒有消息。去朋友的帳篷留句話，他就會收到喔')}</div>`;
          });
          // 🌐 別國語言的留言自動翻
          for (const [x, i] of L.slice(0, 20)) {
            if (!['note', 'noteRe', 'reply'].includes(x.k)) continue;
            translateChatEx(x.x, true).then((o) => {
              const el = o?.out && list.querySelector(`[data-ib="${i}"] .ib-s`);
              if (el && !el.nextElementSibling?.classList.contains('guest-tr')) el.insertAdjacentHTML('afterend', `<div class="guest-tr">🌐 ${esc(o.out)}</div>`);
            });
          }
        };
        reply = createNoteReply({
          list,
          render: draw,
          onReply: async (at, text) => {
            const e = await replyNote(at, text);
            const n = rows.find((x) => x.k === 'note' && x.r === at);
            if (!e && n) n.re = text ? { t: text } : undefined;
            return e;
          },
        });
        tabs.addEventListener('click', (e) => {
          const b = e.target.closest('[data-ibt]');
          if (!b) return;
          tab = b.dataset.ibt;
          reply.reset();
          draw();
          list.scrollTop = 0;
        });
        list.addEventListener('click', (e) => {
          const k = e.target.closest('[data-iba]')?.dataset.iba;
          if (!k) return;
          if (k === 'mk') {
            const b = e.target.closest('[data-iba]');
            b.disabled = true; // 按一次就好
            return market.claim().then((ok) => {
              if (!ok) return void (b.disabled = false);
              rows = rows.filter((x) => x.k !== 'mk');
              badge();
              if (list.isConnected) draw();
            });
          }
          if (k === 'sup') return openSupport('reply');
          if (k === 'bottle') {
            tab = 'bottle';
            reply.reset();
            return draw();
          }
          const x = rows[Number(e.target.closest('[data-ib]').dataset.ib)];
          modal.close();
          if (k === 'go') return goEvent?.(x.go); // 👉 活動：帶他走過去
          updNews.show(x.page);
        });
        body.querySelector('.ib-quest')?.addEventListener('click', () => openQuest());
        draw();
      },
    );
  }
  btn.addEventListener('click', async () => {
    if (isUp) return;
    isUp = true;
    await open().finally(() => (isUp = false));
  });
  return { open, badge };
}
