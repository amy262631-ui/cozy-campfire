import { t, lang } from '../i18n/i18n.js';
import { TITLES, TITLE_CATS, TITLE_BY_ID, titleShownTotal, tTitle } from '../game/titles.js';
import { isOpen } from '../game/dailySpecial.js';
import { titleLabel } from '../network/nameTag.js';
import { addScrollArrows } from './scrollArrows.js'; // ◀ ▶ 12/9 電腦版分類左右箭頭

/**
 * 🏅 稱號櫃（作者 12/7；規則 src/game/titles.js、伺服器 server/handlers/titles.js）
 *   入口：🎒 背包 →「🏅 稱號」分頁（規範 6：不加新的常駐按鈕）
 *   上面：現在戴的（緞帶預覽）＋「不戴」
 *   下面：照玩法分類；拿到的點一下戴上（再點一次拿掉）
 *   🙈 防劇透（作者 12/7 09:48）：沒拿到的一律「？？？ 隱藏稱號」＋一句詩意或好笑的小提示，不寫怎麼拿、不給進度條（讓大家互相打聽）
 *      12/24 作者選 A：已經開始做的才顯示「2／5」（名字、做法還是 ？？？），玩家才知道有被算到
 *   作者頒發、隱藏的沒拿到完全不顯示
 *   📑 分頁（作者 12/7 13:53「稱號很多，全部會一堆要一直往下拉」）：上面一排分類標籤；預設「我的」只列拿到的（選要戴哪個最快），
 *      各分類標籤寫「拿到幾個／共幾個」，點進去才看那一類（含隱藏的）。上次停在哪一頁，這次打開還在（同一次上線）
 *
 *   request(event, data) → Promise   onWear(ti)：戴好了（更新自己頭上）   toast(msg)
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
// 🐛 12/21 分類名加 c- 前綴：「social」跟畫面左下角聊天列的 .social 撞名 → 營地留言家的緞帶飛到視窗左下角（日本玩家回報）
const ribClass = (x) => (x.rp ? `rp${x.rp}` : `c-${x.cat}`);

export class TitlePanel {
  constructor({ modal, request, onWear, toast }) {
    Object.assign(this, { modal, request, onWear, toast });
    this.busy = false;
    this.tab = 'mine';
  }

  /** frame：🎒 12/19 從背包打開時，外面包背包框（分頁列一直在）＝{ wrap(html), bind(body) } */
  async open(frame = null) {
    const r = await this.request('titleInfo', {});
    if (!r?.ok) return this.toast(r?.reason === 'later' ? t('🗓️ 12/11（五）開放') : t('沒拿到稱號，再試一次吧'));
    this.data = r;
    this.frame = frame;
    this.modal.open(t('🏅 稱號 {n}／{total}', { n: r.own.length, total: titleShownTotal(isOpen) }), this.#outer(), (body) => this.#bindAll(body));
  }
  #outer() {
    return this.frame ? this.frame.wrap(this.#html()) : this.#html();
  }
  #bindAll(body) {
    this.frame?.bind(body);
    this.#bind(body);
  }

  /** 緞帶（跟頭上的顏色一樣） */
  #rib(x) {
    return `<span class="ttl-rib ${ribClass(x)}${x.secret ? ' gold' : ''}">${esc(titleLabel(x.id))}</span>`;
  }

  /** 📊 還沒拿到、但已經開始做的：幾分之幾 */
  #prog(id) {
    const [a, b] = this.data.prog?.[id] ?? [];
    const [n, m] = this.data.day?.[id] ?? [];
    const out = [];
    if (a > 0 && b > 1) out.push(`<span class="ttl-bar"><i style="width:${Math.min(100, (a / b) * 100)}%"></i></span><b>${a.toLocaleString()}／${b.toLocaleString()}</b>`);
    if (n > 0) out.push(`<b>${n >= m ? '✅ ' : ''}${t('今天 {n}／{m}', { n: Math.min(n, m), m })}</b>`);
    return out.length ? `<div class="ttl-prog">${out.join('')}</div>` : '';
  }
  #card(x) {
    const d = this.data;
    const own = d.own.includes(x.id);
    if ((x.grant || x.secret) && !own) return ''; // 作者頒發、隱藏的沒拿到不顯示
    const on = d.wear === x.id;
    if (own)
      return `<button type="button" class="ttl-card own${on ? ' on' : ''}" data-tw="${x.id}">
        ${this.#rib(x)}
        <small>${x.custom ? tTitle(x, 'how', t, lang) : t(x.how, { n: x.howN })}</small>
        <em>${on ? t('✅ 戴著・點一下拿掉') : t('點一下戴上')}</em>
      </button>`;
    return `<div class="ttl-card lock">
      <span class="ttl-rib lock">${t('？？？ 隱藏稱號')}</span>
      <small class="ttl-hint">${t(x.hint ?? '')}</small>
      ${this.#prog(x.id)}
    </div>`;
  }

  #html() {
    const d = this.data;
    const wearing = TITLE_BY_ID[d.wear];
    const head = wearing
      ? `<div class="ttl-now"><span>${t('現在戴著')}</span>${this.#rib(wearing)}<button type="button" class="mini-btn" data-tw="">${t('不戴')}</button></div>`
      : `<div class="ttl-now"><span>${d.own.length ? t('現在沒有戴稱號，點下面拿到的戴上') : t('還沒有稱號，看看下面怎麼拿')}</span></div>`;
    // 📑 分頁：顯示得出來的稱號（作者頒發、隱藏的沒拿到不算）
    const shown = (x) => d.own.includes(x.id) || (!(x.grant || x.secret) && (!x.from || isOpen(x))); // 🗓️ 12/18 還沒開的新稱號不先曝光
    const cats = TITLE_CATS.map((c) => {
      const all = TITLES.filter((x) => x.cat === c.id && shown(x));
      return { c, all, got: all.filter((x) => d.own.includes(x.id)).length };
    }).filter((x) => x.all.length);
    if (this.tab !== 'mine' && !cats.some((x) => x.c.id === this.tab)) this.tab = 'mine';
    const chip = (id, label, n, total) => `<button type="button" class="ttl-tab${this.tab === id ? ' on' : ''}" data-ttab="${id}">${label}${total != null ? ` <small>${n}／${total}</small>` : ''}</button>`;
    const tabs = `<div class="ttl-tabs">${chip('mine', t('⭐ 我的'), d.own.length, null)}${cats.map((x) => chip(x.c.id, t(x.c.zh), x.got, x.all.length)).join('')}</div>`;
    let list;
    if (this.tab === 'mine') {
      const mine = TITLES.filter((x) => d.own.includes(x.id));
      list = mine.length ? `<div class="ttl-grid">${mine.map((x) => this.#card(x)).join('')}</div>` : `<div class="dex-note">${t('還沒有稱號，點上面的分類看看有哪些隱藏稱號')}</div>`;
    } else {
      const cur = cats.find((x) => x.c.id === this.tab);
      list = `<div class="ttl-grid">${cur.all.map((x) => this.#card(x)).join('')}</div>`;
    }
    return `${head}${tabs}${list}<div class="dex-note">${t('稱號可以收很多個，一次戴一個，頭上的名字上面會多一條緞帶，大家都看得到')}</div>`;
  }

  #bind(body) {
    addScrollArrows(body.querySelector('.ttl-tabs'));
    for (const b of body.querySelectorAll('[data-ttab]'))
      b.addEventListener('click', () => {
        this.tab = b.dataset.ttab;
        body.innerHTML = this.#outer();
        this.#bindAll(body);
        body.querySelector('.ttl-tab.on')?.scrollIntoView({ inline: 'center', block: 'nearest' });
      });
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
        body.innerHTML = this.#outer();
        this.#bindAll(body);
      });
  }
}

