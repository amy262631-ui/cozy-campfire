import { t } from '../i18n/i18n.js';

/**
 * 🥧 小烤箱出爐小遊戲（作者 12/20：烤箱料理要有操作畫面；營火鍋照樣能做普通版）
 *   約 10 秒、單手：看烤箱窗戶裡的甜點慢慢變色（白 → 淡黃 → 金黃 → 焦黑），金黃的時候按「出爐」
 *   外框借用打魚漿的樣式（.fpaste / .fp-*）
 *   回傳 Promise<'gold' | 'ok' | 'burnt' | 'skip' | null>（skip＝直接烤普通版；中途關掉＝null）
 */
const GOLD = [0.6, 0.76]; // 金黃區（進度 0～1，1＝燒焦）
const OK = [0.42, 0.9]; // 金黃以外、這個範圍內＝普通

/** 進度 → 甜點顏色（白麵團 → 淡黃 → 金黃 → 焦黑） */
function doughColor(p) {
  const stops = [
    [0, [247, 238, 222]],
    [0.42, [240, 214, 150]],
    [0.68, [214, 150, 58]],
    [0.9, [130, 76, 30]],
    [1, [40, 26, 18]],
  ];
  let i = 0;
  while (i < stops.length - 2 && p > stops[i + 1][0]) i++;
  const [a, ca] = stops[i];
  const [b, cb] = stops[i + 1];
  const k = Math.max(0, Math.min(1, (p - a) / (b - a)));
  return `rgb(${ca.map((v, j) => Math.round(v + (cb[j] - v) * k)).join(',')})`;
}

export function playBake({ audio, icon = '🥧', name = '' } = {}) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'fpaste bake';
    root.innerHTML = `<div class="fp-card">
      <div class="fp-top"><b>${t('🥧 小烤箱：{name}', { name })}</b><button type="button" class="fp-x" aria-label="${t('關閉')}">✕</button></div>
      <div class="fp-tip">${t('麵團放進去、關上門。看窗戶裡的顏色，變成<b>金黃色</b>的時候按「出爐」！')}</div>
      <div class="bk-oven"><div class="bk-win"><div class="bk-light"></div><div class="bk-tray"><div class="bk-dough"></div><i class="bk-ic">${icon}</i></div></div><div class="bk-knobs"><i></i><i></i></div></div>
      <div class="bk-meter"><div class="bk-ok"></div><div class="bk-gold"></div><div class="bk-needle"></div></div>
      <div class="bk-row"><button type="button" class="fp-btn bk-go">${t('🔥 開始烤')}</button><button type="button" class="mini-btn ghost bk-skip">${t('直接烤（普通版）')}</button></div>
    </div>`;
    document.body.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const dough = $('.bk-dough');
    const needle = $('.bk-needle');
    const tip = $('.fp-tip');
    const go = $('.bk-go');
    const skip = $('.bk-skip');
    $('.bk-ok').style.cssText = `left:${OK[0] * 100}%;width:${(OK[1] - OK[0]) * 100}%`;
    $('.bk-gold').style.cssText = `left:${GOLD[0] * 100}%;width:${(GOLD[1] - GOLD[0]) * 100}%`;
    let raf = 0;
    let t0 = 0;
    let dur = 0;
    let p = 0;
    let state = 'ready';
    let hum = 0;
    const finish = (r) => {
      cancelAnimationFrame(raf);
      clearInterval(hum);
      setTimeout(() => root.remove(), r === null || r === 'skip' ? 0 : 1600);
      resolve(r);
    };
    const paint = () => {
      dough.style.background = doughColor(p);
      dough.style.boxShadow = p > 0.9 ? `0 0 ${Math.round((p - 0.9) * 120)}px rgba(40,30,20,.9)` : '';
      root.querySelector('.bk-ic').style.filter = `sepia(${Math.min(1, p * 1.2)}) brightness(${p > 0.85 ? 1 - (p - 0.85) * 3 : 1})`;
      needle.style.left = `${Math.min(100, p * 100)}%`;
    };
    const out = () => {
      if (state !== 'bake') return;
      state = 'done';
      cancelAnimationFrame(raf);
      clearInterval(hum);
      const r = p >= GOLD[0] && p <= GOLD[1] ? 'gold' : p >= OK[1] ? 'burnt' : 'ok';
      root.querySelector('.bk-oven').classList.add('open');
      audio?.sfx?.(r === 'burnt' ? 'plunk' : 'bell');
      tip.innerHTML = r === 'gold' ? t('⭐ 金黃剛好！香噴噴出爐～') : r === 'burnt' ? t('💨 糟糕，烤焦了⋯⋯') : p < GOLD[0] ? t('還有點白白的，不過可以吃！') : t('有點深，不過可以吃！');
      go.disabled = true;
      go.textContent = r === 'gold' ? t('⭐ 金黃版') : r === 'burnt' ? t('💀 烤焦了') : t('🍽️ 普通版');
      finish(r);
    };
    const tick = (now) => {
      p = (now - t0) / dur;
      paint();
      if (p >= 1) {
        p = 1;
        out();
        return;
      }
      raf = requestAnimationFrame(tick);
    };
    go.addEventListener('click', () => {
      if (state === 'ready') {
        state = 'bake';
        root.querySelector('.bk-oven').classList.add('on');
        skip.remove();
        go.textContent = t('🧤 出爐！');
        tip.innerHTML = t('看顏色⋯⋯<b>金黃色</b>的時候按「出爐」');
        dur = 7000 + Math.random() * 3000; // 每次快慢不一樣，要用眼睛看
        t0 = performance.now();
        audio?.sfx?.('tap');
        hum = setInterval(() => audio?.sfx?.('tap'), 1800);
        raf = requestAnimationFrame(tick);
      } else out();
    });
    skip.addEventListener('click', () => finish('skip'));
    $('.fp-x').addEventListener('click', () => finish(state === 'done' ? null : null));
    paint();
  });
}
