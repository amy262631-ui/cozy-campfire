import { t } from '../i18n/i18n.js';
import { AQUA_BY_ID, JELLY_MISS, JELLY_HOLD_MS } from '../game/aquatic.js';
import { haptic } from '../fx/haptics.js';

/**
 * 🪼 撈水母小遊戲（12/13 作者「更有特色」；規則在 game/aquatic.js JELLY_NET、伺服器 handlers/nightWater.js hold）
 *   水母在浮沉條上一上一下，浮到亮的那一段按「撈」（E／F／空白鍵、按鈕、手機的 E／F 按鈕）
 *   撈中 need 次就到手；沒撈中 JELLY_MISS 次、連點太急、拖太久 → 水母散掉消失
 *   ★3 極光水母：亮的那一段每次換位置
 *   play(o, cfg) → Promise<'ok'|'miss'|'spam'|'time'|'quit'>（o＝nightWaterLayer 的那一隻）
 *   角色用 'octo' 動作狀態（站著不能動、面向水母；lake.octoPose／octoFace）
 *   📳 12/13 作者：手機震動（撈中短震、沒撈中輕震、到手震兩下、散掉一長一短）；平板、舊 iPhone 不會震 → 面板跳一下／抖一下當回饋
 */
const SPAM_GAP = 0.3; // 兩下間隔比這短＝連點，水母散掉
const LIMIT = JELLY_HOLD_MS / 1000 - 6; // 留一點時間給伺服器

