/**
 * 💬 密頻的對話畫面（作者 12/9：「能不能更像 LINE，目前用起來普通」「對話要能複製，手機平板電腦都要」）
 *   規範 14：main.js 只接線，畫面和動作放這裡
 *
 *   dmListHtml(msgs, name)            整串對話（中間插「今天／12/8（一）」日期條；對方連續講話只第一則有頭像和名字）
 *   appendDm(list, m, name)           對方回話：加在最下面（不整個重畫，正在打的字才不會不見）
 *   addDmTranslations(list, tr, n)    對方用別國語言寫的：泡泡下面多一行 🌐 翻譯（最近 n 則）
 *   bindDmCopy(list, toast)           點一下（或長按、右鍵）泡泡 → 跳「📋 複製」
 *
 *   m：{ t: 文字, at: 時間, me: 是不是自己說的 }
 */
import { t, lang } from '../i18n/i18n.js';
import { HB_DM } from '../game/cnyRed.js';
import { giftPicByName } from './itemPic.js';

/** 🧧 按鈕自動留的拜年：換成自己的語言 */
const say = (s) => (s === HB_DM ? t(HB_DM) : s);

const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const TZ = 'Asia/Taipei';
const dayKey = (at) => new Intl.DateTimeFormat('en-CA', { timeZone: TZ }).format(new Date(at)); // 2026-12-09
const hhmm = (at) => new Intl.DateTimeFormat('zh-TW', { timeZone: TZ, hour: '2-digit', minute: '2-digit', hour12: false }).format(new Date(at));
function dayLabel(at) {
  const k = dayKey(at);
  const now = Date.now();
  if (k === dayKey(now)) return t('今天');
  if (k === dayKey(now - 864e5)) return t('昨天');
  // 12/8（二）、Tue, 12/8⋯ 照玩家的語言
  const loc = String(lang || 'zh-TW').startsWith('zh') ? 'zh-TW' : lang;
  return new Intl.DateTimeFormat(loc, { timeZone: TZ, month: 'numeric', day: 'numeric', weekday: 'short' }).format(new Date(at));
}

/**
 * 🎁 真的送禮＝禮物卡（作者 12/22：有人複製文字假裝送禮）。m.g 是伺服器記的，打字、複製貼上永遠只是一般泡泡
 *   文字格式（伺服器 giftSend）：🎁 圖示 名字（顏色圖示 顏色） ×數量
 */
function giftCardHtml(m, name) {
  const x = /^🎁 (\S+) (.+?)(?:（(\S+) (.+?)）)? ×(\d+)$/u.exec(m.t);
  const [, icon, zh, ci, cz, n] = x ?? [null, '🎁', m.t.replace(/^🎁 /u, '')];
  const pic = giftPicByName(zh); // 🖼️ 12/29 換成實物圖
  const who = m.me ? t('🎀 你送給 {name}', { name }) : t('🎀 {name} 送你', { name });
  return `<div class="dm-gcard${m.me ? ' me' : ''}"><small class="gc-who">${esc(who)}</small><i class="gc-icon">${pic ? `<img class="dish-pic" src="${pic}" alt="" data-ic="${esc(icon)}" onerror="this.replaceWith(this.dataset.ic)">` : esc(icon)}</i><b class="gc-name">${esc(t(zh))}${cz ? `<em>${esc(ci)} ${esc(t(cz))}</em>` : ''}${n ? `<span class="gc-n">×${n}</span>` : ''}</b><small class="gc-ok">${m.me ? t('✅ 已送到對方背包') : t('✅ 已放進你的背包')}・${hhmm(m.at)}</small></div>`;
}

function msgHtml(m, prev, name) {
  const day = !prev || dayKey(prev.at) !== dayKey(m.at) ? `<div class="dm-day"><span>${dayLabel(m.at)}</span></div>` : '';
  if (m.g) return `${day}<div class="dm-msg gift${m.me ? ' me' : ''}" data-at="${m.at}" data-g="1">${giftCardHtml(m, name)}</div>`;
  // 對方連續講（同一天、5 分鐘內）：後面幾則不重複頭像和名字
  const run = !day && prev && !prev.me && !prev.g && !m.me && m.at - prev.at < 5 * 60e3;
  const head = ''; // 12/9 作者：不要頭像（圓圈裡一個字很怪），只寫名字
  return `${day}<div class="dm-msg${m.me ? ' me' : ''}${run ? ' run' : ''}" data-at="${m.at}">${head}<div class="dm-col">${m.me || run ? '' : `<b class="dm-name">${esc(name)}</b>`}<div class="dm-row"><span class="dm-b"${m.t === HB_DM ? ' data-sys="1"' : ''}>${esc(say(m.t))}</span><small class="dm-time">${hhmm(m.at)}</small></div></div></div>`;
}

export function dmListHtml(msgs, name) {
  return msgs.map((m, i) => msgHtml(m, msgs[i - 1], name)).join('');
}

export function appendDm(list, m, name) {
  const last = [...list.querySelectorAll('.dm-msg')].at(-1);
  const prev = last ? { at: Number(last.dataset.at) || 0, me: last.classList.contains('me'), g: !!last.dataset.g } : null;
  list.insertAdjacentHTML('beforeend', msgHtml(m, prev, name));
  return list.lastElementChild;
}

