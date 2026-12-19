/**
 * 🐠 撈金魚小遊戲（營地緣日；作者 12/19）
 *   手指（滑鼠）拖紙網到金魚下面，金魚游到網子上方時按「撈！」（電腦：方向鍵移網子、空白鍵或 E 撈）
 *   紙網泡在水裡會慢慢變弱（上面的條）；撈大隻、撈空、網子動太快都更傷網；網子破了就結束
 *   金魚：紅（好撈）、紅白、黑出目金（比較重）、金色（游很快、要很準）
 *   伺服器出這一局有哪些金魚（fish＝id 陣列），這裡只回報撈到第幾條：{ r: 'done'|'quit'|'help', got: [index] }
 *   第一次自動跳教學；右上「📖 再看教學」隨時可以重看（作者：怕小朋友不懂）
 */
import { t } from '../i18n/i18n.js';
import { GOLDFISH_BY_ID, GF_NET_K } from '../game/ennichi.js';

const TUT_KEY = 'cc_gf_tut';
const steps = () => [
  t('用手指按住水面拖動（電腦用滑鼠或方向鍵），紙網會跟著移動'),
  t('把紙網慢慢移到金魚下面，金魚在網子正上方時按「🐠 撈！」（電腦按空白鍵）'),
  t('紙網泡水會慢慢變弱（上面那條）：撈空、撈大隻、網子動太快都會更傷網，破了就結束'),
  t('紅金魚最好撈；紅白、黑出目金比較重；✨ 金色金魚游很快，要對很準'),
  t('撈完可以帶回家，或換成 🎫 祭典券'),
];

function teach(force = false) {
  try {
    if (!force && localStorage.getItem(TUT_KEY)) return Promise.resolve(true);
  } catch {
    /* 記不住就每次都教 */
  }
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'tg';
    el.innerHTML = `<div class="tg-box tg-teach"><b class="tg-title">${t('🐠 第一次撈金魚')}</b><ol>${steps().map((x) => `<li>${x}</li>`).join('')}</ol><div class="tg-btns"><button type="button" class="tg-btn">${t('懂了，開始！')}</button><button type="button" class="tg-quit">${t('算了')}</button></div></div>`;
    (document.getElementById('ui') ?? document.body).appendChild(el);
    el.querySelector('.tg-btn').addEventListener('click', () => {
      try {
        localStorage.setItem(TUT_KEY, '1');
      } catch {
        /* 下次再教 */
      }
      el.remove();
      resolve(true);
    });
    el.querySelector('.tg-quit').addEventListener('click', () => (el.remove(), resolve(false)));
  });
}

export async function goldfishGame(fish, opts = {}) {
  if (!(await teach())) return { r: 'quit', got: [] };
  const all = []; // 中途看教學：撈到的照算，回來接著撈剩下的（紙網也接著用，不會變新的）
  let hp = 100;
  for (;;) {
    const res = await play(fish, opts, new Set(all), hp);
    hp = res.hp;
    all.push(...res.got);
    if (res.r !== 'help') return { r: res.r, got: all };
    if (!(await teach(true))) return { r: 'quit', got: all };
  }
}

const W = 320;
const H = 220;
const POI_R = 26;

