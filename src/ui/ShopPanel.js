import { ROD_SHOP, rodPerkLines, PAINT_RODS } from '../game/rods.js';
import { LURES } from '../game/lures.js';
import { FISH_OUTFITS } from '../game/outfits.js';
import { newMark, markSeen } from './newBadge.js';
import { PARROTS, PARROT_FIRST, PARROT_NEXT, parrotOpen } from '../game/parrots.js'; // 🦜 3/15
import { t } from '../i18n/i18n.js';
import { FURNITURE, FURNITURE_BY_ID, TENT_PRICE, CATS } from '../game/furniture.js';
import { gridOf, expandPrice, EXPAND_PRICES, GRID_MAX, hasColors, inCat, ownMax, hasLoft } from '../game/furnitureCatalog.js';
import { canTint } from '../game/furniture.js';
/** 🎨 作者 11/19：選了顏色看得出變化的才算能換色（全身木頭色、灰白的家具是固定顏色） */
export const tintable = (f) => hasColors(f) && canTint(f.id);
import { TENT_SHAPES, TENT_SHAPE_BY_ID, PASS_SHAPES, FRAME_COLORS, shapeOnSale } from '../game/tentShapes.js';
import { TENT_STYLES, styleOf, tentTexture } from '../game/tentStyles.js';
import { TentPreview } from './TentPreview.js';
import { lanOn } from '../game/lantern.js'; // 🏮 元宵花燈
import { YARD_ITEMS, normYard, isBigYard, isDoorYard, YARD_SMALL_MAX } from '../game/yardCatalog.js';
import { SIGNS } from '../game/signCatalog.js';
import { TENT_NAME_MAX, TENT_NAME_PRICE, tentNamePrice } from '../game/tentName.js'; // 🏷️ 12/8 帳篷取名
import { PASS_LOOK_PRICE, PASS_HAIR_OLD_PRICE } from '../game/pass.js';
import { addCloseX } from './CloseX.js';
import { isXmasShop as isXmas, seasonShop } from '../game/season.js'; // 🛒 聖誕商品 12/1～1/15
import { isOpen, open1204, openNext, taipeiDay } from '../game/dailySpecial.js';
import { DECO_OPS, FLOOR_OPTS, WALL_OPTS, DECO_COLORS, floorTexture, tinted } from '../game/homeDeco.js';
import { haveOf, specLabel } from '../game/materials.js';
import { decoPreviewCss } from './decoTiles.js';
import { PASS_LOOK_EARLY } from '../game/pass.js';
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** 月票當月商品開賣那天（作者 11/22：12 月的 11/27 就開） */
const openDay = (ym) => { const d = PASS_LOOK_EARLY[ym] ?? `${ym}-01`; return `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`; };

/**
 * 營地小舖：用松果買帳篷、家具。
 *   getCoins()  松果（單人模式 null）
 *   getHome()   { tent, inv, items }
 *   onBuy(id)   → Promise<boolean>
 *   onGoHome()  回到我的帳篷
 *   onEdit(op, data) 換帳篷造型／花色（op：shape / style）→ Promise
 */
