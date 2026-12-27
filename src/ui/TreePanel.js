import { t } from '../i18n/i18n.js';
import { ORNAMENTS, ORNAMENT_BY_ID } from '../game/ornaments.js';
import { addCloseX } from './CloseX.js';
import { open1204 } from '../game/dailySpecial.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function ago(at) {
  const m = Math.floor((Date.now() - at) / 60000);
  if (m < 1) return t('剛剛');
  if (m < 60) return t('{n} 分鐘前', { n: m });
  const h = Math.floor(m / 60);
  if (h < 24) return t('{n} 小時前', { n: h });
  return t('{n} 天前', { n: Math.floor(h / 24) });
}

/**
 * 心願大樹的視窗：用松果換裝飾掛上去、看大家掛了什麼。
 *   getItems()   樹上的裝飾 [{ o, n, at, slot }]
 *   getCoins()   我有幾顆松果（單人模式回傳 null）
 *   onHang(id)   → Promise<boolean>
 */
export class TreePanel {
  constructor({ getItems, getCoins, onHang, getEvent, onRedPack, onPineHelp, getNy, onNyHat, getRpWeek, root = document.getElementById('ui') }) {
    Object.assign(this, { getItems, getCoins, onHang, getEvent, onRedPack, getNy, getRpWeek });
    this.busy = false;
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="tree-panel" id="tree-panel">
        <div class="tree-card">
          <div class="tree-title">${t('🌳 心願大樹')}</div>
          <div class="tree-sub">${t('用松果換一個裝飾，掛在大家一起的樹上')}</div>
          <button type="button" class="tree-rp tree-ny" id="tree-ny" hidden>${t('🎆 領 2027 立體彈簧髮箍')}<small>${t('跨年限定，免費')}</small></button>
          <button type="button" class="tree-rp" id="tree-rp">${t('🧧 在大樹下撒松果')}<small>${t('撒給營火旁的大家搶')}</small></button>
          <div class="tree-rpwk" id="tree-rpwk" hidden></div>
          <div class="tree-coins" id="tree-coins"></div>
          <div class="tree-grid" id="tree-grid"></div>
          <div class="tree-stats" id="tree-stats"></div>
          <div class="tree-recent" id="tree-recent"></div>
          <details class="tree-how">
            <summary>${t('🌰 怎麼撿松果？')}</summary>
            <!-- 12/6 作者「大樹的撿松果回答要檢查是不是最新」：原本寫死的 4 行跟規則對不上 → 只寫最常用的幾種，完整的（每次多少、每天上限）按下面打開「怎麼拿松果」卡片，數字直接從規則拿 -->
            <ul>
              <li>${t('每天第一次上線：3～8 顆，第 7 天 30 顆＋小家具')}</li>
              <li>${t('每日任務（📒 任務本）：每題 5 顆，一天 3 題')}</li>
              <li>${t('釣魚：1～15 顆（越稀有越多），傳說魚 30 顆')}</li>
              <li>${t('待在營地：每 5 分鐘 2 顆')}</li>
            </ul>
            <button type="button" class="tree-pine-all" id="tree-pine-all">${t('🌰 看全部拿法（每次多少、每天上限）')}</button>
          </details>
          <button type="button" class="tree-close" id="tree-close">${t('關閉')}</button>
        </div>
      </div>
      `,
    );
    const $ = (s) => root.querySelector(s);
    this.el = $('#tree-panel');
    this.coinsEl = $('#tree-coins');
    this.grid = $('#tree-grid');
    this.statsEl = $('#tree-stats');
    this.recentEl = $('#tree-recent');
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => e.target === this.el && this.close());
    $('#tree-close').addEventListener('click', () => this.close());
    $('#tree-pine-all').addEventListener('click', () => (this.close(), onPineHelp?.()));
    // 🎆 12/6 跨年：免費領 2027 髮箍（領過就變灰）
    $('#tree-ny').addEventListener('click', async (e) => {
      const b = e.currentTarget;
      if (b.disabled) return;
      b.disabled = true;
      if (!(await onNyHat?.())) b.disabled = false;
    });
    // 🧧 撒松果（作者 12/1：放在心願大樹，大家圍在樹下搶）
    $('#tree-rp').addEventListener('click', () => {
      this.close();
      this.onRedPack?.();
    });
    addCloseX($('#tree-close'), '.tree-card'); // 右上角 ✕
    this.grid.addEventListener('click', async (e) => {
      const btn = e.target.closest('[data-o]');
      if (!btn || btn.disabled || this.busy) return;
      this.busy = true;
      this.grid.classList.add('busy');
      const ok = await this.onHang?.(btn.dataset.o);
      this.busy = false;
      this.grid.classList.remove('busy');
      if (ok) this.close();
      else this.render();
    });
    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') this.close();
    });
  }

  get isOpen() {
    return this.el.classList.contains('show');
  }

  open() {
    this.el.querySelector('#tree-rp').hidden = !open1204(); // 🧧 撒松果 12/4 才開（作者 12/1）
    // 🧧 12/7 這週大方的人（不寫顆數、不排名次）
    const wk = this.el.querySelector('#tree-rpwk');
    wk.hidden = true;
    if (open1204())
      this.getRpWeek?.().then((list) => {
        if (!list?.length) return;
        wk.textContent = t('🧧 這週大方的人：{names}', { names: list.join('、') });
        wk.hidden = false;
      });
    const ny = this.getNy?.(); // 🎆 跨年活動：{ on, hat }
    const nb = this.el.querySelector('#tree-ny');
    nb.hidden = !ny?.hatOn;
    nb.disabled = !!ny?.hat;
    nb.firstChild.textContent = ny?.hat ? t('🎆 2027 髮箍已經領過了') : t('🎆 領 2027 立體彈簧髮箍');
    this.el.classList.add('show');
    this.render();
  }

  close() {
    this.el.classList.remove('show');
  }

  /** 松果數或樹上的裝飾變了，正在看的話就更新 */
  refresh() {
    if (this.isOpen) this.render();
  }

  render() {
    const coins = this.getCoins();
    const items = this.getItems();
    this.coinsEl.innerHTML =
      coins == null ? t('目前是單人模式，連上伺服器後才能掛裝飾') : t('你有 <b>🌰 {n}</b> 顆松果', { n: coins });
    const eventOn = !!this.getEvent?.()?.active;
    this.grid.innerHTML = ORNAMENTS.map((o) => {
      const locked = o.eventOnly && !eventOn;
      return `
      <button type="button" class="tree-item${o.eventOnly ? ' limited' : ''}" data-o="${o.id}" ${coins == null || coins < o.price || locked ? 'disabled' : ''}>
        <span class="ti-icon">${o.icon}</span>
        <span class="ti-name">${o.name}</span>
        <span class="ti-price">${locked ? t('早晚 9:30') : `🌰 ${o.price}`}</span>
      </button>`;
    }).join('');
    const people = new Set(items.map((x) => x.n)).size;
    this.statsEl.textContent = items.length
      ? t('樹上有 {n} 個裝飾 · {p} 位旅人一起裝飾', { n: items.length, p: people })
      : t('樹上還沒有裝飾，來掛第一個吧 ✨');
    const recent = [...items].sort((a, b) => b.at - a.at).slice(0, 6);
    this.recentEl.innerHTML = recent
      .map((x) => {
        const o = ORNAMENT_BY_ID[x.o];
        return `<div><span>${o?.icon ?? '✨'} ${esc(x.n)} ${t('掛了{name}', { name: o?.name ?? '' })}</span><small>${ago(x.at)}</small></div>`;
      })
      .join('');
  }
}
