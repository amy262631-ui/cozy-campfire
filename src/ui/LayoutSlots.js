import { t } from '../i18n/i18n.js';
import { LAYOUT_SLOTS, LAYOUT_NAME_MAX, sameAsHome } from '../game/homeLayouts.js';
import { TENT_SHAPES } from '../game/tentShapes.js';
import { FLOOR_BY_ID, WALL_BY_ID } from '../game/homeDeco.js';

/**
 * 💾 帳篷配置存檔（作者 12/7）：布置模式裡「💾 我的配置」→ 3 格，存現在的擺法（家具＋地板牆壁）、一鍵換回來
 *   規則：src/game/homeLayouts.js；伺服器：server/handlers/homeLayouts.js（socket 'homeLayout'）
 *   畫面借 BuildPanel 的下方面板：panel.lays.on 的時候 BuildPanel.render() 改畫這裡的 html()
 *   點擊只在 panel.body 上掛一次（規範 17）
 *
 *   request(data) → Promise<res>   送 homeLayout
 *   snap()        → 現在的家具（套用前記下來，給「↩️ 復原」）
 *   onLoaded(res, before)          套用成功：更新帳篷、記復原
 *   toast(msg, ms)
 */
const esc = (x) => String(x ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const two = (n) => String(n).padStart(2, '0');
const when = (ms) => {
  const d = new Date(ms);
  return `${d.getMonth() + 1}/${d.getDate()} ${two(d.getHours())}:${two(d.getMinutes())}`;
};

export class LayoutSlots {
  constructor({ panel, request, snap, onLoaded, toast }) {
    Object.assign(this, { panel, request, snap, onLoaded, toast });
    this.on = false;
    this.slots = null; // null＝還沒拿到
    this.sure = null; // 按兩次才算的那顆：'load:0'、'save:1'、'del:2'
    this.naming = -1; // 正在改名的那一格
    this.busy = false;
    panel.body.addEventListener('click', (e) => this.#click(e));
    panel.body.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' && e.target.matches?.('.lay-name-in')) {
        e.preventDefault();
        this.#rename(this.naming, e.target.value);
      }
    });
  }

  /** 打開／關掉；打開時跟伺服器拿最新的 3 格 */
  async open(show = true) {
    this.on = show;
    this.sure = null;
    this.naming = -1;
    if (!show) return;
    this.panel.deco = null;
    this.panel.cell = null;
    this.panel.render();
    const res = await this.request({ op: 'list' });
    if (!this.on) return;
    if (res?.ok) this.slots = res.slots;
    else {
      this.on = false;
      this.toast(res?.reason === 'offline' ? t('要連上網路才能存配置喔') : t('沒拿到配置，再試一次吧'));
    }
    this.panel.render();
  }

  /** 布置面板的入口（背包下面、「📦 全部收起」旁邊） */
  entryHtml() {
    return `<button type="button" class="build-act lay-entry" data-layopen="1">${t('💾 我的配置（{n} 格）', { n: LAYOUT_SLOTS })}</button>`;
  }

  #name(s, k) {
    return s?.n ? esc(s.n) : t('配置 {n}', { n: k + 1 });
  }

  #card(s, k, home) {
    const sure = (op) => this.sure === `${op}:${k}`;
    if (!s) {
      return `<div class="lay-card empty">
        <div class="lay-top"><b>${t('配置 {n}', { n: k + 1 })}</b><small>${t('（空的）')}</small></div>
        <div class="lay-btns"><button type="button" class="build-act lay-save" data-lay="save:${k}">${t('💾 存現在的擺法')}</button></div>
      </div>`;
    }
    const cur = sameAsHome(s, home);
    const fl = FLOOR_BY_ID[s.deco?.f ?? ''];
    const wl = WALL_BY_ID[s.deco?.w ?? ''];
    const shape = TENT_SHAPES.find((x) => x.id === s.sh);
    const other = s.sh !== (home.shape ?? 'bell');
    const naming = this.naming === k;
    return `<div class="lay-card${cur ? ' cur' : ''}">
      <div class="lay-top">${
        naming
          ? `<input class="lay-name-in" maxlength="${LAYOUT_NAME_MAX}" value="${esc(s.n)}" placeholder="${t('配置 {n}', { n: k + 1 })}" /><button type="button" class="build-act" data-lay="nameok:${k}">${t('好')}</button>`
          : `<b>${this.#name(s, k)}</b><button type="button" class="lay-pen" data-lay="name:${k}" aria-label="${t('改名字')}">✏️</button>${cur ? `<em class="lay-cur">${t('✅ 現在就是這個')}</em>` : ''}`
      }</div>
      <small class="lay-info">${t('{n} 件家具', { n: s.items?.length ?? 0 })}・${t('🪵 {f}', { f: t(fl?.zh ?? '原本的') })}・${t('🧱 {w}', { w: t(wl?.zh ?? '原本的') })}・${when(s.t)}</small>
      ${other ? `<small class="lay-warn">${t('存的時候是「{s}」，現在換了造型，可能有幾件擺不下', { s: shape ? `${shape.icon} ${shape.name}` : s.sh })}</small>` : ''}
      <div class="lay-btns">
        <button type="button" class="build-act lay-load${sure('load') ? ' sure' : ''}" data-lay="load:${k}" ${cur ? 'disabled' : ''}>${sure('load') ? t('再按一次，換掉現在的') : t('📥 換成這個')}</button>
        <button type="button" class="build-act${sure('save') ? ' sure' : ''}" data-lay="save:${k}">${sure('save') ? t('再按一次，覆蓋') : t('💾 存在這格')}</button>
        <button type="button" class="build-act lay-del${sure('del') ? ' sure' : ''}" data-lay="del:${k}" aria-label="${t('刪掉')}">${sure('del') ? t('再按一次刪掉') : '🗑️'}</button>
      </div>
    </div>`;
  }

  html(home) {
    if (!this.slots) return `<div class="build-tip">${t('讀取中⋯')}</div>`;
    const saved = this.slots.some((s) => sameAsHome(s, home));
    return `<div class="build-tip">${t('把現在的家具和地板、牆壁存起來，之後一鍵換回來（門口擺設不會變）')}</div>
      ${!saved && (home.items ?? []).length ? `<div class="build-tip build-sub lay-unsaved">${t('⚠️ 現在的擺法還沒存')}</div>` : ''}
      <div class="lay-list">${Array.from({ length: LAYOUT_SLOTS }, (_, k) => this.#card(this.slots[k], k, home)).join('')}</div>
      <div class="build-tip build-sub">${t('家具是同一批：換配置時，現在擺的會先收回背包。換錯了可以按「↩️ 復原」（只回家具）')}</div>
      <button type="button" class="build-act" data-layback="1">${t('← 回到家具')}</button>`;
  }

  /** 按兩次才算：第一次變成「再按一次」，3 秒後恢復 */
  #twice(key) {
    if (this.sure === key) {
      clearTimeout(this._sureT);
      this.sure = null;
      return true;
    }
    this.sure = key;
    clearTimeout(this._sureT);
    this._sureT = setTimeout(() => {
      if (this.sure === key) {
        this.sure = null;
        this.panel.render();
      }
    }, 3000);
    this.panel.render();
    return false;
  }

  async #send(data) {
    if (this.busy) return null;
    this.busy = true;
    const res = await this.request(data);
    this.busy = false;
    if (res?.slots) this.slots = res.slots;
    if (!res?.ok) this.toast(res?.reason === 'tooFast' ? t('慢一點，再按一次') : res?.reason === 'empty' ? t('這一格是空的') : t('沒成功，再試一次吧'));
    return res;
  }

  async #rename(k, v) {
    const res = await this.#send({ op: 'name', slot: k, name: v });
    if (res?.ok) this.naming = -1;
    this.panel.render();
  }

  async #click(e) {
    if (e.target.closest('[data-layopen]')) return this.open(true);
    if (!this.on) return;
    if (e.target.closest('[data-layback]')) {
      this.on = false;
      this.panel.render();
      return;
    }
    const b = e.target.closest('[data-lay]');
    if (!b || this.busy) return;
    const [op, ks] = b.dataset.lay.split(':');
    const k = Number(ks);
    const home = this.panel.getHome() ?? {};
    const s = this.slots?.[k];
    if (op === 'name') {
      this.naming = k;
      this.sure = null;
      this.panel.render();
      this.panel.body.querySelector('.lay-name-in')?.focus();
      return;
    }
    if (op === 'nameok') return this.#rename(k, this.panel.body.querySelector('.lay-name-in')?.value ?? '');
    if (op === 'save') {
      if (s && !sameAsHome(s, home) && !this.#twice(`save:${k}`)) return; // 覆蓋別的擺法要按兩次
      const res = await this.#send({ op: 'save', slot: k });
      if (res?.ok) this.toast(t('💾 存好了：{name}', { name: this.#name(res.slots[k], k) }));
      this.panel.render();
      return;
    }
    if (op === 'del') {
      if (!this.#twice(`del:${k}`)) return;
      await this.#send({ op: 'del', slot: k });
      this.panel.render();
      return;
    }
    if (op === 'load') {
      // 現在的擺法沒存在任何一格、又有家具：按兩次（換錯了還能復原）
      const unsaved = (home.items ?? []).length && !this.slots.some((x) => sameAsHome(x, home));
      if (unsaved && !this.#twice(`load:${k}`)) return;
      const before = this.snap();
      const res = await this.#send({ op: 'load', slot: k });
      if (res?.ok) {
        this.onLoaded(res, before);
        const sk = res.skip ?? {};
        const miss = sk.none ?? 0;
        const cell = (sk.cell ?? 0) + (sk.tooMany ?? 0);
        const name = this.#name(s, k);
        if (miss || cell) this.toast(t('📥 換成「{name}」了！擺了 {n} 件；{miss} 件不在背包、{cell} 件擺不下，沒擺', { name, n: res.placed, miss, cell }), 6000);
        else this.toast(t('📥 換成「{name}」了！', { name }));
      }
      this.panel.render();
    }
  }
}