/** 🧭 大分類 → 裡面有哪幾頁（12/23 小舖新版：8 個分頁＋16 小類 → 5 大類） */
const MAIN = { new: ['home'], deco: ['furn', 'yard', 'room'], tent: ['look', 'tent', 'expand', 'name'], wear: ['wear'], tool: ['rod', 'bait', 'boat', 'spirit', 'parrot'] };
/** 布置的第二層：[id, 名字, 家具的哪幾類] */
const GROUPS = [
  ['all', '全部'], ['sit', '坐臥', ['sit']], ['table', '桌櫃', ['table']], ['light', '燈光', ['light']], ['deco', '擺飾', ['deco', 'plant', 'toy', 'spirit']],
  ['kb', '廚衛', ['kitchen', 'bath']], ['fish', '魚缸', ['fish']], ['rug', '地墊隔間', ['rug', 'wall']], ['yard', '門口'], ['room', '地板牆壁'],
];
export class ShopPanel {
  constructor({ getCoins, getHome, onBuy, onGoHome, onEdit, onGift, onTentName, root = document.getElementById('ui') }) {
    Object.assign(this, { getCoins, getHome, onBuy, onGoHome, onEdit, onGift, onTentName });
    this.busy = false;
    this.filter = 'all';
    this.sort = 'new';
    this.q = '';
    this.tab = 'home'; // 👀 12/23 小舖新版：一打開是「新品」 // 作者 11/18：分頁順序 家具→門口擺設→帳篷外觀→擴建→月票→小精靈，一打開是家具
    this.cat = 'all'; // 家具分類
    this.pick = null; // 預覽中的造型（還沒買的也能先看）
    this.preview = new TentPreview(360, 190);
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="shop-panel" id="shop-panel">
        <div class="shop-card sp2">
          <div class="shop-head"><div class="shop-title">${t('🏪 營地小舖')}</div><div class="shop-coins" id="shop-coins"></div><button type="button" class="sp-pass" id="sp-pass" hidden>${t('🎫 月票')}</button></div>
          <div class="sp-main">
            <nav class="sp-nav" id="sp-nav"></nav>
            <div class="shop-body" id="shop-body"></div>
            <div class="sp-side"><span>👆</span>${t('點一件商品，這裡會放大給你看')}</div>
          </div>
          <button type="button" id="shop-close" hidden>${t('關閉')}</button>
        </div>
      </div>
      `,
    );
    const $ = (s) => root.querySelector(s);
    this.el = $('#shop-panel');
    this.body = $('#shop-body');
    this.coinsEl = $('#shop-coins');
    this.navEl = $('#sp-nav');
    this.passBtn = $('#sp-pass');
    this.passBtn.addEventListener('click', () => this.go('pass'));
    this.navEl.addEventListener('click', (e) => {
      const b = e.target.closest('[data-main]');
      if (b) this.go(b.dataset.main === 'tent' && !this.getHome()?.tent ? 'tent' : MAIN[b.dataset.main][0]);
    });
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => e.target === this.el && this.close());
    $('#shop-close').addEventListener('click', () => this.close());
    addCloseX($('#shop-close'), '.shop-card'); // 右上角 ✕
    // 🔍 找名字、篩選、排序：只重畫商品那一塊，打字才不會斷
    this.body.addEventListener('input', (e) => {
      if (e.target.id === 'sp-q') (this.q = e.target.value.trim()), this.#drawGrid();
    });
    this.body.addEventListener('change', (e) => {
      const f = e.target.dataset?.spsel;
      if (f) (this[f] = e.target.value), e.target.classList.toggle('on', !['all', 'new'].includes(e.target.value)), this.#drawGrid();
    });
    this.body.addEventListener('error', (e) => { // 圖讀不到就顯示小圖示
      if (e.target.matches?.('.fit-card > img')) (e.target.hidden = true), (e.target.nextElementSibling.hidden = false);
    }, true);
    this.body.addEventListener('click', async (e) => {
      // 🆕 作者 12/12：新品點過就不再有紅框、NEW
      const nw = e.target.closest('[data-newid]');
      if (nw) {
        markSeen(nw.dataset.newid);
        nw.classList.remove('is-new');
        nw.querySelector('.si-new')?.remove();
        nw.removeAttribute('data-newid');
      }
      const tab = e.target.closest('[data-tab]');
      if (tab) return this.go(tab.dataset.tab, tab.dataset.sub);
      if (e.target.closest('[data-gohome]')) return this.close(), this.onGoHome?.();
      const go = e.target.closest('[data-go]');
      if (go) return this.#goItem(go.dataset.go);
      if (e.target.closest('[data-myboat]') && !this.busy) return this.onMyBoat?.();
      const ob = e.target.closest('[data-fwear]');
      if (ob && !ob.disabled && !this.busy) {
        this.busy = true;
        await this.onBuyOutfit?.(ob.dataset.fwear);
        this.busy = false;
        return this.render();
      }
      const lb = e.target.closest('[data-buylure]');
      if (lb && !lb.disabled && !this.busy) {
        this.busy = true;
        await this.onBuyLure?.(lb.dataset.buylure);
        this.busy = false;
        return this.render();
      }
      const pr = e.target.closest('[data-paintrod]');
      if (pr && !this.busy) return this.onPaintRod?.(pr.dataset.paintrod); // 🎨 月票調色釣竿
      const rb = e.target.closest('[data-rod]');
      if (rb && !rb.disabled && !this.busy) {
        this.busy = true;
        await this.onBuyRod?.(rb.dataset.rod);
        this.busy = false;
        return this.render();
      }
      if (e.target.closest('[data-bait]') && !this.busy) {
        this.busy = true;
        await this.onBait?.();
        this.busy = false;
        return this.render();
      }
      const pm = e.target.closest('[data-pm]');
      if (pm && !pm.disabled && !this.busy) {
        // 🎫 月票本月造型、限定家具
        this.busy = true;
        await this.onPassMonth?.(pm.dataset.pm, pm.dataset.kind);
        this.busy = false;
        return this.render();
      }
      const cat = e.target.closest('[data-cat]');
      if (cat) {
        return this.go(cat.dataset.cat === 'yard' ? 'yard' : cat.dataset.cat === 'room' ? 'room' : 'furn', cat.dataset.cat);
      }
      const home = this.getHome() ?? {};
      const sh = e.target.closest('[data-shape]');
      if (sh) {
        this.pick = sh.dataset.shape;
        // 已經有的造型：直接換上
        if ((home.shapes ?? ['bell']).includes(this.pick) && this.pick !== (home.shape ?? 'bell') && !this.busy) {
          this.busy = true;
          await this.onEdit?.('shape', { s: this.pick });
          this.busy = false;
        }
        return this.render();
      }
      if (e.target.closest('[data-gift]')) {
        this.close();
        return this.onGift?.();
      }
      const lsub = e.target.closest('[data-lsub]');
      if (lsub) {
        this._lookSub = lsub.dataset.lsub;
        this._decoPick = null;
        return this.render();
      }
      const dco = e.target.closest('[data-deco]');
      if (dco && !this.busy) {
        const [op, id] = dco.dataset.deco.split(':');
        const o = (op === 'wl' ? WALL_OPTS : FLOOR_OPTS).find((x) => x.id === id);
        if (o?.price && !(this.getHome()?.decoOwn ?? []).includes(id)) {
          this._decoPick = this._decoPick === dco.dataset.deco ? null : dco.dataset.deco; // 先選怎麼付
          return this.render();
        }
        this._decoPick = null;
        this.busy = true;
        await this.onEdit?.(op, { s: id });
        this.busy = false;
        return this.render();
      }
      const dbuy = e.target.closest('[data-decobuy]');
      if (dbuy && !this.busy) {
        const [op, id, pay] = dbuy.dataset.decobuy.split(':');
        this._decoPick = null;
        this.busy = true;
        await this.onEdit?.(op, { s: id, pay });
        this.busy = false;
        return this.render();
      }
      const dcol = e.target.closest('[data-decoc]');
      if (dcol && !this.busy) {
        const [op, id] = dcol.dataset.decoc.split(':');
        this.busy = true;
        await this.onEdit?.(op, { s: id });
        this.busy = false;
        return this.render();
      }
      const sty = e.target.closest('[data-style]');
      if (sty && !this.busy) {
        this.busy = true;
        await this.onEdit?.('style', { s: sty.dataset.style });
        this.busy = false;
        return this.render();
      }
      // 🏷️ 12/8 帳篷取名：data-tname="set" 用輸入框的字、"clear" 拿掉名字
      const tnb = e.target.closest('[data-tname]');
      if (tnb && !this.busy) {
        const v = tnb.dataset.tname === 'clear' ? '' : (this.body.querySelector('#tname-in')?.value ?? '');
        this.busy = true;
        await this.onTentName?.(v);
        this.busy = false;
        return this.render();
      }
      const sgb = e.target.closest('[data-sign]');
      if (sgb && !this.busy) {
        this.busy = true;
        await this.onEdit?.('sign', { s: sgb.dataset.sign });
        this.busy = false;
        return this.render();
      }
      const yd = e.target.closest('[data-yard]');
      if (yd && !this.busy) {
        this.busy = true;
        await this.onEdit?.('yard', { s: yd.dataset.yard, on: yd.dataset.on === '1' });
        this.busy = false;
        return this.render();
      }
      if (e.target.closest('[data-egg]') && !this.busy) {
        this.busy = true;
        await this.onEgg?.();
        this.busy = false;
        return this.render();
      }
      const sa = e.target.closest('[data-sacc]');
      if (sa && !sa.disabled && !this.busy) {
        this.busy = true;
        await this.onSpiritAcc?.(sa.dataset.sacc, sa.dataset.own === '1');
        this.busy = false;
        return this.render();
      }
      if (e.target.closest('[data-spgo]')) {
        this.close();
        return this.onSpirit?.();
      }
      const np = e.target.closest('[data-needpass]');
      if (np) return this.onNeedPass?.(np.dataset.needpass === '1' ? null : np.dataset.needpass, np.dataset.pkind); // 🎫 沒有月票：先看商品的樣子，再去看月票
      if (e.target.closest('[data-passbuy]')) return this.onOpenPass?.(); // 🎫 月票分頁最上面的「購買月票」
      const fr = e.target.closest('[data-frame]');
      if (fr && !this.busy) {
        // 🔭 星空圓頂屋的骨架顏色（免費換）
        this.busy = true;
        await this.onEdit?.('frame', { s: fr.dataset.frame });
        this.busy = false;
        return this.render();
      }
      const hg = e.target.closest('[data-housego]');
      if (hg) {
        // 🎫 月票分頁的小屋卡片 → 到「⛺ 帳篷外觀」看預覽、買
        this.tab = 'look';
        this.pick = hg.dataset.housego;
        return this.render();
      }
      const fb = e.target.closest('[data-free]');
      if (fb && !this.busy) {
        // 🎁 星空月票每月免費挑 1 件月票家具
        this.busy = true;
        await this.onFree?.(fb.dataset.free, 0);
        this.busy = false;
        return this.render();
      }
      const btn = e.target.closest('[data-buy]');
      if (!btn || btn.disabled || this.busy) return;
      // 🛒 先看預覽、按「確定購買」才買（大螢幕：右邊那一格；還開著時點別件＝換看別件）
      let c = 0;
      if (this.onConfirm) {
        for (const x of this.body.querySelectorAll('.fit-card.pick')) x.classList.remove('pick');
        btn.classList.add('pick');
        const ok = await this.onConfirm(btn.dataset.buy, 0);
        btn.classList.remove('pick');
        if (ok === false || ok == null) return;
        c = typeof ok === 'number' ? ok : 0; // 🎨 確認視窗裡選的顏色（作者 11/22）
      }
      this.busy = true;
      this.body.classList.add('busy');
      await this.onBuy?.(btn.dataset.buy, c);
      this.busy = false;
      this.body.classList.remove('busy');
      this.render();
    });
    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') this.close();
    });
  }

  get isOpen() {
    return this.el.classList.contains('show');
  }

  /** @param {string} [tab] 從哪裡打開就跳到相關分頁：帳篷布置→furn（家具）、營火區攤位→照舊 */
  open(tab) {
    if (tab === 'wear' && open1204() && this.onFitting) return this.onFitting();
    if (tab === 'look' && ['floor', 'floor2', 'wall'].includes(this._lookSub)) tab = 'room';
    if (tab === 'fish') tab = 'rod';
    this.q = '';
    this.filter = 'all';
    this.el.classList.add('show');
    document.body.classList.add('shop-open');
    this.pick = null;
    this.go(tab ?? (this.getHome()?.tent ? 'home' : 'tent')); // 還沒有帳篷：先看「我的帳篷」
  }
  /** 換一頁；sub：家具的分類 */
  go(tab, sub) {
    if (tab === 'wear' && this.onFitting) return this.onFitting(); // 👒 造型＝試衣間
    this.onCancel?.(); // 還開著的「要買這個嗎」先收掉
    const old = this.tab;
    this.tab = tab;
    if (tab === 'furn') this.cat = sub ?? 'all';
    if (tab === 'pass') this.onPassTab?.(); // 🎫 拿這個月的限定造型、家具（拿到後 main.js 會 refresh）
    if (tab === 'bait') this.onFishTab?.();
    this.render();
    if (old !== tab || sub) this.body.scrollTop = 0;
  }

  /** ← 12/24 作者「小舖進到搭配，沒辦法回去剛剛的小舖頁面」：從試衣間回來，停在剛剛那一頁（分類、篩選、滑到哪都一樣） */
  resume() {
    this.el.classList.add('show');
    document.body.classList.add('shop-open');
    this.render();
    this.body.scrollTop = this._back ?? 0;
  }

  close() {
    if (this.isOpen) this._back = this.body.scrollTop;
    this.el.classList.remove('show');
    document.body.classList.remove('shop-open');
    this.onCancel?.();
    this.preview.stop();
  }

  /** 把預覽畫面放進目前畫面上的位置 */
  /** 🎨 作者 12/2：屋裡的地板／牆壁一頁：上面一格一格的小樣本（看得到顏色、花樣），下面一條只顯示選到的那個（怎麼付／調顏色） */
  #decoPage(home, coins, op) {
    const own = home.decoOwn ?? [];
    const bk = this.getBasket?.() ?? {};
    const opts = op === 'wl' ? WALL_OPTS : FLOOR_OPTS;
    const cur = home.deco?.[DECO_OPS[op]] ?? '';
    const curC = home.deco?.[`${DECO_OPS[op]}c`] ?? '';
    this._pv ??= new Map();
    const pic = (o) => decoPreviewCss(this._pv, op, o, o.id === cur ? curC : '', home.style); // 跟布置模式共用（decoTiles.js）
    const tiles = opts
      .map((o) => {
        const lock = o.price && !own.includes(o.id);
        return `<button type="button" class="deco-tile${o.id === cur ? ' on' : ''}${this._decoPick === `${op}:${o.id}` ? ' pick' : ''}" data-deco="${op}:${o.id}"><i style="${pic(o)}">${lock ? '<em>🔒</em>' : ''}</i><small>${t(o.zh)}</small></button>`;
      })
      .join('');
    const [pop, pid] = (this._decoPick ?? '').split(':');
    const po = pop === op ? opts.find((x) => x.id === pid) : null;
    const co = opts.find((x) => x.id === cur);
    let bar = '';
    if (po) {
      const canMat = po.need.every((sp) => haveOf(bk, sp) >= sp.n);
      bar = `<div class="deco-bar"><b>${po.icon} ${t(po.zh)}</b><div class="deco-pay">
          <button type="button" class="mini-btn" data-decobuy="${op}:${po.id}:pc" ${coins == null || coins < po.price ? 'disabled' : ''}>🌰 ${po.price}</button>
          <span>${t('或')}</span>
          <button type="button" class="mini-btn" data-decobuy="${op}:${po.id}:mat" ${canMat ? '' : 'disabled'}>🧺 ${t('用東西換')}</button></div>
          <small>${po.need.map((sp) => `${specLabel(sp, t)} ${Math.min(haveOf(bk, sp), sp.n)}/${sp.n}`).join('・')}</small></div>`;
    } else if (co?.tint) {
      bar = `<div class="deco-bar"><b>🎨 ${t('換顏色（免費）')}</b><div class="deco-colors">${DECO_COLORS.map((c) => `<button type="button" class="deco-sw${c.id === curC ? ' on' : ''}" data-decoc="${op}c:${c.id}" title="${t(c.zh)}" style="${c.hex ? `background:${c.hex}` : ''}">${c.hex ? '' : '↺'}</button>`).join('')}</div></div>`;
    }
    return `<div class="deco-grid">${tiles}</div>${bar}<div class="shop-hint">${t('顏色免費換；🔒 花色用 🌰 或 🧺 換一次就永久是你的。只改屋裡，回帳篷就看得到')}</div>`;
  }

  #mountPreview(shape, style, frame) {
    const slot = this.body.querySelector('.shop-pv');
    if (!slot) return this.preview.stop();
    slot.appendChild(this.preview.canvas);
    this.preview.set(shape, style, frame);
    this.preview.start();
  }

  refresh() {
    if (this.isOpen) this.render();
  }

  /** 🦜 鸚鵡：五種的照片，點一隻打開鸚鵡面板（買、教說話、餵水果都在那裡） */
  #renderParrot() {
    this.body.innerHTML = `${this.#chips()}<div class="prt"><div class="dex-note">${t('愛聊天的小夥伴：站在你頭上或肩膀上，你教牠什麼，牠就說什麼')}</div><div class="prt-row">${PARROTS.map((x) => `<button type="button" class="prt-cell" data-prtgo="${x.id}"><img src="/pics/b/prt_${x.id}.webp" alt=""><small>${t(x.zh)}</small></button>`).join('')}</div><div class="dex-note">${t('第一隻 {a} 🌰，之後每多養一種 {b} 🌰', { a: PARROT_FIRST, b: PARROT_NEXT })}</div></div>`;
    for (const b of this.body.querySelectorAll('[data-prtgo]')) b.addEventListener('click', () => (this.close(), this.onParrot?.(b.dataset.prtgo)));
  }

  /** ✨ 小精靈分類：🥚 孵蛋器（第一隻免費；買一個孵一隻新的小光點） */
  #renderSpirit(coins, hasTent) {
    this.preview.stop();
    const sp = this.spirit?.() ?? null;
    const none = !!sp?.none; // 還沒有小精靈：第一顆便宜、馬上孵
    const price = sp?.eggPrice ?? 300;
    const total = !sp || none ? 0 : 1 + (sp.box?.length ?? 0);
    const max = sp?.max ?? 12;
    const block = sp?.egg ? t('🥚 蛋正在孵，大約再 {n} 分鐘', { n: Math.max(1, Math.ceil(sp.egg.left / 60000)) }) : total >= max ? t('已經養滿 {n} 隻了', { n: max }) : coins != null && coins < price ? t('還差 {n} 顆松果', { n: price - coins }) : '';
    const tabs = this.#chips();
    this.body.innerHTML = `${tabs}
      <div class="shop-egg">
        <div class="egg-pic">🥚</div>
        <div class="shop-pv-name">${none ? t('🥚 小精靈蛋（附孵蛋器）') : t('🥚 孵蛋器')}</div>
        <div class="shop-hint">${none ? t('買了馬上孵出一顆小光點，飄在你肩膀旁邊；玩遊戲、餵料理就會慢慢長大。') : t('放一顆小精靈蛋，10 分鐘後孵出一顆新的小光點，再靠玩遊戲把它養大。')}</div>
        <button type="button" class="shop-buy-tent" data-egg ${!sp || block ? 'disabled' : ''}>${none ? t('買小精靈蛋 🌰 {p}', { p: price }) : t('買孵蛋器 🌰 {p}', { p: price })}</button>
        ${block ? `<div class="shop-hint">${block}</div>` : ''}
        <div class="shop-hint">${none ? t('第一顆 {a} 🌰，之後想多養一隻，每顆 {b} 🌰（10 分鐘孵好）。', { a: price, b: 300 }) : t('現在養了 {n}／{m} 隻。', { n: total, m: max })}</div>
        <div class="shop-hint">${t('養好幾隻可以收起來，挑一隻帶在身邊；每一隻都可以取名字。')}</div>
        ${none ? '' : `<button type="button" class="mini-btn" data-spgo>${t('✨ 看我的小精靈')}</button>`}
      </div>
      ${this.#spiritFurn(coins, hasTent)}${this.#spiritAcc(coins, sp)}`;
  }

