/**
 * 🎮 遊戲手把（日本玩家建議；作者 2027/1/1 15:05「可」）
 *   按鈕＝送出一樣的鍵盤按鍵（E、F、Z、空白鍵、Esc），所以釣魚、釣蝦、撬牡蠣這些吃鍵盤的地方不用另外接
 *   左搖桿走路（推到底跑）、右搖桿轉鏡頭、後面兩顆拉近拉遠；鍵盤、滑鼠、手把可以同時用
 *   畫面上的「按 E」：最後用的是手把就換成手把的按鈕，碰鍵盤、滑鼠就換回來
 *   ⚡ 沒接手把：每格只看一個開關，什麼都不做
 *   瀏覽器規定：接上後要先按一下按鈕，網頁才看得到手把
 */
import { t } from '../i18n/i18n.js';

const DEAD = 0.2; // 搖桿放著會飄，這麼小不算
/** 標準手把的第幾顆 → 鍵盤按鍵 */
const KEYS = { 0: ['KeyE', 'e'], 1: ['Escape', 'Escape'], 2: ['KeyF', 'f'], 3: ['Space', ' '], 4: ['KeyZ', 'z'], 10: ['ShiftLeft', 'Shift'] };
/** 畫面上寫的名字：看牌子（同一個位置，各家寫的字不一樣） */
const NAMES = {
  xbox: { E: 'A', Esc: 'B', F: 'X', Space: 'Y', Z: 'LB', Shift: 'L3' },
  ps: { E: '✕', Esc: '○', F: '□', Space: '△', Z: 'L1', Shift: 'L3' },
  sw: { E: 'B', Esc: 'A', F: 'Y', Space: 'X', Z: 'L', Shift: 'L3' },
};
const KBD = { E: 'E', F: 'F', Z: 'Z', 空白鍵: 'Space', Space: 'Space', スペース: 'Space', 스페이스: 'Space', '⇧': 'Shift', Esc: 'Esc' };
const brandOf = (id) => (/045e|xbox/i.test(id) ? 'xbox' : /054c|playstation|dualsense|dualshock|^wireless controller/i.test(id) ? 'ps' : /057e|nintendo|joy-?con|pro controller/i.test(id) ? 'sw' : 'xbox');

let names = null; // 現在畫面上用哪一套名字（null＝寫鍵盤的）

/** 有 <kbd> 的提示：換成手把的按鈕 */
export const padHtml = (html) => (names && html ? html.replace(/<kbd>([^<]*)<\/kbd>/g, (m, k) => (KBD[k] ? `<kbd class="pad-key">${names[KBD[k]]}</kbd>` : m)) : html);
/** 一般文字裡的「按 E」「Esc」（不用 lookbehind：舊 iPhone 整個遊戲會打不開） */
export const padText = (s) => (names && typeof s === 'string' ? s.replace(/(^|[^A-Za-z0-9])(Esc|Shift|[EFZ])(?![A-Za-z0-9])/g, (m, a, k) => a + names[k]) : s);

