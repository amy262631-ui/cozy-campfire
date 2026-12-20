import { t } from '../i18n/i18n.js';

/**
 * 🍢 打魚漿小遊戲（作者 12/19：「打魚漿能不能有互動畫面，自己打漿」）
 *   畫面：作者 20:41～20:43 選「從上面往下看、省去細節」；貓掌只有掌（不要手腕），顏色跟玩家毛色一樣
 *   約 30 秒、手機單手：
 *   1 🔪 剁魚肉（最多 8 秒）：連點，畫面一段一段變（大塊 → 小塊 → 碎碎 → 魚泥），剁 18 下變成魚泥就直接下一步（12/20 作者：剁到一半畫面沒變、一直剁很無趣）
 *   2 👋 摔打（5 次）：Q 度條指針左右跑，跑到綠色區按下去 — 啪
 *   3 🐾 擠魚丸（3 顆）：按住魚丸在貓掌前變大，跟綠圈一樣大時放開 → 飛進鍋子 — 噗通
 *   回傳 Promise<{ score: 0～1, q: 是否 Q 彈 } | null>（中途關掉＝null）
 */
const BALL = `<radialGradient id="fpBall" cx=".38" cy=".32" r=".75"><stop offset="0" stop-color="#fff"/><stop offset=".75" stop-color="#f1e8db"/><stop offset="1" stop-color="#ddcfba"/></radialGradient>`;
const TABLE = '<rect width="320" height="220" fill="#5a3f2b"/><path d="M0 40h320M0 95h320M0 150h320M0 205h320" stroke="#4d3524" stroke-width="3"/>';
const bowl = (x, y) => `<g transform="translate(${x} ${y})"><circle r="62" fill="#f7f0e4" stroke="#d8ccb8" stroke-width="3"/><circle r="54" fill="none" stroke="#5b8fc7" stroke-width="4"/><circle r="44" fill="#efe5d6"/></g>`;
const SVG_NS = 'http://www.w3.org/2000/svg';

