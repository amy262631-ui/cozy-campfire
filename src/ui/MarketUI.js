import { t } from '../i18n/i18n.js';
import { CATALOG_BY_ID, ALL_COLORS } from '../game/furnitureCatalog.js';
import { priceCap, isHandmade, netOfSale, STALL_MAX, STALL_WEEK, LIST_FEE, MARKET_MIN_DAYS } from '../game/market.js';

/**
 * 🛍️ 週末市集・畫面（作者 12/23 看過示意圖「做」）。規則 game/market.js、伺服器 server/handlers/market.js
 *   入口：「🧭 去哪裡 → 🛍️ 逛市集」、走到自己或別人的小攤按 E
 */
const CSS = `
.mk-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin: 10px 0; }
.mk-it { position: relative; display: block; width: 100%; min-height: 112px; padding: 6px 4px 8px; border: 0; border-radius: 14px; background: rgba(255,245,230,.1); color: inherit; font: inherit; font-size: 13px; line-height: 1.35; text-align: center; cursor: pointer; }
.mk-it img, .mk-row img { width: 58px; height: 58px; border-radius: 10px; display: block; margin: 0 auto 4px; }
.mk-it b { display: block; color: #ffd98a; font-size: 14px; }
.mk-it.add { border: 2px dashed rgba(255,214,160,.45); background: none; font-size: 26px; color: rgba(255,236,210,.7); }
.mk-hand { position: absolute; right: 4px; top: 4px; padding: 1px 6px; border-radius: 8px; background: #c8553a; color: #fff; font-size: 11px; }
.mk-c { text-align: center; }
.mk-c .mini-btn { padding: 11px 18px; font-size: 15px; }
.mk-big { display: block; width: 150px; height: 150px; margin: 4px auto 8px; border-radius: 16px; }
.mk-name { font-size: 18px; font-weight: 700; }
.mk-stamp { display: inline-block; margin: 6px 0; padding: 2px 12px; border: 2px solid #e07a5a; border-radius: 10px; color: #ff9f80; font-size: 14px; font-weight: 700; transform: rotate(-4deg); }
.mk-price { display: flex; align-items: center; justify-content: center; gap: 14px; margin: 10px 0; font-size: 26px; font-weight: 800; color: #ffd98a; }
.mk-price button { width: 44px; height: 44px; border: 0; border-radius: 50%; background: rgba(255,245,230,.14); color: inherit; font-size: 22px; cursor: pointer; }
.mk-price span { min-width: 92px; }
.mk-row { display: flex; align-items: center; gap: 10px; width: 100%; margin-top: 8px; padding: 8px 10px; border: 0; border-radius: 14px; background: rgba(255,245,230,.1); color: inherit; font: inherit; font-size: 14px; text-align: left; }
.mk-row img { width: 44px; height: 44px; margin: 0; flex: none; }
.mk-row > div { flex: 1; min-width: 0; line-height: 1.4; }
.mk-row b { color: #ffd98a; white-space: nowrap; }
.mk-row .mini-btn { flex: none; }
.mk-thumbs { display: flex; flex-wrap: wrap; gap: 4px; margin-top: 4px; }
.mk-thumbs span { width: 32px; height: 32px; line-height: 32px; text-align: center; font-size: 19px; border-radius: 8px; background: rgba(255,245,230,.12); }
#modal .mk-c .yard-opts .mini-btn, .mk-c .yard-opts .mini-btn { text-align: center; justify-content: center; }
.mk-err { min-height: 20px; color: #ffb0a0; font-size: 14px; text-align: center; }
`;

