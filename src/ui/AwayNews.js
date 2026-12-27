/**
 * 🏕️ 12/5「你不在的時候⋯」＋ ✉️ 漂流瓶回信（前端）。伺服器那邊在 server/handlers/away.js
 * 規範第 14 條：新功能放獨立檔案，main.js 只留接線（initAwayNews、replyBoxHtml、bindReplyBox）
 *
 * 12/5 21:57 作者「老玩家進來一堆通知要看（包含漂流瓶）」→ 不跳視窗：
 *   上線時一則提示（第一件事＋還有幾件），全部寫進「💬 聊天紀錄」；在線上收到回信也是提示＋聊天紀錄
 */
import { t } from '../i18n/i18n.js';
import { DISH_BY_ID, dishName } from '../game/cooking.js';

const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** 名字列表：最多列 3 個，再多就「⋯等 N 人」（純文字：提示、聊天紀錄會自己處理特殊字元） */
function who(list = []) {
  return list.length > 3 ? t('{list} 等 {n} 人', { list: list.slice(0, 3).join(t('、')), n: list.length }) : list.join(t('、'));
}

/** 伺服器送來的 awayNews → 一行一行的純文字 */
export function awayRows(v = {}) {
  const rows = [];
  if (v.visit?.length) rows.push(t('👣 {names} 來過你的帳篷', { names: who(v.visit) }));
  if (v.like?.length) rows.push(t('👍 {names} 幫你的帳篷按讚', { names: who(v.like) }));
  const notes = (v.note ?? []).slice().reverse();
  for (const e of notes.slice(0, 3)) rows.push(t('📖 {name} 留言：「{text}」', { name: e.n, text: e.x }));
  if (notes.length > 3) rows.push(t('⋯還有 {n} 則留言（帳篷裡的留言本、門口郵筒看得到）', { n: notes.length - 3 }));
  for (const e of (v.noteRe ?? []).slice(-3).reverse()) rows.push(t('📖 {name} 回覆了你的留言：「{text}」', { name: e.n, text: e.x })); // ↩️ 12/27
  for (const e of (v.dine ?? []).slice(-3).reverse()) {
    const d = DISH_BY_ID[e.x];
    rows.push(t('🍽️ {name} 吃了你的{icon} {dish}', { name: e.n, icon: d?.icon ?? '', dish: d ? dishName(d, t) : '' }));
  }
  if (v.water?.length) rows.push(t('💧 {names} 幫你的菜園澆水', { names: who(v.water) }));
  const bt = new Map();
  for (const e of v.bottle ?? []) bt.set(e.x, [...(bt.get(e.x) ?? []), e.n]);
  for (const [text, ns] of bt) rows.push(t('💌 你的漂流瓶「{text}⋯」收到 {n} 顆愛心：{names}', { text, n: ns.length, names: who([...new Set(ns)]) }));
  for (const e of (v.reply ?? []).slice(-5).reverse()) rows.push(t('✉️ {name} 回了你的漂流瓶「{text}⋯」：「{reply}」', { name: e.n, text: e.y, reply: e.x }));
  return rows;
}

/**
 * 接上伺服器的 awayNews、bottleReply（都不跳視窗：提示＋聊天紀錄）
 * @param {{ net: any, hud: any, audio: any, social: any }} o
 */
export function initAwayNews({ net, hud, audio, social }) {
  net.on('awayNews', (v = {}) => {
    const rows = awayRows(v);
    if (!rows.length) return;
    social.addLog('', t('🏕️ 你不在的時候⋯'), { system: true, big: true });
    for (const r of rows) social.addLog('', r, { system: true });
    // 剛進來先讓登入卡、更新公告跳完，晚一點再提示（不疊在一起）
    setTimeout(() => {
      audio.sfx('bell');
      hud.toast(rows.length > 1 ? t('🏕️ 你不在的時候：{first}（還有 {n} 件，在「💬 聊天紀錄」）', { first: rows[0], n: rows.length - 1 }) : t('🏕️ 你不在的時候：{first}', { first: rows[0] }), 9000);
    }, 8000);
  });

  // 自己的漂流瓶收到回信（在線上）→ 提示＋聊天紀錄
  net.on('bottleReply', ({ name, text, reply }) => {
    audio.sfx('bell');
    const msg = t('✉️ {name} 回了你的漂流瓶「{text}⋯」：「{reply}」', { name, text, reply });
    social.addLog('', msg, { system: true, big: true });
    hud.toast(msg, 8000);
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
