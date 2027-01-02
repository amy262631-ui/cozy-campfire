import { t } from '../i18n/i18n.js';
import { trButton, bindTranslate } from '../network/chatTranslate.js';
import { localPage, pagerHtml, bindPager } from './pager.js';
import { addCloseX } from './CloseX.js';
import { modBtn } from './ModTools.js';
import { kofiHtml, looksForeign } from './kofi.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** 便條紙的顏色（與木牌上畫的一致） */
export const NOTE_COLORS = ['#fff3b0', '#ffd6dc', '#d4f0d0', '#d6e6ff'];
const NOTE_MAX = 60;
const NOTE_COOLDOWN = 20000;

/**
 * 📌 作者 11/28：告示牌最上面的「置頂」（公告會被新的洗掉，這裡一直都在）
 *   要加新的置頂：往這個陣列加一筆（html 可以放連結；新的放最前面）
 */
const PRESS_URL = 'https://metamoa.com/moazine/mistforest';
/** 👥 作者 12/12：玩家自己開的臉書社團「迷霧森林攻略」，大家點連結就能去加入；感謝開社團、管社團的兩位玩家（名字照作者寫的，不翻譯） */
const FB_GROUP_URL = 'https://www.facebook.com/groups/1334695775452948';
const FB_THANKS = ['A.K.A.宇宙sama', '9999999萬月光麻糬'];
/** 💬 作者 2027/1/2：營地的 Discord 群組，放在第二個分頁最上面給大家加入 */
const DC_URL = 'https://discord.gg/kxhvprqaps';
const PINNED = () => [
  {
    icon: '💬',
    title: t('營地的 Discord 群組'),
    html: `<span class="np-desc">${t('想找人一起釣魚、聊天、分享截圖，歡迎加入營地的 Discord！')}<br></span><a href="${DC_URL}" target="_blank" rel="noopener">${t('👉 加入 Discord')}</a>`,
  },
  {
    icon: '👥',
    title: t('玩家開的臉書社團「迷霧森林攻略」'),
    html: `<span class="np-desc">${t('營地的玩家自己開了一個臉書社團，大家在裡面分享攻略、心得和截圖。想認識其他營友的話，歡迎加入！')}<br>${t('🙏 謝謝兩位管理員 {a} 和 {b} 幫大家開社團、整理攻略！', { a: `<b>${esc(FB_THANKS[0])}</b>`, b: `<b>${esc(FB_THANKS[1])}</b>` })}<br></span><a href="${FB_GROUP_URL}" target="_blank" rel="noopener">${t('👉 去臉書社團加入')}</a>`,
  },
  {
    icon: '📰',
    title: t('營地被韓國雜誌報導了！'),
    html: `<span class="np-desc">${t('韓國的 MetaMoa 線上雜誌「Moazine」寫了一篇營地的專訪：「不說話，只是看著火光也沒關係」。')}<br></span><a href="${PRESS_URL}" target="_blank" rel="noopener">${t('👉 看報導（韓文，上方可以切換英文）')}</a><a class="pin-badge" href="${PRESS_URL}?ref=badge&amp;utm_source=badge&amp;utm_medium=referral&amp;utm_campaign=moazine-badge" target="_blank" rel="noopener"><img src="https://metamoa.com/moazine/badge-dark.svg" alt="모아진에 실린 공간" width="195" height="40" onerror="this.parentNode.style.display='none'"></a>`,
  },
];

