import { ROD_SHOP, rodPerkLines, PAINT_RODS } from '../game/rods.js';
import { LURES } from '../game/lures.js';
import { FISH_OUTFITS } from '../game/outfits.js';
import { newMark, markSeen } from './newBadge.js';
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
import { addCloseX } from './CloseX.js';
import { isXmasShop as isXmas, seasonShop } from '../game/season.js'; // 🛒 聖誕商品 12/1～1/15
import { isOpen, open1204, openNext, taipeiDay } from '../game/dailySpecial.js';
import { FLOOR_OPTS, WALL_OPTS, DECO_COLORS, floorTexture, tinted } from '../game/homeDeco.js';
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
export class ShopPanel {
  constructor({ getCoins, getHome, onBuy, onGoHome, onEdit, onGift, onTentName, root = document.getElementById('ui') }) {
    Object.assign(this, { getCoins, getHome, onBuy, onGoHome, onEdit, onGift, onTentName });
    this.busy = false;
    this.tab = 'furn'; // 作者 11/18：分頁順序 家具→門口擺設→帳篷外觀→擴建→月票→小精靈，一打開是家具
    this.cat = 'all'; // 家具分類
    this.pick = null; // 預覽中的造型（還沒買的也能先看）
    this.preview = new TentPreview(360, 190);
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="shop-panel" id="shop-panel">
        <div class="shop-card">
          <div class="shop-head"><div class="shop-title">${t('🏪 營地小舖')}</div><div class="shop-coins" id="shop-coins"></div></div>
          <div class="shop-body" id="shop-body"></div>
          <div class="shop-foot">
            <button type="button" class="shop-home" id="shop-home" hidden>${t('⛺ 回到我的帳篷')}</button>
            <button type="button" class="shop-close" id="shop-close">${t('關閉')}</button>
          </div>
        </div>
      </div>
      `,
    );
    const $ = (s) => root.querySelector(s);
    this.el = $('#shop-panel');
    this.body = $('#shop-body');
    this.coinsEl = $('#shop-coins');
    this.homeBtn = $('#shop-home');
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => e.target === this.el && this.close());
    $('#shop-close').addEventListener('click', () => this.close());
    addCloseX($('#shop-close'), '.shop-card'); // 右上角 ✕
    this.homeBtn.addEventListener('click', () => {
      this.close();
      this.onGoHome?.();
    });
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
      if (tab) {
        if (tab.dataset.tab === 'wear' && open1204() && this.onFitting) return this.onFitting(); // 👒 12/23 造型改成試衣間
        this.tab = tab.dataset.tab;
        if (this.tab === 'pass') this.onPassTab?.(); // 🎫 拿這個月的限定造型、家具（拿到後 main.js 會 refresh）
        if (this.tab === 'fish') this.onFishTab?.();
        return this.render();
      }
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
        this.cat = cat.dataset.cat;
        return this.render();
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
        const o = (op === 'fl' ? FLOOR_OPTS : WALL_OPTS).find((x) => x.id === id);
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
      // 🛒 先看預覽、按「確定購買」才買
      if (this.onConfirm) {
        this.busy = true;
        const ok = await this.onConfirm(btn.dataset.buy, 0);
        this.busy = false;
        if (ok === false || ok == null) return;
        btn.dataset.c = typeof ok === 'number' ? ok : 0; // 🎨 確認視窗裡選的顏色（作者 11/22）
      }
      this.busy = true;
      this.body.classList.add('busy');
      await this.onBuy?.(btn.dataset.buy, btn.dataset.c ? Number(btn.dataset.c) : 0);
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
    if (tab) this.tab = tab;
    else if (!this.getHome()?.tent) this.tab = 'tent'; // 還沒有帳篷：先看「我的帳篷」
    if (this.tab === 'pass') this.onPassTab?.();
    if (this.tab === 'fish') this.onFishTab?.();
    this.el.classList.add('show');
    this.pick = null;
    this.render();
  }

  close() {
    this.el.classList.remove('show');
    this.preview.stop();
  }

  /** 把預覽畫面放進目前畫面上的位置 */
  /** 🎨 作者 12/2：屋裡的地板／牆壁一頁：上面一格一格的小樣本（看得到顏色、花樣），下面一條只顯示選到的那個（怎麼付／調顏色） */
  #decoPage(home, coins, op) {
    const own = home.decoOwn ?? [];
    const bk = this.getBasket?.() ?? {};
    const opts = op === 'fl' ? FLOOR_OPTS : WALL_OPTS;
    const cur = home.deco?.[op === 'fl' ? 'f' : 'w'] ?? '';
    const curC = home.deco?.[op === 'fl' ? 'fc' : 'wc'] ?? '';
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

  /** ✨ 小精靈分類：🥚 孵蛋器（第一隻免費；買一個孵一隻新的小光點） */
  #renderSpirit(coins, hasTent) {
    this.preview.stop();
    const sp = this.spirit?.() ?? null;
    const none = !!sp?.none; // 還沒有小精靈：第一顆便宜、馬上孵
    const price = sp?.eggPrice ?? 300;
    const total = !sp || none ? 0 : 1 + (sp.box?.length ?? 0);
    const max = sp?.max ?? 12;
    const block = sp?.egg ? t('🥚 蛋正在孵，大約再 {n} 分鐘', { n: Math.max(1, Math.ceil(sp.egg.left / 60000)) }) : total >= max ? t('已經養滿 {n} 隻了', { n: max }) : coins != null && coins < price ? t('還差 {n} 顆松果', { n: price - coins }) : '';
    const tabs = hasTent
      ? `<div class="shop-tabs"><button type="button" data-tab="furn">${t('🪑 家具')}</button><button type="button" data-tab="yard">${t('🚙 門口擺設')}</button><button type="button" data-tab="look">${t('⛺ 帳篷外觀')}</button><button type="button" data-tab="expand">${t('📐 擴建')}</button>${this.passOn?.() ? `<button type="button" data-tab="pass">${t('🎫 月票')}</button>` : ''}<button type="button" data-tab="spirit" class="on">${t('✨ 小精靈')}</button>${this.fishOn?.() ? `<button type="button" data-tab="fish">${t('🎣 釣具')}</button><button type="button" data-tab="wear">${t('👒 造型')}</button>` : ''}</div>`
      : this.#noTentTabs().outerHTML;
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
      <div class="shop-grid">${list.map((f) => {
        const owned = home.inv?.[f.id] ?? 0;
        return `<button type="button" class="shop-item" data-buy="${f.id}" ${!hasTent || coins == null || coins < f.price || owned >= ownMax(home, f) ? 'disabled' : ''}>
          <span class="si-icon">${f.icon}</span><span class="si-name">${f.name}</span><span class="si-price">🌰 ${f.price}</span>
          ${owned ? `<span class="si-owned">${t('有 {n} 個', { n: owned })}</span>` : ''}</button>`;
      }).join('')}</div>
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

  /** 🧢 釣客造型（作者 11/29）：買了永久是你的、直接穿上 */
  #wearCards(coins) {
    const { owned = [], wear = {} } = this.fishWear?.() ?? {};
    const card = (o) => {
      const has = owned.includes(o.id);
      const on = wear[o.slot] === o.id;
      const poor = !has && (coins == null || coins < o.price);
      const pic = this.outfitPic?.(o);
      const nm = newMark(o); // 🆕 新品紅框＋NEW
      // 🎨 12/18 一色一買：還有沒買的顏色就還能點（買別的顏色）；卡片寫「有幾色／共幾色」
      const nc = o.colors ? (this.ownCols?.(o) ?? []).length : 0;
      const more = o.colors && has && nc < o.colors.length;
      const off = (on && !more) || (poor && (!has || more));
      const colNote = o.colors ? `<small class="wd-colnote">${has ? t('🎨 有 {h}／{n} 色', { h: nc, n: o.colors.length }) : t('🎨 {n} 色可選', { n: o.colors.length })}</small>` : '';
      return `<button type="button" class="shop-item rod-item wear-item${on ? ' on' : ''}${has ? ' owned' : ''}${nm.cls}"${nm.attr} data-fwear="${o.id}" ${off ? 'disabled' : ''}>${nm.tag}${pic ? `<img class="rod-pic wear-pic" src="${pic}" alt="">` : `<i class="dex-emoji">${o.icon}</i>`}<b>${t(o.zh)}</b>${colNote}<em>${more && on ? `🌰 ${o.price}・${t('買別的顏色')}` : on ? t('穿著中') : has ? t('點一下穿上') : `🌰 ${o.price}${o.pearl ? `＋🫧×${o.pearl}` : ''}`}</em></button>`; // 🫧 珍珠項鍊還要珍珠
    };
    // 👟 作者 11/29：鞋子多了好幾款 → 分類：衣服、鞋子、帽子＋魚簍
    // 👨‍🍳 2027/1：廚師套裝、🧥 冬天各一區（set），時間到才出現（買過的照樣看得到）
    const groups = [
      [t('🏮 緣日'), (o) => o.set === 'ennichi'], // 🏮 12/19 緣日（1/14 開賣）
      [t('🔍 偵探組'), (o) => o.set === 'detective'], // 🔍🩺 12/18（12/19 開賣）
      [t('🩺 助手組'), (o) => o.set === 'watson'],
      [t('🎀 女僕裝'), (o) => o.set === 'maid'],
      [t('👜 手提包'), (o) => o.set === 'bag'], // 👜 12/18（12/19 開賣）
      [t('💎 收集兌換'), (o) => o.set === 'trade' || !!o.pearl], // 💎 12/18 作者「珍珠項鍊不要放潮間帶，是收集材料兌換的，之後會更多樣」：要用收集到的材料＋松果換（🫧 珍珠項鍊 12/25 開賣）
      [t('👨‍🍳 廚師套裝'), (o) => o.set === 'chef'],
      [t('🧥 冬天'), (o) => o.set === 'winter'],
      [t('🦺 衣服'), (o) => !o.set && o.slot === 'coat'],
      [t('👟 鞋子'), (o) => !o.set && o.slot === 'feet'],
      [t('👒 帽子・🧺 魚簍'), (o) => !o.set && (o.slot === 'head' || o.slot === 'back')],
    ];
    const sec = groups
      .map(([title, fit]) => {
        const list = FISH_OUTFITS.filter((o) => fit(o) && (isOpen(o) || owned.includes(o.id)));
        // 👨‍🍳 12/15 作者：讓玩家知道「買整套有特效」→ 廚師區標題下一行說明＋自己集到幾件
        let tip = '';
        if (list[0]?.set === 'trade') tip = `<div class="dex-note">${t('💎 用收集到的材料加松果兌換（例：退水時撬牡蠣找到的珍珠）')}</div>`;
        if (list[0]?.set === 'chef') {
          const n = ['chef_hat', 'chef_coat'].filter((id) => owned.includes(id)).length + (owned.some((id) => id.startsWith('apron_')) ? 1 : 0);
          tip = `<div class="dex-note">${t('🍳 穿著煮料理，會拿平底鍋翻炒冒熱氣；帽子＋外套＋圍裙一整套，頭上還會冒 👨‍🍳✨')}${n ? `（${t('已經有 {n}／3 件', { n })}）` : ''}</div>`;
        }
        return list.length ? `<div class="shop-sub-title">${title}</div>${tip}<div class="shop-grid rod-grid">${list.map(card).join('')}</div>` : '';
      })
      .join('');
    return `<div class="shop-sec-title">${t('👒 造型')}</div>
      <div class="shop-hint">${t('買了永久是你的，直接穿上；背心、救生衣是「衣服」，可以跟圍巾、背包一起穿')}</div>
      ${sec}`;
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
      const pic = this.rodPic ? `<img class="rod-pic" src="${this.rodPic(r.id)}" alt="">` : `<i class="dex-emoji">${r.icon}</i>`;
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

  /** 🎣 釣具（作者 11/20：魚飼料在小舖買，不另外放攤子）：🐟 特殊魚飼料 */
  #renderFish(coins) {
    this.preview.stop();
    const left = this.baitLeft ?? 0;
    const fmt = (ms) => t('{m} 分 {s} 秒', { m: Math.floor(ms / 60000), s: Math.floor((ms % 60000) / 1000) });
    const tabs = this.getHome()?.tent
      ? `<div class="shop-tabs"><button type="button" data-tab="furn">${t('🪑 家具')}</button><button type="button" data-tab="yard">${t('🚙 門口擺設')}</button><button type="button" data-tab="look">${t('⛺ 帳篷外觀')}</button><button type="button" data-tab="expand">${t('📐 擴建')}</button>${this.passOn?.() ? `<button type="button" data-tab="pass">${t('🎫 月票')}</button>` : ''}<button type="button" data-tab="spirit">${t('✨ 小精靈')}</button><button type="button" data-tab="fish" class="on">${t('🎣 釣具')}</button><button type="button" data-tab="wear">${t('👒 造型')}</button></div>`
      : this.#noTentTabs().outerHTML;
    this.body.innerHTML = `${tabs}
      <div class="shop-egg">
        <div class="egg-pic">🐟</div>
        <div class="shop-pv-name">${t('🐟 特殊魚飼料')}</div>
        <div class="shop-hint">${t('{n} 🌰：買了放進背包，釣魚時按「🪱 魚餌」→「掛上」，10 分鐘內魚上鉤比較快（等待時間減半）', { n: this.baitPrice ?? 15 })}</div>
        ${this.baitBag ? `<div class="shop-hint"><b>${t('🎒 背包裡有 {n} 包', { n: this.baitBag })}</b>${left > 0 ? `・${t('現在還有 {left}', { left: fmt(left) })}` : ''}</div>` : left > 0 ? `<div class="shop-hint">${t('現在還有 {left}', { left: fmt(left) })}</div>` : ''}
        <div class="shop-hint">${t('想釣到稀有魚：讓營火燒旺、坐船釣，或吃「釣魚好運」料理')}</div>
        <button type="button" class="shop-buy-tent" data-bait ${coins == null || coins < (this.baitPrice ?? 15) ? 'disabled' : ''}>${t('🐟 買一包魚飼料 🌰 {n}', { n: this.baitPrice ?? 15 })}</button>
      </div>
      ${open1204() ? '' : `<div class="shop-soon">${t('🗓️ 12/4（五）凌晨開賣：🪱 特殊魚餌、🎣 新釣竿（竹、碳纖維、黃金、銀河藍星河、月票調色款）、🦺 釣客造型和背心、👟 鞋子 5 款、🛥️ 自己的船、🐟 魚拓標本牆')}</div>`}
      ${open1204() ? `${this.#lureCards(coins)}
      ${this.#rodCards(coins)}
      <div class="shop-sec-title">${t('🛥️ 自己的船')}</div>
      <div class="shop-hint">${t('買一艘永久的船（🌰 2,000 起），取名字、選顏色；到湖畔租船看板「開我的船」免費出發')}</div>
      <button type="button" class="shop-buy-tent" data-myboat>${this.myBoatName?.() ? (this.myBoatAll?.() ? t('🛥️ 我的船「{nm}」・改名字、顏色', { nm: this.myBoatName() }) : t('🛥️ 再買一艘不一樣的船（三種都能收集）')) : t('🛥️ 看看自己的船')}</button>` : ''}`;
  }

  /** 👒 造型（作者 12/4「造型販售獨立一個分頁，不要在釣魚裡；要有預覽圖」） */
  #renderWear(coins) {
    this.preview.stop();
    const tabs = this.getHome()?.tent
      ? `<div class="shop-tabs"><button type="button" data-tab="furn">${t('🪑 家具')}</button><button type="button" data-tab="yard">${t('🚙 門口擺設')}</button><button type="button" data-tab="look">${t('⛺ 帳篷外觀')}</button><button type="button" data-tab="expand">${t('📐 擴建')}</button>${this.passOn?.() ? `<button type="button" data-tab="pass">${t('🎫 月票')}</button>` : ''}<button type="button" data-tab="spirit">${t('✨ 小精靈')}</button><button type="button" data-tab="fish">${t('🎣 釣具')}</button><button type="button" data-tab="wear" class="on">${t('👒 造型')}</button></div>`
      : this.#noTentTabs().outerHTML;
    this.body.innerHTML = `${tabs}${open1204() ? this.#wearCards(coins) : `<div class="shop-soon">${t('🗓️ 12/4（五）凌晨開賣')}</div>`}`;
  }

  /** 🛒 還沒買帳篷也能逛整間小舖（作者 11/15：不要像強迫買帳篷；看完自己決定要買還是存錢），只是家具、外觀要先有帳篷才能買 */
  render() {
    const real = this.getHome();
    this._browse = !real?.tent && this.tab !== 'tent' && this.tab !== 'spirit' && this.tab !== 'fish' && this.tab !== 'wear';
    if (this._browse && !['look', 'furn', 'yard', 'pass'].includes(this.tab)) this.tab = 'tent';
    if (this.tab === 'tent' || this.tab === 'spirit' || this.tab === 'fish' || this.tab === 'wear' || !this._browse) this._browse = false;
    this.#render(this._browse ? { tent: true, inv: {}, items: [], shapes: ['bell'], shape: 'bell', style: 'classic', yard: {}, grid: 6 } : real);
    if (this._browse) this.#lockBrowse();
  }

  /** 逛逛模式：上面換成沒帳篷的分頁、提示先買帳篷，所有「買」的按鈕先鎖起來 */
  #lockBrowse() {
    const coins = this.getCoins();
    const tabs = this.body.querySelector('.shop-tabs');
    tabs?.replaceWith(this.#noTentTabs());
    for (const b of this.body.querySelectorAll('[data-buy], [data-free], .shop-buy-tent')) {
      b.disabled = true;
      b.removeAttribute('data-buy');
      if (b.children.length) b.classList.add('browse-lock'); // 家具卡片：留著圖、名字、價格，只是按不下去
      else b.textContent = t('⛺ 先買帳篷');
    }
    const ok = coins != null && coins >= TENT_PRICE;
    this.body.querySelector('.shop-tabs')?.insertAdjacentHTML(
      'afterend',
      `<div class="shop-browse">${t('⛺ 先有帳篷，才能買家具、換外觀')}<button type="button" data-tab="tent">${ok ? t('看帳篷 🌰 {n}', { n: TENT_PRICE }) : t('還差 {n} 顆', { n: TENT_PRICE - (coins ?? 0) })}</button></div>`,
    );
  }

  #noTentTabs() {
    const box = document.createElement('div');
    const on = (id) => (this.tab === id ? 'on' : '');
    box.innerHTML = `<div class="shop-tabs">
        <button type="button" data-tab="tent" class="${on('tent')}">${t('⛺ 我的帳篷')}</button>
        <button type="button" data-tab="furn" class="${on('furn')}">${t('🪑 家具')}</button>
        <button type="button" data-tab="yard" class="${on('yard')}">${t('🚙 門口擺設')}</button>
        <button type="button" data-tab="look" class="${on('look')}">${t('⛺ 帳篷外觀')}</button>
        ${this.passOn?.() ? `<button type="button" data-tab="pass" class="${on('pass')}">${t('🎫 月票')}</button>` : ''}
        <button type="button" data-tab="spirit" class="${on('spirit')}">${t('✨ 小精靈')}</button>
        ${this.fishOn?.() ? `<button type="button" data-tab="fish" class="${on('fish')}">${t('🎣 釣具')}</button><button type="button" data-tab="wear" class="${on('wear')}">${t('👒 造型')}</button>` : ''}
      </div>`;
    return box.firstElementChild;
  }

