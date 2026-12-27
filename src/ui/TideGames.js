/**
 * 🦪 12/18 作者「撬牡蠣要有真實感、讓人投入」「做成小遊戲可以」：潮間帶的兩個小遊戲（手機好按，鍵盤空白鍵／E 也可以）
 *   shuckGame()：🔪 撬牡蠣
 *     1. 找殼縫：刀尖沿著殼邊繞，殼縫冒小泡泡的地方 → 刀尖到那裡按「插進去」（插錯「滋」滑開，最多 3 次）
 *     2. 扭開：按住不放，力氣條往上升、殼「喀…喀…」裂開（手機輕震），停在綠色那段放手
 *        太大力＝殼碎了（拿到的比較少）、太小力＝還沒開，再扭一次
 *     3. 「啵」：殼打開
 *   rakeGame()：⛏️ 挖貝：先找冒泡的洞（12/18），再連按「扒！」3 下（第一下開始 2.4 秒內），太慢貝會鑽進沙裡跑掉
 *   saltGame()：🧂 挖到竹蟶才有：撒鹽等它探頭，冒到綠色拉
 *   回傳 Promise：'ok'｜'crack'（殼碎了）｜'fail'｜'quit'
 */
import { t } from '../i18n/i18n.js';

const buzz = (ms) => {
  try {
    navigator.vibrate?.(ms);
  } catch {
    /* 不支援就算了 */
  }
};

/**
 * 📖 第一次玩：先跳一張教學卡（看完按「開始」才開始；之後就不再跳，記在這台裝置）
 *   作者 12/18：「這些遊戲第一次要有教學引導，之後就不用」
 */
function firstTime(key, title, steps, force = false) {
  let seen = false;
  try {
    seen = !force && !!localStorage.getItem(key);
  } catch {
    /* 記不住就每次都教 */
  }
  if (seen) return Promise.resolve(true);
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'tg';
    el.innerHTML = `<div class="tg-box tg-teach"><b class="tg-title">${title}</b><ol>${steps.map((x) => `<li>${x}</li>`).join('')}</ol><div class="tg-btns"><button type="button" class="tg-btn">${t('懂了，開始！')}</button><button type="button" class="tg-quit">${t('算了')}</button></div></div>`;
    (document.getElementById('ui') ?? document.body).appendChild(el);
    el.querySelector('.tg-btn').addEventListener('click', () => {
      try {
        localStorage.setItem(key, '1');
      } catch {
        /* 下次再教一次 */
      }
      el.remove();
      resolve(true);
    });
    el.querySelector('.tg-quit').addEventListener('click', () => (el.remove(), resolve(false)));
  });
}

/**
 * 📖 12/18 作者「要有教學，可以讓大家選擇再教學，怕小朋友不懂」：
 *   第一次自動跳教學；小遊戲右上角一直有「📖 再看教學」，按了就重看一次、再從頭玩（不算失敗）
 */
async function withHelp(key, title, steps, play, opts) {
  if (!(await firstTime(key, title, steps))) return 'quit';
  for (;;) {
    const r = await play(opts);
    if (r !== 'help') return r;
    if (!(await firstTime(key, title, steps, true))) return 'quit';
  }
}
function panel(title) {
  const el = document.createElement('div');
  el.className = 'tg';
  el.innerHTML = `<div class="tg-box"><button type="button" class="tg-help">${t('📖 再看教學')}</button><b class="tg-title">${title}</b><div class="tg-stage"></div><div class="tg-tip"></div><div class="tg-btns"><button type="button" class="tg-btn"></button><button type="button" class="tg-quit">${t('算了')}</button></div></div>`;
  (document.getElementById('ui') ?? document.body).appendChild(el);
  return { el, stage: el.querySelector('.tg-stage'), tip: el.querySelector('.tg-tip'), btn: el.querySelector('.tg-btn'), quit: el.querySelector('.tg-quit'), help: el.querySelector('.tg-help') };
}