/** 幾分鐘前／幾小時前 */
function ago(at) {
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return t('剛剛');
  if (m < 60) return t('{n} 分鐘前', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('{n} 小時前', { n: h });
  return t('{n} 天前', { n: Math.floor(h / 24) });
}

/**
 * 營火告示牌（走到木牌前按 E 打開）：
 *  - 💬 留言板：看大家的便條、自己貼一張（所有分流共用）
 *  - 💡 給建議
 *  （11/11：「☕ 支持營地」分頁拿掉了，改成上方按鈕列的「💝 支持營地」，有年齡確認、付了會自動送東西）
 *
 *   onPost(text, color)  貼出留言
 */
export class NoticePanel {
  constructor({ hud, onPost, onContact, onHistory, root = document.getElementById('ui') }) {
    this.hud = hud;
    this.onHistory = onHistory;
    this.page = 0;
    this.reqId = 0;
    this.onPost = onPost;
    this.onContact = onContact;
    this.notes = [];
    this.tab = 'notes';
    this.color = 0;
    this.lastPost = 0;

    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="notice" id="notice">
        <div class="notice-card">
          <div class="notice-title">${t('📌 營火告示牌')}</div>
          <div class="notice-tabs">
            <button type="button" data-tab="notes" class="on">${t('💬 留言板')}</button>
            ${PINNED().length ? `<button type="button" data-tab="press">${t('📌 社團・報導')}</button>` : ''}
            ${looksForeign() ? `<button type="button" data-tab="kofi">${t('☕ 贊助')}</button>` : ''}
          </div>

          <div class="notice-page" data-page="notes">
            <form class="notice-form" id="notice-form" autocomplete="off">
              <textarea id="notice-text" maxlength="${NOTE_MAX}" rows="2" placeholder="${t('留一句話給之後來烤火的人⋯')}"></textarea>
              <div class="notice-form-row">
                <div class="notice-colors">
                  ${NOTE_COLORS.map((c, i) => `<button type="button" data-color="${i}" class="${i === 0 ? 'on' : ''}" style="background:${c}" aria-label="color ${i + 1}"></button>`).join('')}
                </div>
                <span class="notice-count" id="notice-count">0/${NOTE_MAX}</span>
                <button type="submit" class="notice-post">${t('📌 貼上去')}</button>
              </div>
            </form>
            <div class="notice-list" id="notice-list"></div>
          </div>

          <!-- 📰 作者 11/30：置頂的報導搬到自己的分頁（留言板直接看到大家的留言）；「給建議／聯絡作者」分頁拿掉（還是可以從 👫 好友 → ✉️ 聯絡作者） -->
          <div class="notice-page" data-page="press" hidden>
            <div class="notice-pins">${PINNED()
              .map((p) => `<div class="notice-pin"><div class="np-head">${p.icon} <b>${p.title}</b></div><div class="np-body">${p.html}</div></div>`)
              .join('')}</div>
          </div>

          <!-- ☕ 作者 12/23：不增加介面按鈕，Ko-fi 贊助放在告示牌第三個分頁（只有國外玩家看得到） -->
          ${looksForeign() ? `<div class="notice-page" data-page="kofi" hidden>${kofiHtml()}</div>` : ''}

          <div class="notice-foot">
            <span></span>
            <button type="button" class="notice-close" id="notice-close">${t('關閉')}</button>
          </div>
        </div>
      </div>
      `,
    );
    const $ = (s) => root.querySelector(s);
    this.el = $('#notice');
    this.listEl = $('#notice-list');
    this.text = $('#notice-text');
    this.count = $('#notice-count');

    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
    // 點背景關閉
    this.el.addEventListener('click', (e) => e.target === this.el && this.close());
    $('#notice-close').addEventListener('click', () => this.close());
    addCloseX($('#notice-close'), '.notice-card'); // 右上角 ✕

    this.el.querySelectorAll('[data-tab]').forEach((b) => b.addEventListener('click', () => this.#setTab(b.dataset.tab)));
    this.el.querySelectorAll('[data-color]').forEach((b) =>
      b.addEventListener('click', () => {
        this.color = Number(b.dataset.color);
        this.el.querySelectorAll('[data-color]').forEach((x) => x.classList.toggle('on', x === b));
      }),
    );
    this.text.addEventListener('input', () => (this.count.textContent = `${this.text.value.length}/${NOTE_MAX}`));
    // Enter 送出、Shift+Enter 換行
    this.text.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) {
        e.preventDefault();
        $('#notice-form').requestSubmit();
      }
    });
    $('#notice-form').addEventListener('submit', (e) => {
      e.preventDefault();
      this.#post();
    });


    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') this.close();
    });
  }

  get isOpen() {
    return this.el.classList.contains('show');
  }

  open() {
    this.el.classList.add('show');
    this.page = 0;
    this.#renderNotes();
  }

  close() {
    this.el.classList.remove('show');
    this.text.blur();
  }

  /** 伺服器（或單人模式）傳來最新留言 */
  setNotes(list) {
    this.notes = list ?? [];
    if (this.isOpen && this.page === 0) this.#renderNotes(); // 翻到舊的頁面時不要突然跳走
  }

  #setTab(tab) {
    this.tab = tab;
    this.el.querySelectorAll('[data-tab]').forEach((b) => b.classList.toggle('on', b.dataset.tab === tab));
    this.el.querySelectorAll('[data-page]').forEach((p) => (p.hidden = p.dataset.page !== tab));
  }

  #post() {
    const text = this.text.value.replace(/\s+/g, ' ').trim().slice(0, NOTE_MAX);
    if (!text) return;
    const wait = NOTE_COOLDOWN - (Date.now() - this.lastPost);
    if (wait > 0) {
      this.hud.toast(t('留言太快了，{n} 秒後再貼一張吧', { n: Math.ceil(wait / 1000) }));
      return;
    }
    this.lastPost = Date.now();
    this.onPost?.(text, this.color);
    this.text.value = '';
    this.count.textContent = `0/${NOTE_MAX}`;
    this.text.blur();
  }

  async #renderNotes() {
    bindTranslate(this.listEl);
    const id = ++this.reqId;
    let res = (await this.onHistory?.('notes', this.page)) ?? null;
    if (id !== this.reqId) return; // 已經翻到別頁了
    if (!res?.ok) res = localPage([...this.notes].reverse(), this.page);
    this.page = res.page;
    const list = res.items;
    this.listEl.innerHTML = pagerHtml(res.page, res.pages) + (list.length
      ? list
          .map(
            (n, i) => `
          <div class="notice-note" style="background:${NOTE_COLORS[n.color | 0] ?? NOTE_COLORS[0]};--tilt:${((i * 37) % 5) - 2}deg">
            <div class="notice-note-text">${esc(n.text)}</div>
            <div class="notice-note-by">— ${esc(n.name)} · ${ago(n.at)}${trButton(n.text)}${modBtn({ kind: 'notes', key: n.at, hid: n.hid, name: n.name, text: n.text })}</div>
          </div>`,
          )
          .join('')
      : `<div class="notice-empty">${t('還沒有人留言，來貼第一張吧 📌')}</div>`) + pagerHtml(res.page, res.pages);
    bindPager(this.listEl, (d) => {
      this.page = Math.max(0, this.page + d);
      this.listEl.scrollTop = 0;
      this.listEl.closest('.notice-page')?.scrollTo?.(0, 0);
      this.#renderNotes();
    });
  }
}
