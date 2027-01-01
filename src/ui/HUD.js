import { padHtml, padText } from '../player/GamepadInput.js'; // 🎮
import { isOpen } from '../game/dailySpecial.js';
import { zoneName } from '../rooms/campLayout.js';
import { t } from '../i18n/i18n.js';

/**
 * 畫面上的介面：營火火力表、互動提示、烤棉花糖進度條、小提示訊息（toast）。
 */
/** 手機（觸控、畫面窄或橫放很矮）：文字用短版 */
// 作者 11/24：平板也要精簡（觸控、短邊 1024 以下）
export const compactScreen = () => document.body.classList.contains('touch') && Math.min(innerWidth, innerHeight) <= 1024;

/**
 * 🕘 12/5 施工區 11：活動時間一律 24 小時制（台北時間），不是今天就加「明日」
 *   sec：幾秒後開始
 */
const TPE_DAY = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Taipei' });
const TPE_HM = new Intl.DateTimeFormat('en-GB', { timeZone: 'Asia/Taipei', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
export function whenText(sec) {
  const at = new Date(Date.now() + Math.max(0, sec) * 1000);
  // 差幾秒對不準整點：四捨五入到分鐘
  at.setSeconds(at.getSeconds() + 30, 0);
  const hm = TPE_HM.format(at);
  return TPE_DAY.format(at) === TPE_DAY.format(new Date()) ? hm : t('明日 {hm}', { hm });
}

/**
 * 🐛 12/13 作者 iPad「下一場 12:31」（實際 12:30）：iPad 休眠時倒數停了、或 iPad 時鐘快一點 → 用「現在＋剩幾秒」算會多一分鐘
 *   伺服器有給開始的幾點幾分（hour、minute）→ 直接顯示；剩的秒數只拿來判斷是不是明天
 */
function miniWhen(m) {
  if (m?.hour == null || m?.minute == null) return whenText(m?.startsIn ?? 0);
  const hm = `${String(m.hour).padStart(2, '0')}:${String(m.minute).padStart(2, '0')}`;
  const [h, mi] = TPE_HM.format(new Date()).split(':').map(Number);
  const leftToday = 86400 - (h * 3600 + mi * 60);
  return (m.startsIn ?? 0) < leftToday - 60 ? hm : t('明日 {hm}', { hm });
}

export class HUD {
  constructor(root = document.getElementById('ui')) {
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="fire-meter" id="fire-meter">
        <span class="fire-meter-label">${t('營火')}</span>
        <div class="fire-meter-track"><div class="fire-meter-fill" id="fire-fill"></div></div>
        <button type="button" class="buff-chip" id="buff-chip" hidden></button>
      </div>

      <div class="toasts" id="toasts"></div>

      <div class="roast" id="roast" title="${t('烤棉花糖中⋯')}">
        <span class="roast-icon">🍡</span>
        <div class="roast-track">
          <div class="roast-zone"></div>
          <div class="roast-fill" id="roast-fill"></div>
          <div class="roast-marker" id="roast-marker"></div>
        </div>
        <span class="roast-state" id="roast-label">🤍</span>
      </div>

      <div class="prompt" id="prompt"></div>

      <div class="online" id="online"><i></i><span id="online-text">${t('連線中⋯')}</span><button type="button" class="ch-chip" id="ch-chip" hidden></button><button type="button" class="me-chip" id="me-chip"></button><span class="pc-chip" id="pc-chip" hidden></span><span class="ev-chip" id="ev-chip" hidden></span><button type="button" class="date-chip" id="date-chip" hidden>${t('🔥 約朋友')}<i class="date-gain">+10🌰</i></button><button type="button" class="invite-chip" id="invite-chip" hidden>${t('🎁 邀朋友送禮')}</button><button type="button" class="go-chip" id="go-chip">${t('🧭 去哪裡')} ▾</button><button type="button" class="help-chip" id="help-chip" title="${t('常見問題・營地手冊・更新公告')}">${t('❓ 問題')}</button><button type="button" class="quest-chip" id="quest-chip">${t('📒 任務')}</button><button type="button" class="home-chip fire-chip" id="fire-chip" hidden>${t('🔥 回營火')}</button><button type="button" class="home-chip" id="home-chip" hidden>${t('🏠 回家')}</button><button type="button" class="dex-chip" id="dex-chip">${t('📖 圖鑑')}</button><button type="button" class="dex-chip photo-chip" id="photo-chip">${t('📷 拍照')}</button><button type="button" class="news-chip" id="news-chip" hidden title="${t('更新紀錄')}">${t('📢 更新')}</button><button type="button" class="look-chip" id="look-chip" hidden>${t('👒 造型')}</button><button type="button" class="spirit-chip" id="spirit-chip">${t('✨ 小精靈')}</button><button type="button" class="acct-chip" id="acct-chip" hidden>${t('👤 存檔')}</button><a class="shopinfo-chip" href="/shop.html" target="_blank" rel="noopener">${t('ℹ️ 商店資訊・聯絡')}</a></div>
      <div class="go-menu" id="go-menu" hidden></div>
      <div class="today" id="today" hidden></div><button type="button" class="nb-line" id="nb-line" hidden></button>
      <div class="event-line" id="event-line" hidden></div>
      <div class="mini-line" id="mini-line" hidden></div>

      <button type="button" class="sound-unlock" id="sound-unlock">${t('🔈 輕點這裡開啟聲音')}</button>
      `,
    );
    this.el = {
      fireFill: root.querySelector('#fire-fill'),
      fireMeter: root.querySelector('#fire-meter'),
      toasts: root.querySelector('#toasts'),
      roast: root.querySelector('#roast'),
      roastFill: root.querySelector('#roast-fill'),
      roastMarker: root.querySelector('#roast-marker'),
      roastLabel: root.querySelector('#roast-label'),
      prompt: root.querySelector('#prompt'),
      online: root.querySelector('#online'),
      soundUnlock: root.querySelector('#sound-unlock'),
      onlineText: root.querySelector('#online-text'),
      chChip: root.querySelector('#ch-chip'),
      meChip: root.querySelector('#me-chip'),
      today: root.querySelector('#today'),
      pcChip: root.querySelector('#pc-chip'),
      evChip: root.querySelector('#ev-chip'), // 🌠 釣魚時的營火時間小倒數
      invite: root.querySelector('#invite-chip'),
      homeChip: root.querySelector('#home-chip'),
      fireChip: root.querySelector('#fire-chip'),
      acctChip: root.querySelector('#acct-chip'),
      dexChip: root.querySelector('#dex-chip'),
      dateChip: root.querySelector('#date-chip'),
      lookChip: root.querySelector('#look-chip'),
      goChip: root.querySelector('#go-chip'),
      goMenu: root.querySelector('#go-menu'),
      eventLine: root.querySelector('#event-line'),
      miniLine: root.querySelector('#mini-line'),
    };
    this.onMeClick = null;
    this.onInvite = null;
    this.onHome = null;
    this.el.homeChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.homeChip.addEventListener('pointerup', () => this.onHome?.());
    this.el.homeChip.addEventListener('click', () => this.onHome?.());
    this.onFire = null;
    this.el.fireChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    // 手機上有些瀏覽器點了不會送 click：放開手指時也觸發（重複觸發沒關係，換房中會自動忽略）
    this.el.fireChip.addEventListener('pointerup', () => this.onFire?.());
    this.el.fireChip.addEventListener('click', () => this.onFire?.());
    this.el.dexChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.dexChip.addEventListener('click', () => this.onDex?.());
    /** 🔥 約朋友今晚 9:30、👒 造型（main.js 設定） */
    this.onDate = null;
    this.onLook = null;
    this.onPass = null;
    for (const [el, fn] of [[this.el.dateChip, () => this.onDate?.()], [this.el.lookChip, () => this.onLook?.()]]) {
      el.addEventListener('pointerdown', (e) => e.stopPropagation());
      el.addEventListener('click', fn);
    }
    // 🧭 去哪裡：回營火、回家、湖邊、迷霧森林⋯ 全部收在一個下拉選單
    this.onGo = null;
    this.goState = { room: 'forest_main', home: false };
    this.el.goChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.goMenu.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.goChip.addEventListener('click', () => (this.el.goMenu.hidden ? this.#openGo() : this.closeGo()));
    this.el.goMenu.addEventListener('click', (e) => {
      const b = e.target.closest('[data-go]');
      if (!b || b.disabled) return;
      this.closeGo();
      this.onGo?.(b.dataset.go);
    });
    // 12/5 作者：點了「約朋友」等別的按鈕，選單沒收起來、蓋在好友視窗上
    //   → 很多按鈕會 stopPropagation，冒泡到 window 前就被攔掉；改在「捕獲階段」先看（點選單、按鈕本身以外的地方都收）
    window.addEventListener(
      'pointerdown',
      (e) => {
        if (this.el.goMenu.hidden || this.el.goMenu.contains(e.target) || this.el.goChip.contains(e.target)) return;
        this.closeGo();
      },
      true,
    );
    window.addEventListener('keydown', (e) => e.code === 'Escape' && this.closeGo());
    this.el.acctChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.acctChip.addEventListener('click', () => this.onMeClick?.({ focusAccount: true }));
    this.el.invite.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.invite.addEventListener('click', () => this.onInvite?.());
    this.el.meChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.meChip.addEventListener('click', () => this.onMeClick?.());
    /** 點「分流 N」時呼叫（main.js 設定） */
    this.onChannelClick = null;
    this.el.chChip.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.chChip.addEventListener('click', () => this.onChannelClick?.());
    this._prompt = null;
    this._fire = -1;
  }

  setFire(ratio) {
    const pct = Math.round(ratio * 100);
    if (pct === this._fire) return;
    this._fire = pct;
    this.el.fireFill.style.width = `${pct}%`;
    this.el.fireMeter.classList.toggle('low', pct < 20);
  }

  setPrompt(html) {
    html = padHtml(html); // 🎮 用手把時寫手把的按鈕
    if (html === this._prompt) return;
    this._prompt = html;
    this.el.prompt.innerHTML = html ?? '';
    clearTimeout(this._promptT);
    // 📱 作者 12/2「坐下／烤棉花糖提示一直在很擋路」：手機右下已經有一樣的圓按鈕
    //   → 手機上走路時的提示只出現 3 秒就淡掉；同一句 2 分鐘內不再跳出來（新手還是看得到一次）
    //   坐著、釣魚等動作中的說明照舊一直顯示（那些是教怎麼玩的）
    const touch = document.body.classList.contains('touch') && !document.body.classList.contains('in-action');
    if (html && touch) {
      const now = Date.now();
      this._promptSeen ??= new Map();
      if (now - (this._promptSeen.get(html) ?? 0) < 120000) return this.el.prompt.classList.remove('show');
      this._promptSeen.set(html, now);
      this.el.prompt.classList.add('show');
      this._promptT = setTimeout(() => this.el.prompt.classList.remove('show'), 3000);
      return;
    }
    this.el.prompt.classList.toggle('show', !!html);
  }

  /**
   * 連線狀態與人數
   * @param {'connecting'|'online'|'offline'|'full'} status
   * @param {number} count 含自己
   */
  setOnline(status, count = 1, place = t('營火旁')) {
    const key = `${status}:${count}:${place}`;
    if (key === this._online) return;
    this._online = key;
    const el = this.el.online;
    el.classList.toggle('is-online', status === 'online');
    el.classList.toggle('is-connecting', status === 'connecting');
    this.el.onlineText.textContent =
      status === 'online'
        ? t('{place} {count} 人', { place: t(place), count })
        : status === 'connecting'
          ? t('連線中⋯')
          : status === 'full'
            ? t('營地客滿，單人模式')
            : t('單人模式（未連上伺服器）');
  }

  /** 左上角自己的名字（點了可以改名字、換動物） */
  setMe(name) {
    this._meName = name;
    this.el.meChip.textContent = `${this.passBadge ? `${this.passBadge} ` : ''}${name} ✏️`;
    this.el.meChip.title = t('改名字・換動物');
  }

  /** 松果數（null＝單人模式不顯示）；delta ＞ 0 時飄出「+n」 */
  setPinecones(n, delta = 0) {
    const el = this.el.pcChip;
    el.hidden = n == null;
    if (n == null) return;
    el.textContent = `🌰 ${n}`;
    if (delta > 0) {
      const f = document.createElement('span');
      f.className = 'pc-float';
      f.textContent = `+${delta}`;
      el.appendChild(f);
      setTimeout(() => f.remove(), 1400);
      el.classList.remove('bump');
      void el.offsetWidth;
      el.classList.add('bump');
    }
  }

  /** 有帳篷、而且不在帳篷裡時，顯示「🏠 回家」 */
  /** 還沒建立帳號、但已經有東西值得保存時，顯示「👤 存檔」提醒 */
  setAccountVisible(v) {
    this.el.acctChip.hidden = !v;
  }

  /** 去哪裡選單：現在在哪、有沒有自己的帳篷 */
  setGoState(st) {
    Object.assign(this.goState, st);
    if (!this.el.goMenu.hidden) this.#openGo();
  }

  #openGo() {
    const { room, home } = this.goState;
    const PLACES = [
      ['forest_main', t('🔥 中央營火')],
      ['lake_dock', t('🎣 湖畔碼頭')],
      ['mist_forest', t('🍄 迷霧森林')],
      ['campground', t('🏕️ 帳篷營地')],
      ['home', t('🏠 我的帳篷')],
      ['treehouse_music', t('🎵 森林樹屋')],
      ['tent_focus', t('⛺ 專注帳篷')],
      ['map', `${t('🗺️ 營地地圖')}<small class="go-sub">${t('看大家住哪裡、直接傳送過去')}</small>`], // 作者 11/13
    ];
    if (this.goState.onsen) PLACES.splice(3, 0, ['onsen', t('♨️ 溫泉谷')]); // ♨️ 1/4 起
    if (this.goState.market) PLACES.splice(4, 0, ['market', `${t('🛍️ 逛市集')}<small class="go-sub">${t('大家帳篷門口的小攤，也可以自己擺攤')}</small>`]); // 🛍️ 週末市集（開著才出現）
    // 🏕️ 帳篷營地：只放一行（11/07 作者：區變多選單會太長）。有帳篷就到我家那一區，換區在營地裡右邊的「🏕️ A 區 ▾」
    const zi = this.zoneInfo?.() ?? { zones: [], mine: null, cur: -1 };
    const ci = PLACES.findIndex(([id]) => id === 'campground');
    PLACES[ci] = [`camp:${zi.mine?.z ?? 0}`, zi.mine ? `${t('🏕️ 帳篷營地')}<small class="go-sub">${t('⭐ 我家 {z} 區', { z: zoneName(zi.mine.z) })}</small>` : t('🏕️ 帳篷營地')];
    this.el.goMenu.innerHTML = PLACES.map(([id, label]) => {
      const here = id === room || (id.startsWith('camp:') && zi.cur >= 0);
      const off = id === 'home' && !home;
      // 👣 各區現在幾個人（伺服器的 areas；我的帳篷不顯示）
      // 帳篷營地（camp:幾區）用伺服器的 campground：各區加起來＋在自己帳篷裡的人（11/08 作者：營地看不到人數）
      const aid = id.startsWith('camp:') ? 'campground' : id;
      const n = id !== 'home' && id !== 'map' && id !== 'market' && this.areas ? this.areas[aid] ?? 0 : null;
      const cnt = n == null ? '' : `<span class="go-n${n ? '' : ' zero'}">${t('{n} 人', { n })}</span>`;
      return `<button type="button" data-go="${id}" ${here ? 'disabled' : ''} class="${here ? 'here' : ''}${off ? ' off' : ''}">${cnt}${label}${here ? `<small>${t('目前在這裡')}</small>` : off ? `<small>${t('先到小舖買帳篷')}</small>` : ''}</button>`;
    }).join('');
    const r = this.el.goChip.getBoundingClientRect();
    const w = Math.min(300, innerWidth - 16);
    this.el.goMenu.style.width = `${w}px`;
    this.el.goMenu.style.left = `${Math.max(8, Math.min(r.left, innerWidth - w - 8))}px`;
    this.el.goMenu.style.top = `${r.bottom + 6}px`;
    this.el.goMenu.hidden = false;
    this.el.goChip.classList.add('on');
  }

  /** 各區人數（選單開著的話馬上更新） */
  setAreas(a) {
    this.areas = a;
    if (!this.el.goMenu.hidden) this.#openGo();
  }

  closeGo() {
    if (this.el.goMenu.hidden) return;
    this.el.goMenu.hidden = true;
    this.el.goChip.classList.remove('on');
  }

  /** 「🔥 回營火」：不在營火區時才出現 */
  setFireVisible(v) {
    this.el.fireChip.hidden = !v;
  }

  setHomeVisible(v) {
    this.el.homeChip.hidden = !v;
  }

  /** 連上伺服器才顯示「邀朋友」 */
  setInviteVisible(v) {
    this.el.invite.hidden = true; // 「邀朋友送禮」已經併進「🔥 約朋友」
    this.el.dateChip.hidden = !v;
  }

  /**
   * 每晚的營火時間：進行中顯示倒數；還沒開始顯示「今晚 9 點」
   * @param {{ active: boolean, endsIn?: number, startsIn?: number } | null} ev 秒數
   */
  /** 📱 手機、平板（作者 11/24：畫面越精簡越好）：營火時間、小活動兩行只留比較近的那一行 */
  #mergeLines() {
    const ev = this.el.eventLine;
    const mi = this.el.miniLine;
    if (!compactScreen()) return;
    ev.hidden = !this._evWant;
    mi.hidden = !this._miWant;
    if (ev.hidden || mi.hidden) return;
    if ((this._miT ?? Infinity) <= (this._evT ?? Infinity)) ev.hidden = true;
    else mi.hidden = true;
  }

  /** 🌠 12/28 玩家建議：釣魚時看得到營火時間還剩多久（只有釣魚中顯示，小小一顆；整行的說明照舊藏著） */
  #fireChip(ev) {
    clearInterval(this._evTick);
    const el = this.el.evChip;
    if (!ev?.active) return void (el.hidden = true);
    const end = Date.now() + ev.endsIn * 1000;
    const show = () => {
      const s = Math.round((end - Date.now()) / 1000);
      if (s <= 0) return clearInterval(this._evTick), void (el.hidden = true);
      el.hidden = false;
      el.textContent = `🌠 ${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`;
    };
    show();
    this._evTick = setInterval(show, 1000);
  }

  setEvent(ev) {
    this.#fireChip(ev);
    this._evNext = ev && !ev.active ? { startsIn: ev.startsIn, at: Date.now() } : null; // 12/5 施工區 11：小活動那行要跟營火時間比誰先
    const el = this.el.eventLine;
    el.hidden = !ev;
    this._evT = ev ? (ev.active ? 0 : ev.startsIn) : Infinity;
    if (!ev) return (this._evWant = false), this.#mergeLines();
    el.classList.toggle('active', ev.active);
    // 手機：短短一行；營火時間快到了（1 小時內）或進行中才顯示
    // 作者 11/26：新玩家只看到「營火時間」不知道有什麼不一樣 → 手機也寫上最大的好處，整行可以點開說明（›）
    if (!el._tap) {
      el._tap = true;
      el.addEventListener('click', () => this.onEventInfo?.());
    }
    if (compactScreen()) {
      if (ev.active) el.textContent = t('🌠 營火時間：松果 ×2・稀有魚變多・剩 {m} 分 ›', { m: Math.max(1, Math.ceil(ev.endsIn / 60)) });
      else if (ev.startsIn < 1800) el.textContent = t('🌙 {m} 分後營火時間：松果 ×2 ›', { m: Math.max(1, Math.ceil(ev.startsIn / 60)) }); // 作者 11/24：30 分鐘內才顯示
      else el.hidden = true;
      this._evWant = !el.hidden;
      this.#mergeLines();
      return;
    }
    if (ev.active) {
      el.textContent = t('🌠 營火時間：流星雨、松果加倍、限定魚和魚王 🐉（還剩 {m} 分）', { m: Math.max(1, Math.ceil(ev.endsIn / 60)) }) + ' ›';
    } else if (ev.startsIn < 3 * 3600) {
      const h = Math.floor(ev.startsIn / 3600);
      const m = Math.ceil((ev.startsIn % 3600) / 60);
      const when = whenText(ev.startsIn); // 12/5 施工區 11：24 小時制，跨日加「明日」
      el.textContent = h
        ? t('🌙 {when} 營火時間・還有 {h} 小時 {m} 分', { when, h, m })
        : t('🌙 {when} 營火時間・還有 {m} 分鐘', { when, m: Math.max(1, m) });
    } else {
      el.textContent = t('🌙 每天 09:30、21:30 營火時間：流星雨、松果加倍');
    }
  }

  /** 晚上的小活動（19:00～23:00 每半小時）：進行中顯示倒數（釣魚大賽加上目前第一名），沒有的話顯示下一場 */
  setMini(m) {
    const el = this.el.miniLine;
    // 12/5 施工區 11：沒有進行中的小活動時，下一場要跟早晚 09:30／21:30 營火時間一起比（例：22:30 釣魚大賽完 → 明日 09:30 營火時間，不是跳去 10:30 划船）
    if (m && !m.active) {
      const ev = this._evNext;
      const evIn = ev ? ev.startsIn - (Date.now() - ev.at) / 1000 : Infinity;
      if (evIn > 0 && evIn < m.startsIn) m = { ...m, kind: 'campfire', startsIn: evIn };
    }
    el.hidden = !m;
    this._miT = m ? (m.active ? 0 : m.startsIn) : Infinity;
    if (!m) return (this._miWant = false), this.#mergeLines();
    el.classList.toggle('active', !!m.active);
    const NAME = { fish: t('🎣 釣魚大賽'), stone: t('🪨 疊石接力'), wood: t('🔥 添柴時光'), race: t('🏃 燈籠賽跑'), hunt: t('✨ 找金松果'), boat: t('🚣 划船競速'), campfire: t('🌙 營火時間') };
    if (compactScreen()) {
      // 手機：短短一行
      if (m.active && m.kind === 'boat' && m.signIn > 0) {
        el.textContent = t('🚣 划船競速報名中・{m} 分後出發', { m: Math.max(1, Math.ceil(m.signIn / 60)) });
      } else if (m.active) {
        const top = m.top?.[0];
        const lead = m.kind === 'fish' && top ? ` · 🥇${top.name} ${top.size}cm` : (m.kind === 'race' || m.kind === 'boat') && top ? ` · 🥇${top.name} ${top.time}s` : m.kind === 'hunt' ? ` · ${t('還有 {n} 顆', { n: m.left ?? 0 })}` : '';
        el.textContent = t('{name}中・剩 {m} 分', { name: NAME[m.kind] ?? '', m: Math.max(1, Math.ceil(m.endsIn / 60)) }) + lead;
      } else if (m.startsIn > 2 * 3600) {
        el.hidden = true; // 白天：離晚上的活動還很久，手機不佔位置
      } else {
        el.textContent = t('下一場 {time} {name}', { name: NAME[m.kind] ?? '', time: miniWhen(m) });
      }
      this._miWant = !el.hidden;
      this.#mergeLines();
      return;
    }
    if (m.active) {
      const left = Math.max(1, Math.ceil(m.endsIn / 60));
      const RULE = {
        fish: t('🎣 釣魚大賽中！到營火河畔或湖邊比誰的魚最大，前三名送松果（還剩 {m} 分）', { m: left }),
        stone: t('🪨 疊石接力中！每疊一顆石頭多 1 顆松果（還剩 {m} 分）', { m: left }),
        wood: t('🔥 添柴時光！每添一根柴多 1 顆松果（還剩 {m} 分）', { m: left }),
        race: t('🏃 燈籠賽跑中！依序跑過 1→5 號燈籠，最快前三名送松果（還剩 {m} 分）', { m: left }),
        hunt: t('✨ 找金松果！營火廣場和 🍄 迷霧森林還藏著 {n} 顆，找到一顆 +5 松果（還剩 {m} 分）', { n: m.left ?? 0, m: left }),
        boat:
          m.signIn > 0
            ? t('🚣 划船競速報名中！到湖畔碼頭按「報名」（免費），{m} 分鐘後大家一起出發', { m: Math.max(1, Math.ceil(m.signIn / 60)) })
            : t('🚣 划船競速比賽中！繞 4 個浮標兩圈再衝終點，最快前三名送松果（還剩 {m} 分）', { m: left }),
      };
      const top = m.top?.[0];
      const lead =
        m.kind === 'fish' && top
          ? ` · ${t('目前第一：{name} {size} 公分', { name: top.name, size: top.size })}`
          : (m.kind === 'race' || m.kind === 'boat') && top
            ? ` · ${t('目前最快：{name} {s} 秒', { name: top.name, s: top.time })}`
            : '';
      el.textContent = (RULE[m.kind] ?? '') + lead;
    } else if (m.startsIn > 2 * 3600) {
      // 作者 11/29「下午還在講中午」：先說下一場是什麼、幾點，再補晚上的時間表
      const next = m.kind ? t('⏭️ 下一場 {name}：{time}', { name: NAME[m.kind] ?? '', time: miniWhen(m) }) : '';
      el.textContent = [next, t('🌙 每晚 19:00～23:00，每半小時一場小活動（09:30、21:30 營火時間有魚王）')].filter(Boolean).join('；');
    } else {
      const mins = Math.max(1, Math.ceil(m.startsIn / 60));
      el.textContent = t('下一場 {name}：{time}（{m} 分鐘後）', { name: NAME[m.kind] ?? '', time: miniWhen(m), m: mins });
    }
  }

  /** 「今天有 N 位旅人來過 · 疊了 N 顆石頭」：就算現在只有你一個人，也知道有人來過 */
  setToday({ visitors = 0, stones = 0, allVisitors = 0, allStones = 0 } = {}) {
    const all = Math.max(allVisitors, visitors);
    const st = Math.max(allStones, stones);
    this._hasToday = !!all;
    this.el.today.hidden = !(all && this._todayNear);
    const fmt = (n) => n.toLocaleString();
    this.el.today.textContent = st
      ? t('累計 {n} 位旅人來過 · 疊了 {s} 顆石頭（今天 {d} 位）', { n: fmt(all), s: fmt(st), d: visitors })
      : t('累計 {n} 位旅人來過（今天 {d} 位）', { n: fmt(all), d: visitors });
  }

  /** 11/07 作者：累計旅人・石頭那一行有點煩，只有走到石塔、石頭堆旁邊才顯示 */
  setTodayNear(near) {
    if (near === this._todayNear) return;
    this._todayNear = near;
    this.el.today.hidden = !(this._hasToday && near);
  }

  /** 顯示目前分流（0 ＝單人模式，不顯示） */
  setChannel(ch) {
    this.el.chChip.hidden = !ch;
    if (ch) this.el.chChip.textContent = t('分流 {n} ▾', { n: ch });
  }

  /** 手機上聲音被瀏覽器擋住時顯示的按鈕（點了就會解鎖，見 main.js 的 unlockAudio） */
  setSoundBlocked(blocked) {
    if (blocked === this._soundBlocked) return;
    this._soundBlocked = blocked;
    const el = this.el.soundUnlock;
    el.classList.toggle('show', blocked);
    // 作者 11/24（手機畫面太滿）：10 秒沒按就縮成一顆小喇叭，點了一樣能開聲音
    clearTimeout(this._suT);
    el.classList.remove('mini');
    el.textContent = t('🔈 輕點這裡開啟聲音');
    // 📱 作者 11/24：觸控裝置點畫面任何地方就會開聲音 → 不放按鈕，只提示一次
    if (blocked && document.body.classList.contains('touch') && !this._suTold) {
      this._suTold = true;
      this.toast(t('🔈 點一下畫面就會有聲音'), 4000);
    }
    if (blocked)
      this._suT = setTimeout(() => {
        el.classList.add('mini');
        el.textContent = '🔈';
      }, 10000);
  }

  /** 😋 吃料理的小效果：營火條旁邊顯示圖示和剩下的時間（null＝沒有） */
  setBuff(b) {
    const el = this.root?.querySelector?.('#buff-chip') ?? document.getElementById('buff-chip');
    if (!el) return;
    clearInterval(this._buffTimer);
    el.hidden = !b;
    if (!b) return;
    const draw = () => {
      const s = Math.max(0, Math.round((b.until - Date.now()) / 1000));
      el.textContent = `${b.icon} ${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
      if (!s) {
        clearInterval(this._buffTimer);
        el.hidden = true;
      }
    };
    el.title = `${b.name}・${b.desc}`;
    el.onclick = () => this.toast(`${b.icon} ${b.name}：${b.desc}`, 3000);
    draw();
    this._buffTimer = setInterval(draw, 1000);
  }

  showRoast(visible) {
    this.el.roast.classList.toggle('show', visible);
    if (visible) this.#placeRoast();
  }

  /** 火候條放在互動提示正上方（電腦、平板、手機的提示位置都不一樣，直接量） */
  #placeRoast() {
    const pr = this.el.prompt?.getBoundingClientRect();
    if (pr && pr.height > 0) this.el.roast.style.bottom = `${Math.round(innerHeight - pr.top + 8)}px`;
    else this.el.roast.style.bottom = '';
  }

  setRoast(doneness) {
    const p = Math.min(doneness, 1.1) / 1.1; // 條長 = 0 ~ 1.1（多一點空間顯示焦黑）
    this.el.roastFill.style.width = `${p * 100}%`;
    this.el.roastMarker.style.left = `${p * 100}%`;
    // 細細一條就好：右邊的小圖示代表火候（白白的 → 金黃 → 有點焦 → 焦黑）
    const label = doneness < 0.35 ? '🤍' : doneness < 0.75 ? '✨' : doneness < 1.0 ? '⚠️' : '🔥';
    if (label !== this._roastLabel) {
      this._roastLabel = label;
      this.el.roastLabel.textContent = label;
      this.el.roast.classList.toggle('golden', label === '✨');
    }
    // 每次都量（作者 11/14：火候條跟「收回享用」重疊 → 提示文字換了、往上滑之後位置會變，只量一次會壓到）
    this.#placeRoast();
  }

  toast(message, ms = 2600) {
    message = padText(message); // 🎮
    // 作者 11/24（玩家：畫面太滿）：一模一樣的提示 3 秒內不重複跳；手機、平板同時最多 2 則
    const now = performance.now();
    this._recent ??= new Map();
    if (now - (this._recent.get(message) ?? -1e9) < 3000) return;
    this._recent.set(message, now);
    if (this._recent.size > 50) this._recent.clear();
    const el = document.createElement('div');
    el.className = 'toast';
    el.textContent = message;
    this.el.toasts.appendChild(el);
    requestAnimationFrame(() => el.classList.add('show'));
    setTimeout(() => {
      el.classList.remove('show');
      setTimeout(() => el.remove(), 500);
    }, ms);
    // 最多同時 3 則
    const max = document.body.classList.contains('fishing') ? 1 : compactScreen() ? 2 : 3; // 🎣 釣魚中只留 1 則（作者 12/24「中間一直跑東西很煩」）
    while (this.el.toasts.children.length > max) this.el.toasts.firstChild.remove();
    return el; // 12/16：讓呼叫的地方可以加按鈕（例：鴨蛋「看一下」）
  }
}