/** 🔪 撬牡蠣 */
export async function shuckGame(opts = {}) {
  return withHelp('cc_tg_shuck', t('🔪 第一次撬牡蠣'), [
    t('刀尖會沿著牡蠣殼邊繞圈，殼縫的地方會冒小泡泡'),
    t('刀尖繞到泡泡那裡時，按「🔪 插進去」（電腦按空白鍵或 E）；插錯會滑開，有 3 次機會'),
    t('插進去後「按住」扭開，力氣條往上升，殼會喀、喀地裂開'),
    t('力氣條到綠色那段就放手：啵！打開了。太大力殼會碎，拿到的比較少'),
  ], shuckPlay, opts);
}
function shuckPlay({ audio } = {}) {
  return new Promise((resolve) => {
    const p = panel(t('🔪 撬牡蠣'));
    // 🦪 12/18 作者給照片「太不逼真」→ 照真的生蠔：水滴形（一頭尖＝殼的關節）、邊緣一層一層粗糙的波浪；
    //   殼外面灰褐色一片片疊起來；打開後：白色珍珠層的殼邊、裡面米灰色半透明的蠔肉、深色的一圈裙邊
    const W = 280;
    const H = 190;
    const cx = W / 2 + 6;
    const cy = H / 2 + 4;
    const RX = 104;
    const RY = 70;
    const TILT = -0.22; // 整顆斜斜的
    const rr = (a) => {
      const c = Math.cos(a);
      const taper = c < 0 ? 1 - 0.5 * Math.pow(-c, 1.3) : 1; // 左邊（關節那頭）比較尖
      const j = 1 + 0.028 * Math.sin(a * 7 + 0.5) + 0.02 * Math.sin(a * 13 + 2) + 0.012 * Math.sin(a * 29 + 1); // 邊緣不規則的波浪
      return [RX * taper * j, RY * (c < 0 ? 1 - 0.42 * Math.pow(-c, 1.2) : 1) * j];
    };
    const ptAt = (a, k = 1, dx = 0, dy = 0) => {
      const [ex, ey] = rr(a);
      const x = Math.cos(a) * ex * k + dx;
      const y = Math.sin(a) * ey * k + dy;
      return [cx + x * Math.cos(TILT) - y * Math.sin(TILT), cy + x * Math.sin(TILT) + y * Math.cos(TILT)];
    };
    const path = (k, dx = 0, dy = 0, n = 90) => `M${Array.from({ length: n }, (_, i) => ptAt((i / n) * Math.PI * 2, k, dx, dy).map((v) => v.toFixed(1)).join(' ')).join('L')}Z`;
    const seam = Math.random() * Math.PI * 1.4 - Math.PI * 0.7; // 殼縫在哪（在寬的那半邊，比較好撬）
    const [hx, hy] = ptAt(Math.PI, 0.96); // 關節（掀開的軸）
    // 殼外面：一片一片往關節那頭疊起來的生長紋（灰、褐、帶一點綠）
    const plates = [
      [0.9, -10, '#9b9284'],
      [0.78, -18, '#887e70'],
      [0.66, -26, '#a39a8b'],
      [0.53, -33, '#7c7366'],
      [0.4, -40, '#958c7d'],
      [0.27, -46, '#857b6d'],
    ]
      .map(([k, dx, c]) => `<path d="${path(k, dx, 2)}" fill="${c}" stroke="#5b5347" stroke-width="1.6" stroke-linejoin="round" opacity="0.95"/>`)
      .join('');
    const flecks = Array.from({ length: 14 }, (_, i) => {
      const [x, y] = ptAt(i * 2.4, 0.3 + ((i * 37) % 60) / 100);
      return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${3 + (i % 3)}" ry="1.6" fill="${i % 2 ? '#c9c2b4' : '#6d6a55'}" opacity="0.55" transform="rotate(${i * 23} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
    }).join('');
    const [sx, sy] = ptAt(seam);
    p.stage.innerHTML = `<svg viewBox="0 0 ${W} ${H}" class="tg-svg">
      <defs>
        <radialGradient id="tgNacre" cx="55%" cy="50%" r="60%"><stop offset="0" stop-color="#9a978e"/><stop offset="0.7" stop-color="#c9c6bf"/><stop offset="1" stop-color="#ecebe6"/></radialGradient>
        <radialGradient id="tgMeat" cx="40%" cy="35%" r="70%" fx="35%" fy="28%"><stop offset="0" stop-color="#fbf3d8"/><stop offset="0.35" stop-color="#eedfb0"/><stop offset="0.75" stop-color="#d9c58e"/><stop offset="1" stop-color="#b7a26a"/></radialGradient><radialGradient id="tgMeat2" cx="45%" cy="40%" r="60%"><stop offset="0" stop-color="#fff9e6" stop-opacity="0.9"/><stop offset="1" stop-color="#fff9e6" stop-opacity="0"/></radialGradient>
        <linearGradient id="tgOut" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#a8a092"/><stop offset="1" stop-color="#6c6356"/></linearGradient>
        <filter id="tgRough"><feTurbulence type="fractalNoise" baseFrequency="0.09" numOctaves="2" seed="3"/><feDisplacementMap in="SourceGraphic" scale="4"/></filter>
      </defs>
      <g class="tg-inside">
        <path d="${path(1.04, 0, 6)}" fill="#4e4d4a" filter="url(#tgRough)"/>
        <path d="${path(0.98, 0, 4)}" fill="#eeedea" stroke="#8d8b85" stroke-width="1.5" filter="url(#tgRough)"/>
        <path d="${path(0.86, 4, 4)}" fill="url(#tgNacre)"/>
        <!-- 肥肥的蠔肉：先一圈深色的影子（墊在殼裡），再鼓起來的肉（中間亮、邊緣深），右邊一圈一圈的鰓、亮亮的反光 -->
        <path d="${path(0.8, 8, 8)}" fill="#6f6a58" opacity="0.55"/>
        <path d="${path(0.78, 6, 5)}" fill="#a89562"/>
        <path class="tg-meat" d="${path(0.76, 6, 3)}" fill="url(#tgMeat)" stroke="#9c8854" stroke-width="2" stroke-linejoin="round"/>
        <path d="${path(0.5, -6, -4)}" fill="url(#tgMeat2)"/>
        ${[0.66, 0.6, 0.54].map((k, i) => `<path d="M${Array.from({ length: 16 }, (_, j) => ptAt(-0.9 + (j / 15) * 1.9, k + Math.sin(j * 1.9) * 0.02, 8, 3).map((v) => v.toFixed(1)).join(' ')).join('L')}" fill="none" stroke="${i ? '#c4ad74' : '#b09a5e'}" stroke-width="${2.2 - i * 0.5}" stroke-linecap="round" opacity="0.85"/>`).join('')}
        <path d="M${ptAt(2.5, 0.5, 6, 3).map((v) => v.toFixed(1)).join(' ')} Q${ptAt(2.9, 0.3, 6, 3).map((v) => v.toFixed(1)).join(' ')} ${ptAt(3.5, 0.42, 6, 3).map((v) => v.toFixed(1)).join(' ')}" fill="none" stroke="#c4ae76" stroke-width="2.5" stroke-linecap="round"/>
        ${[[2.5, 0.42, 13, 6, -30], [2.1, 0.2, 7, 4, -20], [-2.6, 0.55, 6, 3, 10], [0.7, 0.3, 5, 2.6, -40]].map(([a, k, w, h, r]) => { const [x, y] = ptAt(a, k, 4, 0); return `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="${w}" ry="${h}" fill="#ffffff" opacity="0.9" transform="rotate(${r} ${x.toFixed(1)} ${y.toFixed(1)})"/>`; }).join('')}
      </g>
      <g class="tg-top">
        <path d="${path(1.0)}" fill="url(#tgOut)" stroke="#4f483d" stroke-width="2.5" filter="url(#tgRough)"/>
        ${plates}${flecks}
        <path d="${path(0.995)}" fill="none" stroke="#e9e4da" stroke-width="1.2" stroke-dasharray="6 5" opacity="0.7"/>
      </g>
      <!-- ⚠️ 名字不能叫 tg-bub：挖貝小洞的泡泡用了（平常是透明的），12/25 害殼縫的泡泡整個看不到 -->
      <g class="tg-seam"><circle class="tg-seam-glow" cx="${sx.toFixed(1)}" cy="${sy.toFixed(1)}" r="13" fill="#bfeaff" opacity="0.35"/>${[0, 1, 2, 3, 4].map(() => '<circle r="5" fill="#eaf8ff" stroke="#4f9fc4" stroke-width="1.6"/>').join('')}</g>
      <g class="tg-knife"><path d="M-4 -2 L4 -2 L3 14 L0 19 L-3 14 Z" fill="#dfe3e7" stroke="#6a6f74" stroke-width="1"/><rect x="-4.5" y="-24" width="9" height="22" rx="3" fill="#8a5a34" stroke="#5a3a22" stroke-width="1"/></g>
    </svg>
    <div class="tg-bar" hidden><i class="tg-zone"></i><i class="tg-fill"></i></div>`;
    const knife = p.stage.querySelector('.tg-knife');
    const top = p.stage.querySelector('.tg-top');
    const seamG = p.stage.querySelector('.tg-seam');
    const [glowC, ...bubs] = seamG.children;
    const bar = p.stage.querySelector('.tg-bar');
    const fill = p.stage.querySelector('.tg-fill');
    const openTop = (deg, lift) => top.setAttribute('transform', `rotate(${deg} ${hx.toFixed(1)} ${hy.toFixed(1)}) translate(0 ${lift})`);
    const GREEN = [0.58, 0.82];
    p.stage.querySelector('.tg-zone').style.cssText = `bottom:${GREEN[0] * 100}%;height:${(GREEN[1] - GREEN[0]) * 100}%`;
    let stage = 1;
    let tries = 0;
    let ang = seam + Math.PI; // 從殼縫的對面開始繞
    let last = performance.now();
    let power = 0;
    let holding = false;
    let cracks = 0;
    let done = false;
    let raf = 0;
    const finish = (r) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      setTimeout(() => p.el.remove(), r === 'ok' || r === 'crack' ? 900 : 300);
      resolve(r);
    };
    const toStage2 = () => {
      stage = 2;
      seamG.setAttribute('display', 'none');
      p.tip.textContent = t('插進去了！按住「扭開」，力氣條到綠色那段就放手');
      p.btn.textContent = t('🔪 按住扭開');
      bar.hidden = false;
    };
    const stab = () => {
      if (stage !== 1) return;
      const d = Math.abs(((ang - seam + Math.PI) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - Math.PI);
      if (d < 0.36) {
        audio?.sfx('tap');
        buzz(30);
        return toStage2();
      }
      tries++;
      audio?.sfx('needle');
      p.el.classList.add('tg-shake');
      setTimeout(() => p.el.classList.remove('tg-shake'), 300);
      if (tries >= 3) {
        p.tip.textContent = t('滋⋯刀子一直滑開，這顆先放著吧');
        return finish('fail');
      }
      p.tip.textContent = t('滋⋯滑開了！對準冒泡泡的殼縫（還有 {n} 次）', { n: 3 - tries });
    };
    const release = () => {
      if (stage !== 2 || !holding) return;
      holding = false;
      if (power > GREEN[1]) {
        audio?.sfx('stone');
        buzz([40, 30, 40]);
        openTop(-58, -24);
        top.setAttribute('opacity', '0.75');
        top.insertAdjacentHTML('beforeend', `<path d="M${cx - 30} ${cy - 30} l18 22 l-10 14 l22 18 M${cx + 20} ${cy - 34} l-8 26 l16 10" fill="none" stroke="#3b352d" stroke-width="2.5"/>`); // 裂痕
        p.tip.textContent = t('喀啦！太大力，殼碎了⋯⋯');
        stage = 3;
        return finish('crack');
      }
      if (power >= GREEN[0]) {
        audio?.sfx('plop');
        buzz(60);
        openTop(-72, -30); // 從關節那頭掀開
        p.tip.textContent = t('啵！打開了！');
        stage = 3;
        return finish('ok');
      }
      p.tip.textContent = t('還沒開，再扭一次（多按一下下）');
      power = 0;
      cracks = 0;
    };
    const press = () => {
      if (stage === 1) return stab();
      if (stage === 2 && !holding) {
        holding = true;
        power = 0;
        cracks = 0;
      }
    };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 'e' || e.key === 'E') (e.preventDefault(), press());
      if (e.key === 'Escape') finish('quit');
    };
    const onKeyUp = (e) => {
      if (e.code === 'Space' || e.key === 'e' || e.key === 'E') release();
    };
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    p.btn.textContent = t('🔪 插進去');
    p.tip.textContent = t('刀尖繞到冒泡泡的殼縫時，按「插進去」');
    p.btn.addEventListener('pointerdown', (e) => (e.preventDefault(), press()));
    p.btn.addEventListener('pointerup', release);
    p.btn.addEventListener('pointerleave', release);
    p.quit.addEventListener('click', () => finish('quit'));
    p.help.addEventListener('click', () => finish('help'));
    const tick = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      if (stage === 1) {
        ang += dt * 2.1;
        const [x, y] = ptAt(ang, 1.2);
        knife.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((ang + TILT) * 180) / Math.PI + 90})`); // 刀尖朝著殼（12/25 以前寫反了，刀柄貼著殼）
        glowC.setAttribute('opacity', (0.3 + 0.2 * Math.sin(now / 200)).toFixed(2));
        bubs.forEach((b, i) => { // 一顆一顆從殼縫冒出來、往上飄、變大再不見
          const u = (now / 1100 + i / bubs.length) % 1;
          b.setAttribute('cx', (sx + Math.sin(u * 7 + i * 2) * 7).toFixed(1));
          b.setAttribute('cy', (sy - u * 24).toFixed(1));
          b.setAttribute('r', (3 + u * 4).toFixed(1));
          b.setAttribute('opacity', Math.min(1, (1 - u) * 2.2).toFixed(2));
        });
      } else if (stage === 2) {
        const [x, y] = ptAt(seam, 1.08);
        knife.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) rotate(${((seam + TILT) * 180) / Math.PI + 90 + (holding ? Math.sin(now / 40) * 10 : 0)})`);
        if (holding) {
          power = Math.min(1.15, power + dt / 1.4);
          if (cracks < 3 && power >= [0.3, 0.55, 0.8][cracks]) {
            cracks++; // 喀⋯喀⋯（手機輕震）
            audio?.sfx('tap');
            buzz(20);
          }
          openTop(-power * 7, -power * 3); // 扭的時候殼一點一點撐開
        }
        fill.style.height = `${Math.min(1, power) * 100}%`;
        fill.classList.toggle('hot', power > GREEN[1]);
      }
      if (!done) raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    setTimeout(() => !done && (p.tip.textContent = t('太久了，牡蠣先放著吧'), finish('fail')), 20000);
  });
}

