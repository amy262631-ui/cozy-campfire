import { saltOn } from '../game/onsen.js';
import * as THREE from 'three';
import { createLogProp } from './props.js';
import { EMOTES, EMOTE_IDS } from '../social/emotes.js';
import { t } from '../i18n/i18n.js';
import { spawnHuu, huuWait } from '../fx/huuBubble.js';

const INTERACT_DIST = 2.9; // 離營火中心多近可以互動
const ROAST_DIST = 1.9; // 烤棉花糖時自動站到的位置
const ROAST_SECONDS = 7; // 從生到焦黑（doneness = 1）需要的秒數
const WOOD_FUEL = 25;

const SIT_STATES = new Set(['roast', 'blanket', 'stargaze', 'fish', 'sofa', 'sleep', 'eat', 'bounce', 'piano']); // bounce：🛏️ 彈簧床（作者 11/22）
const EAT_SECONDS = 2.6; // 🍡 吃棉花糖的動作長度
/** 短短的動作：採摘、揮網、種菜、澆水 */
const PERFORMS = new Set(['pick', 'catch', 'plant', 'water', 'shuck', 'rake', 'paste', 'snow', 'snowCheer', 'shake']); // ⛄ 12/21 堆雪人：推雪球→拍拍、完成一段舉手歡呼 // 🍢 12/19 打魚漿 // 🦪 12/18 撬牡蠣、挖貝（小遊戲玩的時候一直做，玩完 endPerform）

const PROMPTS = {
  near: t('<kbd>E</kbd> 添柴火　<kbd>F</kbd> 烤棉花糖'),
  roast: t('<kbd>F</kbd> 收回享用　·　移動＝收起'),
  blanket: t('<kbd>Z</kbd> 起身　·　或直接移動'),
  stargaze: t('<kbd>空白鍵</kbd> 回到營火旁　·　或直接移動'),
  fish: t('盯著浮標：整個沉下去時按 <kbd>F</kbd> 拉竿　·　<kbd>E</kbd> 或移動就收竿'),
  sofa: t('坐著休息中　·　移動就起身'),
  sleep: t('躺著睡一下 💤　·　移動就起身'),
  seat: t('<kbd>F</kbd> 烤棉花糖　<kbd>E</kbd> 添柴火　<kbd>Z</kbd> 裹毯　·　移動＝起身'),
  seatBlanket: t('<kbd>Z</kbd> 拿掉毯子　<kbd>E</kbd> 添柴火　·　移動＝起身'),
  ride: t('🚲 騎腳踏車中　·　<kbd>E</kbd> 下車'),
  pillion: t('🚲 坐在後座　·　<kbd>E</kbd> 下車'), // 12/22
  drive: t('🚙 開車中　·　<kbd>E</kbd> 下車　·　<kbd>F</kbd> 叭叭'), // 12/29 作者：「做副駕駛 沒有下車按鈕」
  carpool: t('🚙 坐車兜風中　·　<kbd>E</kbd> 下車'),
};
/** 手機畫面小：提示短一點（按鍵會換成按鈕圖示） */
const PROMPTS_SHORT = {
  // 11/10 作者：手機、平板右下角已經有一樣的按鈕，坐著／裹毯／躺著的提示多餘，還會壓到聊天 → 不顯示（null）
  // 只留「怎麼做」的說明：烤棉花糖要收回、釣魚什麼時候拉竿
  near: PROMPTS.near,
  roast: t('<kbd>F</kbd> 收回享用'),
  blanket: null,
  stargaze: null,
  fish: t('浮標整個沉下去就按 <kbd>F</kbd>'),
  sofa: null,
  sleep: null,
  seat: null,
  seatBlanket: null,
  ride: null, // 手機：右下角互動鈕變「🛑 下車」（main.js）
  pillion: null,
  drive: null,
  carpool: null,
};