export function createGamepad({ input, cameraRig, toast }) {
  let on = false; // 有沒有接手把
  let armed = false; // 按過一次按鈕才算數（有些耳機、鍵盤會假裝成手把，搖桿還一直偏）
  let told = false;
  let at = -1;
  const down = {}; // 第幾顆 → 按著的鍵
  const pads = () => {
    try {
      return [...(navigator.getGamepads?.() ?? [])].filter((g) => g?.connected && (g.mapping === 'standard' || (g.axes.length >= 4 && g.buttons.length >= 10)));
    } catch {
      return []; // 嵌在別的網站裡，對方不准用手把
    }
  };
  const look = () => (on = pads().length > 0);
  const send = (type, [code, key]) => {
    const ev = () => new KeyboardEvent(type, { code, key, bubbles: true, cancelable: true });
    const el = document.activeElement;
    // 正在打字：關閉鍵先收起打字框；其他按鍵照樣給遊戲（不會打進字裡）
    if (code === 'Escape' && type === 'keydown' && el?.matches?.('input, textarea')) {
      el.dispatchEvent(ev());
      el.blur();
      if (el.closest('#chat-input')) return;
    }
    document.body.dispatchEvent(ev());
  };
  const release = () => {
    input.padMove.x = input.padMove.y = 0;
    for (const i of Object.keys(down)) {
      send('keyup', down[i]);
      delete down[i];
    }
  };
  /** 畫面上的按鍵名字換成手把／換回鍵盤 */
  const show = (next) => {
    if (next === names) return;
    names = next;
    document.body.classList.toggle('pad', !!names);
    for (const k of document.querySelectorAll('.hint kbd, .fish-alert kbd, .fish-reel kbd, .mer-key')) {
      k.dataset.k ??= k.textContent;
      const to = k.dataset.k === 'W' ? '🕹️' : names?.[KBD[k.dataset.k]];
      k.textContent = names && to ? to : k.dataset.k;
    }
  };
  addEventListener('gamepadconnected', look);
  addEventListener('gamepaddisconnected', () => {
    if (look()) return;
    release();
    if (armed) toast(t('🎮 手把斷線了'), 2500);
    armed = false;
    show(null);
  });
  const back = (e) => e.isTrusted && names && show(null); // 碰了鍵盤、滑鼠、螢幕
  addEventListener('keydown', back, true);
  addEventListener('pointerdown', back, true);
  look();

  const axis = (v = 0) => (Math.abs(v) < DEAD ? 0 : (v - Math.sign(v) * DEAD) / (1 - DEAD));
  return {
    /** 每格叫一次（要在玩家移動之前） */
    update(dt) {
      if (!on) return;
      if (!document.hasFocus()) return release(); // 在玩別的視窗：不要跟著動
      const list = pads();
      const g = list.find((x) => x.buttons.some((b) => b.pressed)) ?? list.find((x) => x.index === at) ?? list[0];
      if (!g) return release();
      if (g.index !== at) release(), (at = g.index);
      const pressed = g.buttons.some((b) => b.pressed);
      if (!armed && !pressed) return;
      armed = true;

      // 左搖桿（十字鍵也可以走）
      const bt = (i) => !!g.buttons[i]?.pressed;
      let x = axis(g.axes[0]) || (bt(15) ? 1 : 0) - (bt(14) ? 1 : 0);
      let y = -axis(g.axes[1]) || (bt(12) ? 1 : 0) - (bt(13) ? 1 : 0);
      const len = Math.hypot(x, y);
      if (len > 1) (x /= len), (y /= len);
      input.padMove.x = x;
      input.padMove.y = y;
      // 右搖桿轉鏡頭、LT 拉近、RT 拉遠
      const rx = axis(g.axes[2]);
      const ry = axis(g.axes[3]);
      const zoom = (g.buttons[7]?.value ?? 0) - (g.buttons[6]?.value ?? 0);
      if (rx || ry || Math.abs(zoom) > 0.1) cameraRig.nudge(-rx * 2.6 * dt, ry * 1.5 * dt, Math.abs(zoom) > 0.1 ? Math.exp(zoom * 1.4 * dt) : 1);
      // 按鈕
      for (const i of Object.keys(KEYS)) {
        const p = bt(i);
        if (p && !down[i]) {
          down[i] = KEYS[i];
          send('keydown', KEYS[i]);
        } else if (!p && down[i]) {
          delete down[i];
          send('keyup', KEYS[i]);
        }
      }
      if (!(pressed || len || rx || ry)) return;
      input.markActive();
      show(NAMES[brandOf(g.id)]);
      if (told) return;
      told = true;
      toast(t('🎮 手把接好了！左搖桿走路、右搖桿轉鏡頭，{a} 互動、{x} 釣魚、{b} 關視窗', { a: names.E, x: names.F, b: names.Esc }), 6000);
    },
    /** 魚咬鉤：手把震一下（有支援的才會） */
    rumble(ms = 250) {
      if (!names) return;
      const g = pads().find((x) => x.index === at);
      g?.vibrationActuator?.playEffect?.('dual-rumble', { duration: ms, strongMagnitude: 0.7, weakMagnitude: 0.9 })?.catch?.(() => {});
    },
  };
}