/** ⛏️ 挖貝 */
/**
 * ⛏️ 挖貝（12/18 作者選 1＋2）：① 找泡泡：幾個洞裡只有一個在冒泡，點它（點錯＝空洞，這次沒挖到，不哭、不扣耐用）
 *   ② 連按「扒！」3 下；③ 挖到竹蟶的話另外玩 saltGame()
 *   回傳 'ok'｜'empty'（點錯洞）｜'fail'｜'quit'
 */
export async function rakeGame(opts = {}) {
  return withHelp('cc_tg_rake2', t('⛏️ 第一次挖貝'), [
    t('🫧 沙上有好幾個小洞，只有一個會「噗噗」冒泡泡，點冒泡的那個洞'),
    t('點錯就是空洞，這次沒挖到也沒關係，再找下一個'),
    t('點對了：連按「⛏️ 扒！」3 下把沙扒開（電腦按空白鍵或 E）'),
    t('要快一點！太慢貝會鑽進沙裡跑掉'),
  ], rakeAll, opts);
}
async function rakeAll(opts) {
  const r = await bubblePlay(opts);
  return r === 'ok' ? rakePlay(opts) : r;
}
function bubblePlay({ audio } = {}) {
  return new Promise((resolve) => {
    const p = panel(t('🫧 找泡泡'));
    const N = 3 + (Math.random() < 0.5 ? 1 : 0);
    const right = Math.floor(Math.random() * N);
    const holes = Array.from({ length: N }, (_, i) => {
      const x = 12 + (i * 76) / Math.max(1, N - 1) + (Math.random() * 6 - 3);
      const y = 30 + Math.random() * 40;
      return `<button type="button" class="tg-hole" data-h="${i}" style="left:${x}%;top:${y}%" aria-label="${t('洞')}"><i class="tg-bub b1"></i><i class="tg-bub b2"></i><i class="tg-bub b3"></i></button>`;
    }).join('');
    p.stage.innerHTML = `<div class="tg-sand tg-flat">${holes}</div>`;
    const hs = [...p.stage.querySelectorAll('.tg-hole')];
    let done = false;
    const timers = [];
    const finish = (r) => {
      if (done) return;
      done = true;
      timers.forEach(clearTimeout);
      setTimeout(() => p.el.remove(), r === 'ok' ? 350 : r === 'empty' ? 1300 : 0);
      resolve(r);
    };
    // 冒泡：對的那個洞一陣一陣冒（噗、噗），小朋友也看得到；給 2 輪以上
    const puff = (k) => {
      if (done) return;
      hs[right].classList.add('puff');
      audio?.sfx('plop');
      timers.push(setTimeout(() => hs[right]?.classList.remove('puff'), 900));
      timers.push(setTimeout(() => puff(k + 1), k < 1 ? 1500 : 1300));
    };
    timers.push(setTimeout(() => puff(0), 700));
    for (const h of hs)
      h.addEventListener('click', () => {
        if (done) return;
        const i = Number(h.dataset.h);
        audio?.sfx('tap');
        buzz(15);
        if (i === right) {
          h.classList.add('hit');
          p.tip.textContent = t('就是這裡！');
          finish('ok');
        } else {
          h.classList.add('empty');
          p.tip.textContent = t('空空的⋯這個洞沒有貝，下次再找冒泡泡的洞');
          finish('empty');
        }
      });
    p.btn.style.display = 'none';
    p.tip.textContent = t('哪個洞在冒泡泡？點它！');
    p.quit.addEventListener('click', () => finish('quit'));
    p.help.addEventListener('click', () => finish('help'));
  });
}