/**
 * 角色動作狀態機
 *
 *            ┌── E（靠近營火）──► addWood ──（約 1.7 秒後自動）──┐
 *   free ────┼── F（靠近營火）──► roast ── F 收回 / 移動取消 ────┤
 *            ├── Z ─────────────► blanket ── Z / 移動 ──────────┤
 *            └── Space ─────────► stargaze ── Space / 移動 ─────┴──► free
 *
 * 坐著的狀態（roast / blanket / stargaze）之間可以直接互相切換。
 */
export class ActionStateMachine {
  constructor({ player, campfire, world, cameraRig, hud, zzz, scene }) {
    Object.assign(this, { player, campfire, world, cameraRig, hud, zzz, scene });
    this.state = 'free';
    this.t = 0;
    this.doneness = 0;
    /** 目前所在的房間（RoomManager 設定）；房間可以攔截動作、提供提示 */
    this.room = null;
    this.eaten = 0;
    /** 🪵 坐在營火旁的圓木上（{ x, z, h, face }）；坐著烤棉花糖不會被挪到火邊，吃完繼續坐 */
    this.seat = null;
    this._result = { locked: false, pose: null, faceAngle: null, state: 'free' };

    // 丟出去的木柴
    this.flyingLog = createLogProp();
    this.flyingLog.visible = false;
    scene.add(this.flyingLog);
    this._logFrom = new THREE.Vector3();
    this._logSpawned = false;
    this._logLanded = false;

    this._zzzTimer = 0;
    this._meteorSeen = false;
    world.onMeteor = () => {
      if (this.state === 'stargaze' && !this._meteorSeen) {
        this._meteorSeen = true;
        this.onMeteor?.(); // 每日任務「看見流星」
        hud.toast(t('🌠 流星！快許個願吧'));
      }
    };
  }

  get character() {
    return this.player.character;
  }

  get fireDistance() {
    return Math.hypot(this.player.position.x, this.player.position.z);
  }

  get nearFire() {
    return !!this.campfire && this.fireDistance < INTERACT_DIST;
  }

  /** 給房間用：進入某個動作狀態 */
  start(state) {
    this.#enter(state);
  }

  /**
   * 表情動作（打招呼、敬禮、掰掰、拜拜）：播完自動結束，移動也會中斷
   * @param {string} id
   */
  emote(id, as = null) {
    if (!EMOTE_IDS.has(id) || this.state === 'addWood') return;
    if (this.state !== 'free') this.#exit(true);
    this.emoteAs = as; // 🪨 12/8：石塔許願＝雙手合十的姿勢，但送出去叫 'wish'，不算拜拜
    this.state = id;
    this.t = 0;
    this.emoteDuration = EMOTES.find((e) => e.id === id).duration;
    if (id === 'dance' && this.rainy?.()) this.emoteDuration = 11; // 🌧️ 穿青蛙雨衣：雨中跳舞跳完整一輪（scene/rainDance.js 的 LOOP）
  }

  /**
   * 短短的動作（採摘 pick、揮網 catch、種菜 plant、澆水 water）：播完自動結束，播的時候不能動
   * @returns {boolean} 有沒有開始（正在做別的事就不行）
   */
  perform(id, duration, faceAngle = null) {
    if (this.state !== 'free') return false;
    this.state = id;
    this.t = 0;
    this.performDuration = duration;
    this.performFace = faceAngle;
    return true;
  }

  /** 🦪 12/18 提早結束 perform（潮間帶小遊戲玩完） */
  endPerform() {
    if (PERFORMS.has(this.state)) this.performDuration = 0;
  }

  /** 🛋️ 坐沙發（sofa）、躺床（sleep）：一移動就起身 */
  rest(kind, faceAngle) {
    if (this.state !== 'free') this.#exit(true);
    this.dineSeat = null;
    this.kotatsu = false; // ♨️ 坐暖桌時 homeRoom 坐下後再設成 true
    this.shower = false; // 🚿 站著沖澡（homeRoom 坐下後再設）
    this.bathSeat = null;
    this._huuT = 2.5;
    this.state = kind;
    this.t = 0;
    this.restFace = faceAngle;
    this._zzzTimer = 1.2;
  }

  /** 🪵 坐到營火旁的圓木上 */
  sit(seat) {
    this.rest(seat.sleep ? 'sleep' : 'sofa', seat.face);
    this.seat = seat;
  }

