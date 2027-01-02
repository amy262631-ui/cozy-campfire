import { io } from 'socket.io-client';
import { lang } from '../i18n/i18n.js';

const SEND_INTERVAL = 1 / 20; // 20Hz
const HEARTBEAT = 1; // 沒變動時，每秒仍送一次

/**
 * 與伺服器的連線。
 * 事件（用 on(name, cb) 註冊）：
 *   'joined'       { id, room, fuel, players }   第一次進入或斷線重連後
 *   'playerJoined' { id, name, fur, s }
 *   'playerLeft'   { id }
 *   'states'       { [id]: [x, z, rotationY, actionState, doneness] }
 *   'fire'         { fuel, by, name }             有人添柴
 *   'fireSync'     { fuel }                       每 2 秒校正火勢
 *   'song'         { song, by, name }             樹屋點唱機換歌
 *   'status'       'connecting' | 'online' | 'offline' | 'full'
 *   'notes'        { notes, by, name }            營火告示牌有新留言（所有分流共用）
 */
export class NetworkClient {
  constructor({ url } = {}) {
    this.url = url;
    this.id = null;
    this.status = 'offline';
    this._handlers = {};
    this._joinData = null;
    this._sendTimer = 0;
    this._sinceSent = 0;
    this._last = null;
    this.ch = 0; // 目前的分流（0＝還沒加入）
  }

  on(name, cb) {
    (this._handlers[name] ??= []).push(cb);
    return this;
  }

