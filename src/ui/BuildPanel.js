import { smallIcon } from './itemPic.js';
import { t } from '../i18n/i18n.js';
import { ALL_FURNITURE, FURNITURE_BY_ID, CATS } from '../game/furniture.js';
import { TENT_STYLES } from '../game/tentStyles.js';
import { TENT_SHAPES } from '../game/tentShapes.js';
import { CATALOG_BY_ID, canAddTo, fishFits, stackAt, gridOf, expandPrice, MAX_STACK, ALL_COLORS, hasLoft, inCat } from '../game/furnitureCatalog.js';
import { FISH } from '../fishing/fishData.js';
import { fitLeftStack, watchLeftStack } from './fitLeftStack.js';
import { DECO_OPS, FLOOR_OPTS, WALL_OPTS, DECO_COLORS } from '../game/homeDeco.js';
import { openNext, open1211 } from '../game/dailySpecial.js';
import { decoPreviewCss } from './decoTiles.js';
import { TENT_NAME_MAX, TENT_NAME_PRICE, tentNamePrice } from '../game/tentName.js'; // 🏷️ 12/18 布置模式裡也能改帳篷名字

/**
 * 布置帳篷（12/27 作者 16:53「更像時下遊戲設計」17:27「A 都可」重做；模擬圖 127～129）
 *   上面只有 ↩️ 復原、現在在做什麼、✓ 完成；下面一條：分頁（家具／地板牆壁／帳篷／小工具／買家具），家具用實物圖、左右滑，把手往上拉看全部
 *   📱 選到家具、拿著家具、拖家具的時候，下面自動縮小或收起來，看得到整個家（body.build-hold）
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
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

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
      <div class="build-top" id="build-top" hidden>
        <button type="button" class="bd-round" id="build-undo" disabled title="${t('↩️ 復原')}" aria-label="${t('↩️ 復原')}">↩️</button>
        <span class="bd-title" id="build-title"></span>
        <button type="button" class="build-done" id="build-done">${t('✓ 完成')}</button>
      </div>
      <div class="bd-floor" id="build-floor" hidden><button type="button" data-floor="1" class="on">${t('1 樓')}</button><button type="button" data-floor="2">${t('2 樓')}</button></div>
      <div class="build-bar" id="build-bar" hidden>
        <button type="button" class="bd-grab" id="build-grab" aria-label="${t('拉開看全部／收起')}"><i></i></button>
        <div class="build-body" id="build-body"></div>
        <nav class="bd-modes" id="build-modes">${[
          ['furn', '🪑', t('家具')],
          ['deco', '🎨', t('地板牆壁')],
          ['tent', '⛺', t('帳篷')],
          ['tool', '🧰', t('小工具')],
          ['shop', '🛒', t('買家具')],
        ]
          .map(([id, ic, l]) => `<button type="button" data-mode="${id}"><i>${ic}</i><small>${l}</small></button>`)
          .join('')}</nav>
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
    this.top = $('#build-top');
    this.modes = $('#build-modes');
    this.mode = 'furn'; // 哪一個分頁
    this.tall = false; // 把手拉開：看全部
    this.find = ''; // 🔍 找家具
    this._html = '';
    this.tools = $('#home-tools');
    this.openBtn = $('#home-open');
    for (const el of [this.el, this.tools, this.top, $('#build-floor')]) el.addEventListener('pointerdown', (e) => e.stopPropagation());
    watchLeftStack(() => [this.tools, document.getElementById('guest-tools')]);
    $('#build-done').addEventListener('click', () => this.onExit?.());
    // 分頁：換分頁就放開選到的家具；🛒 直接打開小舖的家具分頁
    this.modes.addEventListener('click', (e) => {
      const b = e.target.closest('[data-mode]');
      if (!b || this.busy) return;
      if (b.dataset.mode === 'shop') return this.onShop?.();
      this.setMode(b.dataset.mode);
    });
    // 把手：點一下拉開／收起；按住往上、往下滑也可以
    const grab = $('#build-grab');
    let gy = null;
    grab.addEventListener('pointerdown', (e) => {
      gy = e.clientY;
      grab.setPointerCapture?.(e.pointerId);
    });
    grab.addEventListener('pointerup', (e) => {
      if (gy == null) return;
      const dy = e.clientY - gy;
      gy = null;
      this.tall = Math.abs(dy) < 8 ? !this.tall : dy < 0;
      if (!this.tall) this.find = ''; // 收起來就不篩了，不然家具像不見了
      this.render();
    });
    grab.addEventListener('keydown', (e) => {
      if (e.key !== 'Enter' && e.key !== ' ') return;
      e.preventDefault();
      e.stopPropagation(); // 不要打開聊天
      this.tall = !this.tall;
      this.render();
    });
    // 🔍 找家具：只換格子，輸入框不重畫（注音、拼音打到一半才不會斷掉）
    this.body.addEventListener('input', (e) => {
      if (!e.target.matches?.('.bd-find')) return;
      this.find = e.target.value;
      const g = this.body.querySelector('.bag-grid');
      if (g) g.outerHTML = this._grid?.() ?? '';
      this._html = null;
    });
    // 電腦：滑鼠滾輪左右捲那一排
    this.body.addEventListener(
      'wheel',
      (e) => {
        const row = e.target.closest('.bag-tabs, .bag-grid, .deco-grid');
        if (!row || row.scrollWidth <= row.clientWidth + 2 || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
        e.preventDefault();
        row.scrollLeft += e.deltaY;
      },
      { passive: false },
    );
    // 🖐️ 從下面那一排直接拖到地板上：手指往上拖、滑鼠隨便拖都可以（左右滑還是捲動）
    this.body.addEventListener('pointerdown', (e) => {
      const b = e.target.closest('[data-new]');
      if (!b || !this.onDragOut || this.busy || (e.pointerType === 'mouse' ? e.button !== 0 : this.tall)) return;
      const d = { x: e.clientX, y: e.clientY, id: e.pointerId };
      const off = () => {
        window.removeEventListener('pointermove', move);
        window.removeEventListener('pointerup', off);
        window.removeEventListener('pointercancel', off);
      };
      const move = (m) => {
        if (m.pointerId !== d.id) return;
        const dx = m.clientX - d.x;
        const dy = m.clientY - d.y;
        if (e.pointerType === 'mouse' ? Math.hypot(dx, dy) < 10 : dy > -14 || Math.abs(dx) > -dy) return;
        off();
        this.el.setPointerCapture?.(d.id); // 面板重畫、收起來之後，手指還是抓得到
        this._dragAt = performance.now();
        this.onDragOut(b.dataset.new, Number(b.dataset.c) || 0, m);
      };
      window.addEventListener('pointermove', move);
      window.addEventListener('pointerup', off);
      window.addEventListener('pointercancel', off);
    });
    this.body.addEventListener('dragstart', (e) => e.preventDefault()); // 圖片不要被瀏覽器抓走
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
        const want = { fl: 1, fl2: 2 }[this.deco]; // 🪵 選 1F／2F 地板：畫面跟著切到那一層
        if (want && want !== this.floor && hasLoft(this.getHome() ?? {})) this.floorEl.querySelector(`[data-floor="${want}"]`)?.click();
        this.render();
        return;
      }
      // 🔍 手機：先拉開，再打字
      if (e.target.closest('[data-findopen]')) {
        this.tall = true;
        this.render();
        this.body.querySelector('.bd-find')?.focus();
        return;
      }
      if (e.target.closest('[data-goshop]')) return this.onShop?.();
      // ← 不放這格了，回到全部
      if (e.target.closest('[data-cellback]')) {
        this.onUnselect?.();
        return;
      }
      if (e.target.closest('[data-tname]')) return this.#tentNameForm(); // 🏷️ 12/18 布置模式裡也能改帳篷名字
      if (e.target.closest('[data-bulk]')) return this.onBulk?.(); // 📋 複製一塊（BuildBulk.js）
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
        if (ok) this.setMode('furn');
        this.cell = null;
        this.render();
        return;
      }
      // 📦 一鍵全部收起（按兩次：第一次變成「再按一次確定」）
      const ca = e.target.closest('[data-clearall]');
      if (ca && !this.busy) {
        if (!ca.classList.contains('sure')) {
          ca.classList.add('sure');
          (ca.querySelector('b') ?? ca).textContent = t('再按一次，全部收回背包');
          this._html = null;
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
      if (nb && performance.now() - (this._dragAt ?? -1e9) < 600) return; // 剛剛是拖出去，不是點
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
        this.onUnselect?.();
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

  /** 換分頁：家具 furn、地板牆壁 deco、帳篷 tent、小工具 tool */
  setMode(m) {
    this.mode = m;
    this.deco = m === 'deco' ? (this.deco ?? 'fl') : null;
    if (this.lays) this.lays.on = false;
    this.cell = null;
    this.moving = null;
    this.pick = null;
    this.tall = false;
    this.find = '';
    if (this.getSel?.()) this.onUnselect?.();
    this.render();
  }

  /** 🖐️ 手上拿著東西（放家具、複製一塊）：下面整條收起來，上面寫現在在做什麼；null＝放下了 */
  setHold(text) {
    if ((this.hold ?? null) === (text ?? null)) return;
    this.hold = text ?? null;
    document.body.classList.toggle('build-hold', !!text);
    if (text) {
      this.tall = false;
      this.find = '';
      this.title.textContent = text;
    } else this.render();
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
    this.top.hidden = false;
    this.tools.hidden = true;
    this.cell = null;
    this.mode = 'furn';
    this.tall = false;
    this.find = '';
    this._html = null;
    this.deco = null;
    if (this.lays) this.lays.on = false;
    this.floor = 1;
    for (const x of this.floorEl.children) x.classList.toggle('on', x.dataset.floor === '1');
    this.render();
  }

  stop() {
    if (!this.el.hidden) this.#seenSave(this.getHome()?.inv ?? {}); // 🆕 看過了，下次不算新的
    this.newIds = null;
    this.setHold(null);
    this.el.hidden = true;
    this.top.hidden = true;
    this.floorEl.hidden = true;
    this.cell = null;
    this.moving = null;
    this.pick = null;
  }

  select(cell) {
    this.cell = cell;
    if (cell) (this.deco = null), (this.mode = 'furn'); // 點了地板的格子：回到家具
    if (cell && this.lays) this.lays.on = false;
    this.fishPick = null;
    this.render();
  }

  /** ✋ 移動：再點一格（地板、桌子、櫃子）就搬過去 */
  startMove(sel) {
    const it = stackAt(this.getHome()?.items, sel.x, sel.z)[sel.layer ?? 0];
    if (!it) return;
    this.mode = 'furn';
    this.cell = null;
    this.moving = { x: sel.x, z: sel.z, l: sel.layer ?? 0, i: it.i };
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
    this.#put(
      (list.length
        ? list.map((x) => `<button type="button" class="build-item" data-op="fish" data-l="${this.fishPick}" data-fish="${x.id}"><span>${smallIcon(x)}</span>${t(x.zh)}<small>${'★'.repeat(x.rarity)}</small></button>`).join('')
        : `<div class="build-tip">${t('還沒有抓過蝦、蜆。湖畔碼頭摸蜆仔、放水底籠子就抓得到')}</div>`) +
      `<button type="button" class="build-act" data-op="fish" data-l="${this.fishPick}" data-fish="-1">${t('拿出來')}</button>`,
    );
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
  #bagGrid(items, attr, extra = null, back = false) {
    if (!items.length) return '';
    const cats = CATS.filter((c) => items.some(({ f }) => (c.id === 'bath' ? CATALOG_BY_ID[f.id]?.cat === 'bath' : inCat(CATALOG_BY_ID[f.id], c.id)))); // 🛁 有浴室系列才多一格「浴室」
    if (this.bagCat !== 'all' && !cats.some((c) => c.id === this.bagCat)) this.bagCat = 'all';
    let shown = this.bagCat === 'all' ? items : items.filter(({ f }) => inCat(CATALOG_BY_ID[f.id], this.bagCat));
    const isNew = (f) => !!this.newIds?.has(f.id);
    if (this.newIds?.size) shown = [...shown.filter(({ f }) => isNew(f)), ...shown.filter(({ f }) => !isNew(f))]; // 🆕 新買的排前面
    const tab = (id, icon, name) => `<button type="button" data-bagcat="${id}" class="${this.bagCat === id ? 'on' : ''}" title="${name}" aria-label="${name}">${icon}${this.bagCat === id ? ` <b>${name}</b>` : ''}</button>`;
    const tabs = `<div class="bag-tabs">${back ? `<button type="button" class="bd-back" data-cellback="1" aria-label="${t('← 回去')}">←</button>` : `<button type="button" class="bd-findbtn" data-findopen="1" aria-label="${t('找家具')}">🔍</button>`}${tab('all', '🧺', t('全部'))}${cats.map((c) => tab(c.id, c.icon, c.name)).join('')}</div>`;
    this._grid = () => {
      const q = back ? '' : this.find.trim().toLowerCase();
      const list = q ? items.filter(({ f }) => `${f.name} ${CATALOG_BY_ID[f.id]?.zh ?? ''}`.toLowerCase().includes(q)) : shown; // 找的時候不分類
      const slots = list
        .map(
          ({ f, n, c }) =>
            `<button type="button" class="bag-slot${extra?.(f, c, n)?.cls ?? ''}" ${attr(f, c, n)} title="${f.name}"><span class="bs-pic"><img src="/pics/f/${f.id}.webp" alt="${f.icon}" loading="lazy" draggable="false" onerror="this.replaceWith(this.alt)"></span><span class="bs-nm">${f.name}</span>${n > 1 ? `<b class="bs-n">${n}</b>` : ''}${c ? `<em class="bs-c">${ALL_COLORS[c]?.icon}</em>` : ''}${isNew(f) ? `<i class="bs-new">${t('新')}</i>` : ''}${extra?.(f, c, n)?.badge ?? ''}</button>`,
        )
        .join('');
      return `<div class="bag-grid">${slots || `<div class="build-tip">${t('找不到，換個字試試')}</div>`}</div>`;
    };
    return `${back ? '' : `<div class="bd-search"><input class="bd-find" type="search" enterkeyhint="search" maxlength="12" placeholder="${t('🔍 找家具')}"></div>`}${tabs}${this._grid()}`;
  }

  /** 換內容：一樣就不動（圖片不閃）；捲到哪裡、正在打的字都留著 */
  #put(html) {
    if (html === this._html) return;
    const old = this.body.querySelector('.bd-find');
    const typing = old && document.activeElement === old ? [old.selectionStart, old.selectionEnd] : null;
    const key = `${this.mode}|${this.bagCat}|${this.tall}|${!!this.cell}|${!!this.pick}`;
    const at = ['.bag-tabs', '.bag-grid', '.deco-grid'].map((q) => [q, this.body.querySelector(q)]).map(([q, e]) => [q, e?.scrollLeft ?? 0, e?.scrollTop ?? 0]);
    const same = key === this._key;
    const top = this.body.scrollTop;
    this.body.innerHTML = this._html = html;
    this._key = key;
    for (const [q, l, tp] of at) {
      const e = this.body.querySelector(q);
      if (e && (same || q === '.bag-tabs')) (e.scrollLeft = l), (e.scrollTop = tp);
    }
    if (same) this.body.scrollTop = top;
    const f = this.body.querySelector('.bd-find');
    if (f) {
      f.value = this.find;
      if (typing) f.focus(), f.setSelectionRange?.(...typing);
    }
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
      this.setHold(t('綠色＝可以放，紅色＝放不下'));
    } else this.setHold(null);
  }

  /** 🎨 布置模式裡的地板／牆壁：上面切換、中間樣本（免費的、買過的點了就換），下面 8 色免費調色 */
  #decoView(home, op0) {
    const up = hasLoft(home); // 🏡 有二樓：1F、2F 地板分開選
    const op = op0 === 'fl2' && !up ? 'fl' : op0;
    const own = home.decoOwn ?? [];
    const opts = op === 'wl' ? WALL_OPTS : FLOOR_OPTS;
    const cur = home.deco?.[DECO_OPS[op]] ?? '';
    const curC = home.deco?.[`${DECO_OPS[op]}c`] ?? '';
    const seg = `<div class="build-deco-seg">${[...(up ? [['fl', t('🪵 1F 地板')], ['fl2', t('🪵 2F 地板')]] : [['fl', t('🪵 地板')]]), ['wl', t('🧱 牆壁')]]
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
      <div class="build-tip build-sub">${t('🔒 花色點一下會帶你去小舖，用 🌰 或 🧺 換一次就永久是你的')}</div>`;
  }

  /** ⛺ 帳篷：名字、擴建、造型、風格 */
  #tentView(home) {
    const g = gridOf(home);
    const price = expandPrice(home);
    const cur = home.style ?? 'classic';
    const shapes = TENT_SHAPES.filter((x) => (home.shapes ?? ['bell']).includes(x.id));
    return `<div class="bd-tiles">
        <button type="button" class="bd-tile" data-tname="1"><i>🏷️</i><b>${t('幫帳篷取名')}</b><small>${home.tn ? t('現在叫「{n}」', { n: esc(home.tn) }) : t('第一次免費')}</small></button>
        ${
          price
            ? `<button type="button" class="bd-tile" data-expand="1"><i>📐</i><b>${t('擴建成 {n}×{n}', { n: g + 1 })} 🌰 ${price}</b><small>${hasLoft(home) ? t('一樓、二樓都會變大（不會多出 3F）') : t('只會變大，不會變成 2F')}</small></button>`
            : `<div class="bd-tile off"><i>📐</i><b>${t('📐 地板 {n}×{n}', { n: g }).replace('📐 ', '')}</b><small>${t('已經是最大的帳篷了 🎉')}</small></div>`
        }
      </div>
      ${shapes.length > 1 ? `<div class="build-styles"><span class="build-styles-label">${t('⛺ 造型')}</span>${shapes.map((x) => `<button type="button" class="build-style${x.id === (home.shape ?? 'bell') ? ' on' : ''}" data-shape="${x.id}"><span>${x.icon}</span>${x.name}${x.loft ? ' <small>2F</small>' : ''}</button>`).join('')}</div>` : ''}
      <div class="build-styles"><span class="build-styles-label">${t('🎨 帳篷風格')}</span>${TENT_STYLES.filter((st) => !st.gift || (home.gifts ?? []).includes(st.id))
        .map((st) => `<button type="button" class="build-style${st.id === cur ? ' on' : ''}" data-style="${st.id}" title="${st.name}"><span>${st.icon}</span>${st.name}</button>`)
        .join('')}</div>`;
  }

  /** 🧰 小工具：一鍵布置、複製一塊、我的配置、全部收起 */
  #toolView(home) {
    const has = (home.items ?? []).length > 0;
    const tile = (attr, ic, b, s, on = true) => `<button type="button" class="bd-tile" ${attr} ${on ? '' : 'disabled'}><i>${ic}</i><b>${b}</b><small>${s}</small></button>`;
    return `<div class="bd-tiles">
      ${tile('data-autopick="1"', '✨', t('一鍵布置'), t('勾好家具，自動擺好'))}
      ${tile('data-bulk="1"', '📋', t('複製一塊'), t('框一塊，貼到別的地方'), has)}
      ${open1211() && this.lays ? tile('data-layopen="1"', '💾', t('我的配置'), t('存起來，一鍵換回來')) : ''}
      ${tile('data-clearall="1"', '📦', hasLoft(home) ? t('這一樓全部收起') : t('全部收起'), t('都收回背包'), has)}
    </div>`;
  }

  /** 🏷️ 帳篷名字的輸入框（畫在布置面板下面；好了、取消都回到原本的畫面） */
  #tentNameForm() {
    const home = this.getHome?.();
    if (!home) return;
    const price = tentNamePrice(home);
    this._html = null;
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
    if (!decoOn && this.mode === 'deco') this.mode = 'furn';
    if (this.mode !== 'deco') this.deco = null;
    if (this.lays?.on) this.mode = 'tool';
    const loft = hasLoft(home);
    this.floorEl.hidden = !loft;
    if (!loft && this.floor !== 1) {
      this.floor = 1;
      for (const x of this.floorEl.children) x.classList.toggle('on', x.dataset.floor === '1');
      this.onFloor?.(1);
    }
    for (const b of this.modes.children) {
      b.classList.toggle('on', b.dataset.mode === this.mode);
      if (b.dataset.mode === 'deco') b.hidden = !decoOn;
    }
    const sel = this.getSel?.();
    const it = sel && stackAt(home.items, sel.x, sel.z)[sel.layer ?? 0];
    const free = !this.cell && !this.moving && !this.pick;
    this.el.dataset.m = this.pick ? 'pick' : this.lays?.on ? 'lays' : this.mode;
    this.el.classList.toggle('tall', this.tall || !!this.pick || !!this.lays?.on);
    this.el.classList.toggle('mini', !!it && free && this.mode === 'furn');
    this.#view(home, loft, it && free ? FURNITURE_BY_ID[it.i] : null);
    if (this.hold) this.title.textContent = this.hold;
  }

  #view(home, loft, selF) {
    if (this.deco && !this.moving && !this.cell) {
      this.title.textContent = t('🎨 換屋裡的地板、牆壁');
      return this.#put(this.#decoView(home, this.deco));
    }
    if (this.lays?.on && !this.moving && !this.cell) {
      this.title.textContent = t('💾 我的配置'); // 12/7 帳篷配置存檔（LayoutSlots.js）
      this._html = null;
      this.body.innerHTML = this.lays.html(home);
      return;
    }
    if (this.moving) {
      const f = FURNITURE_BY_ID[this.moving.i];
      const above = stackAt(home.items, this.moving.x, this.moving.z).length - 1 - this.moving.l;
      this.title.textContent = t('✋ 搬「{name}」：點要放的格子', { name: `${f?.icon ?? ''} ${f?.name ?? ''}` });
      return this.#put(`<div class="build-tip">${above > 0 ? t('上面疊的東西會一起搬過去') : t('可以搬到空格，也可以疊到桌子、櫃子或地墊上')}</div>
        <button type="button" class="build-act" data-cancel-move="1">${t('取消')}</button>`);
    }
    if (!this.cell) {
      const total = Object.values(home.inv ?? {}).reduce((a, b) => a + b, 0);
      this.title.textContent = selF ? selF.name : this.mode === 'tool' ? t('🧰 小工具') : home.tn ? `🏠 ${home.tn}` : t('🛠️ 布置我的家');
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
        return this.#put(`<div class="build-tip">${loft ? t('只擺在現在這一樓（{f} 樓）；已經擺好的不會動', { f: this.floor }) : t('已經擺好的不會動，勾的家具會自動找位置擺好，再自己微調')}</div>
          <div class="pick-bar"><button type="button" class="build-act" data-pickall="1">${t('全選')}</button><button type="button" class="build-act" data-pickclear="1" ${n ? '' : 'disabled'}>${t('清除')}</button><button type="button" class="build-act" data-pickcancel="1">${t('取消')}</button></div>
          ${grid || `<div class="build-tip">${t('背包裡沒有可以擺的家具')}</div>`}
          <button type="button" class="build-act build-auto" data-autogo="1" ${n ? '' : 'disabled'}>${n ? t('✨ 一鍵布置（擺 {n} 件）', { n }) : t('✨ 一鍵布置（先勾選家具）')}</button>`);
      }
      if (this.mode === 'tent') return this.#put(this.#tentView(home));
      if (this.mode === 'tool') return this.#put(this.#toolView(home));
      // 🆕 背包裡的家具：點一下拿起來再點地板；或直接往上拖到地板（作者 11/14、12/11、12/27）
      const bag = this.#bagGrid(this.#avail(home), (f, c) => `data-new="${f.id}" ${c ? `data-c="${c}"` : ''}`);
      return this.#put(
        bag ||
          `<button type="button" class="bd-empty" data-goshop="1">${total ? t('🎉 家具都擺出來了！想要更多，按這裡去小舖') : t('🛒 背包是空的，按這裡去小舖挑幾件')}</button>`,
      );
    }
    const stack = stackAt(home.items, this.cell.x, this.cell.z).filter((it) => FURNITURE_BY_ID[it.i]);
    const top = stack.at(-1) ?? null;
    const avail = this.#avail(home);
    const fits = avail.filter(({ f }) => canAddTo(stack, f.id));
    const list = this.#bagGrid(fits, (f, c) => `data-op="place" data-i="${f.id}" ${c ? `data-c="${c}"` : ''}`, null, true);
    if (!stack.length) {
      this.title.textContent = t('要在這格放什麼？');
      return this.#put(list || `<div class="build-tip">${t('背包裡的家具都擺出來了，到「🏪 營地小舖」買更多吧')}</div>`);
    }
    // 🐠 大魚缸：選一條自己釣過的魚放進去
    if (this.fishPick != null && stack[this.fishPick] && CATALOG_BY_ID[stack[this.fishPick].i]?.fish) {
      const tank = CATALOG_BY_ID[stack[this.fishPick].i];
      if (tank.aq) return this.#aquaPick();
      const caught = (this.getCaught?.() ?? []).filter((i) => fishFits(tank, FISH[i]));
      this.title.textContent = t('🐠 放哪一條魚進去？');
      return this.#put(
        (caught.length
          ? caught
              .map((i) => `<button type="button" class="build-item" data-op="fish" data-l="${this.fishPick}" data-fish="${i}"><span><img class="mini-pic" src="/pics/b/fish${i}.webp" alt="" loading="lazy"></span>${FISH[i].name}<small>${'★'.repeat(FISH[i].rarity)}</small></button>`)
              .join('')
          : `<div class="build-tip">${t('還沒有釣過放得進這個魚缸的魚，去湖邊釣一條吧')}</div>`) +
        `<div class="build-tip">${tank.fish >= 6 ? t('什麼魚都放得下，魚王也可以 🐉') : t('最多放 {n} 星的魚；大魚、魚王要用巨型水族箱', { n: tank.fish })}</div>` +
        `<button type="button" class="build-act" data-op="fish" data-l="${this.fishPick}" data-fish="-1">${t('把魚拿出來')}</button>`,
      );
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
    this.#put(`<button type="button" class="build-act" data-cellback="1">${t('← 回去')}</button>${layers}${more}`);
  }
}
