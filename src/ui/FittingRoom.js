import { WEAR_SETS, OUTFITS, OUTFIT_BY_ID, okC, isPaintC, paintC, paintOfC, HAIR_PALETTE } from '../game/outfits.js';
import { kiteFish, kiteC, GOLD } from '../game/kite.js';
import { POT_FLOWERS, POT_STEP } from '../game/potHat.js'; // 🪴
import { FISH } from '../fishing/fishData.js';
import { isOpen } from '../game/dailySpecial.js';
import { newMark, markSeen } from './newBadge.js';
import { t } from '../i18n/i18n.js';

/**
 * 👒 試衣間（作者 12/23「造型改成像衣櫃，能搭配帽子、頭髮、衣服等等再去買」「分類要有例如圍巾，跟現在類似，好找」）
 *   就是衣櫃：沒買的也能先穿在身上看（只有自己看得到），搭好了最後「一起買」；離開就換回原本的
 *   圖片是先拍好的小圖檔（public/pics/o，scripts/pics/run.py），不在手機上現場畫
 */
/** 上面那排分類（順序、名字都短一點，手機兩排放得下） */
const TABS = [
  ['head', '👒', '帽子'], ['neck', '🧣', '圍巾'], ['coat', '👗', '衣服'], ['hair', '💇', '頭髮'], ['clip', '📎', '髮夾'], ['face', '😊', '臉部'], ['set', '✨', '整套'],
  ['back', '🎒', '背後'], ['hand', '✋', '手拿'], ['feet', '👟', '鞋子'], ['apron', '🍳', '圍裙'], ['body', '🐾', '外型'], ['rod', '🎣', '釣竿'],
];
const SETS = [['heart', '💖 愛心魔法少女'], ['chef', '👨‍🍳 廚師套裝'], ['detective', '🔍 偵探組'], ['watson', '🩺 助手組'], ['maid', '🎀 女僕裝'], ['ennichi', '🏮 緣日'], ['straw', '🍓 草莓蛋糕'], ['hanfu', '🌸 櫻花漢服'], ['mermaid', '🧜‍♀️ 珍珠人魚'], ['seaprince', '👑 小海王子'], ['school', '⚓ 水手學院'], ['duffel', '🧥 冬日牛角扣'], ['stroll', '👜 春日散步'], ['rain', '☂️ 雨天'], ['robot', '🤖 紙箱機器人'], ['parrot', '🦜 鸚鵡'], ['florist', '💐 花店'], ['bouquet', '💐 花束'], ['painter', '🎨 小畫家']];
const hex = (n) => `#${(n >>> 0).toString(16).padStart(6, '0')}`;
const pic = (id, c = 0) => `/pics/o/${id}${c && !isPaintC(c) && !OUTFIT_BY_ID[id]?.fishPick && !OUTFIT_BY_ID[id]?.grow ? `~${c}` : ''}.webp`;

export class FittingRoom {
  /** d：main.js 給的東西（look()、slot()、coins()、pearls()、apply()、redraw()、request()…） */
  constructor(d) {
    this.d = d;
    this.kind = 'all';
    this.filter = 'all';
    this.part = 0; // 🎨 假髮選色：0＝頭髮、1＝髮飾
    this.trying = {}; // 部位 → { id, c }（還沒買的，只有自己看得到）
    this.bare = {}; // 試穿整套時先脫掉的部位（買了才真的脫，沒買離開就穿回來）
    this.hist = [];
    this.tidy = null; // 🗑️ 作者整理衣櫃：勾起來要拿掉的（Set）；null＝沒在整理
    this.info = { sets: [], pass: false, looks: new Map() };
  }