  /** 🚲 騎上門口的腳踏車（帳篷營地裡跑比較快；E、換房間或做別的事就下車） */
  ride() {
    if (this.state !== 'free') this.#exit(true);
    this.state = 'ride';
    this.t = 0;
    this.character.setProp?.('bike', true);
  }

  /** 🚲 12/21 坐朋友腳踏車的後座（作者：腳踏車雙載）：位置每一幀由 main.js 跟著騎車的人；E 下車 */
  pillion(riderId) {
    if (this.state !== 'free') this.#exit(true);
    this.state = 'pillion';
    this.pillionOf = riderId;
    this.t = 0;
  }

  /** 🚙 12/28 開自己的越野車（位置、車子怎麼畫在 social/campCar.js） */
  drive() {
    if (this.state !== 'free') this.#exit(true);
    this.state = 'drive';
    this.t = 0;
  }

  /** 🚙 坐在別人開的車上：位置每一幀跟著車 */
  carpool() {
    if (this.state !== 'free') this.#exit(true);
    this.state = 'carpool';
    this.t = 0;
  }

  /** 給房間用：結束目前動作 */
  stop() {
    if (this.state !== 'free') this.#exit(true);
  }

  /** 切換房間前：不留提示地回到自由狀態 */
  forceFree() {
    if (this.state !== 'free') this.#exit(true);
    this.flyingLog.visible = false;
  }

  /** 由 InputController 的動作事件呼叫 */
  handleAction(name) {
    const s = this.state;
    if (s === 'addWood') return; // 丟木柴中不接受其他指令
    if (s === 'drive' && name !== 'interact') {
      if (name === 'roast') this.onHorn?.(); // 📯 叭叭
      return;
    }
    if (s === 'pillion' || s === 'carpool') {
      if (name === 'interact') this.#exit(true); // 🚲 後座：E 自己先下車（其他按鍵不理）
      return;
    }
    // 🎣 玩家回報（11/30）：釣河神時誤按空白鍵，人跑去看星星、魚就跑了。釣魚中空白鍵、Z 都不理（收竿請按 E）
    if (s === 'fish' && (name === 'stargaze' || name === 'blanket')) {
      if (!this.room?.fishing?.busy && performance.now() - (this._fishKeyTip ?? 0) > 8000) {
        this._fishKeyTip = performance.now();
        this.hud.toast(t('🎣 釣魚中，空白鍵先不會有反應（要收竿按 E）'));
      }
      return;
    }
    if (name === 'interact' && s === 'free' && this.beforeInteract?.()) return; // 🛒 熊老闆就在旁邊：E 先跟他交易（作者 12/6）
    if (this.room?.onAction?.(name, this)) return; // 子房間自己的規則

    switch (name) {
      case 'interact':
        if (s === 'roast') return;
        if (this.nearFire) this.#enter('addWood');
        else this.hud.toast(t('走近營火再按 E 添柴火 🪵'));
        break;

      case 'roast':
        if (s === 'roast') this.#finishRoast();
        else if (this.nearFire) this.#enter('roast');
        else this.hud.toast(t('走近營火才能烤棉花糖 🍡'));
        break;

      case 'blanket':
        if (s === 'blanket') this.#backToSeat();
        else this.#enter('blanket');
        break;

      case 'stargaze':
        if (s === 'stargaze') this.#exit();
        else this.#enter('stargaze');
        break;
    }
  }

  #enter(state) {
    // 坐在營火圓木上烤棉花糖、添柴火、裹毯子：還是坐在同一個位置（做完回到坐著）
    const keepSeat = state === 'roast' || (this.seat?.fire && (state === 'addWood' || state === 'blanket')) ? this.seat : null;
    if (this.state !== 'free') this.#exit(true);
    this.seat = keepSeat;
    this.state = state;
    this.t = 0;
    const c = this.character;

