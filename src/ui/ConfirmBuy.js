import { t } from '../i18n/i18n.js';

/**
 * 🛒 買東西前的確認視窗：點商品先看預覽（圖片、名字、價格），按「確定購買」才真的買。
 *   ask({ icon, name, price, img?, desc?, coins?, money? }) → Promise<boolean>（money：真錢的金額文字，例如「NT$ 60」）
 *   colors：[{ id, label, locked? }]＋look(c) → { name, img }：在視窗裡選顏色（作者 11/22：顏色改到這裡選，固定顏色的家具就沒有按鈕）；
 *   選好的顏色放在 this.color
 *   🛒 12/13 qty：{ max } → 多一排 ×1／×10／×50／最多，選好的數量放在 this.qty（價格、松果夠不夠跟著變）
 */
export class ConfirmBuy {
  constructor(root = document.getElementById('ui')) {
    root.insertAdjacentHTML('beforeend', `<div class="cbuy" id="cbuy" hidden><div class="cbuy-card"></div></div>`);
    this.el = root.querySelector('#cbuy');
    this.card = this.el.querySelector('.cbuy-card');
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => {
      if (e.target === this.el) this.#done(false);
      const b = e.target.closest('[data-cb]');
      if (b) this.#done(b.dataset.cb === 'yes');
      const qb = e.target.closest('[data-cbq]');
      if (qb) this.#setQty(Number(qb.dataset.cbq));
      const cc = e.target.closest('[data-cbc]');
      if (cc && !cc.disabled && this.look) {
        this.color = Number(cc.dataset.cbc);
        const v = this.look(this.color);
        const img = this.card.querySelector('.cbuy-img');
        if (img && v.img) img.src = v.img;
        const nm = this.card.querySelector('.cbuy-name');
        if (nm && v.name) nm.textContent = v.name;
        for (const x of this.card.querySelectorAll('[data-cbc]')) x.classList.toggle('on', x === cc);
        const cn = this.card.querySelector('.cbuy-cname');
        if (cn) cn.textContent = cc.title;
      }
    });
    window.addEventListener('keydown', (e) => {
      if (this.el.hidden) return;
      if (e.code === 'Escape') {
        e.stopImmediatePropagation();
        this.#done(false);
      }
    }, true);
  }

  get isOpen() {
    return !this.el.hidden;
  }

  #setQty(n) {
    const q = this.q;
    if (!q) return;
    this.qty = Math.max(1, Math.min(n, q.max));
    const total = q.price * this.qty;
    const poor = q.coins != null && q.coins < total;
    const pr = this.card.querySelector('.cbuy-total');
    if (pr) pr.textContent = this.qty > 1 ? t('×{n}＝🌰 {p}', { n: this.qty, p: total }) : '';
    const pe = this.card.querySelector('.cbuy-poor');
    if (pe) (pe.hidden = !poor), (pe.textContent = poor ? t('松果還差 {n} 顆', { n: total - q.coins }) : '');
    const yes = this.card.querySelector('.cbuy-yes');
    if (yes) yes.disabled = poor;
    for (const b of this.card.querySelectorAll('[data-cbq]')) b.classList.toggle('on', Number(b.dataset.cbq) === this.qty || (!!b.dataset.cbqmax && this.qty === q.max));
  }

  ask({ icon = '', name = '', price = 0, img = '', desc = '', coins = null, money = '', title = '', yes = '', colors = null, look = null, fixed = false, qty = null, start = 0 }) {
    this.#done(false); // 前一個還開著就當取消
    const poor = coins != null && coins < price;
    this.color = start; // 🎨 12/18 造型一色一買：已經有的顏色不能選，從第一個還沒有的開始
    this.qty = 1;
    this.q = qty && qty.max > 1 ? { max: qty.max, price, coins } : null;
    // 🛒 數量（最多 = 還能買幾件；松果不夠的那幾個按鈕照樣按得到，會顯示還差多少）
    const qtyRow = this.q
      ? `<div class="cbuy-qty">${[1, 10, 50].filter((n) => n < this.q.max).map((n) => `<button type="button" data-cbq="${n}" class="${n === 1 ? 'on' : ''}">×${n}</button>`).join('')}<button type="button" data-cbq="${this.q.max}" data-cbqmax="1">${t('最多 ×{n}', { n: this.q.max })}</button><span class="cbuy-total"></span></div>`
      : '';
    this.look = colors?.length ? look : null;
    // 🎨 作者 12/3「家具配色有點亂」：改成時下手遊的圓形色票（看得到真的顏色），選到的名字寫在下面；月票色右上角小 🎫，沒月票的蓋 🔒
    const swRow = colors?.length && colors.every((c) => c.sw)
      ? `<div class="cbuy-colors sw"><div class="cbuy-swrow">${colors.map((c) => `<button type="button" data-cbc="${c.id}" class="cbuy-sw${c.id === start ? ' on' : ''}${c.pass ? ' pass' : ''}" title="${c.nm}" aria-label="${c.nm}" style="background:${c.sw}" ${c.locked || c.own ? 'disabled' : ''}>${c.locked ? '<i class="sw-lock">🔒</i>' : ''}${c.own ? '<i class="sw-own">✓</i>' : ''}${c.pass ? '<i class="sw-pass">🎫</i>' : ''}</button>`).join('')}</div><div class="cbuy-cname">${(colors.find((c) => c.id === start) ?? colors[0]).nm}</div></div>`
      : '';
    const colorRow = swRow
      ? swRow
      : colors?.length
      ? `<div class="cbuy-colors"><span>${t('🎨 選顏色')}</span>${colors.map((c) => `<button type="button" data-cbc="${c.id}" class="${c.id === 0 ? 'on' : ''}" ${c.locked ? 'disabled' : ''}>${c.label}</button>`).join('')}</div>`
      : fixed ? `<div class="cbuy-fixed">${t('固定顏色')}</div>` : '';
    this.card.innerHTML = `
      <div class="cbuy-title">${title || t('🛒 要買這個嗎？')}</div>
      ${img ? `<img class="cbuy-img" src="${img}" alt="">` : `<div class="cbuy-icon">${icon}</div>`}
      <div class="cbuy-name">${icon && img ? `${icon} ` : ''}${name}</div>
      ${colorRow}
      ${desc ? `<div class="cbuy-desc">${desc}</div>` : ''}
      ${qtyRow}
      ${yes ? '' : `<div class="cbuy-price">${money ? `💳 ${money}` : `🌰 ${price}`}`}${yes ? '' : `${!money && coins != null ? `<small>${t('（你有 {n} 顆）', { n: coins })}</small>` : ''}</div>`}
      <div class="cbuy-poor" ${poor ? '' : 'hidden'}>${poor ? t('松果還差 {n} 顆', { n: price - coins }) : ''}</div>
      <div class="cbuy-btns">
        <button type="button" data-cb="no" class="cbuy-no">${t('再想想')}</button>
        <button type="button" data-cb="yes" class="cbuy-yes" ${poor ? 'disabled' : ''}>${yes || (money ? t('前往付款') : t('確定購買'))}</button>
      </div>`;
    this.el.hidden = false;
    return new Promise((resolve) => (this.resolve = resolve));
  }

  /** 🖼️ 只看預覽（不是買東西）：圖＋名字＋怎麼拿，一個「知道了」 */
  view({ icon = '', name = '', img = '', desc = '' }) {
    this.#done(false);
    this.card.innerHTML = `
      ${img ? `<img class="cbuy-img" src="${img}" alt="">` : `<div class="cbuy-icon">${icon}</div>`}
      <div class="cbuy-name">${icon && img ? `${icon} ` : ''}${name}</div>
      ${desc ? `<div class="cbuy-desc">${desc}</div>` : ''}
      <div class="cbuy-btns"><button type="button" data-cb="yes" class="cbuy-yes">${t('知道了')}</button></div>`;
    this.el.hidden = false;
    return new Promise((resolve) => (this.resolve = resolve));
  }

  #done(v) {
    if (this.el.hidden) return;
    this.el.hidden = true;
    const r = this.resolve;
    this.resolve = null;
    r?.(v);
  }
}
