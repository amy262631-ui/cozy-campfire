/**
 * 🎯 射的小遊戲（營地緣日；作者 12/19 10:22「都執行」、10:39 確認獎品示意圖）
 *   架子上擺 5 樣緣日小物；準星會左右晃來晃去，對準了按「🎯 打！」（電腦按空白鍵），一局 3 發軟木塞
 *   打中會晃一下，晃夠了就倒下來＝拿走；大的（達摩、金魚提燈、小狐狸）要多打幾發，有時候怎麼打都不倒
 *   伺服器出這一局的架子（shelf）和每一格要打幾發才倒（need），這裡只回報每一格打中幾發：{ r, hits: [n…] }
 *   第一次自動教學；右上「📖 再看教學」（作者：怕小朋友不懂）
 */
import { t } from '../i18n/i18n.js';
import { ENN_PRIZE_BY_ID } from '../game/ennichi.js';

const TUT_KEY = 'cc_shoot_tut';
const steps = () => [
  t('架子上擺著 5 樣緣日小物，準星會左右晃來晃去'),
  t('準星對到想要的東西時，按「🎯 打！」（電腦按空白鍵），一局有 3 發'),
  t('打中會晃一下，晃夠了就會倒下來，倒下來的就是你的！'),
  t('小的一兩發就倒；達摩、金魚提燈、小狐狸比較重，要多打幾發，有時候怎麼打都不倒'),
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
    el.innerHTML = `<div class="tg-box tg-teach"><b class="tg-title">${t('🎯 第一次玩射的')}</b><ol>${steps().map((x) => `<li>${x}</li>`).join('')}</ol><div class="tg-btns"><button type="button" class="tg-btn">${t('懂了，開始！')}</button><button type="button" class="tg-quit">${t('算了')}</button></div></div>`;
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

export async function shootGame(shelf, need, shots, opts = {}) {
  if (!(await teach())) return { r: 'quit', hits: shelf.map(() => 0) };
  const hits = shelf.map(() => 0);
  let left = shots;
  for (;;) {
    const res = await play(shelf, need, opts, hits, left);
    left = res.left;
    if (res.r !== 'help') return { r: res.r, hits };
    if (!(await teach(true))) return { r: 'quit', hits };
  }
}

const W = 320;
const H = 200;
const SLOT = W / 5;

function drawPrize(g, id, x, y, s = 1) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  if (id === 'enn_yoyo') {
    g.fillStyle = '#7fd0ff';
    g.beginPath();
    g.arc(0, -16, 15, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#ff8ab0';
    g.lineWidth = 3;
    g.beginPath();
    g.arc(0, -16, 9, Math.PI * 0.1, Math.PI * 0.9);
    g.stroke();
    g.strokeStyle = '#f6f3ec';
    g.lineWidth = 1.5;
    g.beginPath();
    g.moveTo(0, -31);
    g.lineTo(0, -42);
    g.stroke();
  } else if (id === 'enn_ramune') {
    g.fillStyle = 'rgba(159,216,240,0.9)';
    g.fillRect(-9, -34, 18, 34);
    g.fillRect(-5, -42, 10, 9);
    g.fillStyle = '#d8f4ff';
    g.beginPath();
    g.arc(0, -36, 4, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#ff6a8a';
    g.fillRect(-9, -20, 18, 8);
  } else if (id === 'enn_daruma') {
    g.fillStyle = '#d8262a';
    g.beginPath();
    g.ellipse(0, -20, 17, 20, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#f6efe0';
    g.beginPath();
    g.ellipse(0, -24, 10, 9, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2a2222';
    g.beginPath();
    g.arc(4, -25, 2.5, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#2a2222';
    g.lineWidth = 1.2;
    g.beginPath();
    g.arc(-4, -25, 2.5, 0, Math.PI * 2);
    g.stroke();
  } else if (id === 'enn_gflamp') {
    g.strokeStyle = '#8a6a48';
    g.lineWidth = 2;
    g.beginPath();
    g.moveTo(0, -44);
    g.lineTo(0, -34);
    g.stroke();
    g.fillStyle = '#ff6a2a';
    g.beginPath();
    g.ellipse(0, -20, 16, 13, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(-14, -20);
    g.lineTo(-24, -28);
    g.lineTo(-24, -12);
    g.fill();
  } else {
    // 🦊 小狐狸
    g.fillStyle = '#f2a24a';
    g.beginPath();
    g.ellipse(0, -12, 15, 12, 0, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.arc(0, -32, 12, 0, Math.PI * 2);
    g.fill();
    g.beginPath();
    g.moveTo(-10, -38);
    g.lineTo(-12, -52);
    g.lineTo(-3, -42);
    g.moveTo(10, -38);
    g.lineTo(12, -52);
    g.lineTo(3, -42);
    g.fill();
    g.fillStyle = '#f6f3ec';
    g.beginPath();
    g.ellipse(0, -27, 6, 4, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = '#2a2222';
    g.fillRect(-5, -35, 2, 2);
    g.fillRect(3, -35, 2, 2);
  }
  g.restore();
}

function play(shelf, need, { audio } = {}, hits, left0) {
  return new Promise((resolve) => {
    const el = document.createElement('div');
    el.className = 'tg';
    el.innerHTML = `<div class="tg-box gf-box"><button type="button" class="tg-help">${t('📖 再看教學')}</button><b class="tg-title">${t('🎯 射的')}</b>
      <div class="gf-hud"><span class="sh-ammo"></span></div>
      <canvas class="gf-cv sh-cv" width="${W * 2}" height="${H * 2}"></canvas>
      <div class="tg-tip"></div><div class="tg-btns"><button type="button" class="tg-btn sh-go">${t('🎯 打！')}</button><button type="button" class="tg-quit">${t('不打了')}</button></div></div>`;
    (document.getElementById('ui') ?? document.body).appendChild(el);
    const cv = el.querySelector('.sh-cv');
    const g = cv.getContext('2d');
    g.scale(2, 2);
    const ammo = el.querySelector('.sh-ammo');
    const tip = el.querySelector('.tg-tip');
    let left = left0;
    const showAmmo = () => (ammo.textContent = `${t('軟木塞')} ${'🟤'.repeat(left)}${'⚪'.repeat(Math.max(0, 3 - left))}`);
    showAmmo();
    tip.textContent = t('準星對到想要的東西，按「🎯 打！」');
    const items = shelf.map((id, i) => ({ id, x: SLOT * (i + 0.5), wob: 0, down: hits[i] >= need[i], fall: hits[i] >= need[i] ? 1 : 0, big: ENN_PRIZE_BY_ID[id]?.hard ?? 1 }));
    let done = false;
    let raf = 0;
    const t0 = performance.now();
    let aim = W / 2;
    let shot = null; // { x, y, at, hit }
    const finish = (r) => {
      if (done) return;
      done = true;
      cancelAnimationFrame(raf);
      window.removeEventListener('keydown', onKey);
      setTimeout(() => el.remove(), r === 'help' || r === 'quit' ? 0 : 1400);
      resolve({ r, left });
    };
    const fire = () => {
      if (done || left <= 0 || (shot && performance.now() - shot.at < 450)) return;
      left--;
      showAmmo();
      audio?.sfx('tap');
      const i = Math.floor(aim / SLOT);
      const it = items[i];
      const inBody = it && !it.down && Math.abs(aim - it.x) < SLOT * 0.34;
      shot = { x: aim, at: performance.now(), hit: inBody };
      if (inBody) {
        hits[i]++;
        it.wob = 1;
        if (hits[i] >= need[i]) {
          it.down = true;
          audio?.sfx('bell');
          tip.textContent = t('倒了！{name}是你的了！', { name: t(ENN_PRIZE_BY_ID[it.id]?.zh ?? '') });
        } else {
          audio?.sfx('plop');
          tip.textContent = it.big > 1 ? t('打中了！晃了一下⋯大的要多打幾發') : t('打中了！差一點點');
        }
      } else tip.textContent = t('沒打中⋯等準星對準再打');
      if (left <= 0) setTimeout(() => finish('done'), 900);
    };
    const frame = (now) => {
      if (done) return;
      const tt = (now - t0) / 1000;
      // 準星左右晃（快慢有一點不規則，不會太難）
      aim = W / 2 + Math.sin(tt * 1.3) * (W / 2 - 22) * 0.92 + Math.sin(tt * 3.1) * 8;
      g.fillStyle = '#2a1c14';
      g.fillRect(0, 0, W, H);
      g.fillStyle = '#7a1f1a';
      g.fillRect(0, 0, W, 28);
      g.fillStyle = '#f6f1e6';
      for (let x = 0; x < W; x += 32) g.fillRect(x, 0, 16, 28);
      g.fillStyle = '#8a5a36';
      g.fillRect(0, 150, W, 12);
      for (const it of items) {
        if (it.wob > 0) it.wob = Math.max(0, it.wob - 0.03);
        if (it.down && it.fall < 1) it.fall = Math.min(1, it.fall + 0.06);
        g.save();
        g.translate(it.x, 150);
        g.rotate(Math.sin(it.wob * 20) * it.wob * 0.25 + it.fall * 1.4);
        g.globalAlpha = 1 - it.fall * 0.6;
        drawPrize(g, it.id, 0, 0, it.big === 3 ? 1.25 : it.big === 2 ? 1.1 : 1);
        g.restore();
        if (it.down) {
          g.fillStyle = '#ffd34a';
          g.font = 'bold 12px sans-serif';
          g.textAlign = 'center';
          g.fillText('✓', it.x, 178);
        }
      }
      // 準星
      g.strokeStyle = '#ffeb7a';
      g.lineWidth = 2;
      g.beginPath();
      g.arc(aim, 115, 12, 0, Math.PI * 2);
      g.moveTo(aim - 18, 115);
      g.lineTo(aim + 18, 115);
      g.moveTo(aim, 97);
      g.lineTo(aim, 133);
      g.stroke();
      if (shot) {
        const k = (now - shot.at) / 400;
        if (k < 1) {
          g.fillStyle = shot.hit ? '#ffd34a' : '#d8d2c8';
          g.beginPath();
          g.arc(shot.x, 115, 6 + k * 10, 0, Math.PI * 2);
          g.globalAlpha = 1 - k;
          g.fill();
          g.globalAlpha = 1;
        }
      }
      raf = requestAnimationFrame(frame);
    };
    const onKey = (e) => {
      if (e.repeat) return;
      if (e.code === 'Space' || e.key === 'e' || e.key === 'E') (e.preventDefault(), fire());
      if (e.key === 'Escape') finish('quit');
    };
    window.addEventListener('keydown', onKey);
    el.querySelector('.sh-go').addEventListener('pointerdown', (e) => (e.preventDefault(), fire()));
    el.querySelector('.tg-quit').addEventListener('click', () => finish('quit'));
    el.querySelector('.tg-help').addEventListener('click', () => finish('help'));
    raf = requestAnimationFrame(frame);
  });
}