  /** 進衣櫃：問伺服器現在月票賣哪些、我的搭配 */
  async enter(tryId = null, keep = null) {
    this.tidy = null;
    this.trying = { ...keep?.trying }; // 從小舖來回逛：剛剛試穿的還在身上
    this.bare = { ...keep?.bare };
    this.hist = [];
    if (Object.keys(this.trying).length) this.d.apply();
    this.kind = 'all';
    this.filter = 'all';
    if (tryId && this.shown().wear[OUTFIT_BY_ID[tryId]?.slot] !== tryId) setTimeout(() => this.tap(tryId), 0); // 從小舖新品點進來：直接試穿那一件
    const r = await this.d.request('fitInfo', {});
    if (!r?.ok) return;
    this.info = { pot: r.pot, toss: r.toss, sets: r.sets ?? [], pass: !!r.pass, looks: new Map((r.looks ?? []).map((x) => [x.id, x.price])) };
    this.d.redraw();
  }
  /** 離開：試穿的都脫掉 */
  leave() {
    const had = Object.keys(this.trying).length;
    this.trying = {};
    this.bare = {};
    this.hist = [];
    if (had) this.d.apply();
  }
  /** 現在身上看起來的樣子（自己的＋試穿的） */
  shown() {
    const lk = this.d.look();
    const wear = { ...(lk.wear ?? {}) };
    const wearC = { ...(lk.wearC ?? {}) };
    for (const s of Object.keys(this.bare)) delete wear[s];
    for (const [s, x] of Object.entries(this.trying)) (wear[s] = x.id), (wearC[x.id] = x.c);
    return { wear, wearC };
  }
  #owns(o) {
    return !!this.d.look().outfits?.includes(o.id);
  }
  #price(o) {
    return o.src === 'fish' ? o.price : this.info.looks.get(o.id) ?? 0;
  }
  /** 現在買得到的（開賣了、沒下架） */
  #sale(o) {
    if (o.gone || o.hold) return false;
    if (o.src === 'fish') return o.price > 0 && isOpen(o);
    return this.info.looks.has(o.id);
  }
  #list(slot) {
    const all = OUTFITS.filter((o) => o.slot === slot && (this.#owns(o) || this.#sale(o)));
    const coins = this.d.coins();
    const f = this.filter;
    return all
      .filter((o) => (f === 'own' ? this.#owns(o) : f === 'can' ? !this.#owns(o) && this.#price(o) <= coins : f === 'pass' ? o.src !== 'fish' && this.#sale(o) : true))
      .map((o, i) => [o, (newMark(o).cls ? 0 : this.#owns(o) ? 1 : 2) * 1000 + i])
      .sort((a, b) => a[1] - b[1])
      .map(([o]) => o);
  }
  #colsOwned(o) {
    return this.#owns(o) && o.colors ? this.d.ownCols(o) : [];
  }

  // ---------- 畫面 ----------
  tabs() {
    const cur = this.d.slot();
    const { wear } = this.shown();
    const has = (s) => s === 'set' || s === 'body' || s === 'rod' || OUTFITS.some((o) => o.slot === s && (this.#owns(o) || this.#sale(o)));
    return `<div class="fit-tabs">${TABS.filter(([s]) => has(s))
      .map(([s, ic, zh]) => {
        const nw = OUTFITS.some((o) => o.slot === s && !this.#owns(o) && this.#sale(o) && newMark(o).cls);
        return `<button type="button" data-slot="${s}" class="${s === cur ? 'on' : ''}"><i>${ic}</i><span>${t(zh)}</span>${wear[s] ? '<u></u>' : ''}${nw ? '<b class="fit-new"></b>' : ''}</button>`;
      })
      .join('')}<button type="button" class="fit-clear" data-fitoff${Object.keys(wear).length ? '' : ' disabled'} aria-label="${t('🧺 全身卸下')}"><i>🧺</i><span>${t('全卸下')}</span></button></div>`; // 作者 12/30 20:07、20:11
  }
  #card(o, shown) {
    const on = shown.wear[o.slot] === o.id;
    const own = this.#owns(o);
    const c = on ? shown.wearC[o.id] | 0 : this.d.look().wearC?.[o.id] | 0;
    const mine = this.#colsOwned(o);
    const cut = this.tidy?.has(o.id);
    const tryIt = on && this.trying[o.slot]?.id === o.id;
    const nm = own ? { cls: '', tag: '' } : newMark(o);
    const price = `${this.#price(o).toLocaleString()}${o.pearl ? `＋🫧${o.pearl}` : ''}`;
    const line = cut ? t('🗑️ 要拿掉') : tryIt ? t('試穿中') : on ? t('穿著') : own ? t('✔ 有') : `${o.src === 'fish' ? '🌰' : '🎫'} ${price}`;
    const cols = on && o.colors
      ? `<span class="wd-cols">${o.colors.map((cc, i) => `<button type="button" class="wd-col${c === i ? ' on' : ''}${own && !mine.includes(i) ? ' buy' : ''}" data-fcol="${i}" data-id="${o.id}" style="background:${this.d.sw(o, cc)}" aria-label="${t(o.czh?.[i] ?? '')}"></button>`).join('')}</span>`
      : o.colors ? `<small class="fit-cn">🎨 ${o.colors.length}</small>` : o.paint ? `<small class="fit-cn">🎨</small>` : ''; // 💇 假髮自己選色
    return `<div role="button" tabindex="0" class="fit-card${cut ? ' cut' : ''}${on ? ' on' : ''}${own ? ' own' : ''}${nm.cls}" data-fit="${o.id}">${nm.tag}<img src="${pic(o.id, c)}" alt="" loading="lazy" width="88" height="88"><i class="fit-ic" hidden>${o.icon}</i><b>${t(o.zh)}</b><em>${line}</em>${cols}</div>`;
  }
  /** 🎨 12/24 現在戴的假髮：自己選髮色、髮飾的顏色（像釣竿的調色盤；單色） */
  #paint(slot, shown) {
    const o = slot === 'hair' ? OUTFIT_BY_ID[shown.wear.hair] : null;
    if (!o?.paint) return '';
    const c = shown.wearC[o.id] | 0;
    const now = isPaintC(c) ? paintOfC(c) : { rgb: o.c1, acc: -1 };
    if (o.paint < 2) this.part = 0;
    const two = this.part ? (now.acc < 0 ? o.c2 : HAIR_PALETTE[now.acc]) : now.rgb;
    const accNow = now.acc < 0 ? o.c2 : HAIR_PALETTE[now.acc];
    const head = o.paint > 1
      ? `<div class="hp-parts">${[[t('頭髮'), now.rgb], [t('髮飾'), accNow]].map(([zh, col], i) => `<button type="button" data-hpart="${i}" class="${this.part === i ? 'on' : ''}"><i style="background:${hex(col)}"></i>${zh}</button>`).join('')}</div>`
      : `<b>${t('🎨 選髮色')}</b>`;
    return `<div class="hair-paint"><div class="hp-top">${head}<button type="button" class="hp-reset" data-hreset${c ? '' : ' disabled'}>${t('↺ 原本的顏色')}</button></div>
      <div class="hp-pal">${HAIR_PALETTE.map((x, i) => `<button type="button" data-hcol="${i}" class="${x === two ? 'on' : ''}" style="background:${hex(x)}" aria-label="${hex(x)}"></button>`).join('')}</div>
      ${this.part ? '' : `<label class="hp-free">${t('🎨 其他顏色')}<input type="color" data-hfree value="${hex(now.rgb)}"></label>`}</div>`;
  }
  /** 🪁 魚風箏放哪一條：自己釣過的魚（有異色也能選） */
  #kite(slot, shown) {
    const o = slot === 'hand' ? OUTFIT_BY_ID[shown.wear.hand] : null;
    if (!o?.fishPick) return '';
    const c = shown.wearC[o.id] | 0;
    const mine = (this.d.fishes?.() ?? []).filter((k) => k !== kiteC(GOLD)); // 一般的金魚就是第一格
    return `<div class="hair-paint kite-pick"><b>${t('🪁 放哪一條魚？自己釣過的都能放')}</b>
      <div class="kp-row">${[0, ...mine].map((k) => {
        const [i, sh] = kiteFish(k);
        return `<button type="button" data-kite="${k}" class="${k === c ? 'on' : ''}" aria-label="${FISH[i].name}">${k ? `<img src="/pics/b/fish${i}${sh ? '~s' : ''}.webp" alt="" loading="lazy" width="54" height="54">` : `<img src="${pic(o.id)}" alt="" width="54" height="54">`}<small>${sh ? '✨' : ''}${FISH[i].name}</small></button>`;
      }).join('')}</div>
      ${mine.length ? '' : `<small>${t('🎣 釣到魚就會出現在這裡')}</small>`}</div>`;
  }
  /** 🪴 盆栽帽長到哪、開花後換種子 */
  #pot(slot, shown) {
    const o = slot === 'head' ? OUTFIT_BY_ID[shown.wear.head] : null;
    if (!o?.grow || !this.#owns(o)) return '';
    const c = this.d.look().wearC?.[o.id] | 0;
    const m = this.info.pot?.m ?? 0;
    const end = POT_STEP.at(-1);
    const done = c >= 4;
    const say = done ? t('🎉 開花了！是{f}', { f: t(POT_FLOWERS[c - 4]) }) : t('🪴 戴著就會長大，再 {n} 分鐘開花', { n: Math.max(1, end - m) });
    return `<div class="hair-paint pot-grow"><b>${say}</b><div class="grow-bar"><i style="width:${done ? 100 : Math.round((Math.max(m, POT_STEP[c]) / end) * 100)}%"></i></div>
      ${done ? `<button type="button" class="help-manual-btn" data-potswap>${t('🌼 換一顆種子（1 朵野花）')}</button>` : ''}</div>`;
  }
  async potSwap() {
    if (this._busy) return;
    this._busy = true;
    const r = await this.d.request('potSwap', {});
    this._busy = false;
    if (!r?.ok) return this.d.toast(r?.reason === 'flower' ? t('🌼 還沒有野花，去草地上採一朵吧') : t('沒弄成，再試一次吧'));
    this.info.pot = r.pot;
    this.d.potted(r);
    this.d.toast(t('🌱 種下新種子，這次會開什麼花呢'));
    this.#done();
  }
  /** 換假髮的顏色；live＝手指還在色盤上拖，先不存、不重畫清單 */
  hairColor({ rgb = null, acc = null, reset = false }, live = false) {
    const shown = this.shown();
    const o = OUTFIT_BY_ID[shown.wear.hair];
    if (!o?.paint) return;
    const c0 = shown.wearC[o.id] | 0;
    const now = isPaintC(c0) ? paintOfC(c0) : { rgb: o.c1, acc: -1 };
    const c = reset ? 0 : paintC(rgb ?? now.rgb, acc ?? now.acc);
    if (!live) return this.color(o.id, c);
    if (performance.now() - (this._liveAt ?? 0) < 90) return;
    this._liveAt = performance.now();
    if (this.trying.hair) this.trying.hair.c = c;
    else this.d.look().wearC = { ...(this.d.look().wearC ?? {}), [o.id]: c };
    this.d.apply();
  }
  render() {
    const slot = this.d.slot();
    const shown = this.shown();
    let body = '';
    let kinds = '';
    if (slot === 'set') body = this.#setPage(shown);
    else {
      const list = this.#list(slot);
      const groups = new Map();
      for (const o of list) {
        const k = this.d.kindOf(o);
        if (!groups.has(k)) groups.set(k, []);
        groups.get(k).push(o);
      }
      const ks = [...groups.keys()].sort((a, b) => a - b);
      if (this.kind !== 'all' && !ks.includes(this.kind)) this.kind = 'all';
      const name = (k) => (this.d.kinds[k] ? `${this.d.kinds[k][0]} ${t(this.d.kinds[k][1])}` : `✨ ${t('其他')}`);
      kinds = ks.length > 1 ? `<button type="button" data-kind="all" class="${this.kind === 'all' ? 'on' : ''}">${t('全部')}</button>${ks.map((k) => `<button type="button" data-kind="${k}" class="${this.kind === k ? 'on' : ''}">${name(k)}</button>`).join('')}` : '';
      const grid = (os) => `<div class="fit-grid">${os.map((o) => this.#card(o, shown)).join('')}</div>`;
      if (!list.length) body = `<div class="dex-note wd-empty">${this.filter === 'all' ? t('這一類還沒有造型，看看其他分類，或去圖鑑看怎麼拿') : t('這裡沒有符合的，換一個條件看看')}</div>`;
      else if (this.kind !== 'all') body = grid(groups.get(this.kind));
      else body = grid(ks.flatMap((k) => groups.get(k))); // 同一種排在一起
    }
    const fl = [['all', t('都看')], ['own', t('我有的')], ['can', t('買得起')], ...(this.info.looks.size ? [['pass', t('🎫 月票')]] : [])];
    const flt = slot === 'set' ? '' : `<div class="fit-kinds">${kinds}<select data-flt aria-label="${t('篩選')}" class="${this.filter === 'all' ? '' : 'on'}">${fl.map(([id, zh]) => `<option value="${id}"${this.filter === id ? ' selected' : ''}>${zh}</option>`).join('')}</select></div>`;
    return `${this.tabs()}${this.#paint(slot, shown)}${this.#kite(slot, shown)}${this.#pot(slot, shown)}${flt}${body}<button type="button" class="help-manual-btn wd-all" id="wd-all">${t('📖 看還沒拿到的造型')}</button>${this.#tidyBtn()}${this.#bar()}`;
  }
  /** 🗑️ 作者帳號才有：整理衣櫃 */
  #tidyBtn() {
    if (this.info.toss === undefined || this.tidy) return '';
    return `<button type="button" class="help-manual-btn wd-all" data-tidy>${t('🗑️ 整理衣櫃（作者）')}</button>${this.info.toss ? `<button type="button" class="help-manual-btn wd-all" data-tossback>${t('↩ 拿回丟掉的 {n} 件', { n: this.info.toss })}</button>` : ''}`;
  }
  async #toss(d) {
    if (this._busy) return;
    this._busy = true;
    const r = await this.d.request('tossLooks', d);
    this._busy = false;
    if (!r?.ok) return this.d.toast(t('沒弄成，再試一次吧'));
    this.info.toss = r.toss;
    this.tidy = null;
    this.hist = [];
    this.d.bought(r);
    this.d.toast(d.back ? t('↩ 拿回 {n} 件', { n: r.n }) : t('🗑️ 拿掉 {n} 件了', { n: r.n }));
    this.#done();
  }
  #setPage(shown) {
    const mine = Array.from({ length: WEAR_SETS }, (_, i) => i)
      .map((i) => {
        const s = this.info.sets[i];
        if (!s) return `<button type="button" class="fit-save" data-save="${i}">＋<small>${t('存現在這套')}</small></button>`;
        const os = Object.entries(s.wear).slice(0, 4);
        return `<div class="fit-save has"><button type="button" data-useset="${i}" aria-label="${t('穿這套')}">${os.map(([, id]) => `<img src="${pic(id, s.wearC?.[id] | 0)}" alt="">`).join('')}</button><button type="button" class="fit-x" data-delset="${i}" aria-label="${t('刪掉')}">✕</button></div>`;
      })
      .join('');
    const sets = SETS.map(([set, zh]) => {
      const os = this.#setItems(set);
      if (os.length < 2) return '';
      const left = os.filter((o) => !this.#owns(o)).reduce((s, o) => s + this.#price(o), 0);
      const on = os.every((o) => shown.wear[o.slot] === o.id);
      return `<button type="button" class="fit-set${on ? ' on' : ''}" data-tryset="${set}"><span>${os.slice(0, 5).map((o) => `<img src="${pic(o.id)}" alt="" loading="lazy">`).join('')}</span><b>${t(zh)}</b><em>${left ? `${os.some((o) => o.src !== 'fish') ? '🎫' : '🌰'} ${left.toLocaleString()}` : t('✔ 有')}</em></button>`;
    }).join('');
    return `<div class="wd-gh">${t('💾 我的搭配')}</div><div class="fit-saves">${mine}</div><div class="wd-gh">${t('✨ 點一下試穿整套')}</div><div class="fit-sets">${sets}</div>`;
  }
  #setItems(set) {
    const seen = new Set();
    return OUTFITS.filter((o) => o.set === set && (this.#owns(o) || this.#sale(o)) && !o.gone && !seen.has(o.slot) && seen.add(o.slot));
  }
  /** 🍳🪄 有特殊動作的套裝：買之前先講清楚「穿幾件會怎樣」（作者 12/24「在小舖購買要有提醒文字」） */
  #actTip(os) {
    const w = this.shown().wear;
    const id = (sl) => String(w[sl] ?? '').split('~')[0];
    const line = (txt, has) => `<p class="fit-tip">${txt}<i>${t('現在 {n}／3 件', { n: has.filter(Boolean).length })}</i></p>`;
    if (os.some((o) => o.set === 'chef')) return line(t('🍳 穿 1 件：煮料理會翻炒、用烤箱會端烤盤；3 件一起穿：頭上再冒 👨‍🍳✨'), [id('head') === 'chef_hat', id('coat') === 'chef_coat', OUTFIT_BY_ID[id('apron')]?.set === 'chef']);
    if (os.some((o) => o.st === 'parrotCape')) return `<p class="fit-tip">${t('🦜 說話時，帽子上的鸚鵡會學你最後幾個字；戴別的帽子，連帽會收起來')}</p>`;
    if (os.some((o) => o.kind === 'bugsuit')) return `<p class="fit-tip">${t('🐛 坐著不動 10 秒會結成蛹，站起來變蝴蝶 1 分鐘，再變回毛毛蟲')}</p>`;
    if (os.some((o) => o.st === 'raincoat')) return `<p class="fit-tip">${t('🌧️ 穿雨衣按「💃 跳舞」：頭上會下雨、小青蛙陪你踩水，雨停了有彩虹；拿雨傘、跟朋友一起跳更好玩')}</p>`;
    if (os.some((o) => o.kind === 'kite')) return `<p class="fit-tip">${t('🪁 在戶外會飛起來：跑步飛更高、跳一下會翻圈，朋友也在旁邊放會互相追。買一次，釣過的魚都能換')}</p>`;
    if (os.some((o) => o.grow)) return `<p class="fit-tip">${t('🪴 戴著累積 30 分鐘，會從種子長到開花；開花後可以換種子再長')}</p>`;
    if (os.some((o) => o.kind === 'foil')) return `<p class="fit-tip">${t('🎈 走路會往後飄、跳一下往上彈、跳舞會跟著搖')}</p>`; // 12/29 作者「可」
    // 👘🍓🎓 12/29 月票造型的小特效（scene/wafuShow、sweetShow、springShow、schoolShow）
    const ids = new Set(os.map((o) => o.id));
    const fx = [
      ids.has('kimono_red') && t('👘 小外套：站著不動會飄下花瓣，按「🙇 鞠躬」飛起一圈；朋友也穿和風，一起鞠躬花瓣更多'),
      ids.has('haori_navy') && t('🍃 羽織：跑步停下來，腳邊會掃過一陣風和竹葉'),
      (ids.has('zori_red') || ids.has('geta_navy')) && t('🩴 草履走路會掉花瓣；木屐會掉竹葉，還有喀喀聲'),
      ids.has('st_dress') && t('🍰 洋裝：按「💕 比愛心」會轉圈飛出草莓；朋友也穿草莓，一起比愛心會冒出小蛋糕'),
      ids.has('st_over') && t('🍓 吊帶褲：採集的時候，口袋會蹦出草莓'),
      ids.has('sc_blazer') && t('📖 西裝外套：按「🤔 想一想」會浮出一本書和羽毛筆；朋友也穿，一起想會多一圈蠟燭'),
      ids.has('hf_dress') && t('🌸 襦裙：坐下來，身邊會落一圈櫻花'),
      ids.has('hf_robe') && t('🎋 書生長衫：坐下來會展開摺扇，飄出竹葉'),
      ids.has('fl_basket') && t('🧺 提著走路，會飄下花瓣'),
      ids.has('mm_dress') && t('🧜‍♀️ 人魚裝：釣到魚會冒出泡泡和小珍珠，走路尾巴後面也有泡泡'),
    ].filter(Boolean);
    if (fx.length) return fx.map((x) => `<p class="fit-tip">${x}</p>`).join('');
    if (os.some((o) => o.set === 'heart')) return line(t('🪄 穿洋裝：拜拜會變魔法；3 件一起穿：會飄起來射出光'), [id('coat') === 'hm_dress', id('clip') === 'hm_clip', id('hand') === 'hm_wand']);
    if (os.some((o) => o.set === 'robot')) return `<p class="fit-tip">${t('🤖 跳舞、拜拜時燈會亮；朋友也穿，站在一起會一起嗶嗶閃。穿身體時背包、圍巾會先收起來')}</p>`;
    return '';
  }
  /** 下面那條：還沒買的一起買 */
  #bar() {
    if (this.tidy) {
      const n = this.tidy.size;
      return `<div class="fit-bar"><div><b>${t('🗑️ 點不要的造型')}</b><small>${t('勾了 {n} 件，之後還能拿回來', { n })}</small></div><button type="button" class="sub" data-tidyoff>${t('取消')}</button><button type="button" data-tossgo${n ? '' : ' disabled'}>${t('拿掉')}</button></div>`;
    }
    const os = Object.values(this.trying).map((x) => OUTFIT_BY_ID[x.id]);
    if (!os.length) return '';
    const need = os.filter((o) => o.src !== 'fish' && !this.info.pass);
    const buy = os.filter((o) => !need.includes(o));
    const sum = buy.reduce((s, o) => s + this.#price(o), 0);
    const pearl = buy.reduce((s, o) => s + (o.pearl ?? 0), 0);
    const short = sum - this.d.coins();
    const names = os.map((o) => `${need.includes(o) ? '🎫' : ''}${t(o.zh)}`).join(t('、'));
    const btn = !buy.length
      ? `<button type="button" data-needpass>${t('🎫 看月票')}</button>`
      : short > 0 ? `<button type="button" disabled>${t('還差 {n} 🌰', { n: short.toLocaleString() })}</button>`
        : `<button type="button" data-buyall>${os.length > 1 ? t('一起買') : t('買')} 🌰 ${sum.toLocaleString()}${pearl ? `＋🫧${pearl}` : ''}</button>`;
    return `<div class="fit-bar">${this.#actTip(os)}<div><b>${t('還沒買 {n} 件', { n: os.length })}</b><small>${names}</small></div>${btn}</div>`;
  }

  // ---------- 動作 ----------
  #keep() {
    const lk = this.d.look();
    this.hist.push({ wear: { ...(lk.wear ?? {}) }, wearC: { ...(lk.wearC ?? {}) }, trying: structuredCloneSafe(this.trying), bare: { ...this.bare } });
    if (this.hist.length > 20) this.hist.shift();
  }
  #setMine(wear, wearC) {
    const lk = this.d.look();
    lk.wear = wear;
    lk.wearC = { ...(lk.wearC ?? {}), ...(wearC ?? {}) };
    this.d.request('wearAll', { wear, wearC: lk.wearC });
  }
  tap(id) {
    const o = OUTFIT_BY_ID[id];
    if (!o) return;
    if (this.tidy) {
      if (!this.#owns(o)) return this.d.toast(t('這件你還沒有'));
      this.tidy[this.tidy.has(id) ? 'delete' : 'add'](id);
      return this.d.redraw();
    }
    markSeen(id);
    this.#keep();
    const lk = this.d.look();
    const on = this.shown().wear[o.slot] === id;
    if (on && this.trying[o.slot]) delete this.trying[o.slot];
    else if (on) {
      const w = { ...lk.wear };
      delete w[o.slot];
      this.#setMine(w);
    } else if (this.#owns(o)) {
      delete this.trying[o.slot];
      delete this.bare[o.slot];
      this.#setMine({ ...(lk.wear ?? {}), [o.slot]: id });
    } else this.trying[o.slot] = { id, c: o.grow ? 4 : 0 }; // 🪴 試戴先看開花的樣子
    this.#done();
  }
  color(id, c) {
    const o = OUTFIT_BY_ID[id];
    if (!okC(o, c)) return;
    this.#keep();
    if (this.#owns(o) && (o.src !== 'fish' || o.fishPick || this.#colsOwned(o).includes(c))) {
      delete this.trying[o.slot];
      delete this.bare[o.slot];
      this.#setMine({ ...(this.d.look().wear ?? {}), [o.slot]: id }, { [id]: c });
    } else this.trying[o.slot] = { id, c };
    this.#done();
  }
  /** 換整套（作者 12/24「換整套應該把其他周邊移除」）：上一套的圍裙、手拿、鞋子⋯全部脫掉，只留頭髮和臉部造型 */
  trySet(set) {
    this.#keep();
    const lk = this.d.look();
    const wear = { ...(lk.wear ?? {}) };
    const items = this.#setItems(set);
    const stay = (id) => OUTFIT_BY_ID[id]?.slot === 'hair' || (OUTFIT_BY_ID[id]?.slot === 'face' && !OUTFIT_BY_ID[id].set);
    const inSet = new Set(items.map((o) => o.slot));
    for (const [s, x] of Object.entries(this.trying)) if (!stay(x.id)) delete this.trying[s];
    this.bare = {};
    const off = Object.keys(wear).filter((s) => !inSet.has(s) && !stay(wear[s]));
    if (items.every((o) => this.#owns(o))) for (const s of off) delete wear[s]; // 整套都是自己的 → 真的脫掉
    else for (const s of off) this.bare[s] = 1; // 只是試穿 → 先藏起來，沒買離開會穿回來
    let mine = items.length > 0 && !Object.keys(this.bare).length && off.length > 0;
    for (const o of items) {
      if (this.#owns(o)) (wear[o.slot] = o.id), delete this.trying[o.slot], (mine = true);
      else this.trying[o.slot] = { id: o.id, c: o.grow ? 4 : 0 };
    }
    if (mine) this.#setMine(wear);
    this.#done();
  }
  undo() {
    const h = this.hist.pop();
    if (!h) return;
    this.trying = h.trying;
    this.#setMine(h.wear, h.wearC);
    this.bare = h.bare;
    this.#done();
  }
  off() {
    const n = Object.keys(this.shown().wear).length;
    if (!n) return;
    this.#keep();
    this.trying = {};
    this.bare = {};
    this.#setMine({});
    this.d.toast(t('🧺 卸下 {n} 件了，按「↺ 上一步」可以穿回來', { n }));
    this.#done();
  }
  #done() {
    if (!Object.keys(this.trying).length) this.bare = {}; // 沒有在試穿了 → 自己的衣服穿回來
    this.d.apply();
    this.d.sfx('tap');
    this.d.redraw();
  }
  async buyAll() {
    if (this._busy) return;
    const items = Object.values(this.trying).filter((x) => OUTFIT_BY_ID[x.id].src === 'fish' || this.info.pass);
    const os = items.map((x) => OUTFIT_BY_ID[x.id]);
    const price = os.reduce((s, o) => s + this.#price(o), 0);
    const ok = await this.d.ask({ icon: '👒', name: os.map((o) => t(o.zh)).join(t('、')), price, coins: this.d.coins(), img: items.length === 1 ? pic(items[0].id, items[0].c) : '', desc: items.length > 1 ? t('{n} 件一起買，買了永久是你的', { n: items.length }) : t('買了永久是你的') });
    if (!ok) return;
    this._busy = true;
    const r = await this.d.request('buyLooks', { items });
    this._busy = false;
    if (!r?.ok) return this.d.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'pearl' ? t('🫧 珍珠不夠喔') : r?.reason === 'needPass' ? t('🎫 這個要有月票才能買') : t('沒買成，再試一次吧'));
    this.d.bought(r);
    for (const x of items) if (this.trying[OUTFIT_BY_ID[x.id].slot]?.id === x.id) delete this.trying[OUTFIT_BY_ID[x.id].slot];
    this.hist = [];
    if (Object.keys(this.bare).length) {
      const w = { ...this.d.look().wear }; // 整套買了 → 試穿時脫掉的那些真的脫掉
      for (const s of Object.keys(this.bare)) if (!items.some((x) => OUTFIT_BY_ID[x.id].slot === s)) delete w[s];
      this.bare = {};
      this.#setMine(w);
    }
    this.d.apply();
    this.d.sfx('bell');
    this.d.toast(t('👒 買到 {n} 件，已經穿上了！', { n: items.length }));
    this.d.redraw();
  }
  async #saved(d) {
    if (!d.del && Object.keys(this.trying).length) return this.d.toast(t('還有試穿的沒買，買了才能存'));
    const r = await this.d.request('wearSet', d);
    if (!r?.ok) return this.d.toast(r?.reason === 'empty' ? t('先穿一件再存喔') : t('沒存成，再試一次吧'));
    this.info.sets = r.sets;
    if (!d.del) this.d.toast(t('💾 存好了，點一下就能換這套'));
    this.d.redraw();
  }
  #useSet(i) {
    const s = this.info.sets[i];
    if (!s) return;
    this.#keep();
    this.trying = {};
    this.bare = {};
    this.#setMine({ ...s.wear }, Object.fromEntries(Object.values(s.wear).map((id) => [id, s.wearC?.[id] | 0])));
    this.#done();
  }

  bind(body) {
    for (const im of body.querySelectorAll('.fit-card > img')) im.addEventListener('error', () => ((im.hidden = true), (im.nextElementSibling.hidden = false)), { once: true }); // 圖讀不到就顯示小圖示
    body.querySelectorAll('[data-kind]').forEach((b) => b.addEventListener('click', () => ((this.kind = b.dataset.kind === 'all' ? 'all' : Number(b.dataset.kind)), this.d.redraw())));
    body.querySelector('[data-flt]')?.addEventListener('change', (e) => ((this.filter = e.target.value), this.d.redraw()));
    body.querySelectorAll('[data-fcol]').forEach((b) => b.addEventListener('click', (e) => (e.stopPropagation(), this.color(b.dataset.id, Number(b.dataset.fcol)))));
    body.querySelector('[data-potswap]')?.addEventListener('click', () => this.potSwap()); // 🪴
    body.querySelectorAll('[data-kite]').forEach((b) => b.addEventListener('click', () => this.color(this.shown().wear.hand, Number(b.dataset.kite)))); // 🪁
    body.querySelector('.kp-row .on')?.scrollIntoView({ block: 'nearest', inline: 'center' });
    // 🎨 假髮選色
    body.querySelectorAll('[data-hpart]').forEach((b) => b.addEventListener('click', () => ((this.part = Number(b.dataset.hpart)), this.d.redraw())));
    body.querySelectorAll('[data-hcol]').forEach((b) => b.addEventListener('click', () => this.hairColor(this.part ? { acc: Number(b.dataset.hcol) } : { rgb: HAIR_PALETTE[Number(b.dataset.hcol)] })));
    body.querySelector('[data-hreset]')?.addEventListener('click', () => this.hairColor({ reset: true }));
    const free = body.querySelector('[data-hfree]');
    free?.addEventListener('input', () => this.hairColor({ rgb: parseInt(free.value.slice(1), 16) }, true));
    free?.addEventListener('change', () => this.hairColor({ rgb: parseInt(free.value.slice(1), 16) }));
    body.querySelectorAll('[data-fit]').forEach((b) => {
      b.addEventListener('click', () => this.tap(b.dataset.fit));
      b.addEventListener('keydown', (e) => e.target === b && e.key === 'Enter' && this.tap(b.dataset.fit));
    });
    body.querySelectorAll('[data-tryset]').forEach((b) => b.addEventListener('click', () => this.trySet(b.dataset.tryset)));
    body.querySelectorAll('[data-save]').forEach((b) => b.addEventListener('click', () => this.#saved({ i: Number(b.dataset.save) })));
    body.querySelectorAll('[data-delset]').forEach((b) => b.addEventListener('click', () => this.#saved({ i: Number(b.dataset.delset), del: 1 })));
    body.querySelectorAll('[data-useset]').forEach((b) => b.addEventListener('click', () => this.#useSet(Number(b.dataset.useset))));
    body.querySelector('[data-fitoff]')?.addEventListener('click', () => this.off());
    body.querySelector('[data-tidy]')?.addEventListener('click', () => ((this.tidy = new Set()), (this.filter = 'own'), (this.trying = {}), (this.bare = {}), this.d.apply(), this.d.redraw()));
    body.querySelector('[data-tidyoff]')?.addEventListener('click', () => ((this.tidy = null), this.d.redraw()));
    body.querySelector('[data-tossgo]')?.addEventListener('click', () => this.#toss({ ids: [...this.tidy] }));
    body.querySelector('[data-tossback]')?.addEventListener('click', () => this.#toss({ back: 1 }));
    body.querySelector('[data-buyall]')?.addEventListener('click', () => this.buyAll());
    body.querySelector('[data-needpass]')?.addEventListener('click', () => this.d.needPass());
  }
}
const structuredCloneSafe = (x) => JSON.parse(JSON.stringify(x));