/**
 * 🧂 竹蟶撒鹽（12/18 作者選 2）：按「撒鹽」→ 竹蟶慢慢探出頭；冒到綠色那段按「拉！」
 *   太早：縮回去，可以再撒一次（最多 3 次）；太晚：鑽走了。剛好在綠色正中間＝完整大竹蟶
 *   回傳 'big'｜'ok'｜'fail'｜'quit'
 */
export async function saltGame(opts = {}) {
  return withHelp('cc_tg_salt', t('🧂 第一次抓竹蟶'), [
    t('挖到竹蟶了！它躲在洞裡，要用鹽把它騙出來'),
    t('按「🧂 撒鹽」，竹蟶會慢慢探出頭'),
    t('右邊的條冒到綠色那段，按「拉！」就抓到了；剛好在正中間，會整支完整拉出來'),
    t('太早拉會縮回去（可以再撒）；太晚它會鑽走'),
  ], saltPlay, opts);
}
function saltPlay({ audio } = {}) {
  return new Promise((resolve) => {
    const p = panel(t('🧂 抓竹蟶'));
    p.stage.innerHTML = `<div class="tg-salt"><div class="tg-sand tg-flat"><i class="tg-grains"></i><i class="tg-razor"></i><i class="tg-razhole"></i></div><div class="tg-meter"><i class="tg-zone"></i><i class="tg-mid"></i><i class="tg-lv"></i></div></div>`;
    const razor = p.stage.querySelector('.tg-razor');
    const lvEl = p.stage.querySelector('.tg-lv');
    const grains = p.stage.querySelector('.tg-grains');
    const Z0 = 0.55;
    const Z1 = 0.8; // 綠色那段（比撬牡蠣寬，給小朋友多一點時間）
    let tries = 0;
    let phase = 'salt'; // salt → rise → (pull)
    let lv = 0;
    let t0 = 0;
    let speed = 0.33;
    let raf = 0;
    let done = false;
    const draw = () => {
      lvEl.style.height = `${Math.round(lv * 100)}%`;
      razor.style.transform = `translateY(${Math.round((1 - lv) * 70)}px)`;
    };
    const finish = (r) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      setTimeout(() => p.el.remove(), r === 'quit' || r === 'help' ? 0 : 1100);
      resolve(r);
    };
    const tick = (now) => {
      if (done || phase !== 'rise') return;
      lv = Math.min(1.05, ((now - t0) / 1000) * speed);
      draw();
      if (lv >= 1.05) {
        phase = 'gone';
        razor.classList.add('gone');
        p.tip.textContent = t('咻——竹蟶鑽回沙裡跑掉了！下次早一點拉');
        audio?.sfx('splash');
        return finish('fail');
      }
      raf = requestAnimationFrame(tick);
    };
    const act = () => {
      if (done) return;
      if (phase === 'salt') {
        tries++;
        phase = 'rise';
        grains.classList.remove('on');
        void grains.offsetWidth;
        grains.classList.add('on');
        audio?.sfx('tap');
        speed = 0.28 + Math.random() * 0.12; // 每次探頭的速度不太一樣
        t0 = performance.now() + 500; // 撒下去等一下才開始冒
        lv = 0;
        p.btn.textContent = t('🥢 拉！');
        p.tip.textContent = t('等等⋯它要探頭了，冒到綠色再拉');
        raf = requestAnimationFrame(tick);
        return;
      }
      if (phase !== 'rise') return;
      cancelAnimationFrame(raf);
      buzz(25);
      if (lv < Z0) {
        razor.classList.add('back');
        setTimeout(() => razor.classList.remove('back'), 400);
        lv = 0;
        draw();
        if (tries >= 3) {
          phase = 'gone';
          p.tip.textContent = t('竹蟶被嚇到，躲到深處去了⋯');
          return finish('fail');
        }
        phase = 'salt';
        p.btn.textContent = t('🧂 撒鹽');
        p.tip.textContent = t('太早了，縮回去了！再撒一次鹽（還有 {n} 次）', { n: 3 - tries });
        return;
      }
      phase = 'pulled';
      const mid = (Z0 + Z1) / 2;
      const big = Math.abs(lv - mid) <= 0.045;
      razor.classList.add('out');
      audio?.sfx(big ? 'bell' : 'plop');
      p.tip.textContent = big ? t('哇！整支完整拉出來了，是完整大竹蟶！') : t('抓到竹蟶了！');
      finish(big ? 'big' : 'ok');
    };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 'e' || e.key === 'E') (e.preventDefault(), act());
      if (e.key === 'Escape') finish('quit');
    };
    window.addEventListener('keydown', onKey);
    draw();
    p.stage.querySelector('.tg-zone').style.cssText = `bottom:${Z0 * 100}%;height:${(Z1 - Z0) * 100}%`;
    p.stage.querySelector('.tg-mid').style.bottom = `${((Z0 + Z1) / 2) * 100}%`;
    p.btn.textContent = t('🧂 撒鹽');
    p.tip.textContent = t('挖到竹蟶了！撒點鹽，等它探出頭');
    p.btn.addEventListener('pointerdown', (e) => (e.preventDefault(), act()));
    p.quit.addEventListener('click', () => finish('quit'));
    p.help.addEventListener('click', () => finish('help'));
  });
}
function rakePlay({ audio } = {}) {
  return new Promise((resolve) => {
    const p = panel(t('⛏️ 挖貝'));
    p.stage.innerHTML = `<div class="tg-sand"><i class="tg-mound"></i><i class="tg-mound m2"></i><i class="tg-mound m3"></i><span class="tg-shell">🐚</span><span class="tg-bubs">◦ ° ◦</span></div><div class="tg-dots"><i></i><i></i><i></i></div>`;
    const mounds = [...p.stage.querySelectorAll('.tg-mound')];
    const dots = [...p.stage.querySelectorAll('.tg-dots i')];
    const shell = p.stage.querySelector('.tg-shell');
    let n = 0;
    let start = 0;
    let done = false;
    const LIMIT = 2400;
    const finish = (r) => {
      if (done) return;
      done = true;
      window.removeEventListener('keydown', onKey);
      setTimeout(() => p.el.remove(), r === 'ok' ? 900 : 600);
      resolve(r);
    };
    const tap = () => {
      if (done) return;
      const now = performance.now();
      if (!n) {
        start = now;
        setTimeout(() => {
          if (!done && n < 3) {
            p.tip.textContent = t('咻——貝鑽進沙裡跑掉了！下次扒快一點');
            shell.classList.add('gone');
            finish('fail');
          }
        }, LIMIT);
      }
      n++;
      audio?.sfx('tap');
      buzz(15);
      mounds[n - 1]?.classList.add('off');
      dots[n - 1]?.classList.add('on');
      p.el.classList.add('tg-shake');
      setTimeout(() => p.el.classList.remove('tg-shake'), 120);
      if (n >= 3 && now - start <= LIMIT) {
        shell.classList.add('show');
        audio?.sfx('plop');
        p.tip.textContent = t('挖到了！');
        finish('ok');
      } else p.tip.textContent = t('再扒！還要 {n} 下', { n: 3 - n });
    };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 'e' || e.key === 'E') (e.preventDefault(), tap());
      if (e.key === 'Escape') finish('quit');
    };
    window.addEventListener('keydown', onKey);
    p.btn.textContent = t('⛏️ 扒！');
    p.tip.textContent = t('小洞在冒泡！連按「扒！」3 下，太慢貝會鑽走');
    p.btn.addEventListener('pointerdown', (e) => (e.preventDefault(), tap()));
    p.quit.addEventListener('click', () => finish('quit'));
    p.help.addEventListener('click', () => finish('help'));
  });
}
