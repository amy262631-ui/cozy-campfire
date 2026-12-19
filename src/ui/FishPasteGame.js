import { t } from '../i18n/i18n.js';

/**
 * 🍢 打魚漿小遊戲（作者 12/19：「打魚漿能不能有互動畫面，自己打漿」；藍圖確認：剁魚肉 → 摔打出彈性 → 擠魚丸）
 *   約 30 秒、手機單手：
 *   1 🔪 剁魚肉（8 秒）：連點，點越多剁越細（20 下滿分）
 *   2 👋 摔打（5 次）：Q 度條指針左右跑，跑到綠色區按下去 → 啪！
 *   3 ✊ 擠魚丸（3 顆）：按住魚丸慢慢變大，大小剛好（在圈圈裡）放開 → 噗通掉進熱水
 *   回傳 Promise<{ score: 0～1, q: 是否 Q 彈 } | null>（中途關掉＝null）
 */
export function playFishPaste({ audio } = {}) {
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'fpaste';
    root.innerHTML = `<div class="fp-card">
      <div class="fp-top"><b>${t('🍢 打魚漿')}</b><span class="fp-step"></span><button type="button" class="fp-x" aria-label="${t('關閉')}">✕</button></div>
      <div class="fp-tip"></div>
      <div class="fp-stage">
        <div class="fp-board"></div>
        <div class="fp-bowl"><div class="fp-paste"></div></div>
        <div class="fp-pot"><div class="fp-water"></div><div class="fp-steam">♨ ♨</div></div>
        <div class="fp-ball"></div><div class="fp-ring"></div>
        <div class="fp-fish">🐟</div><div class="fp-fx"></div>
      </div>
      <div class="fp-meter"><div class="fp-zone"></div><div class="fp-needle"></div></div>
      <div class="fp-bar"><i></i></div>
      <button type="button" class="fp-btn"></button>
    </div>`;
    document.body.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const stepEl = $('.fp-step');
    const tip = $('.fp-tip');
    const btn = $('.fp-btn');
    const bar = $('.fp-bar i');
    const fish = $('.fp-fish');
    const fx = $('.fp-fx');
    const meter = $('.fp-meter');
    const needle = $('.fp-needle');
    const zone = $('.fp-zone');
    const paste = $('.fp-paste');
    const ball = $('.fp-ball');
    const ring = $('.fp-ring');
    const bowl = $('.fp-bowl');
    let raf = 0;
    let done = false;
    const scores = [0, 0, 0];
    const pop = (text) => {
      const s = document.createElement('span');
      s.textContent = text;
      fx.appendChild(s);
      setTimeout(() => s.remove(), 700);
    };
    const end = (res) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      cleanKeys();
      root.remove();
      resolve(res);
    };
    $('.fp-x').addEventListener('click', () => end(null));
    const setStep = (n, text, label) => {
      stepEl.textContent = `${n}/3`;
      tip.textContent = text;
      btn.textContent = label;
      root.dataset.step = n;
    };
    // 同一顆按鈕，手機點、按住；電腦也可以按空白鍵
    let onDown = null;
    let onUp = null;
    btn.addEventListener('pointerdown', (e) => (e.preventDefault(), onDown?.()));
    btn.addEventListener('pointerup', (e) => (e.preventDefault(), onUp?.()));
    btn.addEventListener('pointerleave', () => onUp?.());
    const key = (e) => {
      if (e.code !== 'Space' || e.repeat) return;
      e.preventDefault();
      (e.type === 'keydown' ? onDown : onUp)?.();
    };
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);
    const cleanKeys = () => (window.removeEventListener('keydown', key), window.removeEventListener('keyup', key));

    // ---- 1 🔪 剁魚肉 ----
    const chop = () => {
      setStep(1, t('連點剁魚肉！越碎越好'), t('🔪 剁！'));
      let taps = 0;
      let t0 = 0;
      const DUR = 8000;
      onDown = () => {
        if (!t0) t0 = performance.now();
        taps++;
        audio?.sfx?.('tap');
        fish.style.transform = `scale(${Math.max(0.35, 1 - taps * 0.03)}) rotate(${taps % 2 ? -6 : 6}deg)`;
        fish.textContent = taps < 8 ? '🐟' : taps < 16 ? '🍥' : '🤍';
        pop('🔪');
      };
      onUp = null;
      const tick = () => {
        const el = t0 ? performance.now() - t0 : 0;
        bar.style.width = `${Math.min(100, (el / DUR) * 100)}%`;
        if (el >= DUR) {
          scores[0] = Math.min(1, taps / 20);
          fish.style.display = 'none';
          paste.style.opacity = 1;
          return slap();
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    // ---- 2 👋 摔打 ----
    const slap = () => {
      setStep(2, t('指針跑到綠色時按下去，把魚漿摔進碗裡（5 次）'), t('👋 摔！'));
      meter.style.display = 'block';
      let hits = 0;
      let n = 0;
      let x = 0;
      let dir = 1;
      let speed = 1.1;
      let lock = 0;
      const W = 0.22; // 綠色區寬度
      let zc = 0.5;
      const place = () => {
        zc = 0.2 + Math.random() * 0.6;
        zone.style.left = `${(zc - W / 2) * 100}%`;
        zone.style.width = `${W * 100}%`;
      };
      place();
      let last = performance.now();
      onDown = () => {
        if (performance.now() < lock) return;
        lock = performance.now() + 350;
        n++;
        const ok = Math.abs(x - zc) <= W / 2;
        if (ok) hits++;
        audio?.sfx?.(ok ? 'bell' : 'tap');
        pop(ok ? t('啪！Q 彈') : t('啪…'));
        bowl.classList.remove('hit');
        void bowl.offsetWidth;
        bowl.classList.add('hit');
        paste.style.transform = `scaleY(${0.7 + hits * 0.06})`;
        bar.style.width = `${(n / 5) * 100}%`;
        speed += 0.18;
        place();
        if (n >= 5) {
          scores[1] = hits / 5;
          meter.style.display = 'none';
          setTimeout(squeeze, 400);
          onDown = null;
        }
      };
      onUp = null;
      const tick = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        x += dir * speed * dt;
        if (x > 1) (x = 1), (dir = -1);
        if (x < 0) (x = 0), (dir = 1);
        needle.style.left = `${x * 100}%`;
        if (n < 5) raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    // ---- 3 ✊ 擠魚丸 ----
    const squeeze = () => {
      setStep(3, t('按住擠魚丸，大小跟圈圈一樣時放開（3 顆）'), t('✊ 按住擠'));
      ring.style.display = 'block';
      ball.style.display = 'block';
      let good = 0;
      let n = 0;
      let size = 0;
      let holding = false;
      let last = 0;
      const TARGET = 0.62; // 圈圈大小（0～1）
      ring.style.transform = `translate(-50%, -50%) scale(${TARGET})`;
      const drop = () => {
        holding = false;
        cancelAnimationFrame(raf);
        n++;
        const ok = Math.abs(size - TARGET) <= 0.1;
        if (ok) good++;
        audio?.sfx?.(ok ? 'splash' : 'tap');
        pop(ok ? t('噗通！圓圓的') : size < TARGET ? t('太小了') : t('太大變形了'));
        ball.classList.add('drop');
        bar.style.width = `${(n / 3) * 100}%`;
        setTimeout(() => {
          ball.classList.remove('drop');
          size = 0;
          ball.style.transform = 'translate(-50%, -50%) scale(0)';
          if (n >= 3) finish(good / 3);
        }, 450);
      };
      onDown = () => {
        if (holding || n >= 3 || ball.classList.contains('drop')) return;
        holding = true;
        last = performance.now();
        const tick = (now) => {
          if (!holding) return;
          size += ((now - last) / 1000) * 0.55;
          last = now;
          ball.style.transform = `translate(-50%, -50%) scale(${Math.min(1.1, size)})`;
          if (size >= 1.1) return drop();
          raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      };
      onUp = () => holding && drop();
    };

    const finish = (s3) => {
      scores[2] = s3;
      onDown = onUp = null;
      cleanKeys();
      const score = scores[0] * 0.25 + scores[1] * 0.4 + scores[2] * 0.35;
      const q = score >= 0.75;
      ring.style.display = 'none';
      ball.style.display = 'none';
      tip.innerHTML = q ? `⭐ <b>${t('Q 彈魚丸！')}</b> ${t('多送 1 顆')}` : `🍢 <b>${t('魚丸做好了')}</b>`;
      stepEl.textContent = '';
      btn.textContent = t('收進採集籃');
      btn.addEventListener('click', () => end({ score, q }), { once: true });
    };
    chop();
  });
}