export function createJellyNet({ audio, actions, lake, player }) {
  const root = document.getElementById('ui');
  root.insertAdjacentHTML(
    'beforeend',
    `<div class="oc jn" id="jn" hidden><div class="oc-card">
      <div class="oc-head"><b id="jn-title"></b><span class="oc-sub" id="jn-sub"></span><button type="button" class="sg-x" id="jn-x" aria-label="${t('放手')}">✕</button></div>
      <div class="jn-body">
        <div class="jn-bar"><i class="jn-zone" id="jn-zone"></i><span class="jn-jelly" id="jn-jelly">🪼</span></div>
        <div class="jn-side"><div class="jn-hits" id="jn-hits"></div><div class="jn-miss" id="jn-miss"></div><span class="oc-judge" id="jn-judge"></span></div>
      </div>
      <div class="oc-msg" id="jn-msg"></div>
      <button type="button" class="oc-btn" id="jn-btn">${t('🪼 撈！')}</button>
    </div></div>`,
  );
  const el = root.querySelector('#jn');
  const $ = (id) => root.querySelector(id);
  const G = { on: false };

  const judge = (s, cls) => {
    const j = $('#jn-judge');
    j.textContent = s;
    j.className = `oc-judge show ${cls}`;
    clearTimeout(G.jt);
    G.jt = setTimeout(() => (j.className = 'oc-judge'), 520);
  };
  const newZone = () => {
    const w = G.cfg.w;
    G.lo = G.cfg.move ? 0.4 + Math.random() * (0.58 - w) : 0.98 - w;
    $('#jn-zone').style.bottom = `${G.lo * 100}%`;
    $('#jn-zone').style.height = `${w * 100}%`;
  };
  const dots = (n, on, cls) => Array.from({ length: n }, (_, i) => `<i class="${cls}${i < on ? ' on' : ''}"></i>`).join('');
  const draw = () => {
    $('#jn-hits').innerHTML = `<small>${t('撈中')}</small>` + dots(G.cfg.need, G.hits, 'jn-h');
    $('#jn-miss').innerHTML = `<small>${t('機會')}</small>` + dots(JELLY_MISS, JELLY_MISS - G.miss, 'jn-m');
  };
  // 📳 面板動一下（平板、iPad 沒有震動馬達，靠這個）
  const bump = (cls) => {
    const c = el.querySelector('.oc-card');
    c.classList.remove('jn-pop', 'jn-shake');
    void c.offsetWidth;
    c.classList.add(cls);
  };
  const posAt = (s) => 0.5 - 0.5 * Math.cos((2 * Math.PI * s) / G.cfg.period); // 0＝最底、1＝最高

  function end(res) {
    if (!G.on) return;
    G.on = false;
    cancelAnimationFrame(G.raf);
    actions.onOctoKey = G.prevKey;
    G.o.netUp = null;
    lake.octoPose = res === 'ok' ? 'reel' : 'roast';
    if (res === 'ok') haptic([30, 60, 30]);
    else if (res !== 'quit') haptic([80, 50, 20]), bump('jn-shake');
    el.querySelector('.oc-card').classList.toggle('jn-win', res === 'ok');
    setTimeout(() => {
      el.hidden = true;
      el.querySelector('.oc-card').classList.remove('jn-win');
      if (actions.state === 'octo') actions.stop();
      lake.octoFace = null;
    }, res === 'ok' ? 900 : 450);
    G.done(res);
  }

  function press() {
    if (!G.on) return;
    const now = performance.now() / 1000;
    if (now - G.lastPress < SPAM_GAP) return end('spam');
    G.lastPress = now;
    const p = posAt(now - G.t0);
    if (p >= G.lo - 0.03 && p <= G.lo + G.cfg.w + 0.03) {
      G.hits++;
      audio.sfx('splash');
      judge(t('撈中！'), 'perfect');
      haptic(20);
      bump('jn-pop');
      lake.octoPose = 'reel';
      setTimeout(() => G.on && (lake.octoPose = 'roast'), 250);
      if (G.hits >= G.cfg.need) return draw(), end('ok');
      $('#jn-msg').textContent = t('再撈 {n} 次！', { n: G.cfg.need - G.hits });
    } else {
      G.miss++;
      audio.sfx('plop');
      judge(p < G.lo ? t('太低了⋯⋯') : t('太高了⋯⋯'), 'miss');
      haptic(10);
      bump('jn-shake');
      if (G.miss >= JELLY_MISS) return draw(), end('miss');
      $('#jn-msg').textContent = t('水母沉下去一點了，看準亮的那段再撈');
    }
    if (G.cfg.move) newZone();
    draw();
  }

  function loop() {
    if (!G.on) return;
    const s = performance.now() / 1000 - G.t0;
    if (s > LIMIT) return end('time');
    const p = posAt(s);
    $('#jn-jelly').style.bottom = `calc(${p * 100}% - 14px)`;
    $('#jn-jelly').classList.toggle('lit', p >= G.lo && p <= G.lo + G.cfg.w);
    G.o.netUp = (p - 0.5) * 0.3;
    if (G.step) {
      player.position.x += (G.step.x - player.position.x) * 0.15;
      player.position.z += (G.step.z - player.position.z) * 0.15;
    }
    G.raf = requestAnimationFrame(loop);
  }

  // 鍵盤：E／F／空白鍵＝撈；Esc＝放手（攔在最前面，不讓遊戲本來的 E、F 收到）
  const KEY = new Set(['e', 'E', 'f', 'F', ' ']);
  addEventListener(
    'keydown',
    (e) => {
      if (!G.on || e.target?.closest?.('input, textarea')) return;
      if (KEY.has(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) press();
      } else if (e.key === 'Escape') e.preventDefault(), e.stopImmediatePropagation(), end('quit');
    },
    true,
  );
  $('#jn-btn').addEventListener('pointerdown', (e) => (e.preventDefault(), press()));
  $('#jn-x').addEventListener('click', () => end('quit'));

  return {
    get on() {
      return G.on;
    },
    play(o, cfg) {
      const it = AQUA_BY_ID[o.id];
      Object.assign(G, { on: true, o, cfg, hits: 0, miss: 0, lastPress: 0, t0: performance.now() / 1000 });
      $('#jn-title').textContent = t('🪼 撈{name}', { name: t(it?.zh ?? '') });
      $('#jn-sub').textContent = it?.rarity >= 3 ? t('好亮！牠一直換位置') : '';
      $('#jn-msg').textContent = t('水母浮到亮的那段時按「撈」（E／F／空白鍵）；太急會把牠嚇散');
      newZone();
      draw();
      el.hidden = false;
      // 手機的 E、F 按鈕也是撈
      G.prevKey = actions.onOctoKey;
      actions.onOctoKey = (name) => ((name === 'roast' || name === 'interact') && press(), true);
      // 作者 12/13：側身撈。鏡頭在背後、水母在正前方會被自己擋住 → 往旁邊跨一步（0.8 公尺，loop 裡慢慢移），
      //   再轉 90 度側身對著水母，水母就在身體旁邊看得到
      const dx = o.obj.position.x - player.position.x;
      const dz = o.obj.position.z - player.position.z;
      const d = Math.hypot(dx, dz) || 1;
      G.step = { x: player.position.x + (dz / d) * 0.8, z: player.position.z - (dx / d) * 0.8 };
      lake.octoFace = Math.atan2(o.obj.position.x - G.step.x, o.obj.position.z - G.step.z) + Math.PI / 2;
      lake.octoPose = 'roast';
      actions.start('octo');
      cancelAnimationFrame(G.raf);
      G.raf = requestAnimationFrame(loop);
      return new Promise((res) => (G.done = res));
    },
    quit: () => end('quit'),
  };
}