  /** ✨ 精靈家具（作者 11/16：小精靈分頁也放家具、造型） */
  #spiritFurn(coins, hasTent) {
    const home = this.getHome() ?? {};
    const list = FURNITURE.filter((f) => f.cat === 'spirit' && isOpen(f));
    if (!list.length) return '';
    return `<div class="shop-sub">${t('🏡 精靈家具')}</div>
      <div class="shop-hint">${t('收起來的小精靈會住在家裡（一件家具住一隻）；你在家站著不動，身邊那隻也會跑去玩')}</div>
      <div class="fit-grid">${list.map((f) => this.#card(this.#furnItem(f, home))).join('')}</div>
      ${hasTent ? '' : `<div class="shop-hint">${t('⛺ 先有帳篷，才能買家具、換外觀')}</div>`}`;
  }

  /** 🎀 小精靈造型（配件）：有在賣的、或已經買了的 */
  #spiritAcc(coins, sp) {
    const a = sp?.acc;
    if (!a || sp?.none) return '';
    const rows = a.list.filter((x) => x.sell || a.own.includes(x.id));
    const later = a.list.filter((x) => x.season === 'xmas' && !x.sell && !a.own.includes(x.id));
    return `<div class="shop-sub">${t('🎀 小精靈造型')}</div>
      ${rows.length ? `<div class="shop-grid">${rows.map((x) => {
        const own = a.own.includes(x.id);
        const on = (x.slot === 'wing' ? a.wing : a.wear) === x.id;
        return `<button type="button" class="shop-item${on ? ' on' : ''}" data-sacc="${x.id}" data-own="${own ? 1 : 0}" ${!own && (coins == null || coins < x.price) ? 'disabled' : ''}>
          <span class="si-icon">${x.icon}</span><span class="si-name">${t(x.zh)}</span><span class="si-price">${on ? t('戴著') : own ? t('戴上') : `🌰 ${x.price}`}</span></button>`;
      }).join('')}</div><div class="shop-hint">${t('（買一次每隻都能戴，每隻可以戴不一樣的）')}・${t('再按一次拿下來')}</div><div class="shop-hint">${t('🎀 頭上一次戴一個（蝴蝶結、帽子、圍巾）；🦋 翅膀要長大的小精靈才看得到')}</div>` : ''}
      ${later.length ? `<div class="shop-sub">${t('🎄 聖誕配件（11/27 開賣）')}</div><div class="shop-grid">${later.map((x) => `<button type="button" class="shop-item" disabled><span class="si-icon">${x.icon}</span><span class="si-name">${t(x.zh)}</span><span class="si-price">🌰 ${x.price}・${t('11/27 開賣')}</span></button>`).join('')}</div>` : ''}`;
  }

  /** 🪱 特殊魚餌（作者 11/29）：買了放背包，釣魚時按「🪱」掛上 */
  #lureCards(coins) {
    const bag = this.lureBag ?? {};
    const cards = Object.values(LURES)
      .map((L) => `<div class="lure-card"><div class="lc-icon">${L.icon}</div><b>${t(L.zh)}</b><small>${t('10 分鐘・{hint}', { hint: t(L.hint) })}</small><div class="lc-have">${bag[L.id] ? t('🎒 背包裡有 {n} 包', { n: bag[L.id] }) : '&nbsp;'}</div><button type="button" data-buylure="${L.id}" ${coins == null || coins < L.price ? 'disabled' : ''}>${t('買一包 🌰 {n}', { n: L.price })}</button></div>`)
      .join('');
    return `<div class="shop-sec-title">${t('🪱 特殊魚餌')}</div>
      <div class="shop-hint">${t('釣魚時按右邊的「🪱 魚餌」選一種用；一次只有一種餌有效')}</div>
      <div class="lure-row">${cards}</div>`;
  }

  /** 🎣 釣竿收藏（作者 11/29）：買了永久是你的；有了就變成「換上」 */
  #rodCards(coins) {
    const owned = new Set(this.ownedRods?.() ?? []);
    const cur = this.curRod?.() ?? '';
    const cards = ROD_SHOP.map((r) => {
      const has = owned.has(r.id);
      const on = cur === r.id;
      const poor = !has && (coins == null || coins < r.price);
      const pic = `<img class="rod-pic" src="/pics/r/${r.id}.webp" alt="">`;
      const tag = on ? t('使用中') : has ? t('點一下換上') : `🌰 ${r.price.toLocaleString()}`;
      const perks = rodPerkLines(r).map(([k, v]) => `<small class="rod-perk">${t(k, v)}</small>`).join('');
      return `<button type="button" class="shop-item rod-item${on ? ' on' : ''}${has ? ' owned' : ''}" data-rod="${r.id}" ${on || poor ? 'disabled' : ''}>${pic}<b>${r.icon} ${t(r.zh)}</b>${perks}<em>${tag}</em></button>`;
    }).join('');
    // 🎨 月票調色釣竿（作者 11/29）：月票開通了才出現；所有人都看得到，沒有月票按了會說明＋去看月票
    let paint = '';
    if (this.passOn?.()) {
      paint = PAINT_RODS.map((P) => {
        const has = owned.has(P.id);
        const on = cur === P.id;
        const pic = this.rodPic ? `<img class="rod-pic" src="${this.rodPic(this.paintSkin?.(P.id) ?? P.id)}" alt="">` : `<i class="dex-emoji">${P.icon}</i>`;
        const perks = [...rodPerkLines(P).map(([k, v]) => t(k, v)), t('🎨 自己調漸層顏色'), t('🧵 釣線跟竿子同色'), t('💫 甩竿有光尾巴'), t('🎉 釣到魚亮片爆開')].map((x) => `<small class="rod-perk">${x}</small>`).join('');
        return `<button type="button" class="shop-item rod-item pass-item paint-rod${on ? ' on' : ''}${has ? ' owned' : ''}" data-paintrod="${P.id}">${pic}<b>${P.icon} ${t(P.zh)}</b>${perks}<em>${has ? t('🎨 調顏色') : `🌰 ${P.price.toLocaleString()}`}</em><small class="pass-tag">${t('🔥✨ 月票才可買')}</small></button>`;
      }).join('');
    }
    return `<div class="shop-sec-title">${t('🎣 釣竿收藏')}</div>
      <div class="shop-hint">${t('買了永久是你的，釣魚時大家都看得到；越貴的釣竿加成越多（拿在手上才有效，🎣 釣魚大賽期間沒有加成）；隨時可以在「造型 → 🎣 釣竿」換')}</div>
      <div class="shop-grid rod-grid">${cards}${paint}</div>`;
  }

  /** 🎣 道具：釣竿／魚餌／船（12/23 小舖新版：原本一整頁的釣具拆成三頁） */
  #renderRod(coins) {
    this.body.innerHTML = `${this.#chips()}${this.#rodCards(coins)}`;
  }
  #renderBait(coins) {
    const left = this.baitLeft ?? 0;
    const fmt = (ms) => t('{m} 分 {s} 秒', { m: Math.floor(ms / 60000), s: Math.floor((ms % 60000) / 1000) });
    this.body.innerHTML = `${this.#chips()}
      <div class="shop-egg">
        <div class="egg-pic">🐟</div>
        <div class="shop-pv-name">${t('🐟 特殊魚飼料')}</div>
        <div class="shop-hint">${t('{n} 🌰：買了放進背包，釣魚時按「🪱 魚餌」→「掛上」，10 分鐘內魚上鉤比較快（等待時間減半）', { n: this.baitPrice ?? 15 })}</div>
        ${this.baitBag ? `<div class="shop-hint"><b>${t('🎒 背包裡有 {n} 包', { n: this.baitBag })}</b>${left > 0 ? `・${t('現在還有 {left}', { left: fmt(left) })}` : ''}</div>` : left > 0 ? `<div class="shop-hint">${t('現在還有 {left}', { left: fmt(left) })}</div>` : ''}
        <div class="shop-hint">${t('想釣到稀有魚：讓營火燒旺、坐船釣，或吃「釣魚好運」料理')}</div>
        <button type="button" class="shop-buy-tent" data-bait ${coins == null || coins < (this.baitPrice ?? 15) ? 'disabled' : ''}>${t('🐟 買一包魚飼料 🌰 {n}', { n: this.baitPrice ?? 15 })}</button>
      </div>
      ${this.#lureCards(coins)}`;
  }
  #renderBoat() {
    this.body.innerHTML = `${this.#chips()}
      <div class="shop-egg"><div class="egg-pic">🛥️</div><div class="shop-pv-name">${t('🛥️ 自己的船')}</div>
      <div class="shop-hint">${t('買一艘永久的船（🌰 2,000 起），取名字、選顏色；到湖畔租船看板「開我的船」免費出發')}</div>
      <button type="button" class="shop-buy-tent" data-myboat>${this.myBoatName?.() ? (this.myBoatAll?.() ? t('🛥️ 我的船「{nm}」・改名字、顏色', { nm: this.myBoatName() }) : t('🛥️ 再買一艘不一樣的船（三種都能收集）')) : t('🛥️ 看看自己的船')}</button></div>`;
  }

  /** 🛒 還沒買帳篷也能逛整間小舖（作者 11/15：不要像強迫買帳篷；看完自己決定要買還是存錢），只是家具、外觀要先有帳篷才能買 */
  render() {
    const real = this.getHome();
    const noNeed = ['home', 'tent', 'spirit', 'parrot', 'rod', 'bait', 'boat'].includes(this.tab);
    this._browse = !real?.tent && !noNeed;
    if (!real?.tent && ['expand', 'name'].includes(this.tab)) (this.tab = 'tent'), (this._browse = false);
    if (real?.tent && this.tab === 'tent') this.tab = 'look';
    this.#nav(real);
    this.#render(this._browse || (!real?.tent && this.tab === 'home') ? { tent: true, inv: {}, items: [], shapes: ['bell'], shape: 'bell', style: 'classic', yard: {}, grid: 6 } : real);
    if (this._browse) this.#lockBrowse();
  }

  /** 逛逛模式：上面提示先買帳篷，所有「買」的按鈕先鎖起來 */
  #lockBrowse() {
    const coins = this.getCoins();
    for (const b of this.body.querySelectorAll('[data-buy], [data-free], .shop-buy-tent')) {
      b.removeAttribute('data-buy');
      if (b.classList.contains('fit-card')) b.dataset.tab = 'tent'; // 商品卡片：點了帶去看帳篷
      else (b.disabled = true), (b.textContent = t('⛺ 先買帳篷'));
    }
    const ok = coins != null && coins >= TENT_PRICE;
    this.body.insertAdjacentHTML(
      'afterbegin',
      `<div class="shop-browse">${t('⛺ 先有帳篷，才能買家具、換外觀')}<button type="button" data-tab="tent">${ok ? t('看帳篷 🌰 {n}', { n: TENT_PRICE }) : t('還差 {n} 顆', { n: TENT_PRICE - (coins ?? 0) })}</button></div>`,
    );
  }

  /** 🧭 大分類（手機在下面、大螢幕在左邊） */
  #nav(home) {
    const main = Object.keys(MAIN).find((k) => MAIN[k].includes(this.tab));
    const NAV = [['new', '🆕', '新品'], ['deco', '🏠', '布置'], ['tent', '⛺', '帳篷'], ['wear', '👒', '穿搭'], ['tool', '🎣', '道具']];
    this.navEl.innerHTML = NAV.map(([id, ic, zh]) => `<button type="button" data-main="${id}" class="${id === main ? 'on' : ''}"><i>${ic}</i>${t(zh)}</button>`).join('');
    this.passBtn.hidden = !this.passOn?.();
    this.passBtn.classList.toggle('on', this.tab === 'pass');
    void home;
  }
  /** 第二層分類：全部看得到，不用左右滑 */
  #chips() {
    const btn = (attr, on, zh) => `<button type="button" ${attr} class="${on ? 'on' : ''}">${t(zh)}</button>`;
    const main = Object.keys(MAIN).find((k) => MAIN[k].includes(this.tab));
    if (main === 'deco') return `<div class="sp-chips c5">${GROUPS.map(([id, zh]) => btn(`data-cat="${id}"`, id === (this.tab === 'furn' ? this.cat : this.tab), zh)).join('')}</div>`;
    const L = { tent: this.getHome()?.tent ? [['look', '外觀'], ['expand', '擴建'], ['name', '名字門牌']] : [['tent', '我的帳篷'], ['look', '外觀']], tool: [['rod', '釣竿'], ['bait', '魚餌'], ['boat', '船'], ['spirit', '✨ 小精靈'], ...(parrotOpen() ? [['parrot', '🦜 鸚鵡']] : [])] }[main];
    return L ? `<div class="sp-chips c${L.length}">${L.map(([id, zh]) => btn(`data-tab="${id}"`, id === this.tab, zh)).join('')}</div>` : '';
  }

  // ---------- 商品卡片（家具、門口擺設、帳篷、造型都用同一種） ----------
  #card(x) {
    return `<div role="button" tabindex="0" class="fit-card${x.on ? ' on' : ''}${x.cls ?? ''}${x.poor ? ' poor' : ''}" ${x.attr}>${x.tag ?? ''}<img src="/pics/${x.pic}.webp" alt="" loading="lazy" width="88" height="88"><i class="fit-ic" hidden>${x.icon}</i>${x.pass ? '<small class="fit-cn">🎫</small>' : x.n ? `<small class="fit-cn own">×${x.n}</small>` : ''}<b>${x.name}</b><em>${x.line}</em>${x.note ? `<small class="fit-note">${x.note}</small>` : ''}${x.more ?? ''}</div>`;
  }
  #furnItem(f, home) {
    const coins = this.getCoins();
    const n = home.inv?.[f.id] ?? 0;
    const lock = f.pass && (this.passRank?.() ?? 0) < f.pass;
    const free = f.pass && this.passFree?.()?.ok;
    const nm = newMark(f);
    // 🐟 魚缸：卡片上直接標能放幾星的魚
    const note = f.aq ? t('🦐 放蝦、蜆') : f.fish ? (f.fish >= 6 ? t('👑 魚王也行') : t('⭐{n} 以下', { n: f.fish })) : f.kind === 'small' ? t('可放桌上') : f.kind === 'mat' ? t('可墊底') : '';
    return {
      id: f.id, pic: `f/${f.id}`, icon: f.icon, name: f.name, price: f.price, from: f.from ?? '', pass: f.pass, n, note,
      line: `🌰 ${f.price.toLocaleString()}`, poor: !lock && !free && (coins == null || coins < f.price), cls: nm.cls, tag: nm.tag,
      attr: `${lock ? `data-needpass="${f.id}" data-pkind="furn"` : n >= ownMax(home, f) ? 'aria-disabled="true"' : `data-buy="${f.id}"`}${nm.attr}`,
      more: free ? `<span class="shop-free-btn" data-free="${f.id}" role="button">${t('🎁 免費拿')}</span>` : '', f,
    };
  }
  /** 現在小舖有在賣的家具 */
  #furnOnSale() {
    return FURNITURE.filter((f) => f.id !== 'tent' && (!f.pass || this.passOn?.()) && (!f.season || (f.season === 'xmas' ? isXmas() : seasonShop(f.season))) && isOpen(f));
  }
  #yardItem(y, yd, coins) {
    const has = (yd.own ?? []).includes(y.id);
    const placed = yd.on === y.id || yd.sm.includes(y.id) || yd.dc.includes(y.id);
    const lock = !has && y.pass && (this.passRank?.() ?? 0) < y.pass;
    const nm = has ? { cls: '', tag: '', attr: '' } : newMark(y);
    const full = has && !placed && !isBigYard(y.id) && !isDoorYard(y.id) && yd.sm.length >= YARD_SMALL_MAX;
    const act = lock ? 'data-needpass="1"' : has ? (placed ? `data-yard="${y.id}" data-on="0"` : full ? 'aria-disabled="true"' : `data-yard="${y.id}" data-on="1"`) : y.craft ? 'aria-disabled="true"' : `data-buy="yard_${y.id}"`;
    const line = placed ? t('✅ 擺著中') : has ? (full ? t('小型已滿 3 個') : t('擺出來')) : y.craft === 'lan' ? t('🔨 在「手作」做') : y.craft ? t('🛠️ 緣日看板手作') : `🌰 ${y.price.toLocaleString()}`;
    return { id: y.id, pic: `y/${y.id}`, icon: y.icon, name: t(y.zh), price: y.price, from: y.from ?? '', pass: y.pass, on: placed, line, poor: !has && !y.craft && !lock && (coins == null || coins < y.price), cls: `${nm.cls}${has ? ' own' : ''}`, tag: nm.tag, attr: `${act}${nm.attr}` };
  }

  /** 🔍 家具那一頁的商品：照分類、篩選、名字、排序 */
  #drawGrid() {
    const box = this.body.querySelector('#sp-grid');
    if (!box) return;
    const home = this._home;
    const coins = this.getCoins() ?? 0;
    const g = GROUPS.find(([id]) => id === this.cat);
    const f = this.filter;
    const q = this.q.toLowerCase();
    let list = this.#furnOnSale().map((x) => this.#furnItem(x, home));
    if (g?.[2]) list = list.filter((x) => g[2].some((c) => inCat(x.f, c)));
    if (['jp', 'eu', 'cn', 'xmas', 'cny'].includes(f)) list = list.filter((x) => inCat(x.f, f));
    else if (f === 'can') list = list.filter((x) => x.price <= coins);
    else if (f === 'not') list = list.filter((x) => !x.n);
    else if (f === 'pass') list = list.filter((x) => x.pass);
    if (q) list = list.filter((x) => x.name.toLowerCase().includes(q));
    if (this.sort === 'new') list = list.map((x, i) => [x, i]).sort((a, b) => (a[0].from === b[0].from ? a[1] - b[1] : a[0].from < b[0].from ? 1 : -1)).map(([x]) => x);
    else list.sort((a, b) => (this.sort === 'low' ? a.price - b.price : b.price - a.price));
    box.innerHTML = list.length ? list.map((x) => this.#card(x)).join('') : `<div class="dex-note sp-none">${t('這裡沒有符合的，換一個條件看看')}</div>`;
  }

  /** 🆕 新品頁 */
  #renderHome(home, coins) {
    const day = taipeiDay().key;
    const lk = this.fishWear?.() ?? {};
    const all = [
      ...this.#furnOnSale().map((f) => ({ ...this.#furnItem(f, home), have: !!home.inv?.[f.id], go: `f:${f.id}` })),
      ...YARD_ITEMS.filter((y) => !y.craft && isOpen(y) && seasonShop(y.season)).map((y) => ({ ...this.#yardItem(y, normYard({ ...(home.yard ?? {}), sm: [...(home.yard?.sm ?? [])], dc: [...(home.yard?.dc ?? [])] }), coins), have: (home.yard?.own ?? []).includes(y.id), go: `y:${y.id}` })),
      ...TENT_SHAPES.filter((x) => shapeOnSale(x) && x.price > 0 && !x.fish && (!x.pass || this.passOn?.())).map((x) => ({ ...this.#shapeItem(x, home), have: (home.shapes ?? []).includes(x.id), go: `t:${x.id}`, big: 1 })),
      ...FISH_OUTFITS.filter((o) => isOpen(o) && !o.gone && !o.hold).map((o) => ({ id: o.id, pic: `o/${o.id}`, icon: o.icon, name: t(o.zh), price: o.price, from: o.from ?? '', line: `🌰 ${o.price.toLocaleString()}`, cls: newMark(o).cls, tag: newMark(o).tag, have: (lk.owned ?? []).includes(o.id), go: `o:${o.id}` })),
    ].filter((x) => !x.from || x.from <= day);
    const fresh = all.filter((x) => x.from && !x.have).sort((a, b) => (a.from < b.from ? 1 : a.from > b.from ? -1 : b.price - a.price));
    const hero = fresh.filter((x) => x.from === fresh[0]?.from).sort((a, b) => (b.big ?? 0) - (a.big ?? 0) || b.price - a.price)[0];
    const show = fresh.filter((x) => x !== hero).slice(0, 12);
    const ids = new Set([hero, ...show].map((x) => x?.id));
    const can = all.filter((x) => !x.have && !x.pass && x.price <= (coins ?? 0) && !ids.has(x.id)).sort((a, b) => b.price - a.price).slice(0, 8);
    const go = (x) => this.#card({ ...x, attr: `data-go="${x.go}"${/data-newid="[^"]*"/.exec(x.attr ?? '')?.[0] ? ` ${/data-newid="[^"]*"/.exec(x.attr)[0]}` : ''}`, more: '', note: '' });
    const md = (d) => `${Number(d.slice(5, 7))}/${Number(d.slice(8))}`;
    this.body.innerHTML = `${hero ? `<div class="sp-hero" data-go="${hero.go}" role="button" tabindex="0"><img src="/pics/${hero.pic}.webp" alt=""><div><small>${t('{d} 新上架', { d: md(hero.from) })}</small><h3>${hero.name}</h3><em>${hero.pass ? '🎫 ' : ''}${hero.line}</em><span>${t('去看看')}</span></div></div>` : ''}
      ${show.length ? `<div class="sp-sec">${t('最近上架')}</div><div class="fit-grid">${show.map(go).join('')}</div>` : ''}
      ${can.length ? `<div class="sp-sec">${t('你買得起的')}</div><div class="fit-grid">${can.map(go).join('')}</div>` : ''}
      ${!hero && !can.length ? `<div class="dex-note sp-none">${t('新品都買齊了，太厲害了！')}</div>` : ''}`;
  }
  /** 從新品頁點一件：到它的那一頁，直接看它 */
  #goItem(k) {
    const [kind, id] = k.split(':');
    if (kind === 'o') return markSeen(id), this.onFitting?.(id);
    if (kind === 't') return (this.pick = id), this.go('look');
    const f = kind === 'f' ? FURNITURE_BY_ID[id] : null;
    this.q = '';
    this.filter = 'all';
    this.go(kind === 'f' ? 'furn' : 'yard', f ? GROUPS.find((g) => g[2]?.some((c) => inCat(f, c)))?.[0] ?? 'all' : undefined);
    const el = this.body.querySelector(kind === 'f' ? `[data-buy="${id}"], [data-needpass="${id}"]` : `[data-buy="yard_${id}"]`);
    el?.scrollIntoView({ block: 'center' });
    el?.click();
  }
  #shapeItem(x, home) {
    const has = (home.shapes ?? ['bell']).includes(x.id);
    const cur = (home.shape ?? 'bell') === x.id;
    const nm = has ? { cls: '', tag: '', attr: '' } : newMark(x);
    return { id: x.id, pic: `t/${x.id}`, icon: x.icon, name: `${x.name}`, price: x.price, from: x.from ?? '', pass: has ? 0 : x.pass, on: this.pick ? this.pick === x.id : cur, cls: `${nm.cls}${has ? ' own' : ''}`, tag: nm.tag, note: x.loft ? t('🏠 有 2F') : '', line: cur ? t('✅ 使用中') : has ? t('✔ 有') : x.fish ? '⛵🎣' : `🌰 ${x.price.toLocaleString()}`, attr: `data-shape="${x.id}"${nm.attr}` };
  }

  #render(home0) {
    const coins = this.getCoins();
    const home = home0 ?? { tent: false, inv: {}, items: [] };
    // 🏪 作者 12/3「小舖整體再看一下」：松果改成標題旁邊的小膠囊（時下手遊的錢包樣式），不再占一整行
    this.coinsEl.classList.toggle('solo', coins == null);
    this.coinsEl.innerHTML = coins == null ? t('目前是單人模式，連上伺服器後才能買東西') : `🌰 <b>${coins.toLocaleString()}</b>`;
    this._home = home;
    this.body.closest('.sp2').classList.toggle('noside', !['furn', 'yard', 'pass', 'spirit', 'name'].includes(this.tab)); // 這幾頁不用右邊那一格
    if (this.tab !== 'tent' && this.tab !== 'look') this.preview.stop();
    if (this.tab === 'home') return this.#renderHome(home, coins);
    if (this.tab === 'spirit') return this.#renderSpirit(coins, home.tent); // ✨ 還沒買帳篷也能買孵蛋器
    if (this.tab === 'parrot') return this.#renderParrot(); // 🦜 3/15
    if (this.tab === 'rod') return this.#renderRod(coins);
    if (this.tab === 'bait') return this.#renderBait(coins);
    if (this.tab === 'boat') return this.#renderBoat();
    if (!home.tent) {
      this.tab = 'tent';
      this.body.innerHTML = `
        ${this.#chips()}
        <div class="shop-tent">
          <div class="shop-pv"></div>
          <div class="shop-tent-name">${t('我的小帳篷')}</div>
          <p>${t('買下之後，你就有一個自己的家：可以買家具慢慢布置，關掉網頁再回來也都還在。')}</p>
          <button type="button" class="shop-buy-tent" data-buy="tent" ${coins == null || coins < TENT_PRICE ? 'disabled' : ''}>${t('買下帳篷 🌰 {n}', { n: TENT_PRICE })}</button>
          ${coins != null && coins < TENT_PRICE ? `<div class="shop-hint">${t('還差 {n} 顆松果：做小任務、釣魚、每天來營火旁都能撿到 🌰', { n: TENT_PRICE - coins })}</div>` : ''}
          <div class="shop-hint">${t('買下後還能用松果解鎖馬戲團大帳、蘑菇小屋等造型 🎪🍄')}</div>
          <div class="shop-hint">${t('想先逛逛？點「🆕 新品」「🏠 布置」看看，松果可以先存著 🌰')}</div>
        </div>`;
      return this.#mountPreview('bell', 'classic');
    }
    const tabs = this.#chips();
    if (this.tab === 'pass' && !this.passOn?.()) this.tab = 'furn';
    const goHome = this.getHome()?.tent ? `<button type="button" class="sp-gohome" data-gohome>${t('⛺ 回到我的帳篷')}</button>` : '';
    if (this.tab === 'yard') {
      this.preview.stop();
      const yd = normYard({ ...(home.yard ?? {}), sm: [...(home.yard?.sm ?? [])], dc: [...(home.yard?.dc ?? [])] });
      const own = yd.own ?? [];
      const cards = (list) => `<div class="fit-grid">${list.map((y) => this.#card(this.#yardItem(y, yd, coins))).join('')}</div>`;
      const door = YARD_ITEMS.filter((y) => isDoorYard(y.id) && ((y.craft === 'lan' ? isOpen(y) && lanOn(taipeiDay().key) : y.season === 'cny' ? seasonShop('cny') : isXmas()) || own.includes(y.id)));
      this.body.innerHTML = `${tabs}
        <div class="shop-sub">${t('擺在帳篷營地裡、你家門口，大家經過都看得到。大型擺設 1 個、小型擺設最多 3 個，買過的可以隨時換')}</div>
        ${door.length ? `<div class="sp-sec">${t('🎉 門口節慶裝飾（不佔格子，可以一起擺）')}</div>${cards(door)}` : ''}
        <div class="sp-sec">${t('🚙 大型擺設（擺 1 個）')}</div>${cards(YARD_ITEMS.filter((y) => isBigYard(y.id) && (isOpen(y) || own.includes(y.id))))}
        <div class="sp-sec">${t('🪑 小型擺設（最多 3 個，現在 {n} 個）', { n: yd.sm.length })}</div>${cards(YARD_ITEMS.filter((y) => !isBigYard(y.id) && !isDoorYard(y.id) && ((isOpen(y) && seasonShop(y.season)) || own.includes(y.id))))}`;
      return;
    }
    if (this.tab === 'name') {
      // 🪧 門牌：買過的可以隨時換；星空門牌（月票限定）月票還沒開放前先不顯示，有星空月票的人才看得到
      const ownSigns = home.signs ?? ['wood'];
      const curSign = home.sign ?? 'wood';
      const signRow = (sg) => {
        const using = curSign === sg.id;
        const has = sg.pass ? !!this.passStar?.() : ownSigns.includes(sg.id);
        const act = using
          ? `<button type="button" disabled>${t('✅ 使用中')}</button>`
          : has
            ? `<button type="button" data-sign="${sg.id}">${t('換上')}</button>`
            : sg.pass
              ? `<button type="button" disabled>${t('星空月票限定')}</button>`
              : `<button type="button" data-buy="sign_${sg.id}" ${coins == null || coins < sg.price ? 'disabled' : ''}>🌰 ${sg.price}</button>`;
        return `<div class="yard-row${using ? ' on' : ''}"><span class="yr-icon">${sg.icon}</span><div class="yr-txt"><b>${t(sg.zh)}</b><small>${t(sg.note)}</small></div>${act}</div>`;
      };
      this.body.innerHTML = `${tabs}
        <div class="yard-sec">${t('🏷️ 幫帳篷取名（名牌上看得到，下面一樣寫主人是你）')}</div>
        <div class="tname-row"><input id="tname-in" type="text" maxlength="${TENT_NAME_MAX}" placeholder="${t('例如：小熊的森林小屋')}" value="${esc(home.tn ?? '')}"><button type="button" data-tname="set">${tentNamePrice(home) ? `${t('改名')} 🌰 ${tentNamePrice(home)}` : t('取名（第一次免費）')}</button>${home.tn ? `<button type="button" class="ghost" data-tname="clear">${t('拿掉名字')}</button>` : ''}</div>
        <div class="shop-sub">${t('最多 {n} 個字；第一次免費，之後每次改名 {p} 顆松果', { n: TENT_NAME_MAX, p: TENT_NAME_PRICE })}</div>
        <div class="yard-sec">${t('🪧 門牌（寫著你的營位和名字）')}</div>
        <div class="yard-list">${SIGNS.filter((sg) => !sg.pass || this.passStar?.()).map(signRow).join('')}</div>`;
      return;
    }
    if (this.tab === 'room') {
      // 🪵 屋裡地板、🧱 牆壁（原本在「帳篷外觀」裡面，12/23 移到「布置」）
      const up = hasLoft(home); // 🏡 有二樓：1F、2F 地板分開選
      const sub = ['floor', 'wall', ...(up ? ['floor2'] : [])].includes(this._lookSub) ? this._lookSub : 'floor';
      this.body.innerHTML = `${tabs}<div class="look-sub">${[...(up ? [['floor', t('🪵 1F 地板')], ['floor2', t('🪵 2F 地板')]] : [['floor', t('🪵 屋裡地板')]]), ['wall', t('🧱 屋裡牆壁')]].map(([id, l]) => `<button type="button" data-lsub="${id}" class="${sub === id ? 'on' : ''}">${l}</button>`).join('')}</div>${this.#decoPage(home, coins, { floor: 'fl', floor2: 'fl2', wall: 'wl' }[sub])}${goHome}`;
      return;
    }
    if (this.tab === 'look') {
      const owned = home.shapes ?? ['bell'];
      const cur = home.shape ?? 'bell';
      const pick = TENT_SHAPE_BY_ID[this.pick] ? this.pick : cur;
      const sh = TENT_SHAPE_BY_ID[pick];
      const has = owned.includes(pick);
      // 還沒買的造型，預覽用它的招牌花色
      const style = has ? home.style ?? 'classic' : sh.style ?? home.style ?? 'classic';
      const rank = this.passRank?.() ?? 0;
      const passLocked = sh.pass && rank < sh.pass; // 🎫 月票小屋：月票等級不夠
      const action = has
        ? `<div class="shop-using">${pick === cur ? t('✅ 使用中') : ''}</div>`
        : sh.fish
          ? `<div class="shop-hint">${t('🐳 小舖買不到：在湖畔碼頭租船，坐在船上釣到「藍鯨寶寶」就送你')}</div>`
          : passLocked
          ? `<button type="button" class="shop-buy-tent pass-lock" data-needpass="1">${sh.pass >= 2 ? t('🔒 星空月票才可買') : t('🔒 有月票才可買（🔥 小營火、✨ 星空都可以）')}</button>`
          : `<button type="button" class="shop-buy-tent" data-buy="shape_${pick}" ${coins == null || coins < sh.price ? 'disabled' : ''}>${t('解鎖「{name}」🌰 {n}', { name: sh.name, n: sh.price })}</button>
           ${coins != null && coins < sh.price ? `<div class="shop-hint">${t('還差 {n} 顆松果', { n: sh.price - coins })}</div>` : ''}`;
      const shapes = [...TENT_SHAPES.filter((x) => shapeOnSale(x) || owned.includes(x.id)), ...(this.passOn?.() || PASS_SHAPES.some((x) => owned.includes(x.id)) ? PASS_SHAPES : [])]
        .map((x, i) => [x, i]).sort((a, b) => ((a[0].from ?? '') === (b[0].from ?? '') ? a[1] - b[1] : (a[0].from ?? '') < (b[0].from ?? '') ? 1 : -1)).map(([x]) => x);
      this.body.innerHTML = `${tabs}
        <div class="sp-tent"><div class="shop-pv"></div>
        <div class="sp-tent-t"><div class="shop-pv-name">${sh.icon} ${sh.name}</div><div class="shop-2f${sh.loft ? ' yes' : ''}">${sh.loft ? t('🏠 有 2F：樓梯走上去還有一層可以擺家具') : t('只有 1 樓（沒有 2F）')}</div>${action}</div></div>
        ${sh.pass && !has ? `<div class="shop-hint">${sh.id === 'stardome' ? t('🔭 屋頂是玻璃，屋裡永遠是星空；骨架顏色可以換，也能擴建') : sh.id === 'houseboat' ? t('⛵ 地中海配色的兩層船屋，有樓梯和閣樓') : sh.id === 'teapot' ? t('🫖 屋裡可以泡茶，打開方糖罐，方糖會自己跳進杯子') : sh.id === 'train' ? t('🚃 拉一下汽笛，火車就會開動，窗外的風景一直往後跑') : sh.id === 'lighthouse' ? t('🗼 沿著旋轉樓梯爬到塔頂，用望遠鏡看滿天星星，找出藏起來的 6 個營地星座') : sh.id === 'moonhouse' ? t('🌙 抬頭就是星空；轉一下星象儀，換一個季節的星座') : sh.id === 'bubble' ? t('🫧 住在湖底！玻璃外面游的是你自己釣過的魚') : sh.id === 'hivehouse' ? t('🐝 屋頂淋滿蜂蜜！屋裡的大蜂蜜桶可以接蜂蜜水，請一起來玩的朋友喝') : t('🌳 大樹上的小木屋，有二樓、繩梯、陽台，屋裡有樹幹穿過')}</div><div class="shop-hint">${t('🎫 有月票就能買，一直都有賣；買了永久是你的，月票到期也能繼續住')}</div>` : ''}
        ${pick === 'cloud' && !has ? `<div class="shop-hint">${t('☁️ 躺上雲朵床會輕輕飄起來；小雨雲下完雨，花就會開')}</div>` : ''}
        ${pick === 'tuliphouse' && !has ? `<div class="shop-hint">${t('🌷 點一下大鬱金香，屋頂的花瓣會打開：白天看天空，晚上看星星')}</div>` : ''}
        ${pick === 'balloon' && !has ? `<div class="shop-hint">${t('🎈 拉繩子就會起飛；二樓有兩人座，可以一起看星星')}</div>` : ''}
        ${pick === 'stardome' && has ? `<div class="shop-sub">${t('🔭 骨架顏色（免費換）')}</div>
        <div class="shop-styles">${FRAME_COLORS.map((f) => `<button type="button" class="build-style${f.id === (home.frame ?? 'gold') ? ' on' : ''}" data-frame="${f.id}"><span>${f.icon}</span>${t(f.zh)}</button>`).join('')}</div>` : ''}
        ${has ? `<div class="shop-sub">${t('🎨 花色（免費換）')}</div>
        <div class="shop-styles">${TENT_STYLES.map((x) =>
          x.gift && !(home.gifts ?? []).includes(x.id)
            ? `<button type="button" class="build-style shop-style-locked" data-gift="${x.id}" title="${x.pass ? t('營火月票限定') : t('分享送禮才拿得到')}"><span>🔒</span>${x.name}</button>`
            : `<button type="button" class="build-style${x.id === style ? ' on' : ''}" data-style="${x.id}"><span>${x.icon}</span>${x.name}</button>`,
        ).join('')}</div>` : ''}
        <div class="fit-grid sp-shapes">${shapes.map((x) => this.#card(this.#shapeItem(x, home))).join('')}</div>${goHome}`;
      return this.#mountPreview(pick, style, home.frame ?? 'gold');
    }
    if (this.tab === 'expand') {
      const g = gridOf(home);
      const price = expandPrice(home);
      const next = g + 1;
      // 小小的格子圖：現在的地板＋擴建後多出來的一圈
      const n = price ? next : g;
      const off = g % 2 === 0 ? 1 : 0; // 跟伺服器一樣：舊地板在新地板裡的位置
      let cells = '';
      for (let z = 0; z < n; z++)
        for (let x = 0; x < n; x++) {
          const old = !price || (x - off >= 0 && z - off >= 0 && x - off < g && z - off < g);
          cells += `<i class="${old ? '' : 'new'}"></i>`;
        }
      const later = Object.entries(EXPAND_PRICES)
        .filter(([k]) => Number(k) > next)
        .map(([k, v]) => `${k}×${k} 🌰 ${v}`)
        .join('・');
      this.body.innerHTML = `${tabs}
        <div class="shop-expand">
          <div class="se-grid" style="grid-template-columns: repeat(${n}, 1fr)">${cells}</div>
          <div class="shop-pv-name">${t('現在的地板：{n}×{n}（{c} 格）', { n: g, c: g * g })}</div>
          <div class="shop-2f${hasLoft(home) ? ' yes' : ''}">${hasLoft(home) ? t('一樓、二樓都會跟著變大一圈（不會多出 3F）') : t('只會變大一圈，不會變成 2F（要有二樓請換「雙層小木屋」等有 2F 的造型）')}</div>
          ${
            price
              ? `<button type="button" class="shop-buy-tent" data-buy="expand" ${coins == null || coins < price ? 'disabled' : ''}>${t('擴建成 {n}×{n}（多 {m} 格）🌰 {p}', { n: next, m: next * next - g * g, p: price })}</button>
                 ${coins != null && coins < price ? `<div class="shop-hint">${t('還差 {n} 顆松果', { n: price - coins })}</div>` : ''}
                 ${later ? `<div class="shop-hint">${t('之後還能再擴建：{list}', { list: later })}</div>` : ''}`
              : `<div class="shop-using">${t('已經是最大的帳篷了 🎉')}（${GRID_MAX}×${GRID_MAX}）</div>`
          }
          <div class="shop-hint">${t('擴建後整頂帳篷會變大一圈，原本的家具會挪到新地板的中間。')}</div>
        </div>`;
      return;
    }
    const isPass = this.tab === 'pass';
    if (!isPass) {
      const opt = (cur, list) => list.map(([v, zh]) => `<option value="${v}"${cur === v ? ' selected' : ''}>${zh}</option>`).join('');
      const st = [['jp', '🏮 日系'], ['eu', '🏰 歐風'], ['cn', '🐉 古風'], ...(isXmas() ? [['xmas', '🎄 聖誕']] : []), ...(seasonShop('cny') ? [['cny', '🧧 新年']] : [])].map(([v, zh]) => [v, t(zh)]);
      this.body.innerHTML = `${tabs}
        <div class="sp-tools"><input id="sp-q" type="search" enterkeyhint="search" placeholder="${t('🔍 找名字')}" value="${esc(this.q)}">
          <select data-spsel="filter" aria-label="${t('篩選')}" class="${this.filter === 'all' ? '' : 'on'}">${opt(this.filter, [['all', t('都看')], ['can', t('買得起')], ['not', t('還沒買過')], ...(this.passOn?.() ? [['pass', t('🎫 月票')]] : []), ...st])}</select>
          <select data-spsel="sort" aria-label="${t('排序')}" class="${this.sort === 'new' ? '' : 'on'}">${opt(this.sort, [['new', t('新到舊')], ['low', t('便宜到貴')], ['high', t('貴到便宜')]])}</select></div>
        ${this.cat === 'fish' ? `<div class="shop-hint">${t('🐟 每個魚缸放 1 條你釣過的魚；星星越多，放得下越稀有的魚')}</div>` : ''}
        <div class="fit-grid" id="sp-grid"></div>
        <div class="shop-hint">${t('買了會放進背包，回帳篷按「🛠️ 布置」擺出來')}</div>
        <div class="shop-hint">${t('💡 地墊上可以放家具；桌子、櫃子、床上可以再放「可放桌上」的小東西')}</div>${goHome}`;
      return this.#drawGrid();
    }
    const list = this.#furnOnSale().filter((f) => f.pass);
    const rank = this.passRank?.() ?? 0;
    // 🎁 星空月票：每月免費挑 1 件月票家具（free＝現在可以拿；freeNext＝下次可以拿的時間）
    const fr = isPass ? this.passFree?.() : null;
    const freeNow = !!fr?.ok;
    // 🎫 這個月的限定造型、家具（作者 11/20：12/1 起贊助禮盒併進月票）
    const pmi = isPass ? this.passMonth : null;
    const pmOn = !!pmi?.ok && (pmi.looks.length || pmi.furn.length);
    const pmCard = (kind, x) => {
      const o = kind === 'look' ? this.outfitOf?.(x.id) : FURNITURE_BY_ID[x.id];
      if (!o) return '';
      const name = kind === 'look' ? t(o.zh) : o.name;
      const done = kind === 'look' && x.own;
      const locked = !pmi.rank;
      const dis = done || pmi.preview || (!locked && (coins == null || coins < x.price)) || (!locked && kind === 'furn' && !pmi.tent); // 沒月票的：可以點開看樣子
      const st = pmi.preview ? 'aria-disabled="true"' : done ? 'aria-disabled="true"' : locked ? `data-needpass="${x.id}" data-pkind="${kind}" data-price="${x.price}"` : dis ? 'aria-disabled="true"' : `data-pm="${x.id}" data-kind="${kind}"`;
      return this.#card({ pic: `${kind === 'look' ? 'o' : 'f'}/${x.id}`, icon: o.icon, name, attr: kind === 'look' && !pmi.preview ? `data-go="o:${x.id}"` : st, cls: done ? ' own' : '', poor: !done && !locked && (coins == null || coins < x.price), n: kind === 'furn' ? x.have : 0, tag: x.mTag ? `<small class="fit-mon">${t('{m} 月', { m: Number(x.m.slice(5)) })}</small>` : '', line: done ? t('✔ 有') : `🌰 ${x.price.toLocaleString()}` });
    };
    const lookYm = pmi?.lookYm ?? pmi?.ym ?? '';
    // 💇 作者 12/24「可」：分 4 區 → 本月假髮、本月限定造型、一直都有賣的（愛心魔法少女）、之前月份的假髮（卡片角落標幾月）
    const lookOf = (x) => this.outfitOf?.(x.id);
    const mNow = Number(lookYm.slice(5));
    const thisM = (x) => !x.m || x.m === lookYm;
    const inShop = pmi?.looks ?? [];
    const stays = inShop.filter((x) => lookOf(x)?.stay);
    const wigs = inShop.filter((x) => lookOf(x)?.slot === 'hair' && thisM(x));
    const limited = inShop.filter((x) => lookOf(x)?.slot !== 'hair' && !lookOf(x)?.stay && thisM(x));
    const oldWigs = inShop.filter((x) => lookOf(x)?.slot === 'hair' && !thisM(x)).map((x) => ({ ...x, mTag: true }));
    const furnX = (pmi?.furn ?? []).filter((x) => x.until); // ⏳ 過了這個月還繼續賣的，自己一區
    const furnM = (pmi?.furn ?? []).filter((x) => !x.until);
    const lastDay = lookYm ? `${mNow}/${new Date(Number(lookYm.slice(0, 4)), mNow, 0).getDate()}` : '';
    const lookSec = (title, hint, list) => (list.length ? `<div class="pm-h"><b>${title}</b><small>${hint}</small></div><div class="fit-grid">${list.map((x) => pmCard('look', x)).join('')}</div>` : '');
    const monthly = pmOn
      ? `${inShop.length ? `<div class="shop-hint">${t('有月票的人才能買・買了永久是你的')}${pmi.preview ? `<br>${t('👀 這是預覽，{d} 起才能買', { d: openDay(pmi.ym) })}` : ''}</div>
        ${lookSec(t('💇 {m} 月假髮', { m: mNow }), t('這個月 {a} 🌰，下個月起 {b} 🌰・一直都買得到', { a: PASS_LOOK_PRICE.hair, b: PASS_HAIR_OLD_PRICE }), wigs)}
        ${lookSec(t('👘 {m} 月限定造型', { m: mNow }), t('只賣到 {d}，明年 {m} 月再回來', { d: lastDay, m: mNow }), limited)}
        ${lookSec(t('💖 愛心魔法少女'), t('一直都有賣'), stays)}
        ${lookSec(t('💇 之前月份的假髮'), t('每款 {b} 🌰・一直都買得到', { b: PASS_HAIR_OLD_PRICE }), oldWigs)}` : ''}
        ${pmi.looks.some((x) => this.outfitOf?.(x.id)?.slot === 'clip') ? `<div class="shop-hint">${t('📎 髮夾每種頭髮都能戴，也能跟帽子、假髮一起戴（造型 → 📎 髮夾）')}</div>` : ''}
        ${furnM.length ? `<div class="pm-h"><b>${t('🎄 {m} 月限定家具', { m: mNow })}</b><small>${t('只賣到 {d}，明年 {m} 月再回來', { d: lastDay, m: mNow })}</small></div><div class="fit-grid">${furnM.map((x) => pmCard('furn', x)).join('')}</div>` : ''}
        ${furnX.length ? `<div class="pm-h"><b>${t('🧧 過年圍爐')}</b><small>${t('只賣到 {d}，明年 {m} 月再回來', { d: furnX[0].until.slice(5).split('-').map(Number).join('/'), m: 1 })}</small></div><div class="fit-grid">${furnX.map((x) => pmCard('furn', x)).join('')}</div>` : ''}
        ${pmi.furn.length ? `${pmi.tent ? '' : `<div class="shop-hint">${t('⛺ 先有帳篷，才能買家具')}</div>`}` : ''}`
      : '';
    // 🎫 作者 11/28：月票分頁最上面放「購買月票」（原本畫面上找不到買月票的地方）；有月票就顯示剩幾天＋續買／升級
    const pinfo = isPass ? this.passInfo?.() : null;
    const passCard = isPass
      ? `<div class="pass-top${pinfo?.active ? ' on' : ''}">${
          pinfo?.active
            ? `<b>${pinfo.tier === 'star' ? t('✨ 星空月票') : t('🔥 小營火月票')}・${t('還有 {n} 天', { n: pinfo.days })}</b><button type="button" class="build-act" data-passbuy="1">${pinfo.tier === 'star' ? t('🎫 續買月票') : t('🎫 續買／升級星空')}</button>`
            : `<b>${t('🎫 營火月票')}</b><small>${t('每天多拿松果，還能買下面所有月票商品（點商品可以先看樣子）')}</small><button type="button" class="build-act pass-top-buy" data-passbuy="1">${t('🎫 購買月票')}</button>`
        }</div>`
      : '';
    const houses = isPass
      ? `${passCard}${monthly}<div class="shop-sub">${t('🏠 月票小屋')}</div><div class="fit-grid">${[...TENT_SHAPES.filter((x) => x.pass && shapeOnSale(x)).reverse(), ...PASS_SHAPES].map((x) => this.#card({ ...this.#shapeItem(x, home), on: false, attr: `data-housego="${x.id}"` })).join('')}</div><div class="shop-sub">${t('🪑 月票家具')}</div>`
      : '';
    const freeNote = isPass && fr?.quota ? `<div class="shop-free${freeNow ? ' on' : ''}">${freeNow ? t('🎁 月票：還可以免費挑 {n} 件月票家具！按家具下面的「🎁 免費拿」', { n: fr.left }) : t('🎁 這次的免費家具已經拿完了，{date} 可以再挑一件', { date: fr.next })}</div>` : '';
    this.body.innerHTML = `<div class="shop-sub">${t('🎫 有月票就能用松果買，買了永久是你的（月票到期也不會收回）')}</div>
      ${houses}${freeNote}<div class="fit-grid">${list.map((f) => this.#card({ ...this.#furnItem(f, home), pass: 0 })).join('')}</div>`;
  }
}
