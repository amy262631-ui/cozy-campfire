import { t } from '../i18n/i18n.js';

/**
 * 💡 稱號教學（作者 12/7 08:58「背包按鈕亮一下 → 稱號亮一下，跟現在登入有松果提示一樣，就教學一次」）
 *   12/11 第一次拿到稱號通知時開始：
 *     ① 「🎒 背包」按鈕暖金色呼吸光＋小氣泡「點背包看看你的稱號」
 *     ② 背包打開後換「🏅 稱號」分頁亮＋小氣泡「點這裡換稱號」
 *     點到稱號分頁就結束；每一步「看得到」15 秒沒點也結束（被每日卡、公告蓋住的時間不算）。這台裝置只教一次（localStorage）
 *   樣子跟 12/5 松果膠囊的提示一樣（.pc-hint-bubble、呼吸光）
 */
const KEY = 'cozy-title-hint-1211';
const STEP_MS = 15000;

export function startTitleHint() {
  try {
    if (localStorage.getItem(KEY)) return;
    localStorage.setItem(KEY, '1');
  } catch {
    return; // 無痕模式：不打擾
  }
  const bubble = document.createElement('div');
  bubble.className = 'pc-hint-bubble';
  document.getElementById('ui').appendChild(bubble);
  let target = null;
  let step = 0;
  let seenMs = 0; // 這一步實際被看到多久
  let posT = 0;

  const unglow = () => target?.classList.remove('hint-glow');
  const done = () => {
    clearInterval(posT);
    unglow();
    bubble.classList.add('out');
    setTimeout(() => bubble.remove(), 600);
  };
  /** 目標現在看得到嗎：中間那一點最上面的就是它（沒被每日卡、公告、別的視窗蓋住） */
  const visible = () => {
    const r = target?.getBoundingClientRect();
    if (!r?.width) return false;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
    return !!top && (top === target || target.contains(top));
  };
  /** 氣泡放在目標上面（背包在下面）或下面（分頁在視窗上方） */
  const place = () => {
    if (!target?.isConnected) return;
    const r = target.getBoundingClientRect();
    const on = visible();
    bubble.style.visibility = on ? '' : 'hidden';
    if (!on) return;
    const above = r.top > window.innerHeight / 2;
    bubble.classList.toggle('up', above);
    bubble.style.left = `${Math.max(8, Math.min(window.innerWidth - bubble.offsetWidth - 8, r.left + r.width / 2 - bubble.offsetWidth / 2))}px`;
    bubble.style.top = above ? `${r.top - bubble.offsetHeight - 10}px` : `${r.bottom + 10}px`;
    bubble.style.setProperty('--ax', `${r.left + r.width / 2 - bubble.offsetLeft}px`);
  };
  const go = (el, text) => {
    unglow();
    target = el;
    target.classList.add('hint-glow');
    bubble.textContent = text;
    seenMs = 0;
    place();
  };

  // ① 背包
  const bag = document.getElementById('bag-btn');
  if (!bag) return done();
  step = 1;
  go(bag, t('💡 點「🎒 背包」看看你的稱號！'));
  posT = setInterval(() => {
    // ② 背包打開了：稱號分頁亮
    const tab = document.querySelector('[data-bag="title"]');
    if ((step === 1 || step === 2) && tab && tab !== target) {
      // 背包每次換分頁都會重畫（按鈕換新的）→ 跟著換
      const first = step === 1;
      step = 2;
      document.body.appendChild(bubble); // 背包視窗在 #ui 外面 → 氣泡也搬出去，才蓋得過視窗
      bubble.style.zIndex = '100000';
      go(tab, t('💡 點這裡選今天要戴的稱號'));
      if (!first) seenMs = 0;
      tab.addEventListener('click', done, { once: true });
    }
    if (step === 2 && !tab) return done(); // 沒點就關掉背包
    if (visible() && (seenMs += 300) > STEP_MS) return done();
    place();
  }, 300);
}
