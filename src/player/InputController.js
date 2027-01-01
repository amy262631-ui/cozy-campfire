/**
 * 鍵盤輸入 + 玩家活動偵測（用於判斷是否進入掛機巡航鏡頭）。
 * 手機虛擬搖桿寫入 this.virtualMove，動作按鈕呼叫 emitAction()，與鍵盤走同一條路。
 */
const MOVE_KEYS = {
  KeyW: 'forward',
  ArrowUp: 'forward',
  KeyS: 'backward',
  ArrowDown: 'backward',
  KeyA: 'left',
  ArrowLeft: 'left',
  KeyD: 'right',
  ArrowRight: 'right',
};
/** 電腦版：Shift 按一下切換跑步／走路（很多人不知道要「按住」，手機搖桿推到底本來就會跑） */
const RUN_KEYS = new Set(['ShiftLeft', 'ShiftRight']);

/** 單次觸發的動作鍵 */
const ACTION_KEYS = {
  KeyE: 'interact', // 添柴火（M5 起也用來看木牌）
  KeyF: 'roast', // 烤棉花糖
  KeyZ: 'blanket', // 裹毯發呆
  Space: 'stargaze', // 仰望星空
};

export class InputController {
  constructor() {
    this.state = { forward: false, backward: false, left: false, right: false, run: false };
    this.virtualMove = { x: 0, y: 0 };
    this.padMove = { x: 0, y: 0 }; // 🎮 手把左搖桿（GamepadInput.js 每格寫進來）
    /** 👉 帶我去（新手小任務）：自動走路的方向（跟搖桿一樣的 x、y）；玩家自己一動就取消 */
    this.autoMove = null;
    this.lastActivity = performance.now();
    this._actionListeners = [];

    window.addEventListener('keydown', (e) => this.#onKey(e, true));
    window.addEventListener('keyup', (e) => this.#onKey(e, false));
    window.addEventListener('blur', () => this.#releaseAll());
    document.addEventListener('visibilitychange', () => document.hidden && this.#releaseAll());

    const bump = () => this.markActive();
    window.addEventListener('pointerdown', bump);
    window.addEventListener('pointermove', bump);
    window.addEventListener('wheel', bump, { passive: true });
    window.addEventListener('touchstart', bump, { passive: true });
    // 打字（手機鍵盤、輸入法）也算有在玩：不然聊天聊久了會被當成掛機（作者 11/21）
    window.addEventListener('input', bump, true);
    window.addEventListener('compositionupdate', bump, true);
  }

  #onKey(e, pressed) {
    // 暫停輸入時只忽略「按下」，放開一定要記錄，否則角色會一直往前走
    if (!this.enabled && pressed) return;
    const tag = e.target?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;

    const action = ACTION_KEYS[e.code];
    if (action) {
      e.preventDefault();
      if (pressed && !e.repeat) this.emitAction(action);
      return;
    }

    if (RUN_KEYS.has(e.code)) {
      if (pressed && !e.repeat) {
        this.runToggle = !this.runToggle;
        this.onRunToggle?.(this.runToggle);
      }
      this.markActive();
      return;
    }

    const move = MOVE_KEYS[e.code];
    if (!move) return;
    if (e.code.startsWith('Arrow')) e.preventDefault();
    this.state[move] = pressed;
    this.markActive();
  }

  #releaseAll() {
    for (const k of Object.keys(this.state)) this.state[k] = false;
    this.virtualMove.x = this.virtualMove.y = 0;
    this.padMove.x = this.padMove.y = 0;
  }

  /** 註冊動作回呼：cb('interact' | 'roast' | 'blanket' | 'stargaze') */
  onAction(cb) {
    this._actionListeners.push(cb);
  }

  emitAction(name) {
    if (!this.enabled) return;
    this.markActive();
    for (const cb of this._actionListeners) cb(name);
  }

  /** 設為 false 時忽略所有輸入（例如進場畫面開著時） */
  get enabled() {
    return this._enabled ?? true;
  }

  set enabled(v) {
    this._enabled = v;
    if (!v) this.#releaseAll(); // 暫停（換房間、進場畫面）時，清掉所有按住的鍵
  }

  markActive() {
    this.lastActivity = performance.now();
  }

  /** 距離上次操作經過幾秒 */
  get idleSeconds() {
    return (performance.now() - this.lastActivity) / 1000;
  }

  get isRunning() {
    return !!this.runToggle || Math.hypot(this.virtualMove.x, this.virtualMove.y) > 0.95 || Math.hypot(this.padMove.x, this.padMove.y) > 0.95;
  }

  /** 是否有移動輸入（用來取消坐著的動作） */
  get hasMoveInput() {
    const v = this.getMoveVector();
    return Math.hypot(v.x, v.y) > 0.2;
  }

  /**
   * 回傳正規化的移動向量：x = 右(+)/左(-)，y = 前(+)/後(-)
   */
  /** 玩家自己有按方向鍵或推搖桿（不算自動走路） */
  get userMoving() {
    return this.state.forward || this.state.backward || this.state.left || this.state.right || Math.hypot(this.virtualMove.x, this.virtualMove.y) > 0.1 || Math.hypot(this.padMove.x, this.padMove.y) > 0.1;
  }

  getMoveVector() {
    if (!this.enabled) return { x: 0, y: 0 };
    let x = (this.state.right ? 1 : 0) - (this.state.left ? 1 : 0) + this.virtualMove.x + this.padMove.x;
    let y = (this.state.forward ? 1 : 0) - (this.state.backward ? 1 : 0) + this.virtualMove.y + this.padMove.y;
    if (this.autoMove && Math.hypot(x, y) < 0.1) {
      x = this.autoMove.x;
      y = this.autoMove.y;
    }
    const len = Math.hypot(x, y);
    if (len > 1) {
      x /= len;
      y /= len;
    }
    return { x, y };
  }
}
