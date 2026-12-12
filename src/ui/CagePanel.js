/**
 * 🪤 水底籠子的小視窗（12/11；規則在 game/aquatic.js、伺服器 handlers/aquaCage.js）
 *   在碼頭木樁旁按 E：
 *     還沒買 → 介紹＋「買一個籠子（30 🌰）」
 *     空的   → 三張餌卡片（蟲蟲／魚／蔬菜），沒有的灰掉
 *     泡著   → 只跳提示（不開視窗）　可以收 → 直接收
 *   open(s)：s＝放籠點編號
 */
import { t } from '../i18n/i18n.js';
import { BAITS, CAGE_MIN, CAGE_PRICE, AQUA_BY_ID } from '../game/aquatic.js';
import { haveOf } from '../game/materials.js';
import { aquaToast } from './AquaDex.js';

export class CagePanel {
  /** ctx：{ modal, net, hud, audio, layer: () => cageLayer, found, setCoins, get: () => ({ basket, bagFish }), set({ basket, bagFish, gdex }) } */
  constructor(ctx) {
    Object.assign(this, ctx);
    this.request = (ev, d) => ctx.net.request(ev, d);
    this.toast = (s, ms) => ctx.hud.toast(s, ms);
    this.sfx = (n) => ctx.audio.sfx(n);
    this.basket = () => ctx.get().basket;
    this.fk = () => ctx.get().bagFish?.fk;
  }

  /** 收、放之後把採集籃、保冷箱、圖鑑、松果同步回 main */
  onBasket(r) {
    const { bagFish } = this.get();
    this.set({ basket: r.basket, bagFish: r.fk && bagFish ? { ...bagFish, fk: r.fk } : undefined, gdex: r.gdex });
    if (r.first?.length && r.pc != null) this.setCoins(r.pc, r.first.reduce((a, f) => a + f.gain, 0));
  }
  onBuy(r) {
    if (r.pc != null) this.setCoins(r.pc, -CAGE_PRICE);
  }
  onFirst(it, gain) {
    aquaToast(this.hud, it, { first: true, gain, found: this.found });
  }

  async open(s) {
    const layer = this.layer();
    if (!layer) return;
    if (!this.get().bagFish && this.net.online) {
      // 魚餌要看保冷箱：還沒打開過背包「魚」就先拿一次
      const r = await this.request('potInfo', {});
      if (r?.ok) this.set({ bagFish: { fk: r.fk ?? {}, rel: r.rel ?? { tot: 0, g: 0 } } });
    }
    if (!layer.info) layer.setState(await this.request('cageInfo'));
    const info = layer.info;
    if (!info?.ok) return this.toast(t('連上伺服器才能放籠子'));
    if (!info.open) return this.toast(t('🪤 水底籠子 12/18 開放，敬請期待'));
    const st = layer.stateOf(s);
    if (st && !st.ready) return this.toast(t('🪤 籠子泡在水裡，還要 {m} 分鐘', { m: Math.max(1, Math.ceil(st.left / 60000)) }));
    if (st?.ready) return this.take(s);
    if (!info.own) return this.buyView(s);
    if (info.list.length >= info.slots) return this.toast(t('🪤 你已經放了 {n} 個籠子，先收一個再放（月票可以放 3 個）', { n: info.list.length }), 3500);
    this.baitView(s);
  }

  buyView(s) {
    this.modal.open(
      t('🪤 水底籠子'),
      `<div class="dex-note">${t('把籠子綁在碼頭木樁上沉到水裡，掛一個餌，{m} 分鐘後回來收，裡面會有溪蝦、草蝦，運氣好還有稀有的蝦子。', { m: CAGE_MIN })}</div>
      <div class="dex-note">${t('買一次就能一直用，同時可以放 2 個（月票 3 個）。')}</div>
      <div class="wkp-cards"><button type="button" class="wkp-card" data-cage-buy><i>🪤</i><b>${t('買一個籠子')}</b><small>${CAGE_PRICE} 🌰</small></button></div>`,
      (body) =>
        body.querySelector('[data-cage-buy]').addEventListener('click', async (e) => {
          e.currentTarget.disabled = true;
          const r = await this.request('cageBuy');
          if (!r?.ok) {
            e.currentTarget.disabled = false;
            return this.toast(r?.reason === 'poor' ? t('松果不夠，需要 {n} 🌰', { n: CAGE_PRICE }) : t('沒有成功，再試一次'));
          }
          this.layer()?.setState(r);
          this.onBuy(r);
          this.sfx('bell');
          this.baitView(s);
        }),
    );
  }

  baitHave(b) {
    if (b.fish) return Object.values(this.fk() ?? {}).reduce((a, n) => a + n, 0);
    return haveOf(this.basket() ?? {}, b.need);
  }

  baitView(s) {
    const card = (b) => {
      const n = this.baitHave(b);
      return `<button type="button" class="wkp-card${n ? '' : ' off'}" data-bait="${b.id}" ${n ? '' : 'disabled'}><i>${b.icon}</i><b>${t(b.zh)}</b><small>${t(b.desc)}</small><small>${n ? t('有 {n} 個', { n }) : t('沒有')}</small></button>`;
    };
    this.modal.open(
      t('🪤 選一個餌'),
      `<div class="dex-note">${t('{m} 分鐘後回來收。蟲蟲、蔬菜從採集籃拿，魚從保冷箱拿（拿最多的那種）。', { m: CAGE_MIN })}</div>
      <div class="wkp-cards">${BAITS.map(card).join('')}</div>`,
      (body) => {
        for (const btn of body.querySelectorAll('[data-bait]'))
          btn.addEventListener('click', async () => {
            if (btn.disabled) return;
            for (const x of body.querySelectorAll('[data-bait]')) x.disabled = true;
            const r = await this.request('cagePut', { s, b: btn.dataset.bait });
            if (!r?.ok) {
              this.toast(r?.reason === 'far' ? t('再靠近木樁一點') : r?.reason === 'noBait' ? t('沒有這種餌') : r?.reason === 'full' ? t('籠子放滿了') : t('沒有成功，再試一次'));
              this.modal.close();
              return;
            }
            this.layer()?.setState(r);
            this.onBasket(r);
            this.modal.close();
            this.sfx('splash');
            this.toast(t('🪤 籠子沉下去了！{m} 分鐘後回來收', { m: CAGE_MIN }), 3000);
          });
      },
    );
  }

  async take(s) {
    const r = await this.request('cageTake', { s });
    if (!r?.ok) return this.toast(r?.reason === 'far' ? t('再靠近木樁一點') : t('沒有成功，再試一次'));
    this.layer()?.setState(r);
    this.onBasket(r);
    const cnt = {};
    for (const id of r.got) cnt[id] = (cnt[id] ?? 0) + 1;
    const list = Object.entries(cnt).map(([id, n]) => `${AQUA_BY_ID[id]?.icon ?? ''} ${t(AQUA_BY_ID[id]?.zh ?? id)}${n > 1 ? ` ×${n}` : ''}`).join('、');
    this.sfx(r.first?.length ? 'bell' : 'tap');
    this.toast(t('🪤 收籠子！抓到 {list}（放進採集籃）', { list }), 4000);
    r.first?.forEach((f, i) => setTimeout(() => this.onFirst(AQUA_BY_ID[f.id], f.gain), 2200 * (i + 1)));
  }
}
