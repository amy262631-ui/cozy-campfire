/**
 * 🏕️ 12/5「你不在的時候⋯」上線小卡 ＋ ✉️ 漂流瓶回信（前端）。伺服器那邊在 server/handlers/away.js
 * 規範第 14 條：新功能放獨立檔案，main.js 只留接線（initAwayNews、replyBoxHtml、bindReplyBox）
 */
import { t } from '../i18n/i18n.js';
import { DISH_BY_ID, dishName } from '../game/cooking.js';
import { translateChatEx, detectLang, myTrLang } from '../network/chatTranslate.js';

const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const bold = (n) => `<b>${esc(n)}</b>`;

/** 名字列表：最多列 3 個，再多就「⋯等 N 人」 */
function who(list = []) {
  const ns = list.map(bold);
  return ns.length > 3 ? t('{list} 等 {n} 人', { list: ns.slice(0, 3).join(t('、')), n: ns.length }) : ns.join(t('、'));
}

/** 伺服器送來的 awayNews → 一行一行的 HTML */
export function awayRows(v = {}) {
  const rows = [];
  if (v.visit?.length) rows.push(t('👣 {names} 來過你的帳篷', { names: who(v.visit) }));
  if (v.like?.length) rows.push(t('👍 {names} 幫你的帳篷按讚', { names: who(v.like) }));
  const notes = (v.note ?? []).slice().reverse();
  for (const e of notes.slice(0, 3)) rows.push(t('📖 {name} 留言：「{text}」', { name: bold(e.n), text: esc(e.x) }));
  if (notes.length > 3) rows.push(`<small>${t('⋯還有 {n} 則留言（帳篷裡的留言本、門口郵筒看得到）', { n: notes.length - 3 })}</small>`);
  for (const e of (v.dine ?? []).slice(-3).reverse()) {
    const d = DISH_BY_ID[e.x];
    rows.push(t('🍽️ {name} 吃了你的{icon} {dish}', { name: bold(e.n), icon: d?.icon ?? '', dish: d ? dishName(d, t) : '' }));
  }
  if (v.water?.length) rows.push(t('💧 {names} 幫你的菜園澆水', { names: who(v.water) }));
  const bt = new Map();
  for (const e of v.bottle ?? []) bt.set(e.x, [...(bt.get(e.x) ?? []), e.n]);
  for (const [text, ns] of bt) rows.push(t('💌 你的漂流瓶「{text}⋯」收到 {n} 顆愛心：{names}', { text: esc(text), n: ns.length, names: who([...new Set(ns)]) }));
  for (const e of (v.reply ?? []).slice(-5).reverse()) rows.push(t('✉️ {name} 回了你的漂流瓶「{text}⋯」：「{reply}」', { name: bold(e.n), text: esc(e.y), reply: esc(e.x) }));
  return rows;
}

/** 別國語言的字放進 el 翻譯（翻不了就藏起來） */
function translateInto(el, text) {
  if (!el || !detectLang(text) || detectLang(text) === myTrLang()) return;
  el.textContent = t('🌐 翻譯中⋯');
  el.hidden = false;
  translateChatEx(text, true).then((r) => {
    if (!el.isConnected) return;
    if (r?.out) el.textContent = `🌐 ${r.out}`;
    else el.hidden = true;
  });
}

/**
 * 接上伺服器的 awayNews、bottleReply
 * @param {{ net: any, modal: any, hud: any, audio: any, social: any, hasTent: () => boolean, goHome: () => void }} o
 */
export function initAwayNews({ net, modal, hud, audio, social, hasTent, goHome }) {
  net.on('awayNews', (v = {}) => {
    const rows = awayRows(v);
    if (!rows.length) return;
    const home = hasTent() && !!(v.visit || v.like || v.note || v.dine);
    const show = () =>
      modal.open(
        t('🏕️ 你不在的時候⋯'),
        `<div class="away-news">${rows.map((r) => `<div class="away-row">${r}</div>`).join('')}</div>
         ${home ? `<div class="yard-opts"><button type="button" class="mini-btn" id="away-home">${t('⛺ 回我的帳篷看看')}</button></div>` : ''}`,
        (body) => body.querySelector('#away-home')?.addEventListener('click', () => (modal.close(), goHome())),
      );
    // 剛進來可能還開著每日登入卡、公告⋯ → 等畫面上沒有其他視窗、分頁在前景再跳（最多等 2 分鐘）
    const t0 = performance.now();
    const tryShow = () => {
      if (modal.isOpen || document.hidden) return performance.now() - t0 < 120000 && setTimeout(tryShow, 1500);
      audio.sfx('bell');
      show();
    };
    tryShow();
  });

  // 自己的漂流瓶收到回信（在線上）→ 一張信紙；畫面上已經有別的視窗就先跳提示；都記進聊天紀錄
  net.on('bottleReply', ({ name, text, reply }) => {
    audio.sfx('bell');
    const msg = t('✉️ {name} 回了你的漂流瓶「{text}⋯」：「{reply}」', { name, text, reply });
    social.addLog('', msg, { system: true, big: true });
    if (modal.isOpen) return hud.toast(msg, 8000);
    modal.open(
      t('✉️ 漂流瓶收到回信了！'),
      `<div class="dex-note">${t('回你的「{text}⋯」', { text: esc(text) })}</div>
       <div class="btl-paper">${esc(reply)}<small>—— ${esc(name)}</small><div class="btl-tr" id="btl-tr2" hidden></div></div>`,
      (body) => translateInto(body.querySelector('#btl-tr2'), reply),
    );
  });
}

/** 漂流瓶信紙下面的回信框 */
export function replyBoxHtml({ name, replied }) {
  return `<div class="btl-reply">${
    replied
      ? `<div class="dex-note">${t('✉️ 已經回過信了')}</div>`
      : `<input type="text" class="btl-reply-in" id="btl-reply-in" maxlength="40" enterkeyhint="send" placeholder="${esc(t('✉️ 回一句話給 {name}', { name }))}"><button type="button" class="mini-btn" id="btl-reply-go">${t('寄出')}</button>`
  }</div>`;
}

/** 回信框的按鈕、Enter 鍵 */
export function bindReplyBox(body, { k, name, net, hud }) {
  const rin = body.querySelector('#btl-reply-in');
  const rgo = body.querySelector('#btl-reply-go');
  if (!rin || !rgo) return;
  const send = async () => {
    const txt = rin.value.trim();
    if (!txt) return hud.toast(t('✉️ 先寫一句話'));
    rgo.disabled = rin.disabled = true;
    const r = await net.request('bottleReply', { k, text: txt });
    if (r?.ok) {
      rin.parentElement.innerHTML = `<div class="dex-note">${t('✉️ 回信寄出了！{name} 會收到', { name: esc(name) })}</div>`;
      return hud.toast(t('✉️ 回信寄出了！{name} 會收到', { name }));
    }
    rgo.disabled = rin.disabled = r?.reason === 'done' || r?.reason === 'day' || r?.reason === 'muted';
    hud.toast(
      r?.reason === 'done' ? t('✉️ 已經回過信了') : r?.reason === 'day' ? t('✉️ 今天回信的次數用完了，明天再來') : r?.reason === 'muted' ? t('🔇 你暫時不能說話') : r?.reason === 'tooFast' ? t('慢一點，等幾秒再寄') : t('✉️ 沒寄出去，再試一次'),
    );
  };
  rgo.addEventListener('click', send);
  rin.addEventListener('keydown', (e) => {
    e.stopPropagation(); // 打字時不要觸發移動、甩竿的快捷鍵
    if (e.key === 'Enter' && !e.isComposing) send();
  });
}