/** 🌐 對方的話翻譯（只翻最近 n 則） */
export function addDmTranslations(list, translate, n = 20, els = null) {
  for (const el of els ?? [...list.querySelectorAll('.dm-msg:not(.me)')].slice(-n)) {
    const b = el.querySelector('.dm-b');
    if (!b || b.dataset.sys) continue; // 自動留的拜年已經是自己的語言
    translate(b.textContent).then((tr) => {
      if (!tr || !el.isConnected) return;
      const nearBottom = list.scrollHeight - list.scrollTop - list.clientHeight < 60;
      const em = document.createElement('em');
      em.className = 'dm-tr';
      em.textContent = `🌐 ${tr}`;
      el.querySelector('.dm-col').appendChild(em);
      if (nearBottom) list.scrollTop = list.scrollHeight;
    });
  }
}

async function copyText(s) {
  try {
    await navigator.clipboard.writeText(s);
    return true;
  } catch {
    // 舊的瀏覽器、沒有權限：用隱藏的輸入框複製
    const ta = document.createElement('textarea');
    ta.value = s;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;left:-9999px;top:0;opacity:0';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, s.length);
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    ta.remove();
    return ok;
  }
}

/** 📋 點泡泡（手機長按、電腦右鍵也可以）→ 泡泡上面跳「📋 複製」 */
export function bindDmCopy(list, toast) {
  let menu = null;
  const hide = () => {
    menu?.remove();
    menu = null;
    list.querySelector('.dm-b.pick')?.classList.remove('pick');
  };
  const show = (b) => {
    const same = b.classList.contains('pick');
    hide();
    if (same) return;
    b.classList.add('pick');
    menu = document.createElement('div');
    menu.className = 'dm-menu';
    menu.innerHTML = `<button type="button">${t('📋 複製')}</button>`;
    menu.querySelector('button').addEventListener('click', async (e) => {
      e.stopPropagation();
      const ok = await copyText(b.textContent);
      hide();
      toast(ok ? t('📋 複製好了') : t('沒有複製成功，長按文字自己選看看'));
    });
    b.closest('.dm-row').appendChild(menu);
  };
  list.addEventListener('click', (e) => {
    const b = e.target.closest('.dm-b');
    if (b && !getSelection()?.toString()) return show(b); // 電腦正在拖曳選字：不要跳
    if (!e.target.closest('.dm-menu')) hide();
  });
  list.addEventListener('contextmenu', (e) => {
    const b = e.target.closest('.dm-b');
    if (!b) return;
    e.preventDefault();
    if (!b.classList.contains('pick')) show(b);
  });
  list.addEventListener('scroll', hide, { passive: true });
}

/** 清單上的時間：今天 → 21:05、昨天 → 昨天、更早 → 12/8 */
function listTime(at) {
  if (!at) return '';
  const k = dayKey(at);
  if (k === dayKey(Date.now())) return hhmm(at);
  if (k === dayKey(Date.now() - 864e5)) return t('昨天');
  const [, m, d] = k.split('-').map(Number);
  return `${m}/${d}`;
}

/**
 * 👫 好友清單的一行（作者 12/9：「點進去能不能像 LINE 好友那樣的清單」）
 *   （作者 12/9：不要頭像，名字前面的小圓點＝在不在線上）｜名字＋最後一句｜時間＋未讀數字；下面小字：在哪裡、營位、幾天沒來
 *   f：friendList 的一個好友；tags：小字（已經轉好的字）；note：沒有聊過時第二行顯示的字
 */
export function friendRowHtml(f, tags = [], note = '') {
  const last = f.last ? `${f.last.me ? t('你：') : ''}${f.last.g ? `<i class="fr-gift">${t('送禮')}</i> ` : ''}${esc(say(f.last.t))}` : esc(note);
  return `<button type="button" class="fr-line${f.unread ? ' has-new' : ''}" data-chat="${esc(f.hid)}">
    <span class="fr-mid"><b><i class="fr-dot${f.online ? ' on' : ''}"></i>${esc(f.name)}</b><small class="fr-last">${last}</small>${tags.length ? `<small class="fr-tags">${tags.join('・')}</small>` : ''}</span>
    <span class="fr-end">${f.last ? `<small>${listTime(f.last.at)}</small>` : ''}${f.unread ? `<i class="fr-unread">${f.unread > 99 ? '99+' : f.unread}</i>` : ''}</span>
  </button>`;
}

/** ▦ 方塊樣式（原本 11/09 的小方塊）：名字、在哪裡、營位、幾天沒來、紅色未讀數字（作者 12/9：清單和方塊兩種可以切換） */
export function friendChipHtml(f, tags = [], note = '') {
  return `<button type="button" class="fr-chip${f.unread ? ' has-new' : ''}" data-chat="${esc(f.hid)}"><b><i class="fr-dot${f.online ? ' on' : ''}"></i>${esc(f.name)}</b>${note ? `<small>${esc(note)}</small>` : ''}${tags.map((x) => `<small>${x}</small>`).join('')}${f.unread ? `<i class="fr-new">${f.unread > 99 ? '99+' : f.unread}</i>` : ''}</button>`;
}

/** 好友清單用哪一種（記在這台裝置）：'list' 一行一個（預設）／'grid' 方塊 */
const VIEW_KEY = 'cozy-fr-view';
export const friendView = () => {
  try {
    return localStorage.getItem(VIEW_KEY) === 'grid' ? 'grid' : 'list';
  } catch {
    return 'list';
  }
};
export const setFriendView = (v) => {
  try {
    localStorage.setItem(VIEW_KEY, v);
  } catch {
    /* */
  }
};

export { dmEmojiBtn, bindDmEmoji } from './dmEmoji.js'; // 😊 12/12 密頻表情符號
