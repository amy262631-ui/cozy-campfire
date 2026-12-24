import { smallIcon } from './itemPic.js';
import { t } from '../i18n/i18n.js';
import { ALL_FURNITURE, FURNITURE_BY_ID, CATS } from '../game/furniture.js';
import { TENT_STYLES } from '../game/tentStyles.js';
import { TENT_SHAPES } from '../game/tentShapes.js';
import { CATALOG_BY_ID, canAddTo, fishFits, stackAt, gridOf, expandPrice, MAX_STACK, ALL_COLORS, hasLoft, inCat } from '../game/furnitureCatalog.js';
import { FISH } from '../fishing/fishData.js';
import { fitLeftStack, watchLeftStack } from './fitLeftStack.js';
import { FLOOR_OPTS, WALL_OPTS, DECO_COLORS } from '../game/homeDeco.js';
import { openNext, open1211 } from '../game/dailySpecial.js';
import { decoPreviewCss } from './decoTiles.js';
import { TENT_NAME_MAX, TENT_NAME_PRICE, tentNamePrice } from '../game/tentName.js'; // 🏷️ 12/18 布置模式裡也能改帳篷名字

/**
 * 布置帳篷：畫面下方的一條面板。
 *   點地板的格子 → 空格：選背包裡的家具放上去；有東西：每一層都能轉向或收起，上面還能再疊
 *   getHome()        { inv, items, grid }
 *   onEdit(op, data) → Promise<boolean>（op：place / rotate / remove / move；rotate、remove、move 帶 l＝第幾層，move 再帶 tx、tz）
 *   ✋ 移動：點住家具直接拖到別格放開（11/14）；或按「✋ 移動」再點另一格
 *   🆕 沒選格子時下面列出背包：點一下就擺到中間的空格（freeCell），再拖去想放的地方
 *   onExpand()       📐 擴建帳篷（用松果買）
 *   onExit()         結束布置
 *   onToggleOpen()   開放／關閉參觀
 *   🎨 12/5 施工區 18：「🎨 地板／牆壁」直接在布置模式裡換（homeEdit 的 fl／wl／flc／wlc），🔒 花色 onDecoShop(op) 帶去小舖買
 */