  #emit(name, data) {
    for (const cb of this._handlers[name] ?? []) cb(data);
  }

  #setStatus(s) {
    if (s === this.status) return;
    this.status = s;
    this.#emit('status', s);
  }

  get online() {
    return this.status === 'online';
  }

  /**
   * 連線並加入營地。斷線後 socket.io 會自動重連，重連成功會再自動加入一次。
   * @param {{ name: string, fur: number, room?: string, x: number, z: number, ry: number }} joinData
   */
  connect(joinData) {
    this._joinData = { ...joinData, emo2: 1, lang }; // 🥚 12/7：這版前端按表情按鈕會送 'emo'，伺服器就不用從動作狀態算（石塔放石頭的雙手合十不算拜拜）
    this.#setStatus('connecting');

    const socket = io(this.url, {
      transports: ['websocket', 'polling'],
      reconnectionDelay: 1000,
      reconnectionDelayMax: 8000,
      timeout: 6000,
    });
    this.socket = socket;

    socket.on('connect', () => {
      let sent = ''; // 送出「重新加入」時說的地點
      const join = () => ((sent = this._joinData.room), socket.emit('join', this._joinData, (res) => {
        // 選的分流剛好滿了：改成自動挑一個有空位的
        if (res?.reason === 'chFull' && this._joinData.ch) {
          this.#emit('channelFull', { ch: this._joinData.ch });
          this._joinData.ch = 0;
          join();
          return;
        }
        if (!res?.ok) {
          this.#setStatus(res?.reason === 'full' ? 'full' : 'offline');
          this.#emit('rejected', res);
          socket.disconnect();
          return;
        }
        // ⛺ 斷線重連（例如伺服器更新重開）時人還在帳篷裡：伺服器的 join 不認得 'home'，會先把人放回營火
        //    → 馬上再進一次帳篷，不然布置、煮菜都會被當成「不在家」（作者 11/15：更新後布置都放不上去）
        const d = this._joinData;
        // 12/9：back＝重新連線回來（主人剛把帳篷關起來也讓你回去）；回不去（帳篷收掉、滿了）→ 'homeLost'，畫面也換回營火，不然畫面在帳篷、人其實在營火
        if (d.rejoin && d.room === 'home') socket.emit('switchRoom', { room: 'home', hid: d.hid, x: d.x, z: d.z, ry: d.ry, back: true }, (r) => {
            this._last = null;
            if (r?.ok) this.#emit('homeBack', r); // 帳篷裡的人（不是營火的人）
            else this.#emit('homeLost', r ?? {});
          });
        this.id = res.id;
        this.ch = res.ch ?? 0;
        // 之後斷線重連，回到同一個分流（滿了的話伺服器會自動換一個）
        this.updateJoinData({ ch: this.ch, rejoin: true });
        this._last = null; // 重連後立刻送一次完整狀態
        this.#setStatus('online');
        this.#emit('joined', res);
        // 剛連上時網頁就在背景（例如手機鎖螢幕後重連）：告訴伺服器先不用送別人的走動
        if (typeof document !== 'undefined' && document.hidden) socket.emit('bg', true);
        // 🚧 12/30「有人在營火上釣魚」：等伺服器回答的這一下剛好換了地方 → 伺服器還以為在舊地方，馬上再說一次
        if (this._joinData.room !== sent) this.resync();
      }));
      join();
    });

    // 省流量：網頁切到背景時不收別人的走動（掛機照樣算松果），回來時伺服器補一次大家的位置
    if (typeof document !== 'undefined' && !this._bgHooked) {
      this._bgHooked = true;
      document.addEventListener('visibilitychange', () => {
        if (this.socket?.connected) this.socket.emit('bg', document.hidden);
      });
    }

    // 斷線後 socket.io 會自己重連：重連中顯示「連線中⋯」，不要一斷就變成「單人模式」嚇到人
    socket.on('disconnect', () => this.#setStatus(socket.active ? 'connecting' : 'offline'));
    socket.on('connect_error', () => this.#setStatus(socket.active ? 'connecting' : 'offline'));

    // 💌 11/17 作者：密頻好友按鈕不閃 → dm、socialBadge 等 9 個事件一直沒列進來，前端從來沒收到過
    for (const ev of ['carOn', 'carHorn', 'inbox', 'noteRe', 'sq', 'sqGot', 'sqHappy', 'hand', 'handTeam', 'handAsk', 'handNo', 'handOn', 'handOff', 'handStar', 'handCarry', 'cocoa', 'cocoaOn', 'cocoaMug', 'treeFx', 'cartTaken', 'potGrow', 'egAdd', 'egGone', 'egCamp', 'egEnd', 'egFound', 'chickGot', 'chickHold', 'tubWatered', 'parrot', 'onsen', 'onsenStep', 'onsenMilk', 'mkSold', 'lanSky', 'dayGift', 'cnyBai', 'bathWater', 'octoPots', 'rareJelly', 'goalReach', 'nySoon', 'nyCount', 'nyShow', 'nyShowAll', 'nySpark', 'magicCircle', 'awayNews', 'nbBack', 'bottleReply', 'announce', 'bottleLetter', 'bottleEmpty', 'bottleHeart', 'holStep', 'holGold', 'holGoldShow', 'quest', 'feedThrow', 'coop', 'coopPush', 'coopProg', 'coopEnd', 'skip', 'skipBoard', 'duck', 'boats', 'moor', 'boatPos', 'boatOff', 'whaleTent', 'spSpot', 'legend', 'warned', 'dm', 'socialBadge', 'friendReq', 'friendNew', 'supportReply', 'giftGot', 'chal', 'dex', 'staffGift', 'banned', 'muted', 'invitedGift', 'shinyDex', 'miniHuntShow', 'dineAte', 'playerJoined', 'playerLeft', 'states', 'fire', 'fireSync', 'song', 'caught', 'board', 'chat', 'emoji', 'wishes', 'notes', 'stone', 'lakeNews', 'wallet', 'ornament', 'event', 'friendJoined', 'cairnReset', 'homeUpdate', 'mini', 'miniBoard', 'miniHunt', 'areas', 'gift', 'friendCredit', 'bigCatch', 'outfit', 'outfitGift', 'dateFriend', 'museum', 'ate', 'cooked', 'dishGift', 'gardenWatered', 'treasures', 'trash', 'trashGot', 'pass', 'sponsored', 'friendSuggest', 'dupLogin', 'spiritMe', 'spirit', 'spiritAte', 'spiritHatch', 'shout', 'bgame', 'braceGo', 'rodSkin', 'snow', 'snowStep', 'snowHelp', 'snowRush', 'xevSleigh', 'xevSleighSoon', 'bounty', 'rp', 'rpThanks', 'rpLook', 'titleOn', 'titleNew', 'customTitles', 'egg', 'eggOn', 'rainbowFire', 'rpGrab', 'owl', 'owlPoop', 'merchantAt', 'pity', 'nightWater', 'nightTorch', 'lampTorch', 'bugOn', 'shrimpMatch', 'shrimpMatchEnd', 'shrimpMatchCall', 'shrimpFloat', 'tide', 'tideFx', 'ennTask', 'ennGoal', 'ennGoalDone', 'plazaView', 'plazaChat', 'lakeGlow', 'modOn', 'homeFx', 'towerFx', 'mazeArrive', 'octoInk', 'pillionCarry', 'pillionOn']) { // 12/1：聖誕活動、釣竿皮膚的事件之前漏列（雪橇公告、雪人進度、別人換釣竿都收不到）
      socket.on(ev, (data) => this.#emit(ev, data));
    }
  }

  /**
   * 👤 12/17：換了名字或樣子 → 只送新樣子（不斷線）；連點好幾下只送最後一次。
   *   伺服器還沒有 setLook（舊版）或沒成功 → 才退回原本的重新加入
   */
  setLook(patch) {
    this.updateJoinData(patch);
    clearTimeout(this._lookT);
    this._lookT = setTimeout(async () => {
      if (!this.socket?.connected) return; // 斷線中：重連時本來就會帶新資料
      const r = await this.request('setLook', this._joinData);
      if (r?.ok) return this.#emit('lookSet', r);
      if (r?.reason === 'tooFast') return this.setLook({});
      this.rejoin({});
    }, 350);
  }

  /** 換了名字或樣子：用新資料重新加入（留在同一個分流和地點） */
  rejoin(patch) {
    this.updateJoinData(patch);
    if (!this.socket) return;
    this.socket.disconnect();
    this.socket.connect();
  }

  /** 更新重連時要帶的資料（例如目前位置） */
  updateJoinData(patch) {
    if (this._joinData) Object.assign(this._joinData, patch);
  }

  /**
   * 每幀呼叫；內部以 20Hz 節流，只有狀態改變（或每秒心跳）才真的送出。
   * @param {number} dt
   * @param {{ x: number, z: number, rotationY: number, actionState: string, doneness?: number }} s
   */
  update(dt, s) {
    if (!this.online) return;
    this._sendTimer += dt;
    this._sinceSent += dt;
    if (this._sendTimer < SEND_INTERVAL) return;
    this._sendTimer %= SEND_INTERVAL;

    const packet = [
      Math.round(s.x * 100) / 100,
      Math.round(s.z * 100) / 100,
      Math.round(s.rotationY * 1000) / 1000,
      s.actionState,
      Math.round((s.doneness ?? 0) * 100) / 100,
      s.extra ?? 0,
      s.zz ? 1 : 0, // 😴 打瞌睡
    ];
    const changed = !this._last || packet.some((v, i) => v !== this._last[i]);
    if (!changed && this._sinceSent < HEARTBEAT) return;

    this.socket.volatile.emit('state', packet);
    this._last = packet;
    this._sinceSent = 0;
  }

  /**
   * 換房間。離線時直接回傳 null（單人模式照樣可以換房）。
   * @returns {Promise<{ ok: boolean, room: string, players: any[], fuel: number, song: number } | null>}
   */
  switchRoom(room, pos) {
    // 斷線重連時回到這個房間（作者 11/22：hid 要清掉，不然回自己家後重連，會被送到之前去過的朋友家）
    this.updateJoinData({ room, hid: undefined, ...pos });
    if (!this.online) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 5000);
      this.socket.emit('switchRoom', { room, ...pos }, (res) => {
        clearTimeout(timer);
        this._last = null;
        resolve(res);
      });
    });
  }

  /**
   * 🚧 核對「我的畫面在哪」跟「伺服器以為我在哪」一不一樣（12/30）；不一樣就再換一次。
   *   以伺服器回的名單為準：'resynced' { room, res }
   */
  async whereCheck(room) {
    if (!this.online || !room || this._joinData?.room !== room) return;
    const r = await this.request('where');
    if (r?.ok && r.at !== room && this.online && this._joinData.room === room) await this.resync();
  }

  async resync() {
    const { room, hid, x, z, ry, zone } = this._joinData;
    if (!room || !this.online) return;
    const res = await this.request('switchRoom', { room, hid, x, z, ry, zone, back: true });
    if (this._joinData.room !== room || !res) return;
    this._last = null;
    this.#emit('resynced', { room, res });
  }

  /**
   * 換分流（留在同一個地點）。
   * @returns {Promise<{ ok: boolean, ch: number, players: any[], fuel: number, reason?: string } | null>}
   */
  switchChannel(ch) {
    if (!this.online) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 5000);
      this.socket.emit('switchChannel', { ch }, (res) => {
        clearTimeout(timer);
        if (res?.ok) {
          this.ch = res.ch;
          this.updateJoinData({ ch: res.ch });
          this._last = null;
        }
        resolve(res);
      });
    });
  }

  chat(text) {
    if (this.online) this.socket.emit('chat', { text });
  }

  emoji(e) {
    if (this.online) this.socket.emit('emoji', { e });
  }

  /** 在營火告示牌留言 */
  note(text, color = 0) {
    if (this.online) this.socket.emit('note', { text, color });
  }

  /** 送一個請求並等伺服器回覆（買東西、布置、帳號⋯）；離線回傳 null */
  request(ev, data = {}) {
    if (!this.online) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 8000);
      this.socket.emit(ev, data, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
    });
  }

  /** 在心願大樹掛一個裝飾；回傳 { ok, pc, item, reason } */
  hang(o) {
    if (!this.online) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 5000);
      this.socket.emit('hang', { o }, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
    });
  }

  /** 完成每日任務；回傳 { ok, n }（今天第幾位完成） */
  quest(id) {
    if (!this.online) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 5000);
      this.socket.emit('quest', { id }, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
    });
  }

  /** 在第 i 座石塔疊一顆石頭；回傳 { ok, reason } */
  stack(i) {
    if (!this.online) return Promise.resolve(null);
    return new Promise((resolve) => {
      const timer = setTimeout(() => resolve(null), 5000);
      this.socket.emit('stack', { i }, (res) => {
        clearTimeout(timer);
        resolve(res);
      });
    });
  }

  /** 掛繪馬 */
  wish(text) {
    if (this.online) this.socket.emit('wish', { text });
  }

  /** 釣到魚（伺服器會公告給整個湖畔，並更新排行） */
  sendCatch(fish, size, perfect = false) {
    if (this.online) this.socket.emit('catch', { fish, size, perfect: !!perfect });
  }

  setSong(index) {
    if (this.online) this.socket.emit('setSong', index);
  }

  addWood() {
    if (this.online) this.socket.emit('addWood');
  }
}