  #render(home0) {
    const coins = this.getCoins();
    const home = home0 ?? { tent: false, inv: {}, items: [] };
    // 🏪 作者 12/3「小舖整體再看一下」：松果改成標題旁邊的小膠囊（時下手遊的錢包樣式），不再占一整行
    this.coinsEl.classList.toggle('solo', coins == null);
    this.coinsEl.innerHTML = coins == null ? t('目前是單人模式，連上伺服器後才能買東西') : `🌰 <b>${coins.toLocaleString()}</b>`;
    this.homeBtn.hidden = !home.tent;
    // ✨ 小精靈分類：還沒買帳篷也能買孵蛋器
    if (this.tab === 'spirit') return this.#renderSpirit(coins, home.tent);
    if (this.tab === 'fish') return this.#renderFish(coins);
    if (this.tab === 'wear') return this.#renderWear(coins);
    if (!home.tent) {
      this.tab = 'tent';
      this.body.innerHTML = `
        ${this.#noTentTabs().outerHTML}
        <div class="shop-tent">
          <div class="shop-pv"></div>
          <div class="shop-tent-name">${t('我的小帳篷')}</div>
          <p>${t('買下之後，你就有一個自己的家：可以買家具慢慢布置，關掉網頁再回來也都還在。')}</p>
          <button type="button" class="shop-buy-tent" data-buy="tent" ${coins == null || coins < TENT_PRICE ? 'disabled' : ''}>${t('買下帳篷 🌰 {n}', { n: TENT_PRICE })}</button>
          ${coins != null && coins < TENT_PRICE ? `<div class="shop-hint">${t('還差 {n} 顆松果：做小任務、釣魚、每天來營火旁都能撿到 🌰', { n: TENT_PRICE - coins })}</div>` : ''}
          <div class="shop-hint">${t('買下後還能用松果解鎖馬戲團大帳、蘑菇小屋等造型 🎪🍄')}</div>
          <div class="shop-hint">${t('想先逛逛？點上面的「🪑 家具」「⛺ 帳篷外觀」看看，松果可以先存著 🌰')}</div>
        </div>`;
      return this.#mountPreview('bell', 'classic');
    }
    const tabs = `
      <div class="shop-tabs">
        <button type="button" data-tab="furn" class="${this.tab === 'furn' ? 'on' : ''}">${t('🪑 家具')}</button>
        <button type="button" data-tab="yard" class="${this.tab === 'yard' ? 'on' : ''}">${t('🚙 門口擺設')}</button>
        <button type="button" data-tab="look" class="${this.tab === 'look' ? 'on' : ''}">${t('⛺ 帳篷外觀')}</button>
        <button type="button" data-tab="expand" class="${this.tab === 'expand' ? 'on' : ''}">${t('📐 擴建')}</button>
        ${this.passOn?.() ? `<button type="button" data-tab="pass" class="${this.tab === 'pass' ? 'on' : ''}">${t('🎫 月票')}</button>` : ''}
        <button type="button" data-tab="spirit">${t('✨ 小精靈')}</button>
        ${this.fishOn?.() ? `<button type="button" data-tab="fish">${t('🎣 釣具')}</button><button type="button" data-tab="wear">${t('👒 造型')}</button>` : ''}
      </div>`;
    if (this.tab === 'pass' && !this.passOn?.()) this.tab = 'furn';
    if (this.tab === 'yard') {
      this.preview.stop();
      const yd = normYard({ ...(home.yard ?? {}), sm: [...(home.yard?.sm ?? [])], dc: [...(home.yard?.dc ?? [])] });
      const own = yd.own ?? [];
      const smFull = yd.sm.length >= YARD_SMALL_MAX;
      const row = (y) => {
        const has = own.includes(y.id);
        const placed = yd.on === y.id || yd.sm.includes(y.id) || yd.dc.includes(y.id);
        const passLock = !has && y.pass && (this.passRank?.() ?? 0) < y.pass;
        const act = passLock
          ? `<button type="button" data-needpass="1">${t('🔒 有月票才可買')}</button>`
          : has
          ? placed
            ? `<button type="button" data-yard="${y.id}" data-on="0">${t('✅ 擺著中・收起來')}</button>`
            : !isBigYard(y.id) && !isDoorYard(y.id) && smFull
              ? `<button type="button" disabled>${t('小型已滿 3 個')}</button>`
              : `<button type="button" data-yard="${y.id}" data-on="1">${isBigYard(y.id) && yd.on ? t('換成這個') : t('擺出來')}</button>`
          : y.craft === 'lan' ? `<button type="button" disabled>${t('🔨 在「手作」做')}</button>`
          : y.craft ? `<button type="button" disabled>${t('🛠️ 緣日看板手作')}</button>` // 🏮 緣日手作：小舖買不到
          : `<button type="button" data-buy="yard_${y.id}" ${coins == null || coins < y.price ? 'disabled' : ''}>🌰 ${y.price}</button>`;
        return `<div class="yard-row${placed ? ' on' : ''}"><span class="yr-icon">${y.icon}</span><div class="yr-txt"><b>${t(y.zh)}</b><small>${t(y.note)}</small></div>${act}</div>`;
      };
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
      // 大型一次 1 個、小型最多 3 個（11/07 改版）
      this.body.innerHTML = `${tabs}
        <div class="shop-sub">${t('擺在帳篷營地裡、你家門口，大家經過都看得到。大型擺設 1 個、小型擺設最多 3 個，買過的可以隨時換')}</div>
        <div class="yard-sec">${t('🚙 大型擺設（擺 1 個）')}</div>
        <div class="yard-list">${YARD_ITEMS.filter((y) => isBigYard(y.id) && (isOpen(y) || own.includes(y.id))).map(row).join('')}</div>
        <div class="yard-sec">${t('🪑 小型擺設（最多 3 個，現在 {n} 個）', { n: yd.sm.length })}</div>
        <div class="yard-list">${YARD_ITEMS.filter((y) => !isBigYard(y.id) && !isDoorYard(y.id) && ((isOpen(y) && seasonShop(y.season)) || own.includes(y.id))).map(row).join('')}</div>
        ${isXmas() || seasonShop('cny') || yd.dc.length || YARD_ITEMS.some((y) => isDoorYard(y.id) && own.includes(y.id)) ? `<div class="yard-sec">${seasonShop('cny') ? (isXmas() ? t('🎉 門口節慶裝飾（不佔格子，可以一起擺）') : t('🧨 門口新年裝飾（不佔格子，可以一起擺）')) : t('🎄 門口聖誕裝飾（不佔格子，可以一起擺）')}</div>
        <div class="yard-list">${YARD_ITEMS.filter((y) => isDoorYard(y.id) && ((y.craft === 'lan' ? isOpen(y) && lanOn(taipeiDay().key) : y.season === 'cny' ? seasonShop('cny') : isXmas()) || own.includes(y.id))).map(row).join('')}</div>` : ''}
        <div class="yard-sec">${t('🏷️ 幫帳篷取名（名牌上看得到，下面一樣寫主人是你）')}</div>
        <div class="tname-row"><input id="tname-in" type="text" maxlength="${TENT_NAME_MAX}" placeholder="${t('例如：小熊的森林小屋')}" value="${esc(home.tn ?? '')}"><button type="button" data-tname="set">${tentNamePrice(home) ? `${t('改名')} 🌰 ${tentNamePrice(home)}` : t('取名（第一次免費）')}</button>${home.tn ? `<button type="button" class="ghost" data-tname="clear">${t('拿掉名字')}</button>` : ''}</div>
        <div class="shop-sub">${t('最多 {n} 個字；第一次免費，之後每次改名 {p} 顆松果', { n: TENT_NAME_MAX, p: TENT_NAME_PRICE })}</div>
        <div class="yard-sec">${t('🪧 門牌（寫著你的營位和名字）')}</div>
        <div class="yard-list">${SIGNS.filter((sg) => !sg.pass || this.passStar?.()).map(signRow).join('')}</div>`;
      return;
    }
    if (this.tab === 'look') {
      // 🎨 作者 12/2「按鈕太多」：帳篷外觀分成 ⛺ 外觀／🪵 地板／🧱 牆壁 三個小分頁，一次只看一種
      const sub = openNext() && home.tent ? `<div class="look-sub">${[['shape', t('⛺ 外觀')], ['floor', t('🪵 屋裡地板')], ['wall', t('🧱 屋裡牆壁')]].map(([id, l]) => `<button type="button" data-lsub="${id}" class="${(this._lookSub ?? 'shape') === id ? 'on' : ''}">${l}</button>`).join('')}</div>` : '';
      if (sub && (this._lookSub === 'floor' || this._lookSub === 'wall')) {
        this.preview.stop();
        this.body.innerHTML = tabs + sub + this.#decoPage(home, coins, this._lookSub === 'floor' ? 'fl' : 'wl');
        return;
      }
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
      this.body.innerHTML = `${tabs}${sub}
        <div class="shop-pv"></div>
        <div class="shop-pv-name">${sh.icon} ${sh.name}</div>
        <div class="shop-2f${sh.loft ? ' yes' : ''}">${sh.loft ? t('🏠 有 2F：樓梯走上去還有一層可以擺家具') : t('只有 1 樓（沒有 2F）')}</div>
        <div class="shop-shapes">
          ${[...TENT_SHAPES.filter((x) => shapeOnSale(x) || owned.includes(x.id)), ...(this.passOn?.() || PASS_SHAPES.some((x) => owned.includes(x.id)) ? PASS_SHAPES : [])].map(
            (x) => `<button type="button" class="shop-shape${x.id === pick ? ' on' : ''}${x.id === cur ? ' cur' : ''}${x.pass ? ' pass-item' : ''}" data-shape="${x.id}">
              <span class="ss-icon">${x.icon}</span><span class="ss-name">${x.name}${x.loft ? ' <small class="ss-2f">2F</small>' : ''}</span>
              <span class="ss-price">${owned.includes(x.id) ? '✓' : x.fish ? '⛵🎣' : `${x.pass ? '🎫 ' : ''}🌰 ${x.price}`}</span></button>`,
          ).join('')}
        </div>
        ${action}
        ${sh.pass && !has ? `<div class="shop-hint">${sh.id === 'stardome' ? t('🔭 屋頂是玻璃，屋裡永遠是星空；骨架顏色可以換，也能擴建') : sh.id === 'houseboat' ? t('⛵ 地中海配色的兩層船屋，有樓梯和閣樓') : sh.id === 'teapot' ? t('🫖 屋裡可以泡茶，打開方糖罐，方糖會自己跳進杯子') : sh.id === 'train' ? t('🚃 拉一下汽笛，火車就會開動，窗外的風景一直往後跑') : sh.id === 'lighthouse' ? t('🗼 旋轉樓梯可以爬到塔頂；往上推就是往上爬') : t('🌳 大樹上的小木屋，有二樓、繩梯、陽台，屋裡有樹幹穿過')}</div><div class="shop-hint">${t('🎫 月票限定：買了永久是你的，月票到期也能繼續住')}</div>` : ''}
        ${pick === 'balloon' && !has ? `<div class="shop-hint">${t('🎈 拉繩子就會起飛；二樓有兩人座，可以一起看星星')}</div>` : ''}
        ${pick === 'stardome' && has ? `<div class="shop-sub">${t('🔭 骨架顏色（免費換）')}</div>
        <div class="shop-styles">${FRAME_COLORS.map((f) => `<button type="button" class="build-style${f.id === (home.frame ?? 'gold') ? ' on' : ''}" data-frame="${f.id}"><span>${f.icon}</span>${t(f.zh)}</button>`).join('')}</div>` : ''}
        ${has ? `<div class="shop-sub">${t('🎨 花色（免費換）')}</div>
        <div class="shop-styles">${TENT_STYLES.map((x) =>
          x.gift && !(home.gifts ?? []).includes(x.id)
            ? `<button type="button" class="build-style shop-style-locked" data-gift="${x.id}" title="${x.pass ? t('營火月票限定') : t('分享送禮才拿得到')}"><span>🔒</span>${x.name}</button>`
            : `<button type="button" class="build-style${x.id === style ? ' on' : ''}" data-style="${x.id}"><span>${x.icon}</span>${x.name}</button>`,
        ).join('')}</div>` : ''}
`;
      return this.#mountPreview(pick, style, home.frame ?? 'gold');
    }
    this.preview.stop();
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
    const cats = `<div class="shop-cats">
      <button type="button" data-cat="all" class="${this.cat === 'all' ? 'on' : ''}">${t('全部')}</button>
      ${CATS.filter((c) => (c.id !== 'spirit' || FURNITURE.some((f) => f.cat === 'spirit' && isOpen(f))) && (c.id !== 'xmas' || isXmas()) && (c.id !== 'cny' || seasonShop('cny')) && (!['jp', 'eu', 'cn', 'bath'].includes(c.id) || FURNITURE.some((f) => f.cat === c.id && isOpen(f)))).map((c) => `<button type="button" data-cat="${c.id}" class="${this.cat === c.id ? 'on' : ''}">${c.icon} ${c.name}</button>`).join('')}
    </div>`;
    const isPass = this.tab === 'pass';
    const pool = FURNITURE.filter((f) => !!f.pass === isPass && (!f.season || (f.season === 'xmas' ? isXmas() : seasonShop(f.season))) && isOpen(f)); // 🧧 12/11：新年家具 1/1～2/20 // 🗓️ 精靈家具 11/20 才開 // 🎫 月票家具只在「月票」分頁；🎄 聖誕家具 12/1～1/15 才賣
    const list = isPass || this.cat === 'all' ? pool : pool.filter((f) => inCat(f, this.cat)); // 聖誕家具在「🎄 聖誕」和原本那一類都找得到
    const rank = this.passRank?.() ?? 0;
    // 🐟 魚缸：卡片上直接標能放幾星的魚（不用點開就看得到）
    const tag = (f) => (f.aq ? t('🦐 放蝦、蜆') : f.fish ? (f.fish >= 6 ? t('👑 魚王也行') : t('⭐{n} 以下', { n: f.fish })) : f.kind === 'small' ? t('可放桌上') : f.kind === 'mat' ? t('可墊底') : f.top ? t('上面可放') : '');
    // 🎨 作者 11/22：上面那排顏色按鈕拿掉，改成點家具後在「要買這個嗎？」視窗裡選（固定顏色的家具就沒有顏色按鈕）
    const colors = '';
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
      return `<button type="button" class="shop-item pass-item${done ? ' on' : ''}" ${locked && !pmi.preview ? `data-needpass="${x.id}" data-pkind="${kind}" data-price="${x.price}"` : `data-pm="${x.id}" data-kind="${kind}"`} ${dis ? 'disabled' : ''}>
        <span class="si-icon">${o.icon}</span><span class="si-name">${name}</span>
        <span class="si-price">${done ? t('✓ 已經有了') : `🌰 ${x.price}`}</span>
        ${kind === 'furn' && x.have ? `<span class="si-owned">${t('有 {n} 個', { n: x.have })}</span>` : ''}
        ${locked ? `<span class="si-pass">${t('🔥✨ 月票才可買')}</span>` : ''}</button>`;
    };
    const lookYm = pmi?.lookYm ?? pmi?.ym ?? '';
    // 💇 作者 11/26：之前月份的假髮都能買（不下架） → 當月一區、前幾個月一區（舊伺服器沒給 m 就全部當當月）
    const nowLooks = pmi?.looks?.filter((x) => !x.m || x.m === lookYm) ?? [];
    const oldLooks = pmi?.looks?.filter((x) => x.m && x.m !== lookYm) ?? [];
    const monthly = pmOn
      ? `${pmi.looks.length ? `<div class="shop-sub">${t('💇 {m} 月造型', { m: Number(lookYm.slice(5)) })}</div>
        <div class="shop-hint">${t('有月票的人才能買・假髮上架後一直都能買・買了永久是你的')}${pmi.preview ? `<br>${t('👀 這是預覽，{d} 起才能買', { d: openDay(pmi.ym) })}` : ''}</div>
        <div class="shop-grid">${nowLooks.map((x) => pmCard('look', x)).join('')}</div>
        ${oldLooks.length ? `<div class="shop-sub">${t('💇 之前的假髮（有月票都能買）')}</div><div class="shop-grid">${oldLooks.map((x) => pmCard('look', x)).join('')}</div>` : ''}` : ''}
        ${pmi.looks.some((x) => this.outfitOf?.(x.id)?.slot === 'clip') ? `<div class="shop-hint">${t('📎 髮夾每種頭髮都能戴，也能跟帽子、假髮一起戴（造型 → 📎 髮夾）')}</div>` : ''}
        ${pmi.furn.length ? `<div class="shop-sub">${t('🎄 {m} 月限定家具', { m: Number((pmi.lookYm ?? pmi.ym).slice(5)) })}</div><div class="shop-grid">${pmi.furn.map((x) => pmCard('furn', x)).join('')}</div>${pmi.tent ? '' : `<div class="shop-hint">${t('⛺ 先有帳篷，才能買家具')}</div>`}` : ''}`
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
      ? `${passCard}${monthly}<div class="shop-sub">${t('🏠 月票小屋')}</div><div class="shop-houses">${[...PASS_SHAPES, ...TENT_SHAPES.filter((x) => x.pass && shapeOnSale(x))].map((x) => `<button type="button" class="shop-house pass-item" data-housego="${x.id}"><span class="si-icon">${x.icon}</span><b>${x.name}</b><small>${(home.shapes ?? []).includes(x.id) ? t('✓ 已經有了') : `🌰 ${x.price}・${x.pass >= 2 ? t('✨ 星空月票') : t('🔥✨ 月票')}`}</small><small class="sh-go">${t('👀 看樣子')}</small></button>`).join('')}</div><div class="shop-sub">${t('🪑 月票家具')}</div>`
      : '';
    const freeNote = isPass && fr?.quota ? `<div class="shop-free${freeNow ? ' on' : ''}">${freeNow ? t('🎁 月票：還可以免費挑 {n} 件月票家具！按家具下面的「🎁 免費拿」', { n: fr.left }) : t('🎁 這次的免費家具已經拿完了，{date} 可以再挑一件', { date: fr.next })}</div>` : '';
    this.body.innerHTML = `${tabs}
      ${isPass ? `<div class="shop-sub">${t('🎫 月票限定：有月票的人用松果買，買了永久是你的（月票到期也不會收回）')}</div>` : ''}
      ${houses}${freeNote}
      ${isPass ? '' : cats}
      ${this.cat === 'fish' && !isPass ? `<div class="shop-hint">${t('🐟 每個魚缸放 1 條你釣過的魚；星星越多，放得下越稀有的魚')}</div>` : colors}
      <div class="shop-grid">
        ${list.map((f) => {
          const owned = home.inv?.[f.id] ?? 0;
          const tg = tag(f);
          const canColor = tintable(f);
          const locked = f.pass && rank < f.pass;
          const nm = newMark(f); // 🆕 新品紅框＋NEW
          return `
          <button type="button" class="shop-item${f.pass ? ' pass-item' : ''}${nm.cls}"${nm.attr} ${locked ? `data-needpass="${f.id}" data-pkind="furn"` : `data-buy="${f.id}"`} ${!locked && !(freeNow && f.pass) && (coins == null || coins < f.price || owned >= (f.kind === 'wall' ? 80 : 20)) ? 'disabled' : ''}>
            ${nm.tag}${f.bathAt && this.bathPic ? `<img class="si-pic" src="${this.bathPic(f.id)}" alt="">` : `<span class="si-icon">${f.icon}</span>`}
            <span class="si-name">${f.name}</span>
            <span class="si-price">🌰 ${f.price}</span>
            ${tg ? `<span class="si-tag${f.fish ? ' fish' : ''}">${tg}</span>` : ''}
            ${canColor ? `<span class="si-tint dot" title="${t('🎨 可換色')}"></span>` : ''}
            ${owned ? `<span class="si-owned" title="${t('有 {n} 個', { n: owned })}">×${owned}</span>` : ''}
            ${f.pass ? `<span class="si-pass">${f.pass >= 2 ? t('✨ 星空月票才可買') : t('🔥✨ 月票才可買')}</span>` : ''}
            ${freeNow && f.pass ? `<span class="shop-free-btn" data-free="${f.id}" role="button">${t('🎁 免費拿')}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
      ${isPass ? '' : `<div class="shop-hint">${t('買了會放進背包，回帳篷按「🛠️ 布置」擺出來；左上角有彩色小圓點的，點了可以先選顏色')}</div>`}
      <div class="shop-hint">${t('💡 地墊上可以放家具；桌子、櫃子、床上可以再放「可放桌上」的小東西')}</div>`;
  }
}