export class BuildPanel {
  constructor({ getHome, onEdit, onExit, onToggleOpen, onExpand, onShop, onUndo, canUndo, onAuto, onDecoShop, onTentName, root = document.getElementById('ui') }) {
    Object.assign(this, { getHome, onEdit, onExit, onToggleOpen, onExpand, onShop, onUndo, canUndo, onAuto, onDecoShop, onTentName });
    this.deco = null; // 🎨 null＝家具；'fl' 地板；'wl' 牆壁
    this._pv = new Map(); // 地板／牆壁小樣本（畫過的就不再畫）
    this.cell = null;
    this.bagCat = 'all';
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="build-bar" id="build-bar" hidden>
        <div class="build-head">
          <span id="build-title">${t('🛠️ 布置模式：點地板上的格子')}</span>
          <span class="build-floor" id="build-floor" hidden><button type="button" data-floor="1" class="on">${t('1 樓')}</button><button type="button" data-floor="2">${t('2 樓')}</button></span>
          <button type="button" class="build-undo" id="build-undo" disabled>${t('↩️ 復原')}</button>
          <button type="button" class="build-deco" id="build-deco" hidden>${t('🎨 地板／牆壁')}</button>
          <button type="button" class="build-deco" id="build-tname">${t('🏷️ 幫帳篷取名')}</button>
          <button type="button" class="build-shop" id="build-shop">${t('🛒 買家具')}</button>
          <button type="button" class="build-done" id="build-done">${t('完成')}</button>
        </div>
        <div class="build-body" id="build-body"></div>
      </div>
      <div class="home-tools" id="home-tools" hidden>
        <button type="button" id="home-build">${t('🛠️ 布置')}</button>
        <button type="button" id="home-open"></button>
        <button type="button" id="home-exit">${t('🚪 出去')}</button>
      </div>
      `,
    );
    const $ = (s) => root.querySelector(s);
    this.el = $('#build-bar');
    this.body = $('#build-body');
    this.title = $('#build-title');
    this.tools = $('#home-tools');
    this.openBtn = $('#home-open');
    for (const el of [this.el, this.tools]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    watchLeftStack(() => [this.tools, document.getElementById('guest-tools')]);
    $('#build-done').addEventListener('click', () => this.onExit?.());
    $('#build-shop').addEventListener('click', () => this.onShop?.()); // 🛒 在帳篷裡直接打開小舖的家具分頁
    // 🏷️ 12/18 作者 12/17「佈置模式裡也能改房子名稱」：跟小舖「門口擺設」那格一樣（第一次免費、之後 30 松果；確認視窗、伺服器都共用 askTentName）
    $('#build-tname').addEventListener('click', () => this.#tentNameForm());
    // 🎨 地板／牆壁：切換到換色畫面（再按一次回到家具）
    this.decoBtn = $('#build-deco');
    this.decoBtn.addEventListener('click', () => {
      this.deco = this.deco ? null : 'fl';
      if (this.lays) this.lays.on = false;
      this.cell = null;
      this.moving = null;
      this.pick = null;
      this.render();
    });
    // ↩️ 復原（作者 11/24）：回到上一步（最近 20 步，離開布置就清掉）
    this.undoBtn = $('#build-undo');
    this.undoBtn.addEventListener('click', async () => {
      if (this.busy) return;
      this.busy = true;
      await this.onUndo?.();
      this.busy = false;
      this.cell = null;
      this.moving = null;
      this.render();
    });
    // 🏡 小木屋：切換布置一樓、二樓
    this.floorEl = $('#build-floor');
    this.floor = 1;
    this.onFloor = null;
    this.floorEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-floor]');
      if (!b) return;
      this.floor = Number(b.dataset.floor);
      for (const x of this.floorEl.children) x.classList.toggle('on', x === b);
      this.cell = null;
      this.onFloor?.(this.floor);
      this.render();
    });
    $('#home-build').addEventListener('click', () => this.onEnter?.());
    $('#home-exit').addEventListener('click', () => this.onLeave?.());
    this.openBtn.addEventListener('click', () => this.onToggleOpen?.());
    this.body.addEventListener('click', async (e) => {
      // 🎨 地板／牆壁
      const dop = e.target.closest('[data-decoop]');
      if (dop) {
        this.deco = dop.dataset.decoop;
        this.render();
        return;
      }
      if (e.target.closest('[data-decoback]')) {
        this.deco = null;
        this.render();
        return;
      }
      const dt = e.target.closest('[data-bdeco]');
      if (dt && !this.busy) {
        const [op, id, lock] = dt.dataset.bdeco.split(':');
        if (lock) return this.onDecoShop?.(op); // 🔒 花色還沒買：帶去小舖（松果或採集的東西二選一）
        this.busy = true;
        await this.onEdit?.(op, { s: id });
        this.busy = false;
        this.render();
        return;
      }
      const dc = e.target.closest('[data-bdecoc]');
      if (dc && !this.busy) {
        const [op, id] = dc.dataset.bdecoc.split(':');
        this.busy = true;
        await this.onEdit?.(op, { s: id });
        this.busy = false;
        this.render();
        return;
      }
      if (e.target.closest('[data-expand]') && !this.busy) {
        this.busy = true;
        await this.onExpand?.();
        this.busy = false;
        this.render();
        return;
      }
      const sb = e.target.closest('[data-style],[data-shape]');
      if (sb && !this.busy) {
        this.busy = true;
        await this.onEdit?.(sb.dataset.shape ? 'shape' : 'style', { s: sb.dataset.shape ?? sb.dataset.style });
        this.busy = false;
        this.render();
        return;
      }
      const tb = e.target.closest('[data-bagcat]');
      if (tb) {
        this.bagCat = tb.dataset.bagcat;
        this.render();
        return;
      }
      // ✨ 一鍵布置（作者 11/25）：先勾選背包裡想擺的家具 → 按「✨ 一鍵布置」只擺勾的
      if (e.target.closest('[data-autopick]')) {
        this.pick = new Map();
        this.render();
        return;
      }
      // 有好幾件的：「－」少勾一件（例如床買 8 張，2 樓勾 6、1 樓勾 2）
      const pm = e.target.closest('[data-pickminus]');
      if (pm && this.pick) {
        const k = pm.dataset.pickminus;
        const cur = this.pick.get(k) ?? 0;
        if (cur <= 1) this.pick.delete(k);
        else this.pick.set(k, cur - 1);
        this.render();
        return;
      }
      const pk = e.target.closest('[data-pick]');
      if (pk && this.pick) {
        const k = pk.dataset.pick;
        const max = Number(pk.dataset.n) || 1;
        const cur = this.pick.get(k) ?? 0;
        // 點一下勾 1 件；有好幾件的再點一下多勾一件，勾滿了再點就取消
        if (cur >= max) this.pick.delete(k);
        else this.pick.set(k, cur + 1);
        this.render();
        return;
      }
      if (e.target.closest('[data-pickall]') && this.pick) {
        for (const x of this.#avail(this.getHome() ?? {})) this.pick.set(`${x.f.id}~${x.c}`, x.n);
        this.render();
        return;
      }
      if (e.target.closest('[data-pickclear]') && this.pick) {
        this.pick.clear();
        this.render();
        return;
      }
      if (e.target.closest('[data-pickcancel]')) {
        this.pick = null;
        this.render();
        return;
      }
      if (e.target.closest('[data-autogo]') && this.pick?.size && !this.busy) {
        const picks = [];
        for (const [k, n] of this.pick) {
          const [i, c] = k.split('~');
          for (let j = 0; j < n; j++) picks.push({ i, c: Number(c) || 0 });
        }
        this.busy = true;
        const ok = await this.onAuto?.(picks, this.floor);
        this.busy = false;
        if (ok) this.pick = null;
        this.cell = null;
        this.render();
        return;
      }
      // 📦 一鍵全部收起（按兩次：第一次變成「再按一次確定」）
      const ca = e.target.closest('[data-clearall]');
      if (ca && !this.busy) {
        if (!ca.classList.contains('sure')) {
          ca.classList.add('sure');
          ca.textContent = t('再按一次，全部收回背包');
          clearTimeout(this._caT);
          this._caT = setTimeout(() => this.render(), 3000);
          return;
        }
        clearTimeout(this._caT);
        this.busy = true;
        await this.onEdit?.('clearAll', hasLoft(this.getHome() ?? {}) ? { floor: this.floor } : {});
        this.busy = false;
        this.cell = null;
        this.onPlaced?.(null);
        this.render();
        return;
      }
      const nb = e.target.closest('[data-new]');
      if (nb && !this.busy && this.onStamp) return this.onStamp(nb.dataset.new, Number(nb.dataset.c) || 0); // 🖐️ 12/11：拿起來，點地板放（BuildStamp.js）
      if (nb && !this.busy) {
        const cell = this.freeCell?.();
        if (!cell) return this.onFull?.();
        this.busy = true;
        const ok = await this.onEdit?.('place', { x: cell.x, z: cell.z, i: nb.dataset.new, ...(nb.dataset.c ? { c: Number(nb.dataset.c) } : {}) });
        this.busy = false;
        if (ok) this.onPlaced?.(cell); // 選到剛放的那件（頭上有小按鈕），下面背包留著可以一直擺
        this.render();
        return;
      }
      if (e.target.closest('[data-cancel-move]')) {
        this.moving = null;
        this.render();
        return;
      }
      const b = e.target.closest('[data-op]');
      if (!b || !this.cell || this.busy) return;
      if (b.dataset.op === 'move') {
        const it = stackAt(this.getHome()?.items, this.cell.x, this.cell.z)[Number(b.dataset.l)];
        this.moving = { ...this.cell, l: Number(b.dataset.l), i: it?.i };
        this.render();
        return;
      }
      if (b.dataset.op === 'fishpick') {
        this.fishPick = Number(b.dataset.l);
        this.render();
        return;
      }
      this.busy = true;
      const extra = {};
      if (b.dataset.c) extra.c = Number(b.dataset.c);
      if (b.dataset.fish != null) {
        extra.fish = /^-?\d+$/.test(b.dataset.fish) ? Number(b.dataset.fish) : b.dataset.fish; // 🦐 蝦蟹缸是 'aq_xxx'
        this.fishPick = null;
      }
      await this.onEdit?.(b.dataset.op, { ...this.cell, i: b.dataset.i, l: b.dataset.l != null ? Number(b.dataset.l) : undefined, ...extra });
      this.busy = false;
      this.render();
    });
  }

  get active() {
    return !this.el.hidden;
  }

  /** 在自己的帳篷裡才顯示「布置」「開放參觀」按鈕 */
  showTools(show, open) {
    this.tools.hidden = !show;
    this.openBtn.textContent = open ? t('🚪 開放參觀中') : t('🔒 休息中（不開放）');
    this.openBtn.classList.toggle('closed', !open);
    if (show) requestAnimationFrame(() => fitLeftStack(this.tools)); // 📱 平板、手機：放不下就縮小／換兩欄，不壓到聊天列、搖桿
  }

  /**
   * 🆕 作者 11/27：玩家買了月票家具「一開始沒跑出來」（背包停在別的分類、或要往下滑才看得到）
   *   → 上次布置之後新買的家具：排在背包最前面、標「🆕」，背包自動切回「全部」；這次布置結束後就不算新的
   *   記在瀏覽器裡（cozy-bag-seen：家具 id → 上次看到的數量）；第一次用的人不標（免得全部都是新的）
   */
  #seenLoad() {
    try {
      return JSON.parse(localStorage.getItem('cozy-bag-seen') ?? 'null');
    } catch {
      return null;
    }
  }
  #seenSave(inv) {
    try {
      localStorage.setItem('cozy-bag-seen', JSON.stringify(inv ?? {}));
    } catch {
      /* 無痕模式 */
    }
  }

  start() {
    const inv = this.getHome()?.inv ?? {};
    const seen = this.#seenLoad();
    this.newIds = new Set(seen ? Object.keys(inv).filter((id) => (inv[id] ?? 0) > (seen[id] ?? 0)) : []);
    if (!seen) this.#seenSave(inv);
    if (this.newIds.size) this.bagCat = 'all';
    this.el.hidden = false;
    this.tools.hidden = true;
    this.cell = null;
    this.deco = null;
    if (this.lays) this.lays.on = false;
    this.floor = 1;
    for (const x of this.floorEl.children) x.classList.toggle('on', x.dataset.floor === '1');
    this.render();
  }

  stop() {
    if (!this.el.hidden) this.#seenSave(this.getHome()?.inv ?? {}); // 🆕 看過了，下次不算新的
    this.newIds = null;
    this.el.hidden = true;
    this.cell = null;
    this.moving = null;
    this.pick = null;
  }

  select(cell) {
    this.cell = cell;
    if (cell) this.deco = null; // 點了地板的格子：回到家具
    if (cell && this.lays) this.lays.on = false;
    this.fishPick = null;
    this.render();
  }

  /** 搬家模式中點了一格：搬過去。成功就選到新的那格，回傳新的格子；失敗留在搬家模式（可以再點別格） */
  async moveTo(cell) {
    const m = this.moving;
    if (!m || this.busy) return null;
    if (cell.x === m.x && cell.z === m.z) {
      this.moving = null;
      this.render();
      return cell;
    }
    this.busy = true;
    const ok = await this.onEdit?.('move', { x: m.x, z: m.z, l: m.l, tx: cell.x, tz: cell.z });
    this.busy = false;
    if (!ok) return null;
    this.moving = null;
    this.cell = { x: cell.x, z: cell.z };
    this.render();
    return this.cell;
  }

  /** 背包裡還沒擺出來的家具（同一件家具不同配色分開列） */
  /** 🦐 12/11 蝦蟹缸：選一種抓過的蝦、蜆（getAqua 由 main 給：抓過的水中生物） */
  #aquaPick() {
    const list = this.getAqua?.() ?? [];
    this.title.textContent = t('🦐 放哪一種進去？');
    this.body.innerHTML =
      (list.length
        ? list.map((x) => `<button type="button" class="build-item" data-op="fish" data-l="${this.fishPick}" data-fish="${x.id}"><span>${smallIcon(x)}</span>${t(x.zh)}<small>${'★'.repeat(x.rarity)}</small></button>`).join('')
        : `<div class="build-tip">${t('還沒有抓過蝦、蜆。湖畔碼頭摸蜆仔、放水底籠子就抓得到')}</div>`) +
      `<button type="button" class="build-act" data-op="fish" data-l="${this.fishPick}" data-fish="-1">${t('拿出來')}</button>`;
  }

  #avail(home) {
    const avail = [];
    for (const f of ALL_FURNITURE) {
      const total = home.inv?.[f.id] ?? 0;
      if (!total) continue;
      let colored = 0;
      for (const cv of ALL_COLORS.slice(1)) {
        const have = home.cinv?.[`${f.id}~${cv.id}`] ?? 0;
        colored += have;
        const n = have - (home.items ?? []).filter((x) => x.i === f.id && x.c === cv.id).length;
        if (n > 0) avail.push({ f, n, c: cv.id });
      }
      const n0 = total - colored - (home.items ?? []).filter((x) => x.i === f.id && !x.c).length;
      if (n0 > 0) avail.unshift({ f, n: n0, c: 0 });
    }
    return avail;
  }

  /**
   * 🎒 背包格子（作者 11/14：像時下遊戲的背包，一格一件、上面分類）
   *   items：[{ f, n, c }]；attr(f, c)：按鈕上的 data-…（放新家具或放到這格）
   */
  #bagGrid(items, attr, extra = null) {
    if (!items.length) return '';
    const cats = CATS.filter((c) => items.some(({ f }) => (c.id === 'bath' ? CATALOG_BY_ID[f.id]?.cat === 'bath' : inCat(CATALOG_BY_ID[f.id], c.id)))); // 🛁 有浴室系列才多一格「浴室」
    if (this.bagCat !== 'all' && !cats.some((c) => c.id === this.bagCat)) this.bagCat = 'all';
    let shown = this.bagCat === 'all' ? items : items.filter(({ f }) => inCat(CATALOG_BY_ID[f.id], this.bagCat));
    const isNew = (f) => !!this.newIds?.has(f.id);
    if (this.newIds?.size) shown = [...shown.filter(({ f }) => isNew(f)), ...shown.filter(({ f }) => !isNew(f))]; // 🆕 新買的排前面
    const tabs =
      cats.length > 1
        ? `<div class="bag-tabs"><button type="button" data-bagcat="all" class="${this.bagCat === 'all' ? 'on' : ''}">${t('全部')}</button>${cats
            .map((c) => `<button type="button" data-bagcat="${c.id}" class="${this.bagCat === c.id ? 'on' : ''}">${c.icon} ${c.name}</button>`)
            .join('')}</div>`
        : '';
    const slots = shown
      .map(
        ({ f, n, c }) =>
          `<button type="button" class="bag-slot${extra?.(f, c, n)?.cls ?? ''}" ${attr(f, c, n)} title="${f.name}"><span class="bs-ic">${f.icon}</span><span class="bs-nm">${f.name}</span>${n > 1 ? `<b class="bs-n">${n}</b>` : ''}${c ? `<em class="bs-c">${ALL_COLORS[c]?.icon}</em>` : ''}${isNew(f) ? '<i class="bs-new">🆕</i>' : ''}${extra?.(f, c, n)?.badge ?? ''}</button>`,
      )
      .join('');
    return `${tabs}<div class="bag-grid">${slots}</div>`;
  }

  /** ✋ 拖曳搬家（點住家具拖到別格放開）：成功就選到新的那格 */
  async dragMove(cell, l, to) {
    if (this.busy) return false;
    this.busy = true;
    const ok = await this.onEdit?.('move', { x: cell.x, z: cell.z, l, tx: to.x, tz: to.z });
    this.busy = false;
    this.moving = null;
    this.cell = ok ? { x: to.x, z: to.z } : { x: cell.x, z: cell.z };
    this.render();
    return ok;
  }

  /** 拖曳中：標題換成提示 */
  dragHint(on) {
    if (on) {
      this.title.textContent = t('✋ 拖到想放的地方，放開就好');
      this.body.innerHTML = `<div class="build-tip">${t('綠色＝可以放，紅色＝放不下')}</div>`;
    } else this.render();
  }

  /** 🎨 布置模式裡的地板／牆壁：上面切換、中間樣本（免費的、買過的點了就換），下面 8 色免費調色 */
  #decoView(home, op) {
    const own = home.decoOwn ?? [];
    const opts = op === 'fl' ? FLOOR_OPTS : WALL_OPTS;
    const cur = home.deco?.[op === 'fl' ? 'f' : 'w'] ?? '';
    const curC = home.deco?.[op === 'fl' ? 'fc' : 'wc'] ?? '';
    const seg = `<div class="build-deco-seg">${[['fl', t('🪵 地板')], ['wl', t('🧱 牆壁')]]
      .map(([id, l]) => `<button type="button" data-decoop="${id}" class="${op === id ? 'on' : ''}">${l}</button>`)
      .join('')}</div>`;
    const tiles = opts
      .map((o) => {
        const lock = o.price && !own.includes(o.id);
        const css = decoPreviewCss(this._pv, op, o, o.id === cur ? curC : '', home.style);
        return `<button type="button" class="deco-tile${o.id === cur ? ' on' : ''}${lock ? ' locked' : ''}" data-bdeco="${op}:${o.id}${lock ? ':lock' : ''}" title="${t(o.zh)}"><i style="${css}">${lock ? '<em>🔒</em>' : ''}</i><small>${t(o.zh)}</small></button>`;
      })
      .join('');
    const co = opts.find((x) => x.id === cur);
    const colors = co?.tint
      ? `<div class="build-tip build-sub">${t('🎨 換顏色（免費）')}</div><div class="deco-colors build-deco-colors">${DECO_COLORS.map(
          (c) => `<button type="button" class="deco-sw${c.id === curC ? ' on' : ''}" data-bdecoc="${op}c:${c.id}" title="${t(c.zh)}" aria-label="${t(c.zh)}" style="${c.hex ? `background:${c.hex}` : ''}">${c.hex ? '' : '↺'}</button>`,
        ).join('')}</div>`
      : `<div class="build-tip build-sub">${t('選有 🎨 的花色（格子、磁磚、星空、條紋、小碎花）就能免費換 8 種顏色')}</div>`;
    return `${seg}<div class="deco-grid build-deco-grid">${tiles}</div>${colors}
      <div class="build-tip build-sub">${t('🔒 花色點一下會帶你去小舖，用 🌰 或 🧺 換一次就永久是你的')}</div>
      <button type="button" class="build-act" data-decoback="1">${t('← 回到家具')}</button>`;
  }

  /** 🏷️ 帳篷名字的輸入框（畫在布置面板下面；好了、取消都回到原本的畫面） */
  #tentNameForm() {
    const home = this.getHome?.();
    if (!home) return;
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
    const price = tentNamePrice(home);
    this.body.innerHTML = `<div class="build-tip">${t('🏷️ 幫帳篷取名（名牌上看得到，下面一樣寫主人是你）')}</div>
      <div class="tname-row"><input id="build-tname-in" type="text" maxlength="${TENT_NAME_MAX}" placeholder="${t('例如：小熊的森林小屋')}" value="${esc(home.tn ?? '')}"><button type="button" data-btn="set">${price ? `${t('改名')} 🌰 ${price}` : t('取名（第一次免費）')}</button>${home.tn ? `<button type="button" class="ghost" data-btn="clear">${t('拿掉名字')}</button>` : ''}<button type="button" class="ghost" data-btn="back">${t('取消')}</button></div>
      <div class="shop-sub">${t('最多 {n} 個字；第一次免費，之後每次改名 {p} 顆松果', { n: TENT_NAME_MAX, p: TENT_NAME_PRICE })}</div>`;
    const input = this.body.querySelector('#build-tname-in');
    const go = async (raw) => {
      if (raw != null && (await this.onTentName?.(raw)) === false) return; // 沒改成功（取消、松果不夠）：留在這裡
      this.render();
    };
    for (const b of this.body.querySelectorAll('[data-btn]')) {
      b.addEventListener('click', (e) => {
        e.stopPropagation();
        const k = b.dataset.btn;
        go(k === 'set' ? input.value : k === 'clear' ? '' : null);
      });
    }
    input.addEventListener('keydown', (e) => e.key === 'Enter' && go(input.value));
    input.focus();
  }

  render() {
    if (!this.active) return;
    this.undoBtn.disabled = !this.canUndo?.();
    const home = this.getHome() ?? { inv: {}, items: [] };
    const decoOn = openNext() && !!home.tent;
    this.decoBtn.hidden = !decoOn;
    this.decoBtn.classList.toggle('on', !!this.deco);
    if (!decoOn) this.deco = null;
    if (this.deco && !this.moving && !this.cell) {
      this.title.textContent = t('🎨 換屋裡的地板、牆壁');
      this.body.innerHTML = this.#decoView(home, this.deco);
      return;
    }
    if (this.lays?.on && !this.moving && !this.cell) {
      this.title.textContent = t('💾 我的配置'); // 12/7 帳篷配置存檔（LayoutSlots.js）
      this.body.innerHTML = this.lays.html(home);
      return;
    }
    const loft = hasLoft(home);
    this.floorEl.hidden = !loft;
    if (!loft && this.floor !== 1) {
      this.floor = 1;
      for (const x of this.floorEl.children) x.classList.toggle('on', x.dataset.floor === '1');
      this.onFloor?.(1);
    }
    if (this.moving) {
      const f = FURNITURE_BY_ID[this.moving.i];
      const above = stackAt(home.items, this.moving.x, this.moving.z).length - 1 - this.moving.l;
      this.title.textContent = t('✋ 搬「{name}」：點要放的格子', { name: `${f?.icon ?? ''} ${f?.name ?? ''}` });
      this.body.innerHTML = `<div class="build-tip">${above > 0 ? t('上面疊的東西會一起搬過去') : t('可以搬到空格，也可以疊到桌子、櫃子或地墊上')}</div>
        <button type="button" class="build-act" data-cancel-move="1">${t('取消')}</button>`;
      return;
    }
    if (!this.cell) {
      const total = Object.values(home.inv ?? {}).reduce((a, b) => a + b, 0);
      this.title.textContent = t('🛠️ 布置：點住家具直接拖');
      const cur = home.style ?? 'classic';
      const g = gridOf(home);
      const price = expandPrice(home);
      // ✨ 一鍵布置：勾選模式（點背包裡的家具＝勾起來，不會馬上擺出來）
      if (this.pick) {
        const av = this.#avail(home);
        for (const k of [...this.pick.keys()]) if (!av.some((x) => `${x.f.id}~${x.c}` === k)) this.pick.delete(k);
        const n = [...this.pick.values()].reduce((a, b) => a + b, 0);
        this.title.textContent = t('✨ 一鍵布置：勾選要擺的家具');
        const grid = this.#bagGrid(
          av,
          (f, c, m) => `data-pick="${f.id}~${c}" data-n="${m}"`,
          (f, c) => {
            const k = this.pick.get(`${f.id}~${c}`) ?? 0;
            const n = av.find((x) => x.f.id === f.id && x.c === c)?.n ?? 1;
            return k ? { cls: ' picked', badge: `<i class="bs-pick">✓${n > 1 ? ` ${k}/${n}` : ''}</i>${n > 1 ? `<span class="bs-minus" data-pickminus="${f.id}~${c}">－</span>` : ''}` } : null;
          },
        );
        this.body.innerHTML = `<div class="build-tip">${loft ? t('只擺在現在這一樓（{f} 樓）；已經擺好的不會動', { f: this.floor }) : t('已經擺好的不會動，勾的家具會自動找位置擺好，再自己微調')}</div>
          <div class="pick-bar"><button type="button" class="build-act" data-pickall="1">${t('全選')}</button><button type="button" class="build-act" data-pickclear="1" ${n ? '' : 'disabled'}>${t('清除')}</button><button type="button" class="build-act" data-pickcancel="1">${t('取消')}</button></div>
          <div class="build-tip build-sub">${t('同一種有好幾件的：點一下多勾一件，按「－」少勾一件')}</div>
          ${grid || `<div class="build-tip">${t('背包裡沒有可以擺的家具')}</div>`}
          <button type="button" class="build-act build-auto" data-autogo="1" ${n ? '' : 'disabled'}>${n ? t('✨ 一鍵布置（擺 {n} 件）', { n }) : t('✨ 一鍵布置（先勾選家具）')}</button>`;
        return;
      }
      // 🆕 背包裡的家具：點一下就擺到中間的空格，再拖去想放的地方（作者 11/14）
      const bag = this.#bagGrid(this.#avail(home), (f, c) => `data-new="${f.id}" ${c ? `data-c="${c}"` : ''}`);
      this.body.innerHTML =
        (total
          ? `<div class="build-tip">${t('點住家具拖到別格；點一下家具可以轉向、收起；點遠處的格子，畫面會移過去')}</div>` +
            (bag ? `<div class="build-tip build-sub bag-head"><span>${(this.onStamp ? t('🎒 背包（點一下拿起來，再點地板放下）') : t('🎒 背包（點一下就擺出來）'))}</span><button type="button" class="build-auto-mini" data-autopick="1">${t('✨ 一鍵布置')}</button></div>${bag}` : '') +
            `<div class="lay-row">${open1211() ? this.lays?.entryHtml() ?? '' : ''}${(home.items ?? []).length ? `<button type="button" class="build-act build-clear" data-clearall="1">${hasLoft(home) ? t('📦 這一樓全部收起') : t('📦 全部收起')}</button>` : ''}</div>`
          : `<div class="build-tip">${t('背包是空的，按上面的「🛒 買家具」挑幾件吧')}</div>`) +
        `<div class="build-styles"><span class="build-styles-label">${t('📐 地板 {n}×{n}', { n: g })}</span>${
          price
            ? `<button type="button" class="build-style build-expand" data-expand="1">${t('擴建成 {n}×{n}', { n: g + 1 })} 🌰 ${price}</button><span class="build-styles-label build-expand-note">${hasLoft(home) ? t('一樓、二樓都會變大（不會多出 3F）') : t('只會變大，不會變成 2F')}</span>`
            : `<span class="build-styles-label">${t('已經是最大的帳篷了 🎉')}</span>`
        }</div>` +
        ((home.shapes ?? ['bell']).length > 1
          ? `<div class="build-styles"><span class="build-styles-label">${t('⛺ 造型')}</span>${TENT_SHAPES.filter((x) => (home.shapes ?? ['bell']).includes(x.id))
              .map((x) => `<button type="button" class="build-style${x.id === (home.shape ?? 'bell') ? ' on' : ''}" data-shape="${x.id}"><span>${x.icon}</span>${x.name}${x.loft ? ' <small>2F</small>' : ''}</button>`)
              .join('')}</div>`
          : '') +
        `<div class="build-styles"><span class="build-styles-label">${t('🎨 帳篷風格')}</span>${TENT_STYLES.filter((st) => !st.gift || (home.gifts ?? []).includes(st.id)).map(
          (st) => `<button type="button" class="build-style${st.id === cur ? ' on' : ''}" data-style="${st.id}" title="${st.name}"><span>${st.icon}</span>${st.name}</button>`,
        ).join('')}</div>`;
      return;
    }
    const stack = stackAt(home.items, this.cell.x, this.cell.z).filter((it) => FURNITURE_BY_ID[it.i]);
    const top = stack.at(-1) ?? null;
    const avail = this.#avail(home);
    const fits = avail.filter(({ f }) => canAddTo(stack, f.id));
    const list = this.#bagGrid(fits, (f, c) => `data-op="place" data-i="${f.id}" ${c ? `data-c="${c}"` : ''}`);
    if (!stack.length) {
      this.title.textContent = t('要在這格放什麼？');
      this.body.innerHTML = list || `<div class="build-tip">${t('背包裡的家具都擺出來了，到「🏪 營地小舖」買更多吧')}</div>`;
      return;
    }
    // 🐠 大魚缸：選一條自己釣過的魚放進去
    if (this.fishPick != null && stack[this.fishPick] && CATALOG_BY_ID[stack[this.fishPick].i]?.fish) {
      const tank = CATALOG_BY_ID[stack[this.fishPick].i];
      if (tank.aq) return this.#aquaPick();
      const caught = (this.getCaught?.() ?? []).filter((i) => fishFits(tank, FISH[i]));
      this.title.textContent = t('🐠 放哪一條魚進去？');
      this.body.innerHTML =
        (caught.length
          ? caught
              .map((i) => `<button type="button" class="build-item" data-op="fish" data-l="${this.fishPick}" data-fish="${i}"><span><img class="mini-pic" src="/pics/b/fish${i}.webp" alt="" loading="lazy"></span>${FISH[i].name}<small>${'★'.repeat(FISH[i].rarity)}</small></button>`)
              .join('')
          : `<div class="build-tip">${t('還沒有釣過放得進這個魚缸的魚，去湖邊釣一條吧')}</div>`) +
        `<div class="build-tip">${tank.fish >= 6 ? t('什麼魚都放得下，魚王也可以 🐉') : t('最多放 {n} 星的魚；大魚、魚王要用巨型水族箱', { n: tank.fish })}</div>` +
        `<button type="button" class="build-act" data-op="fish" data-l="${this.fishPick}" data-fish="-1">${t('把魚拿出來')}</button>`;
      return;
    }
    this.fishPick = null;
    const f0 = FURNITURE_BY_ID[top.i];
    this.title.textContent = stack.length > 1 ? t('這一格疊了 {n} 層', { n: stack.length }) : `${f0?.icon ?? ''} ${f0?.name ?? ''}`;
    // 每一層（上面的排前面）：轉向、收起
    const layers = stack
      .map((it, lv) => {
        const f = FURNITURE_BY_ID[it.i];
        const above = stack.length - 1 - lv;
        return `<div class="build-layer">
          <span class="bl-name">${f.icon} ${f.name}</span>
          <button type="button" class="build-act" data-op="move" data-l="${lv}">${t('✋ 移動')}</button>
          <button type="button" class="build-act" data-op="rotate" data-l="${lv}">${t('🔄 轉向')}</button>
          ${CATALOG_BY_ID[it.i]?.fish ? `<button type="button" class="build-act" data-op="fishpick" data-l="${lv}">${CATALOG_BY_ID[it.i].aq ? t('🦐 放蝦蜆') : t('🐠 放魚')}</button>` : ''}
          <button type="button" class="build-act" data-op="remove" data-l="${lv}" ${above ? `title="${t('上面的東西也會一起收回')}"` : ''}>${t('📦 收起')}${above ? ' ⤴' : ''}</button>
        </div>`;
      })
      .reverse()
      .join('');
    const c = CATALOG_BY_ID[top.i];
    let more = '';
    if (list) more = `<div class="build-tip build-sub">${t('⬆️ 可以疊在上面：')}</div>${list}`;
    else if (stack.length >= MAX_STACK) more = `<div class="build-tip build-sub">${t('這一格已經疊滿了')}</div>`;
    else if (c?.kind === 'mat') more = `<div class="build-tip build-sub">${t('地墊上可以放任何家具，背包裡沒有可以放的了')}</div>`;
    else if (c?.top) more = `<div class="build-tip build-sub">${t('上面可以放小東西（燈、盆栽、玩偶⋯），到小舖買一些吧')}</div>`;
    else more = `<div class="build-tip build-sub">${t('這件上面不能再疊東西了')}</div>`;
    this.body.innerHTML = layers + more;
  }
}