export function initMarket({ net, hud, audio, modal, esc, pic, home, setHome, coins, teleport, refreshCamp, tipOnce, afterKid }) {
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.appendChild(css);
  const say = (m, ms = 4000) => hud.toast(m, ms)?.classList?.add('wrap');
  let v = { open: false, it: [], pay: [], by: [] }; // 自己的攤
  let told = '';
  const nameOf = (i, c) => `${t(CATALOG_BY_ID[i]?.zh ?? i)}${c ? `・${t(ALL_COLORS[c]?.zh ?? '')}` : ''}`;
  const img = (i, c, cls = '') => `<img ${cls ? `class="${cls}"` : ''} src="${pic(i, c)}" alt="">`;
  const why = (r) =>
    ({
      closed: t('市集收攤了，週五晚上 6 點再來'),
      noTent: t('要先有自己的帳篷'),
      account: t('要先建立帳號（右上角 👤），東西才不會不見'),
      young: t('來營地滿 {n} 天才能用市集', { n: MARKET_MIN_DAYS }),
      poor: t('松果不夠'),
      full: t('最多擺 {n} 件', { n: STALL_MAX }),
      week: t('這個週末已經上架 {n} 次了，下週再來', { n: STALL_WEEK }),
      none: t('這件擺在家裡，先收進背包才能賣'),
      gone: t('晚了一步，被別人買走了'),
      changed: t('價錢剛剛改了，再看一次'),
      net: t('同一個網路的不能互相買'),
      max: t('這個你已經有太多了'),
      tooFast: t('慢一點，再按一次'),
    })[r] ?? t('沒有成功，再試一次');
  /** 等伺服器回覆的時候，玩家可能已經關掉或開了別的視窗 → 還在看這一頁才換頁（12/5 魚餌選單踩過） */
  const still = (body) => modal.isOpen && body.isConnected;
  const got = (r) => {
    if (r?.home) setHome(r.home);
    if (r?.it) v = { ...v, ...r };
  };

  /** 逛市集：自己的攤＋今天有誰擺攤 */
  async function openMarket() {
    const r = await net.request('mkList');
    if (!r?.ok) return hud.toast(t('連上伺服器才能用'));
    got(r);
    if (!r.open) return modal.open(t('🛍️ 週末市集'), `<div class="mk-c"><div class="dex-note">${t('市集每週五晚上 6 點到週日半夜 12 點，在大家的帳篷門口。')}</div>${stampHtml()}</div>`);
    modal.open(
      t('🛍️ 週末市集'),
      `<button type="button" class="mk-row" id="mk-mine"><div><b>${t('我的小攤')}</b><br>${v.it.length ? t('正在賣 {n} 件', { n: v.it.length }) : t('把用不到的家具、自己做的手作拿來賣')}</div><span class="mini-btn">${v.it.length ? t('整理') : t('擺攤')}</span></button>
       <div class="dex-note" style="margin-top:14px">${r.total ? t('今天有 {n} 攤，點了直接過去', { n: r.total }) : t('還沒有人擺攤，你可以當第一個')}</div>
       ${r.list
         .map(
           (s, k) => `<button type="button" class="mk-row" data-k="${k}"><div>${t('{name} 的小攤', { name: esc(s.name || t('旅人')) })}<div class="mk-thumbs">${s.it.map(([i]) => `<span>${CATALOG_BY_ID[i]?.icon ?? '🎁'}</span>`).join('')}</div></div><span class="mini-btn">${t('過去')}</span></button>`,
         )
         .join('')}${stampHtml()}`,
      (body) => {
        body.querySelector('#mk-mine').addEventListener('click', openMine);
        for (const b of body.querySelectorAll('[data-k]'))
          b.addEventListener('click', () => {
            const s = r.list[Number(b.dataset.k)];
            modal.close();
            teleport(s.z, s.n);
          });
      },
    );
  }
  /** 收藏的手作：是誰做的 */
  const stampHtml = () => {
    if (!v.by?.length) return '';
    return `<div class="dex-note" style="margin-top:14px">${t('買過的手作')}</div>${v.by
      .slice(-12)
      .reverse()
      .map((x) => `<div class="mk-row">${img(x.i, 0)}<div>${nameOf(x.i, 0)}<br><span class="mk-stamp">${t('{name} 手作', { name: esc(x.n) })}</span></div></div>`)
      .join('')}`;
  };

  /** 我的小攤 */
  function openMine() {
    const cells = v.it.map((x) => `<button type="button" class="mk-it" data-id="${x.id}">${isHandmade(x.i) ? `<span class="mk-hand">${t('手作')}</span>` : ''}${img(x.i, x.c)}${nameOf(x.i, x.c)}<b>${x.p} 🌰</b></button>`);
    for (let i = v.it.length; i < STALL_MAX; i++) cells.push('<button type="button" class="mk-it add" data-add="1">＋</button>');
    modal.open(
      t('🛍️ 我的小攤'),
      `<div class="mk-c"><div class="dex-note">${t('人不在也會賣，賣掉的松果幫你留著。沒賣掉的，週日半夜自動回到背包。')}</div></div>
       <div class="mk-grid" id="mk-shelf">${cells.join('')}</div>
       <div class="mk-c"><div class="dex-note">${t('每件上架費 {a} 🌰，賣掉收 1 成', { a: LIST_FEE })}　${t('這週末還能上架 {n} 次', { n: Math.max(0, STALL_WEEK - v.n) })}</div><button type="button" class="mini-btn ghost" id="mk-back">${t('看看別人的攤')}</button></div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-add]')) b.addEventListener('click', openPick);
        for (const b of body.querySelectorAll('[data-id]')) b.addEventListener('click', () => openTake(v.it.find((x) => x.id === Number(b.dataset.id))));
        body.querySelector('#mk-back').addEventListener('click', openMarket);
      },
    );
  }
  function openTake(x) {
    if (!x) return openMine();
    modal.open(
      t('🛍️ 我的小攤'),
      `<div class="mk-c">${img(x.i, x.c, 'mk-big')}<div class="mk-name">${nameOf(x.i, x.c)}</div><div class="mk-price"><span>${x.p} 🌰</span></div><div class="dex-note">${t('收回來會放進背包，上架費不退')}</div>
       <div class="yard-opts"><button type="button" class="mini-btn" id="mk-take">${t('收回背包')}</button><button type="button" class="mini-btn ghost" id="mk-no">${t('繼續賣')}</button></div></div>`,
      (body) => {
        body.querySelector('#mk-no').addEventListener('click', openMine);
        body.querySelector('#mk-take').addEventListener('click', async () => {
          const r = await net.request('mkTake', { id: x.id });
          got(r);
          if (!r?.ok) (v.it = v.it.filter((q) => q.id !== x.id)), say(r?.reason === 'gone' ? t('剛剛賣掉了') : why(r?.reason));
          refreshCamp();
          if (still(body)) openMine();
        });
      },
    );
  }
  /** 背包裡能賣的：[{ i, c, n }]（擺在家裡的不算） */
  function sellable() {
    const h = home();
    const out = [];
    for (const [i, all] of Object.entries(h?.inv ?? {})) {
      const f = CATALOG_BY_ID[i];
      if (!f) continue;
      const placed = (c) => (h.items ?? []).filter((x) => x.i === i && (x.c ?? 0) === c).length;
      let plain = all;
      for (const [k, n] of Object.entries(h.cinv ?? {})) {
        const [id, c] = k.split('~');
        if (id !== i || !(n > 0)) continue;
        plain -= n;
        const left = n - placed(Number(c));
        if (left > 0 && priceCap(i, Number(c))) out.push({ i, c: Number(c), n: left });
      }
      const left = plain - placed(0);
      if (left > 0 && priceCap(i, 0)) out.push({ i, c: 0, n: left });
    }
    return out.sort((a, b) => isHandmade(b.i) - isHandmade(a.i) || priceCap(b.i, b.c) - priceCap(a.i, a.c));
  }
  function openPick() {
    const list = sellable();
    modal.open(
      t('🛍️ 要賣哪一件？'),
      `${list.length ? '' : `<div class="dex-note mk-c">${t('背包裡沒有可以賣的東西。去「🔨 手作」做一個，或把家裡用不到的家具收進背包。')}</div>`}
       <div class="mk-grid">${list.map((x, k) => `<button type="button" class="mk-it" data-k="${k}">${isHandmade(x.i) ? `<span class="mk-hand">${t('手作')}</span>` : ''}${img(x.i, x.c)}${nameOf(x.i, x.c)}<b>×${x.n}</b></button>`).join('')}</div>
       <div class="mk-c"><div class="dex-note">${t('月票、贊助、活動限定的東西不能賣')}</div><button type="button" class="mini-btn ghost" id="mk-back">${t('回我的小攤')}</button></div>`,
      (body) => {
        body.querySelector('#mk-back').addEventListener('click', openMine);
        for (const b of body.querySelectorAll('[data-k]')) b.addEventListener('click', () => openPrice(list[Number(b.dataset.k)]));
      },
    );
  }
  function openPrice(x) {
    const cap = priceCap(x.i, x.c);
    let p = Math.max(1, Math.round(cap * 0.75));
    modal.open(
      t('🛍️ 賣多少？'),
      `<div class="mk-c">${img(x.i, x.c, 'mk-big')}<div class="mk-name">${nameOf(x.i, x.c)}</div>
       <div class="mk-price"><button type="button" data-d="-1">－</button><span></span><button type="button" data-d="1">＋</button></div>
       <div class="dex-note" id="mk-net"></div><div class="mk-err"></div>
       <div class="yard-opts"><button type="button" class="mini-btn" id="mk-ok">${t('擺上去（上架費 {a} 🌰）', { a: LIST_FEE })}</button><button type="button" class="mini-btn ghost" id="mk-no">${t('換一件')}</button></div></div>`,
      (body) => {
        const draw = () => {
          body.querySelector('.mk-price span').textContent = `${p} 🌰`;
          body.querySelector('#mk-net').textContent = t('最多賣 {a}，賣掉你會拿到 {b}', { a: cap, b: netOfSale(p) });
        };
        draw();
        for (const b of body.querySelectorAll('[data-d]')) {
          // 按住會一直加減，價錢高的不用按很多下
          let timer = 0;
          const step = () => ((p = Math.max(1, Math.min(cap, p + Number(b.dataset.d)))), draw());
          const stop = () => clearInterval(timer);
          b.addEventListener('pointerdown', () => (step(), stop(), (timer = setInterval(() => (body.isConnected ? step() : stop()), 160))));
          for (const e of ['pointerup', 'pointerleave', 'pointercancel']) b.addEventListener(e, stop);
          b.addEventListener('keydown', (e) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), step()));
        }
        body.querySelector('#mk-no').addEventListener('click', openPick);
        body.querySelector('#mk-ok').addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('mkPut', { i: x.i, c: x.c, p });
          btn.disabled = false;
          if (!r?.ok) return void (body.querySelector('.mk-err').textContent = why(r?.reason));
          got(r);
          audio.sfx('ding');
          refreshCamp();
          if (still(body)) openMine();
          if (v.it.length === 1) say(t('🛍️ 開攤了！小攤擺在你的帳篷門口'), 5000);
        });
      },
    );
  }

  /** 走到小攤前按 E */
  async function openStall(tent) {
    if (tent.mine) {
      const r = await net.request('mkMine');
      got(r);
      return openMine();
    }
    const r = await net.request('mkLook', { hid: tent.hid });
    if (!r?.ok) return hud.toast(t('連上伺服器才能用'));
    const title = t('{name} 的小攤', { name: tent.name || t('旅人') });
    if (!r.it.length) return refreshCamp(), say(t('這攤剛好賣完了'));
    modal.open(
      title,
      `<div class="mk-grid">${r.it.map((x) => `<button type="button" class="mk-it" data-id="${x.id}">${x.by ? `<span class="mk-hand">${t('手作')}</span>` : ''}${img(x.i, x.c)}${nameOf(x.i, x.c)}<b>${x.p} 🌰</b></button>`).join('')}</div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-id]')) b.addEventListener('click', () => openBuy(tent, title, r.it.find((x) => x.id === Number(b.dataset.id))));
      },
    );
  }
  function openBuy(tent, title, x) {
    const less = x.p - (coins() ?? 0);
    const f = CATALOG_BY_ID[x.i];
    modal.open(
      title,
      `<div class="mk-c">${img(x.i, x.c, 'mk-big')}<div class="mk-name">${nameOf(x.i, x.c)}</div>${x.by ? `<div><span class="mk-stamp">${t('{name} 手作', { name: esc(x.by) })}</span></div>` : ''}
       <div class="dex-note">${isHandmade(x.i) ? t('小舖買不到，手作才有') : t('小舖賣 {n} 🌰', { n: f.price })}</div><div class="mk-price"><span>${x.p} 🌰</span></div><div class="mk-err">${less > 0 ? t('松果還差 {n} 顆', { n: less }) : ''}</div>
       <div class="yard-opts"><button type="button" class="mini-btn" id="mk-buy" ${less > 0 ? 'disabled' : ''}>${t('買下來')}</button><button type="button" class="mini-btn ghost" id="mk-no">${t('再看看')}</button></div></div>`,
      (body) => {
        body.querySelector('#mk-no').addEventListener('click', () => openStall(tent));
        body.querySelector('#mk-buy').addEventListener('click', async (e) => {
          const btn = e.currentTarget;
          btn.disabled = true;
          const r = await net.request('mkBuy', { hid: tent.hid, id: x.id, p: x.p });
          if (!r?.ok) {
            body.querySelector('.mk-err').textContent = why(r?.reason);
            btn.disabled = ['gone', 'net', 'max', 'account', 'young', 'noTent', 'closed'].includes(r?.reason);
            return;
          }
          got(r);
          audio.sfx('bell');
          if (still(body)) modal.close();
          refreshCamp();
          say(t('🛍️ 買到「{name}」了！在帳篷的家具背包裡', { name: nameOf(x.i, x.c) }), 5000);
        });
      },
    );
  }

  /** 你不在的時候賣掉的 */
  function openPay() {
    const list = v.pay;
    if (!list.length) return;
    const sum = list.reduce((a, x) => a + x.g, 0);
    const pay = async (e) => {
      e.currentTarget.disabled = true; // 按一次就好
      modal.close();
      const r = await net.request('mkClaim');
      v.pay = [];
      if (r?.ok) audio.sfx('bell');
    };
    modal.open(
      t('🛍️ 你不在的時候，賣掉 {n} 件', { n: list.length }),
      `${list
        .slice(-8)
        .reverse()
        .map((x) => `<div class="mk-row">${img(x.i, x.c)}<div>${nameOf(x.i, x.c)}<br>${t('{name} 買走了', { name: esc(x.n) })}</div><b>+${x.g} 🌰</b></div>`)
        .join('')}<div class="mk-c"><div class="dex-note" style="margin-top:10px">${t('市集收 1 成，已經扣掉了')}</div><div class="mk-price"><span>+${sum} 🌰</span></div><button type="button" class="mini-btn" id="mk-get">${t('收下')}</button></div>`,
      (body) => body.querySelector('#mk-get').addEventListener('click', pay),
    );
  }
  const payWhenFree = (left = 200) => {
    if (!v.pay.length || left <= 0) return;
    if (document.getElementById('login-card') || modal.isOpen) return void setTimeout(payWhenFree, 1500, left - 1);
    openPay();
  };
  async function refresh() {
    const r = await net.request('mkMine');
    if (!r?.ok) return;
    got(r);
    hud.setGoState({ market: r.open });
    if (r.pay.length) setTimeout(payWhenFree, 5000);
    if (r.open && r.tent && told !== r.key) {
      told = r.key;
      afterKid(90, () => tipOnce(`mk_${r.key}`, t('🛍️ 週末市集開始了！點「🧭 去哪裡 → 逛市集」，可以擺攤，也可以去買')));
    }
  }
  net.on('mkSold', ({ i, c, g, name }) => {
    audio.sfx('bell');
    say(t('🛍️ {name} 買走了你的「{item}」，+{n} 🌰', { name, item: nameOf(i, c), n: g }), 5000);
    net.request('mkMine').then((r) => {
      got(r);
      refreshCamp();
      if (modal.isOpen && document.getElementById('mk-shelf')) openMine(); // 正在看自己的攤：跟著更新
    });
  });
  // 連上線問一次，之後每 5 分鐘看一次（開市、收攤）
  let at = -1e9;
  setInterval(() => {
    if (!net.online) return void (at = -1e9);
    if (performance.now() - at < 5 * 60e3) return;
    at = performance.now();
    refresh();
  }, 4000);
  return {
    openMarket,
    openMine: () => openStall({ mine: true }),
    openStall,
    refresh,
    get v() {
      return v;
    },
  };
}