    if (state === 'addWood') {
      c.setProp('log', true);
      this._logSpawned = false;
      this._logLanded = false;
    } else if (state === 'roast') {
      this.doneness = 0;
      c.stick.setDoneness(0);
      c.setProp('stick', true);
      this.hud.showRoast(true);
      this.hud.setRoast(0);
    } else if (state === 'blanket') {
      c.setProp('blanket', true);
      this._zzzTimer = 0.6;
    } else if (state === 'fish' || state === 'shrimp') {
      c.setProp('rod', true); // 🎣 1/15 釣蝦也拿竿子
    } else if (state === 'stargaze') {
      this._meteorSeen = false;
      this.cameraRig.lookUp = true;
      this.world.meteorMode = 'shower';
    }
  }

  #exit(silent = false) {
    const c = this.character;
    c.setProp('log', false);
    c.setProp('stick', false);
    c.setProp('blanket', false);
    c.setProp('rod', false);
    c.setProp?.('bike', false);
    this.hud.showRoast(false);
    this.cameraRig.lookUp = false;
    this.world.meteorMode = 'rare';
    if (this.state === 'roast' && !silent) this.hud.toast(t('先把棉花糖收起來了'));
    this.state = 'free';
    this.seat = null;
    this.t = 0;
  }

  /** 結束目前動作：坐在營火圓木上就回到坐著，不然站起來 */
  #backToSeat() {
    const seat = this.seat?.fire ? this.seat : null;
    if (!seat) {
      this.#exit(true);
      return;
    }
    this.#exit(true);
    this.state = 'sofa';
    this.seat = seat;
    this.restFace = seat.face;
  }

  #finishRoast() {
    const d = this.doneness;
    this.eaten++;
    let msg;
    if (d < 0.35) msg = t('還有點生⋯ 不過軟軟的也很好吃 🤍');
    else if (d < 0.75) msg = t('完美金黃 ✨ 外酥內軟！');
    else if (d < 1.0) msg = t('有點焦，但焦香味很讚 👍');
    else msg = t('烤成黑炭了⋯ 還是勇敢吃掉 😵');
    this.hud.toast(t('{msg}（已吃掉 {n} 顆）', { msg, n: this.eaten }));
    this.onRoastDone?.(d); // 每日任務「完美棉花糖」
    this.character.setProp('stick', false);
    this.hud.showRoast(false);
    // 🍡 吃棉花糖的動作（其他人也看得到）；吃完：坐在圓木上就繼續坐著，不然站起來
    this.eatDone = d;
    this.eatingDish = false;
    this.character.setEat?.(d);
    this.state = 'eat'; // 不走 #exit，避免「收起來了」提示
    this.t = 0;
  }

  /** 🍲 吃一道料理的動作（站著或坐著都可以；釣魚、騎車這些時候就不演） */
  eatDish(color) {
    if (!['free', 'sofa'].includes(this.state)) return;
    const seat = this.state === 'sofa' ? this.seat : null;
    this._eatSofa = this.state === 'sofa'; // 🍵 作者 11/30「喝茶互動後人物會掉落」：帳篷裡的椅子、沙發沒有 seat → 喝完要回到坐著，不能變成站起來（位置會掉到地上）
    this.eatDone = 0.5;
    this.eatingDish = true;
    this.character.setEatDish?.(color);
    this.state = 'eat';
    this.seat = seat;
    this.t = 0;
  }

  /**
   * 每幀呼叫。回傳給 Player 的控制資訊。
   * @param {number} dt
   * @param {boolean} hasMoveInput
   */
  update(dt, hasMoveInput) {
    this.t += dt;
    const p = this.player.position;
    const faceFire = Math.atan2(-p.x, -p.z);
    const r = this._result;
    r.state = this.state;
    r.locked = false;
    r.pose = null;
    r.faceAngle = null;
    r.speedMul = 1;
    r.turn = 1;
    r.fixedSpeed = undefined;

    // 坐著時一移動就起身
    const fishingLocked = this.state === 'fish' && this.room?.fishing?.lockMove;
    if (SIT_STATES.has(this.state) && hasMoveInput && !fishingLocked) {
      this.#exit();
      r.state = 'free';
    }

    // 表情動作
    if (EMOTE_IDS.has(this.state)) {
      if (hasMoveInput || this.t > this.emoteDuration) {
        this.state = 'free';
        this.t = 0;
      } else {
        r.locked = true;
        r.pose = this.state;
        r.state = this.emoteAs ?? this.state;
        return r;
      }
    }

    // 採摘、揮網：播完自動結束
    if (PERFORMS.has(this.state)) {
      if (this.t > this.performDuration) {
        this.state = 'free';
        this.t = 0;
      } else {
        r.locked = true;
        r.pose = this.state;
        r.state = this.state;
        r.faceAngle = this.performFace;
        return r;
      }
    }

    switch (this.state) {
      case 'addWood':
        r.locked = true;
        r.pose = 'throw';
        r.faceAngle = faceFire;
        this.#updateThrow();
        break;

      case 'roast': {
        r.locked = true;
        r.pose = 'roast';
        r.faceAngle = faceFire;
        // 自動挪到剛好的距離（坐在圓木上就不動，竹籤伸得到火）
        if (!this.seat) {
          const d = this.fireDistance || 1;
          const target = THREE.MathUtils.lerp(d, ROAST_DIST, 1 - Math.exp(-6 * dt));
          p.x *= target / d;
          p.z *= target / d;
        }
        // 火越旺烤越快
        this.doneness += (dt / ROAST_SECONDS) * (0.6 + this.campfire.strength * 0.4);
        this.character.stick.setDoneness(this.doneness);
        this.hud.setRoast(this.doneness);
        break;
      }

      case 'ride':
        r.pose = 'ride';
        r.speedMul = 1.35;
        break;

      case 'drive':
        r.pose = 'drive';
        r.speedMul = 1.5;
        r.turn = 0.45; // 車子轉彎慢一點，看起來比較像車
        break;

      case 'carpool':
        r.locked = true;
        r.pose = 'sit';
        break;

      case 'pillion': // 🚲 12/21 坐後座：不能自己走，位置跟著騎車的人
        r.locked = true;
        r.pose = 'pillion';
        break;

      case 'eat':
        r.locked = true;
        r.pose = 'eat';
        r.faceAngle = this.seat ? this.seat.face : this.dineSeat || (this.eatingDish && this._eatSofa) ? this.restFace : this.eatingDish ? null : faceFire; // 吃料理：面向原本的方向
        if (this.t > EAT_SECONDS) {
          const backSofa = this.eatingDish && this._eatSofa;
          this.eatingDish = false;
          this._eatSofa = false;
          this.state = this.seat || this.dineSeat || backSofa ? 'sofa' : 'free'; // 🍽️ 在餐桌椅子上吃完：繼續坐著
          if (this.seat) this.restFace = this.seat.face;
          this.t = 0;
        }
        break;

      case 'blanket':
        r.locked = true;
        r.pose = 'blanket';
        this._zzzTimer -= dt;
        if (this._zzzTimer <= 0) {
          this._zzzTimer = 1.1 + Math.random() * 0.4;
          this.zzz.spawn(this.character.getHeadWorldPosition((this._zv ??= new THREE.Vector3())));
        }
        break;

      case 'stargaze':
        r.locked = true;
        r.pose = 'lookUp';
        break;

      case 'piano':
        // 🎹 坐在鋼琴前彈（作者 11/30；別人看到的也是同一個姿勢）
        r.locked = true;
        r.pose = 'piano';
        r.faceAngle = this.restFace;
        break;

      case 'bounce':
        // 🛏️ 彈簧床：站在上面一直彈（姿勢裡上下跳，別人看到的也是同一個姿勢）
        r.locked = true;
        r.pose = 'bounce';
        r.faceAngle = this.restFace;
        break;

      case 'sofa':
      case 'sleep':
        r.locked = true;
        r.pose = this.state === 'sleep' ? 'sleep' : this.kotatsu ? 'kotatsu' : this.shower ? 'idle' : 'sit'; // ♨️ 暖桌：縮在棉被裡；🚿 淋浴：站著
        r.faceAngle = this.restFace;
        if (this.kotatsu && this.state === 'sofa' && (this._huuT -= dt) <= 0) {
          this._huuT = huuWait();
          spawnHuu(this.zzz, this.character.getHeadWorldPosition((this._zv ??= new THREE.Vector3())));
        }
        if (this.state === 'sleep') {
          this._zzzTimer -= dt;
          if (this._zzzTimer <= 0) {
            this._zzzTimer = 1.4 + Math.random() * 0.5;
            this.zzz.spawn(this.character.getHeadWorldPosition((this._zv ??= new THREE.Vector3())));
          }
        }
        break;

      case 'shrimp': {
        // 🎣 1/15 坐在釣蝦池邊（room.shrimpSpot 由 ui/ShrimpGame.js 設：池邊的位置、面向池子）
        const sp = this.room?.shrimpSpot;
        r.locked = true;
        r.pose = 'roast';
        if (sp) {
          r.faceAngle = sp.face;
          const k = 1 - Math.exp(-5 * dt);
          p.x += (sp.x - p.x) * k;
          p.z += (sp.z - p.z) * k;
        }
        break;
      }
      case 'octo':
        // 🐙🦑 1/8 船上拉章魚壺、夜釣（ui/OctopusGame.js；room.octoPose：拉的那一下 'reel'，平常 'roast'）
        r.locked = true;
        r.pose = this.room?.octoPose ?? 'tug';
        this.character.setProp('rod', r.pose.startsWith('squid')); // 🦑 12/21 夜釣拿竿子；拉章魚壺是握繩子
        this.character.setProp('fish', r.pose === 'showOff'); // 🐙 拉上來舉在頭上
        if (this.room?.octoFace != null) r.faceAngle = this.room.octoFace;
        break;
      case 'fish': {
        // 坐到碼頭盡頭、面向湖心
        const spot = this.room?.fishSpot;
        r.locked = true;
        r.pose = this.room?.fishing?.pose ?? 'roast'; // 平常和烤棉花糖同一個姿勢；拉竿、炫耀另外的姿勢
        if (spot) {
          r.faceAngle = spot.face;
          const k = 1 - Math.exp(-5 * dt);
          p.x += (spot.x - p.x) * k;
          p.z += (spot.z - p.z) * k;
        }
        break;
      }
    }

    r.state = this.state;
    // ⛵ 坐在船上（main.js 設 this.boat = { owner, seat() → {x,y,z,ry} }）：坐著划；乘客、釣魚時固定在座位上
    if (this.boat) {
      // 釣完魚（收竿）：人轉回船頭的方向，船才不會突然轉過去
      if (this.boat.owner && this.state === 'free' && this._boatPrev && this._boatPrev !== 'free') {
        const h = this.boat.heading?.();
        if (h != null) this.player.rotationY = h;
      }
      this._boatPrev = this.state;
      const s = this.boat.seat();
      if (this.state === 'free') {
        r.pose = 'sit';
        r.state = 'boat';
        r.speedMul = 1.15;
        if (!this.boat.owner) r.locked = true;
        // 🚣 划船競速：出發前不能動；出發後大家一樣快（走路跑步、吃料理加速都不算）
        if (this.boat.race) {
          if (Date.now() < this.boat.race.goAt) r.locked = true;
          else r.fixedSpeed = this.boat.race.speed;
        }
      }
      if (s) {
        p.y = s.y;
        if (!this.boat.owner || this.state !== 'free') {
          p.x = s.x;
          p.z = s.z;
          if (this.state === 'free') r.faceAngle = s.ry;
          else if (this.state === 'fish') r.faceAngle = this.room?.fishSpot?.face ?? s.ry; // 🎣 面向船邊甩竿的那一側
        }
      }
    }
    // 👟 吃了「腳步輕快」的料理：走路變快（騎腳踏車時取比較快的那個，不疊加）
    if (r.fixedSpeed) {
      /* 🚣 比賽中不吃加速 */
    } else if (this.buffSpeed > 1) r.speedMul = Math.max(r.speedMul ?? 1, this.buffSpeed);
    else if (this.buffSpeed < 1) r.speedMul = (r.speedMul ?? 1) * this.buffSpeed; // 😵 黑暗料理後遺症：走路慢一點
    return r;
  }

  #updateThrow() {
    const time = this.t; // 不能叫 t：會蓋掉翻譯函式 t()
    if (time >= 0.95 && !this._logSpawned) {
      this._logSpawned = true;
      this.character.setProp('log', false);
      this.character.getHandWorldPosition(this._logFrom);
      this.flyingLog.position.copy(this._logFrom);
      this.flyingLog.visible = true;
    }
    if (this._logSpawned && !this._logLanded) {
      // 拋物線飛向火堆中心
      const u = Math.min((time - 0.95) / 0.45, 1);
      const L = this.flyingLog;
      L.position.x = THREE.MathUtils.lerp(this._logFrom.x, 0, u);
      L.position.z = THREE.MathUtils.lerp(this._logFrom.z, 0, u);
      L.position.y = THREE.MathUtils.lerp(this._logFrom.y, 0.35, u) + Math.sin(u * Math.PI) * 0.7;
      L.rotation.y = u * 4;
      L.rotation.z = u * 2.5;
      if (u >= 1) {
        this._logLanded = true;
        L.visible = false;
        this.campfire.addFuel(WOOD_FUEL);
        this.onAddWood?.(); // M3：通知伺服器
        this.hud.toast(t('劈啪！火燒得更旺了 🔥'));
      }
    }
    if (time > 1.75) this.#backToSeat(); // 坐著丟的：丟完繼續坐
  }

  /** 目前該顯示的互動提示（HTML）或 null */
  get prompt() {
    if (EMOTE_IDS.has(this.state)) return null;
    // 手機、平板（有觸控按鈕）都用短版；電腦沒有按鈕，照舊顯示按鍵說明
    const P = this.compact || document.body.classList.contains('touch') ? PROMPTS_SHORT : PROMPTS;
    if (this.state === 'fish' && this.room?.fishing?.phase === 'show') return this.compact ? t('<kbd>F</kbd> 繼續釣　·　走開就舉著魚炫耀') : t('<kbd>F</kbd> 繼續釣魚　·　直接走開，就舉著魚到處炫耀 🐟');
    if (this.state === 'fish' && this.room?.fishing?.busy) return null;
    if (this.state === 'sofa' && this.seat?.fire) return P.seat; // 營火圓木才有烤棉花糖、添柴（坐墊、門口擺設沒有）
    if (this.state === 'sofa' && this.bathSeat?.bathKind === 'soak') return t('<kbd>E</kbd> 🧴 加入浴劑　·　移動就起身');
    if (this.state === 'sofa' && this.seat?.kind === 'big' && saltOn()) return t('<kbd>E</kbd> 🧴 加入浴劑　·　移動就起身'); // ♨️ 溫泉谷大池子
    if (this.state === 'sofa' && this.room?.rideSeat?.()) return t('<kbd>E</kbd> 🎠 上發條　·　移動就起身');
    if (this.state === 'sofa' && this.dineSeat?.hotpot) return this.room?.mine ? t('<kbd>E</kbd> 🍽️ 擺料理　·　<kbd>F</kbd> 🥢 涮一口　·　移動就起身') : t('<kbd>E</kbd> 🍽️ 吃一份　·　<kbd>F</kbd> 🥢 涮一口　·　移動就起身');
    if (this.state === 'sofa' && this.dineSeat) return this.room?.mine ? t('<kbd>E</kbd> 🍽️ 擺料理　·　移動就起身') : t('<kbd>E</kbd> 🍽️ 吃一份　·　移動就起身');
    if (this.state === 'blanket' && this.seat?.fire) return P.seatBlanket;
    if (this.state === 'free') {
      const x = this.extraPrompt?.(); // 🗺️ 站在藏寶圖的 ✕ 旁邊
      if (x) return x;
      if (this.room?.prompt) return this.room.prompt(this);
      return this.nearFire ? PROMPTS.near : null;
    }
    return P[this.state] ?? null;
  }
}
