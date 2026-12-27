import { t } from '../i18n/i18n.js';
import { fitLeftStack } from './fitLeftStack.js';
import { addCloseX } from './CloseX.js';
import { translateChatEx } from '../network/chatTranslate.js';
import { modBtn } from './ModTools.js';
import { createNoteReply } from './NoteReply.js';

/**
 * 帳篷裡的「按讚」「留言本」：拜訪別人的帳篷時可以按讚、留一句話；主人看得到大家的留言。
 *   onLike()      → Promise<{ liked, likes } | null>
 *   onNote(text)  → Promise<string | null>（錯誤訊息）
 *   onDelNote(at) → Promise<boolean>（主人刪掉一則留言）
 *   onReply(at, text) → Promise<string | null>（主人回覆一則留言；空字＝拿掉；回傳錯誤訊息）
 */
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export class GuestPanel {
  constructor({ onLike, onNote, onDelNote, onReply, onLeave, onHome, root = document.getElementById('ui') }) {
    this.root = root;
    Object.assign(this, { onLike, onNote, onDelNote, onLeave, onHome });
    this.home = null;
    this.mine = false;
    this.liked = false;
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="guest-tools" id="guest-tools" hidden>
        <button type="button" id="guest-like"></button>
        <button type="button" id="guest-book"></button>
        <button type="button" id="guest-exit">${t('🚪 出去')}</button>
        <button type="button" id="guest-home" hidden>${t('🏠 回我家')}</button>
      </div>
      <div class="tent-rail" id="tent-rail" hidden>
        <button type="button" data-rail="like"><span class="tr-ic">❤️</span><b class="tr-badge" hidden></b><i>${t('讚')}</i></button>
        <button type="button" data-rail="book"><span class="tr-ic">📖</span><b class="tr-badge" hidden></b><i>${t('留言')}</i></button>
        <button type="button" data-rail="more"><span class="tr-ic">⋯</span><i>${t('更多')}</i></button>
        <div class="tent-pop" id="tent-pop" hidden></div>
      </div>
      <div class="guest-panel" id="guest-panel">
        <div class="guest-card">
          <div class="guest-title" id="guest-title"></div>
          <div class="guest-list" id="guest-list"></div>
          <form class="guest-form" id="guest-form">
            <input class="join-input" id="guest-input" maxlength="60" autocomplete="off" placeholder="${t('留一句話給主人（60 字內）')}" />
            <button type="submit" class="acct-btn">${t('留言')}</button>
          </form>
          <div class="acct-msg" id="guest-msg"></div>
          <button type="button" class="shop-close" id="guest-close">${t('關閉')}</button>
        </div>
      </div>`,
    );
    const $ = (s) => root.querySelector(s);
    this.tools = $('#guest-tools');
    this.likeBtn = $('#guest-like');
    this.bookBtn = $('#guest-book');
    this.panel = $('#guest-panel');
    this.list = $('#guest-list');
    this.reply = createNoteReply({ list: this.list, onReply, render: () => this.render() }); // ↩️ 12/27 主人回覆
    this.titleEl = $('#guest-title');
    this.input = $('#guest-input');
    this.msg = $('#guest-msg');
    for (const el of [this.tools, this.panel]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    // 📱 作者 12/1：手機帳篷裡的按鈕太大、太佔畫面 → 改成左邊三個小圓（像時下手遊：小圖示＋紅色數字，按了才展開）
    //   ❤️ 讚（訪客按一下按讚）、📖 留言（跳出最新兩則＋看全部）、⋯ 更多（開放參觀／回我家／出去）
    //   按鈕本身還是原本那幾顆（#guest-like、#home-open…），小圓只是幫忙按，邏輯不重寫
    this.rail = $('#tent-rail');
    this.pop = $('#tent-pop');
    this.rail.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.rail.addEventListener('click', (e) => {
      const b = e.target.closest('[data-rail]');
      const it = e.target.closest('[data-pop]');
      if (it) {
        const id = it.dataset.pop;
        this.closePop();
        if (id === 'book') this.open();
        else document.getElementById(id)?.click();
        return;
      }
      if (!b) return;
      const k = b.dataset.rail;
      if (k === 'like') {
        if (this.mine) this.showPop('like');
        else this.likeBtn.click();
        return;
      }
      if (this.popKind === k) return this.closePop();
      this.showPop(k);
    });
    // 點畫面其他地方：小選單收起來
    document.addEventListener('pointerdown', (e) => {
      if (!this.pop.hidden && !this.rail.contains(e.target)) this.closePop();
    });
    this.input.addEventListener('keydown', (e) => e.stopPropagation()); // 打字時不要走路
    // 🗑️ 主人刪留言（作者 11/16）
    this.list.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-gdel]');
      if (!b || !this.mine) return;
      if (!confirm(t('刪掉這則留言？'))) return;
      await this.onDelNote?.(Number(b.dataset.gdel));
    });
    this.likeBtn.addEventListener('click', async () => {
      if (this.mine || this.busy) return;
      this.busy = true;
      const res = await this.onLike?.();
      this.busy = false;
      if (res) {
        this.liked = res.liked;
        if (this.home) this.home.likes = res.likes;
        this.render();
      }
    });
    this.bookBtn.addEventListener('click', () => this.open());
    root.querySelector('#guest-exit').addEventListener('click', () => this.onLeave?.());
    // 🏠 作者 11/28：在別人帳篷裡直接回自己的帳篷（不用先出去再走回家）
    this.homeBtn = root.querySelector('#guest-home');
    this.homeBtn.addEventListener('click', () => this.onHome?.());
    $('#guest-close').addEventListener('click', () => this.close());
    addCloseX($('#guest-close'), '.guest-card'); // 右上角 ✕
    window.addEventListener('keydown', (e) => {
      if (e.code === 'Escape' && this.panel.classList.contains('show')) this.close(); // 電腦版按 Esc 關閉
    });
    this.panel.addEventListener('click', (e) => e.target === this.panel && this.close());
    $('#guest-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const text = this.input.value.trim();
      if (!text || this.busy) return;
      this.busy = true;
      const err = await this.onNote?.(text);
      this.busy = false;
      this.msg.textContent = err ?? '';
      if (!err) this.input.value = '';
    });
  }

  /** 進出帳篷時呼叫；home 為 null 表示不在帳篷裡 */
  set(home, { mine = false, liked } = {}) {
    this.home = home;
    this.mine = mine;
    if (liked != null) this.liked = liked;
    this.tools.hidden = !home;
    this.rail.hidden = !home;
    this.closePop();
    // 主人在自己帳篷：讚、留言本排進布置那一欄的最上面，才不會和「布置／開放參觀／出去」疊在一起
    const homeTools = document.getElementById('home-tools');
    if (mine && home && homeTools) {
      if (this.tools.parentElement !== homeTools) homeTools.prepend(this.tools);
    } else if (this.tools.parentElement !== this.root) this.root.append(this.tools);
    this.tools.classList.toggle('stacked', this.tools.parentElement === homeTools);
    requestAnimationFrame(() => fitLeftStack(this.tools.classList.contains('stacked') ? homeTools : this.tools)); // 📱 不壓到聊天列、搖桿
    this.reply.reset();
    if (!home) this.close();
    this.render();
  }

  /** 小圓旁邊跳出的小選單 */
  showPop(kind) {
    const h = this.home;
    if (!h) return;
    this.popKind = kind;
    let html = '';
    if (kind === 'like') {
      html = `<div class="tp-title">${t('❤️ {n} 個讚', { n: h.likes ?? 0 })}</div><div class="tp-note">${t('旅人來參觀時按的讚')}</div>`;
    } else if (kind === 'book') {
      const notes = [...(h.notes ?? [])].reverse().slice(0, 2);
      html = `<div class="tp-title">${t('📖 留言本 {n}', { n: (h.notes ?? []).length })}</div>${
        notes.length ? notes.map((n) => `<div class="tp-note"><b>${esc(n.n)}</b>：${esc(n.t)}</div>`).join('') : `<div class="tp-note">${this.mine ? t('還沒有人留言，開放參觀後旅人就能來留言') : t('還沒有人留言，當第一個吧')}</div>`
      }<button type="button" data-pop="book">${this.mine ? t('📖 看全部留言') : t('📖 看全部、留一句話')}</button>`;
    } else {
      const open = document.getElementById('home-open');
      const home = document.getElementById('guest-home');
      const items = this.mine
        ? [open && `<button type="button" data-pop="home-open">${esc(open.textContent)}<small>${open.classList.contains('closed') ? t('點一下開放參觀') : t('點一下改成不開放')}</small></button>`, `<button type="button" data-pop="home-exit">${t('🚪 出去')}</button>`]
        : [home && !home.hidden && `<button type="button" data-pop="guest-home">${t('🏠 回我家')}</button>`, `<button type="button" data-pop="guest-exit">${t('🚪 出去')}</button>`];
      html = items.filter(Boolean).join('');
    }
    this.pop.innerHTML = html;
    this.pop.dataset.kind = kind;
    this.pop.hidden = false;
  }

  closePop() {
    this.pop.hidden = true;
    this.popKind = null;
  }

  update(home) {
    if (!this.home) return;
    this.home = home;
    this.render();
  }

  open() {
    this.panel.classList.add('show');
    this.msg.textContent = '';
    this.render();
  }

  close() {
    this.panel.classList.remove('show');
  }

  render() {
    const h = this.home;
    if (!h) return;
    const notes = h.notes ?? [];
    this.likeBtn.textContent = this.mine ? t('❤️ {n} 個讚', { n: h.likes ?? 0 }) : this.liked ? t('❤️ 已按讚 {n}', { n: h.likes ?? 0 }) : t('🤍 按讚 {n}', { n: h.likes ?? 0 });
    this.likeBtn.classList.toggle('on', this.liked && !this.mine);
    this.bookBtn.textContent = t('📖 留言本 {n}', { n: notes.length });
    this.tools.querySelector('#guest-exit').hidden = this.mine; // 主人用布置那排的「出去」
    // 📱 小圓的紅色數字
    const [lb, bb] = this.rail.querySelectorAll('.tr-badge');
    lb.textContent = h.likes ?? 0;
    lb.hidden = !(h.likes > 0);
    bb.textContent = notes.length;
    bb.hidden = !notes.length;
    this.rail.querySelector('[data-rail="like"] .tr-ic').textContent = this.mine || this.liked ? '❤️' : '🤍';
    this.rail.querySelector('[data-rail="like"] i').textContent = this.mine ? t('讚') : this.liked ? t('已按讚') : t('按讚');
    if (this.popKind && !this.pop.hidden) this.showPop(this.popKind);
    if (!this.panel.classList.contains('show')) return;
    // 🏷️ 12/8 帳篷有名字：「📖 小熊的森林小屋・主人 小熊」
    this.titleEl.textContent = h.tn ? (this.mine ? t('📖 {tn}・我的留言本', { tn: h.tn }) : t('📖 {tn}・主人 {name}', { tn: h.tn, name: h.name || t('旅人') })) : this.mine ? t('📖 我的帳篷留言本') : t('📖 {name} 的留言本', { name: h.name || t('旅人') });
    const html = notes.length
      ? [...notes]
          .reverse()
          .map((n, i) => `<div class="guest-note" data-gi="${i}"><b>${esc(n.n)}${this.mine && n.v ? ` <small class="guest-id">${esc(n.v)}</small>` : ''}</b><span>${esc(n.t)}</span>${this.mine ? `<button type="button" class="guest-del" data-gdel="${n.at}" title="${t('刪掉這則留言？')}">🗑️</button>` : h.au ? modBtn({ kind: 'home', key: n.at, hid: n.v, name: n.n, text: n.t }) : ''}${this.reply.html(n, this.mine)}</div>`)
          .join('')
      : `<div class="guest-empty">${this.mine ? t('還沒有人留言，開放參觀後旅人就能來留言') : t('還沒有人留言，當第一個吧')}</div>`;
    this.reply.keep(() => (this.list.innerHTML = html));
    // 🌐 作者 11/28：別國語言的留言自動翻成自己的語言（每則下面多一行；伺服器翻過的大家共用，翻不了就只顯示原文）
    const list = this.list;
    const put = (text, i, sel) =>
      translateChatEx(text, true).then((r) => {
        const el = r?.out && list.querySelector(`.guest-note[data-gi="${i}"] ${sel}`);
        if (!el || el.nextElementSibling?.classList.contains('guest-tr')) return;
        const tr = document.createElement('div');
        tr.className = 'guest-tr';
        tr.textContent = `🌐 ${r.out}`;
        el.after(tr);
      });
    [...notes].reverse().slice(0, 40).forEach((n, i) => {
      put(n.t, i, '> span');
      if (n.re) put(n.re.t, i, '.nr-t');
    });
  }
}