export function playFishPaste({ audio, pawColor = 0xf4b27e } = {}) {
  const paw = `#${(pawColor >>> 0).toString(16).padStart(6, '0')}`;
  return new Promise((resolve) => {
    const root = document.createElement('div');
    root.className = 'fpaste';
    root.innerHTML = `<div class="fp-card">
      <div class="fp-top"><b>${t('🍢 打魚漿')}</b><span class="fp-step"></span><button type="button" class="fp-x" aria-label="${t('關閉')}">✕</button></div>
      <div class="fp-tip"></div>
      <div class="fp-stage"><svg class="fp-svg" viewBox="0 0 320 220"><defs>${BALL}</defs><g class="fp-scene"></g></svg><div class="fp-fx"></div></div>
      <div class="fp-meter"><div class="fp-zone"></div><div class="fp-needle"></div></div>
      <div class="fp-bar"><i></i></div>
      <button type="button" class="fp-btn"></button>
    </div>`;
    document.body.appendChild(root);
    const $ = (s) => root.querySelector(s);
    const scene = $('.fp-scene');
    const stepEl = $('.fp-step');
    const tip = $('.fp-tip');
    const btn = $('.fp-btn');
    const bar = $('.fp-bar i');
    const fx = $('.fp-fx');
    const meter = $('.fp-meter');
    const needle = $('.fp-needle');
    const zone = $('.fp-zone');
    const sfx = (k) => audio?.sfx?.(k);
    let raf = 0;
    let done = false;
    const scores = [0, 0, 0];
    let onDown = null;
    let onUp = null;
    const pop = (text, x = 50, y = 22) => {
      const s = document.createElement('span');
      s.textContent = text;
      s.style.left = `${x}%`;
      s.style.top = `${y}%`;
      fx.appendChild(s);
      setTimeout(() => s.remove(), 700);
    };
    const replay = (el) => {
      el.classList.remove('hit');
      void el.getBoundingClientRect();
      el.classList.add('hit');
    };
    const key = (e) => {
      if (e.code !== 'Space' || e.repeat) return;
      e.preventDefault();
      (e.type === 'keydown' ? onDown : onUp)?.();
    };
    const cleanKeys = () => (window.removeEventListener('keydown', key), window.removeEventListener('keyup', key));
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
      bar.style.width = '0%';
    };
    // 同一顆按鈕：手機點、按住；電腦也可以按空白鍵
    btn.addEventListener('pointerdown', (e) => (e.preventDefault(), onDown?.()));
    btn.addEventListener('pointerup', (e) => (e.preventDefault(), onUp?.()));
    btn.addEventListener('pointerleave', () => onUp?.());
    window.addEventListener('keydown', key);
    window.addEventListener('keyup', key);

    // ---- 1 🔪 剁魚肉 ----
    const chop = () => {
      setStep(1, t('連點剁魚肉！越碎越好'), t('🔪 剁！'));
      scene.innerHTML = `${TABLE}<rect x="40" y="40" width="240" height="140" rx="22" fill="#d9a96c" stroke="#b9864d" stroke-width="4"/>
        <path class="fp-fillet" d="M80 110q40-30 90-12q6 12 0 24q-50 18-90-12z" fill="#ffe1d9"/>
        <g class="fp-mince"></g>
        <ellipse class="fp-mush" cx="215" cy="110" rx="0" ry="0" fill="#ffd9cf" stroke="#f2bfb2" stroke-width="2"/>
        <g class="fp-knife"><rect x="150" y="54" width="30" height="74" rx="4" fill="#d4dce2" transform="rotate(20 165 91)"/><rect x="176" y="26" width="12" height="34" rx="5" fill="#6b4226" transform="rotate(20 165 91)"/></g>`;
      const fillet = $('.fp-fillet');
      const mince = $('.fp-mince');
      const knife = $('.fp-knife');
      const mush = $('.fp-mush');
      let taps = 0;
      let t0 = 0;
      const DUR = 8000;
      const FULL = 18; // 剁 18 下＝魚泥（滿分），直接下一步
      const STAGE = [[4, t('切成大塊了，繼續！')], [9, t('變小塊了！')], [14, t('碎碎的了，快好了！')], [FULL, t('✨ 變成魚泥了！')]];
      onDown = () => {
        if (!t0) t0 = performance.now();
        taps++;
        sfx('chop');
        replay(knife);
        fillet.style.transform = `scaleX(${Math.max(0, 1 - taps / 12)})`;
        const st = STAGE.find(([n]) => n === taps);
        if (st) tip.textContent = st[1];
        // 後半段：碎肉慢慢黏成一團魚泥（畫面一直在變）
        if (taps >= 10) {
          const k = Math.min(1, (taps - 9) / (FULL - 9));
          mush.setAttribute('rx', 20 + k * 30);
          mush.setAttribute('ry', 12 + k * 18);
          mince.style.opacity = String(1 - k);
        }
        if (taps >= FULL) {
          scores[0] = 1;
          onDown = null;
          bar.style.width = '100%';
          cancelAnimationFrame(raf);
          return setTimeout(slap, 700);
        }
        if (taps <= 26) {
          const c = document.createElementNS(SVG_NS, 'circle');
          c.setAttribute('cx', 180 + Math.random() * 70);
          c.setAttribute('cy', 82 + Math.random() * 56);
          c.setAttribute('r', Math.max(2.5, 9 - taps * 0.25));
          c.setAttribute('fill', taps % 3 ? '#ffe8e1' : '#ffd6cc');
          mince.appendChild(c);
        }
        pop(t('咚！'), 74, 18);
      };
      onUp = null;
      const tick = () => {
        const el = t0 ? performance.now() - t0 : 0;
        bar.style.width = `${Math.min(100, (el / DUR) * 100)}%`;
        if (el >= DUR) {
          scores[0] = Math.min(1, taps / FULL);
          onDown = null;
          return setTimeout(slap, 300);
        }
        raf = requestAnimationFrame(tick);
      };
      raf = requestAnimationFrame(tick);
    };

    // ---- 2 👋 摔打 ----
    const slap = () => {
      setStep(2, t('指針跑到綠色時按下去，把魚漿摔進碗裡（5 次）'), t('👋 摔！'));
      scene.innerHTML = `${TABLE}${bowl(160, 110)}<g transform="translate(160 110)"><g class="fp-paste"><circle r="30" fill="url(#fpBall)"/><ellipse cx="-10" cy="-12" rx="9" ry="5" fill="#fff"/></g><g class="fp-splash" fill="#f6efe4"><circle cx="-56" cy="-50" r="5"/><circle cx="58" cy="-44" r="6"/><circle cx="62" cy="40" r="4"/><circle cx="-60" cy="44" r="4"/></g></g>`;
      const pasteEl = $('.fp-paste');
      const splash = $('.fp-splash');
      meter.style.display = 'block';
      let hits = 0;
      let n = 0;
      let x = 0;
      let dir = 1;
      let speed = 1.1;
      let lock = 0;
      const W = 0.22;
      let zc = 0.5;
      const place = () => {
        zc = 0.2 + Math.random() * 0.6;
        zone.style.left = `${(zc - W / 2) * 100}%`;
        zone.style.width = `${W * 100}%`;
      };
      place();
      let last = performance.now();
      onDown = () => {
        if (performance.now() < lock || n >= 5) return;
        lock = performance.now() + 350;
        n++;
        const ok = Math.abs(x - zc) <= W / 2;
        if (ok) hits++;
        sfx('slap');
        pop(ok ? t('啪！Q 彈') : t('啪…'), 50, 12);
        replay(pasteEl);
        replay(splash);
        bar.style.width = `${(n / 5) * 100}%`;
        speed += 0.18;
        place();
        if (n >= 5) {
          scores[1] = hits / 5;
          onDown = null;
          setTimeout(() => ((meter.style.display = 'none'), squeeze()), 450);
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

    // ---- 3 🐾 擠魚丸 ----
    const squeeze = () => {
      setStep(3, t('按住擠魚丸，大小跟圈圈一樣時放開（3 顆）'), t('✊ 按住擠'));
      // 貓掌：一顆大圓＋四顆小趾頭（作者 20:43「不要看到手腕」）
      scene.innerHTML = `${TABLE}${bowl(86, 112)}<circle cx="86" cy="112" r="26" fill="url(#fpBall)" opacity=".85"/>
        <g transform="translate(244 104)"><circle r="50" fill="#8a5233"/><circle r="42" fill="#9ed0e6"/><rect x="-62" y="-7" width="14" height="14" rx="5" fill="#6b3d24"/><rect x="48" y="-7" width="14" height="14" rx="5" fill="#6b3d24"/><g class="fp-floats"></g></g>
        <g transform="translate(160 160)" fill="${paw}"><circle cy="10" r="30"/><circle cx="-26" cy="-14" r="11"/><circle cx="-9" cy="-25" r="11"/><circle cx="9" cy="-25" r="11"/><circle cx="26" cy="-14" r="11"/></g>
        <circle cx="160" cy="112" r="20" fill="none" stroke="#8ae696" stroke-width="3" stroke-dasharray="6 5"/>
        <g class="fp-ball" transform="translate(160 112) scale(0)"><circle r="20" fill="url(#fpBall)"/><ellipse cx="-6" cy="-7" rx="6" ry="3.5" fill="#fff"/></g>`;
      const ballEl = $('.fp-ball');
      const floats = $('.fp-floats');
      const spots = [
        [-14, -8],
        [14, 10],
        [12, -16],
      ];
      let good = 0;
      let n = 0;
      let size = 0;
      let holding = false;
      let flying = false;
      let last = 0;
      const show = (s) => ballEl.setAttribute('transform', `translate(160 112) scale(${s})`);
      const drop = () => {
        holding = false;
        cancelAnimationFrame(raf);
        n++;
        const ok = Math.abs(size - 1) <= 0.16; // 綠圈＝scale 1
        if (ok) good++;
        pop(ok ? t('噗通！圓圓的') : size < 1 ? t('太小了') : t('太大變形了'), 50, 18);
        bar.style.width = `${(n / 3) * 100}%`;
        flying = true;
        const s0 = Math.min(1.35, size);
        const t1 = performance.now();
        const fly = (now) => {
          const k = Math.min(1, (now - t1) / 420);
          const xx = 160 + (244 - 160) * k;
          const yy = 112 - Math.sin(k * Math.PI) * 40 + (104 - 112) * k;
          ballEl.setAttribute('transform', `translate(${xx} ${yy}) scale(${s0 * (1 - k * 0.45)})`);
          if (k < 1) return (raf = requestAnimationFrame(fly));
          sfx('plunk');
          const fl = document.createElementNS(SVG_NS, 'circle');
          fl.setAttribute('cx', spots[n - 1][0]);
          fl.setAttribute('cy', spots[n - 1][1]);
          fl.setAttribute('r', 11 * Math.min(1.2, Math.max(0.6, s0)));
          fl.setAttribute('fill', 'url(#fpBall)');
          floats.appendChild(fl);
          size = 0;
          show(0);
          flying = false;
          if (n >= 3) finish(good / 3);
        };
        raf = requestAnimationFrame(fly);
      };
      onDown = () => {
        if (holding || flying || n >= 3) return;
        holding = true;
        last = performance.now();
        const grow = (now) => {
          if (!holding) return;
          size += ((now - last) / 1000) * 0.9;
          last = now;
          show(Math.min(1.35, size));
          if (size >= 1.35) return drop();
          raf = requestAnimationFrame(grow);
        };
        raf = requestAnimationFrame(grow);
      };
      onUp = () => holding && drop();
    };

    // ---- 完成：從上面看一碗魚丸湯 ----
    const finish = (s3) => {
      scores[2] = s3;
      onDown = onUp = null;
      cleanKeys();
      const score = scores[0] * 0.25 + scores[1] * 0.4 + scores[2] * 0.35;
      const q = score >= 0.75;
      const star = (x, y, r) => `<path d="M${x} ${y - r}l${r * 0.3} ${r * 0.7}l${r * 0.7} ${r * 0.3}l${-r * 0.7} ${r * 0.3}l${-r * 0.3} ${r * 0.7}l${-r * 0.3} ${-r * 0.7}l${-r * 0.7} ${-r * 0.3}l${r * 0.7} ${-r * 0.3}z" fill="#ffe28a"/>`;
      setTimeout(() => {
        scene.innerHTML = `${TABLE}<g transform="translate(160 116)"><circle r="78" fill="#f7f0e4" stroke="#d8ccb8" stroke-width="3"/><circle r="70" fill="none" stroke="#5b8fc7" stroke-width="5"/><circle r="60" fill="#f2d9a6"/>
          <circle cx="-22" cy="-10" r="16" fill="url(#fpBall)"/><circle cx="18" cy="-18" r="16" fill="url(#fpBall)"/><circle cx="4" cy="20" r="16" fill="url(#fpBall)"/>
          <g fill="#6cbf5a"><circle cx="-36" cy="22" r="3"/><circle cx="34" cy="14" r="3"/><circle cx="-4" cy="-38" r="3"/><circle cx="40" cy="-30" r="2.5"/></g></g>
          ${q ? `<g class="fp-stars">${star(62, 48, 14)}${star(262, 56, 10)}${star(240, 190, 8)}</g>` : ''}`;
        tip.innerHTML = q ? `⭐ <b>${t('Q 彈魚丸！')}</b> ${t('多送 1 顆')}` : `🍢 <b>${t('魚丸做好了')}</b>`;
        if (q) sfx('bell');
        stepEl.textContent = '';
        btn.textContent = t('收進採集籃');
        btn.addEventListener('click', () => end({ score, q }), { once: true });
      }, 500);
    };
    chop();
  });
}