function play(fishIds, { audio, net = false } = {}, skip = new Set(), hp0 = 100) {
  const K = net ? GF_NET_K : 1; // 🐠 職人撈網：紙網耐用 40%
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'tg';
    el.innerHTML = `<div class="tg-box gf-box"><button type="button" class="tg-help">${t('📖 再看教學')}</button><b class="tg-title">${t('🐠 撈金魚')}</b>
      <div class="gf-hud"><span class="gf-hp"><i></i></span><span class="gf-n">🪣 0</span></div>
      <canvas class="gf-cv" width="${W * 2}" height="${H * 2}"></canvas>
      <div class="tg-tip"></div><div class="tg-btns"><button type="button" class="tg-btn gf-go">${t('🐠 撈！')}</button><button type="button" class="tg-quit">${t('不撈了')}</button></div></div>`;
    (document.getElementById('ui') ?? document.body).appendChild(el);
    const cv = el.querySelector('.gf-cv');
    const g = cv.getContext('2d');
    g.scale(2, 2);
    const hpEl = el.querySelector('.gf-hp i');
    const nEl = el.querySelector('.gf-n');
    const tip = el.querySelector('.tg-tip');
    tip.textContent = t('拖著紙網慢慢靠近金魚，對準了按「撈！」');
    nEl.textContent = `🪣 ${skip.size}`;

    const fish = fishIds.map((id, i) => {
      const d = GOLDFISH_BY_ID[id] ?? GOLDFISH_BY_ID.gf_red;
      const a = Math.random() * Math.PI * 2;
      return { i, d, x: 30 + Math.random() * (W - 60), y: 30 + Math.random() * (H - 60), a, turn: 0, len: d.id === 'gf_black' ? 15 : 12, wig: Math.random() * 6, out: skip.has(i) };
    });
    const poi = { x: W / 2, y: H / 2, tx: W / 2, ty: H / 2, sp: 0 };
    let hp = hp0;
    const got = [];
    let done = false;
    let raf = 0;
    let last = performance.now();
    let flash = null; // { x, y, ok, at }
    const keys = new Set();

    const finish = (r) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      window.removeEventListener('keyup', onKeyUp);
      setTimeout(() => el.remove(), r === 'help' || r === 'quit' ? 0 : 1300);
      resolve({ r, got, hp });
    };
    const hurt = (n, why) => {
      hp = Math.max(0, hp - (n >= 999 ? n : n * K));
      if (hp <= 0) {
        tip.textContent = why === 'big' ? t('啪！金魚太重，紙網破掉了⋯') : t('紙網破掉了！');
        audio?.sfx('splash');
        try {
          navigator.vibrate?.(60);
        } catch {
          /* 沒震動 */
        }
        finish('done');
        return true;
      }
      return false;
    };
    const scoop = () => {
      if (done) return;
      // 網子正上方的魚（金色要更準）
      let best = null;
      let bd = 1e9;
      for (const f of fish) {
        if (f.out) continue;
        const dd = Math.hypot(f.x - poi.x, f.y - poi.y);
        if (dd < POI_R * (0.85 - f.d.hard) && dd < bd) (best = f), (bd = dd);
      }
      if (!best) {
        flash = { x: poi.x, y: poi.y, ok: false, at: performance.now() };
        audio?.sfx('plop');
        tip.textContent = t('撈空了⋯網子濕掉一點，要對準金魚再撈');
        hurt(10);
        return;
      }
      if (hp - best.d.hurt * K <= 0) {
        // 網子撐不住：魚掉回去、網子破
        flash = { x: poi.x, y: poi.y, ok: false, at: performance.now() };
        best.a += Math.PI;
        hurt(999, 'big');
        return;
      }
      best.out = true;
      got.push(best.i);
      flash = { x: poi.x, y: poi.y, ok: true, at: performance.now(), f: best };
      audio?.sfx(best.d.rare ? 'bell' : 'plop');
      nEl.textContent = `🪣 ${got.length + skip.size}`;
      tip.textContent = best.d.rare ? t('哇！撈到 ✨ 金色金魚了！') : t('撈到{name}了！', { name: t(best.d.zh) });
      hurt(best.d.hurt);
      if (!done && fish.every((f) => f.out)) {
        tip.textContent = t('全部撈光了！好厲害！');
        finish('done');
      }
    };

    const drawFish = (f, x, y, a, alpha = 1) => {
      g.save();
      g.globalAlpha = alpha;
      g.translate(x, y);
      g.rotate(a);
      const L = f.len;
      const wig = Math.sin(f.wig) * 0.5;
      g.fillStyle = f.d.color;
      g.beginPath(); // 尾巴
      g.moveTo(-L * 0.7, 0);
      g.lineTo(-L * 1.35, -L * 0.45 + wig * 4);
      g.lineTo(-L * 1.35, L * 0.45 + wig * 4);
      g.closePath();
      g.fill();
      g.beginPath();
      g.ellipse(0, 0, L * 0.8, L * 0.42, 0, 0, Math.PI * 2);
      g.fill();
      if (f.d.spot) {
        g.fillStyle = f.d.spot;
        g.beginPath();
        g.ellipse(L * 0.15, -L * 0.05, L * 0.32, L * 0.22, 0, 0, Math.PI * 2);
        g.fill();
      }
      if (f.d.id === 'gf_black') {
        g.fillStyle = '#d8d8e0';
        for (const s of [-1, 1]) {
          g.beginPath();
          g.arc(L * 0.55, s * L * 0.34, 2.6, 0, Math.PI * 2);
          g.fill();
        }
      }
      if (f.d.rare) {
        g.strokeStyle = 'rgba(255,255,255,0.8)';
        g.lineWidth = 1;
        g.stroke();
      }
      g.restore();
    };

    const frame = (now) => {
      if (done) return;
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      // 鍵盤移網子
      const kx = (keys.has('ArrowRight') ? 1 : 0) - (keys.has('ArrowLeft') ? 1 : 0);
      const ky = (keys.has('ArrowDown') ? 1 : 0) - (keys.has('ArrowUp') ? 1 : 0);
      if (kx || ky) (poi.tx = Math.max(0, Math.min(W, poi.tx + kx * 130 * dt))), (poi.ty = Math.max(0, Math.min(H, poi.ty + ky * 130 * dt)));
      const px = poi.x;
      const py = poi.y;
      poi.x += (poi.tx - poi.x) * Math.min(1, dt * 12);
      poi.y += (poi.ty - poi.y) * Math.min(1, dt * 12);
      poi.sp = Math.hypot(poi.x - px, poi.y - py) / Math.max(dt, 0.001);
      // 紙網泡水慢慢變弱；動太快更傷
      let drain = 2.2;
      if (poi.sp > 260) {
        drain += 14;
        if (Math.random() < dt * 2) tip.textContent = t('網子動太快了，慢一點！');
      }
      if (hurt(drain * dt)) return;
      hpEl.style.width = `${hp}%`;
      hpEl.classList.toggle('low', hp < 30);
      // 金魚游來游去；網子動太快會被嚇跑
      for (const f of fish) {
        if (f.out) continue;
        f.turn += (Math.random() - 0.5) * dt * 3;
        f.turn *= 0.96;
        f.a += f.turn * dt * 2;
        let sp = 26 * f.d.sp;
        const dd = Math.hypot(f.x - poi.x, f.y - poi.y);
        if (dd < 50 && poi.sp > 160) {
          const away = Math.atan2(f.y - poi.y, f.x - poi.x);
          f.a += Math.atan2(Math.sin(away - f.a), Math.cos(away - f.a)) * dt * 6;
          sp *= 2.4;
        }
        if (f.d.rare && Math.random() < dt * 0.6) f.turn += (Math.random() - 0.5) * 6; // 金色會突然轉彎
        f.x += Math.cos(f.a) * sp * dt;
        f.y += Math.sin(f.a) * sp * dt;
        const m = 16;
        if (f.x < m || f.x > W - m) (f.a = Math.PI - f.a), (f.x = Math.max(m, Math.min(W - m, f.x)));
        if (f.y < m || f.y > H - m) (f.a = -f.a), (f.y = Math.max(m, Math.min(H - m, f.y)));
        f.wig += dt * (8 + sp * 0.1);
      }
      // 畫：水、金魚、紙網
      g.fillStyle = '#2f6fa8';
      g.fillRect(0, 0, W, H);
      g.fillStyle = 'rgba(255,255,255,0.06)';
      for (let k = 0; k < 6; k++) {
        g.beginPath();
        g.ellipse(((now / 40 + k * 70) % (W + 80)) - 40, 30 + k * 32, 40, 6, 0, 0, Math.PI * 2);
        g.fill();
      }
      for (const f of fish) if (!f.out) drawFish(f, f.x, f.y, f.a);
      // 紙網：木框＋半透明的紙（越破越透）
      g.save();
      g.translate(poi.x, poi.y);
      g.fillStyle = `rgba(250,250,240,${0.18 + hp * 0.0035})`;
      g.beginPath();
      g.arc(0, 0, POI_R, 0, Math.PI * 2);
      g.fill();
      g.lineWidth = 4;
      g.strokeStyle = net ? '#d8a84a' : '#e0453a'; // 職人撈網是金色框
      g.stroke();
      g.fillStyle = net ? '#d8a84a' : '#e0453a';
      g.fillRect(POI_R * 0.7, POI_R * 0.55, 34, 6);
      if (hp < 50) {
        g.strokeStyle = 'rgba(40,40,40,0.35)';
        g.lineWidth = 1;
        g.beginPath();
        g.moveTo(-8, -6);
        g.lineTo(2, 3);
        g.lineTo(-3, 11);
        g.stroke();
      }
      g.restore();
      // 撈起來的瞬間
      if (flash) {
        const k = (now - flash.at) / 600;
        if (k > 1) flash = null;
        else if (flash.ok) drawFish(flash.f, flash.x, flash.y - k * 30, -Math.PI / 2, 1 - k);
        else {
          g.strokeStyle = `rgba(255,255,255,${1 - k})`;
          g.lineWidth = 2;
          g.beginPath();
          g.arc(flash.x, flash.y, POI_R * (1 + k), 0, Math.PI * 2);
          g.stroke();
        }
      }
      raf = requestAnimationFrame(frame);
    };

    const toPoi = (e) => {
      const r = cv.getBoundingClientRect();
      poi.tx = Math.max(0, Math.min(W, ((e.clientX - r.left) / r.width) * W));
      poi.ty = Math.max(0, Math.min(H, ((e.clientY - r.top) / r.height) * H));
    };
    cv.addEventListener('pointerdown', (e) => (e.preventDefault(), cv.setPointerCapture?.(e.pointerId), toPoi(e)));
    cv.addEventListener('pointermove', (e) => (e.buttons || e.pointerType === 'mouse') && toPoi(e));
    const onKey = (e) => {
      if (e.key.startsWith('Arrow')) (keys.add(e.key), e.preventDefault());
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 'e' || e.key === 'E') (e.preventDefault(), scoop());
      if (e.key === 'Escape') finish('quit');
    };
    const onKeyUp = (e) => keys.delete(e.key);
    window.addEventListener('keydown', onKey);
    window.addEventListener('keyup', onKeyUp);
    el.querySelector('.gf-go').addEventListener('pointerdown', (e) => (e.preventDefault(), scoop()));
    el.querySelector('.tg-quit').addEventListener('click', () => finish('quit'));
    el.querySelector('.tg-help').addEventListener('click', () => finish('help'));
    raf = requestAnimationFrame(frame);
  });
}
