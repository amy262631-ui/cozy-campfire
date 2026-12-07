import { t } from '../i18n/i18n.js';
import { TITLES, TITLE_CATS, TITLE_BY_ID } from '../game/titles.js';
import { titleLabel } from '../network/nameTag.js';

/**
 * 🏅 稱號櫃（作者 12/7；規則 src/game/titles.js、伺服器 server/handlers/titles.js）
 *   入口：🎒 背包 →「🏅 稱號」分頁（規範 6：不加新的常駐按鈕）
 *   上面：現在戴的（緞帶預覽）＋「不戴」
 *   下面：照玩法分類；拿到的點一下戴上（再點一次拿掉）；沒拿到的「？？？」＋怎麼拿＋進度條；作者頒發的沒拿到不顯示
 *
 *   request(event, data) → Promise   onWear(ti)：戴好了（更新自己頭上）   toast(msg)
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const ribClass = (x) => (x.rp ? `rp${x.rp}` : x.cat);

export class TitlePanel {
  constructor({ modal, request, onWear, toast }) {
    Object.assign(this, { modal, request, onWear, toast });
    this.busy = false;
  }

  async open() {
    const r = await this.request('titleInfo', {});
    if (!r?.ok) return this.toast(r?.reason === 'later' ? t('🗓️ 12/11（五）開放') : t('沒拿到稱號，再試一次吧'));
    this.data = r;
    this.modal.open(t('🏅 稱號 {n}／{total}', { n: r.own.length, total: TITLES.filter((x) => !x.grant).length }), this.#html(), (body) => this.#bind(body));
  }

  /** 緞帶（跟頭上的顏色一樣） */
  #rib(x, n = 0) {
    return `<span class="ttl-rib ${ribClass(x)}">${esc(titleLabel(x.id === 'meteor' && n ? `meteor#${n}` : x.id))}</span>`;
  }

  #card(x) {
    const d = this.data;
    const own = d.own.includes(x.id);
    if (x.grant && !own) return '';
    const on = d.wear === x.id;
    if (own)
      return `<button type="button" class="ttl-card own${on ? ' on' : ''}" data-tw="${x.id}">
        ${this.#rib(x, d.meteorN)}
        <small>${t(x.how, { n: x.howN })}</small>
        <em>${on ? t('✅ 戴著・點一下拿掉') : t('點一下戴上')}</em>
      </button>`;
    const [n, need] = d.prog[x.id] ?? [0, 1];
    const pct = Math.max(0, Math.min(100, (n / Math.max(1, need)) * 100));
    return `<div class="ttl-card lock">
      <span class="ttl-rib lock">${x.icon} ${t('？？？')}</span>
      <small>${t(x.how, { n: x.howN })}</small>
      <div class="ttl-bar"><i style="width:${pct}%"></i></div>
      <em>${Math.min(n, need).toLocaleString('en-US')}／${need.toLocaleString('en-US')}</em>
    </div>`;
  }

  #html() {
    const d = this.data;
    const wearing = TITLE_BY_ID[d.wear];
    const head = wearing
      ? `<div class="ttl-now"><span>${t('現在戴著')}</span>${this.#rib(wearing, d.meteorN)}<button type="button" class="mini-btn" data-tw="">${t('不戴')}</button></div>`
      : `<div class="ttl-now"><span>${d.own.length ? t('現在沒有戴稱號，點下面拿到的戴上') : t('還沒有稱號，看看下面怎麼拿')}</span></div>`;
    const cats = TITLE_CATS.map((c) => {
      const cards = TITLES.filter((x) => x.cat === c.id).map((x) => this.#card(x)).join('');
      return cards ? `<div class="dex-note">${t(c.zh)}</div><div class="ttl-grid">${cards}</div>` : '';
    }).join('');
    return `${head}<div class="dex-note">${t('稱號可以收很多個，一次戴一個，頭上的名字上面會多一條緞帶，大家都看得到')}</div>${cats}`;
  }

  #bind(body) {
    for (const b of body.querySelectorAll('[data-tw]'))
      b.addEventListener('click', async () => {
        if (this.busy) return;
        const id = b.dataset.tw === this.data.wear ? '' : b.dataset.tw;
        this.busy = true;
        const r = await this.request('titleWear', { id });
        this.busy = false;
        if (!r?.ok) return this.toast(r?.reason === 'tooFast' ? t('慢一點，再按一次') : t('沒換成，再試一次吧'));
        this.data.wear = r.wear;
        this.onWear?.(r.ti ?? '');
        this.toast(r.wear ? t('🏅 戴上「{t}」了！', { t: titleLabel(r.ti || r.wear) }) : t('拿掉稱號了'));
        body.innerHTML = this.#html();
        this.#bind(body);
      });
  }
}

