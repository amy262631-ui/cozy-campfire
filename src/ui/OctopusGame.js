import { t } from '../i18n/i18n.js';
import { AQUA_BY_ID } from '../game/aquatic.js';
import { OCTO_POTS, OCTO_LEAD, OCTO_PERFECT, OCTO_GOOD, OCTO_INK_AT, octoMaxBeats, octoBeatLen, SQ_REEL, SQ_GREEN, SQ_SLACK_SEC, octoOpen, HELD_AQUA } from '../game/octopus.js';
import { aquaToast } from './AquaDex.js';
import { haptic } from '../fx/haptics.js'; // 📳 12/13 作者：拉章魚也震

/**
 * 🐙🦑 拉章魚壺、夜釣小管（12/12；1/8 開；規則在 game/octopus.js、伺服器 handlers/octopus.js、3D 在 rooms/octoLayer.js）
 *   main.js 只呼叫一次 setupOctopus(...)
 *
 *   🐙 章魚壺（拔河節奏）：外圈縮到中間那一下按「拉！」（F／空白鍵／按鈕）
 *      完美、不錯 → 拉上來一點；太快（觸手吸更緊）、太慢（縮回去）→ 往下滑一點；連續 3 次沒拉好 → 噴墨跑掉
 *   🦑 夜釣（按住收線看張力）：按住「收線」（F／空白鍵按住、或按住按鈕）
 *      跳出「！」＝牠要衝了 → 放手；張力在綠色那段收得最快；爆表＝斷線噴墨；一直不收太久＝脫鉤
 *   兩種都在船上、角色不能動（動作狀態 'octo'，別人看到在拉繩子）
 */
const PULL_POSE = 0.35;

export function setupOctopus({ net, hud, audio, actions, player, lake, found, setCoins, get, set }) {
  const layer = lake.octo;
  if (!layer) return;
  net.on('octoPots', (v) => layer.setPots(v));
  const prevRefresh = lake.nightWater.refresh;
  lake.nightWater.refresh = async () => {
    prevRefresh?.();
    if (!octoOpen() || !net.online) return;
    const v = await net.request('octoInfo');
    if (v?.ok) layer.setPots(v);
  };

  const root = document.getElementById('ui');
  root.insertAdjacentHTML(
    'beforeend',
    `<div class="oc" id="oc" hidden><div class="oc-card">
      <div class="oc-head"><b id="oc-title"></b><span class="oc-sub" id="oc-sub"></span><button type="button" class="sg-x" id="oc-x" aria-label="${t('放手')}">✕</button></div>
      <div class="oc-pot" id="oc-pot">
        <div class="oc-beat"><i class="oc-target"></i><i class="oc-ring" id="oc-ring"></i><span class="oc-judge" id="oc-judge"></span></div>
        <div class="oc-side"><div class="oc-prog"><i id="oc-prog"></i><span id="oc-octo">🐙</span></div><div class="oc-inks" id="oc-inks"></div></div>
      </div>
      <div class="oc-sq" id="oc-sq">
        <div class="oc-dist" id="oc-dist"></div>
        <div class="oc-ten"><i class="oc-green"></i><i class="oc-needle" id="oc-needle"></i><span class="oc-warn" id="oc-warn">！</span></div>
      </div>
      <div class="oc-msg" id="oc-msg"></div>
      <button type="button" class="oc-btn" id="oc-btn"></button>
    </div></div>
    <div class="oc-inkfx" id="oc-inkfx" hidden></div>`,
  );
  const el = root.querySelector('#oc');
  const $ = (id) => root.querySelector(id);
  const inkFx = $('#oc-inkfx');
  const G = { mode: null, tok: 0, sp: null, raf: 0, last: 0, pose: 0 };

  const msg = (s) => ($('#oc-msg').textContent = s);
  const judge = (s, cls) => {
    const j = $('#oc-judge');
    j.textContent = s;
    j.className = `oc-judge show ${cls}`;
    clearTimeout(G.jt);
    G.jt = setTimeout(() => (j.className = 'oc-judge'), 520);
  };
  // 🐙🦑 12/21 人物動作（作者 1～5）：拉章魚壺 tug／tugPull（拉！）／tugDrag（被拖）；夜釣 squid／squidReel（收線）／squidLunge（牠往下衝）
  const setPose = (pull) => {
    if (G.mode === 'squid') lake.octoPose = G.burst > 0 || G.warn > 0 ? 'squidLunge' : pull ? 'squidReel' : 'squid';
    else lake.octoPose = pull === 'drag' ? 'tugDrag' : pull ? 'tugPull' : 'tug';
  };

  function open(mode, r, at) {
    G.mode = mode;
    G.tok = r.tok;
    G.sp = AQUA_BY_ID[r.sp];
    G.r = r;
    G.done = false;
    G.t0 = performance.now() / 1000;
    G.last = G.t0;
    G.hold = false;
    G.pose = 0;
    el.hidden = false;
    el.classList.toggle('sq', mode === 'squid');
    $('#oc-pot').hidden = mode !== 'pot';
    $('#oc-sq').hidden = mode !== 'squid';
    $('#oc-title').textContent = mode === 'pot' ? t('🐙 拉章魚壺') : t('🦑 夜釣');
    $('#oc-sub').textContent = G.sp.rarity >= 3 ? (mode === 'pot' ? t('好重！好像是大傢伙') : t('線一直被往下拉⋯⋯好像是大傢伙')) : '';
    $('#oc-btn').textContent = mode === 'pot' ? t('⬆ 拉！') : t('✊ 按住收線');
    if (mode === 'pot') {
      Object.assign(G, { i: 0, prog: 0, streak: 0, pf: true, judged: -1, targets: [] });
      let s = G.t0 + OCTO_LEAD;
      for (let k = 0; k < octoMaxBeats(r); k++) G.targets.push((s += octoBeatLen(r, k)));
      $('#oc-inks').innerHTML = '<i></i>'.repeat(OCTO_INK_AT);
      msg(t('外圈縮到中間那一下按「拉！」（F／空白鍵）'));
      lake.octoFace = Math.atan2(OCTO_POTS[r.i].x - player.position.x, OCTO_POTS[r.i].z - player.position.z);
    } else {
      Object.assign(G, { D: r.dist, T: 0.15, slack: 0, warn: 0, burst: 0, next: rnd(r.every) + 1 });
      msg(t('按住收線（F／空白鍵或按鈕）；跳出「！」的時候放手'));
      lake.octoFace = null;
    }
    setPose(false);
    layer.pull.begin(at, { ...G.sp, type: mode === 'squid' ? 'squid' : 'octo' }, mode === 'pot' ? r.i : -1);
    actions.start('octo');
    draw();
    cancelAnimationFrame(G.raf);
    G.raf = requestAnimationFrame(loop);
  }

  const rnd = ([a, b]) => a + Math.random() * (b - a);

  async function finish(res) {
    if (G.done) return;
    G.done = true;
    cancelAnimationFrame(G.raf);
    G.hold = false;
    const mode = G.mode;
    const sp = G.sp;
    if (res === 'ok') layer.pull.caught(), haptic([30, 60, 30]);
    else if (res === 'ink') layer.pull.ink(), showInk(), player.character?.inkFace?.(5), haptic([80, 50, 20]); // 🖤 12/21 臉上墨汁往下流
    else layer.pull.cancel();
    setPose(res === 'ok');
    if (res === 'ok') {
      el.hidden = true; // 👀 2027/1/2 作者：抓到的那一刻操控畫面就收掉，專心看章魚被舉起來
      // 🐙🦑 12/21 拉上來：舉在頭上 1.6 秒（大家看得到），再放下來
      const k = HELD_AQUA.findIndex(([, x]) => x.id === sp.id);
      setTimeout(() => {
        if (k >= 0) player.character?.setHeldAqua?.(HELD_AQUA[k][0], HELD_AQUA[k][1].color);
        lake.octoShowI = Math.max(0, k);
        lake.octoPose = 'showOff';
      }, 500);
    }
    setTimeout(() => {
      el.hidden = true;
      player.character?.setProp?.('fish', false);
      if (actions.state === 'octo') actions.stop();
      lake.octoFace = null;
      lake.octoPose = null;
    }, res === 'ok' ? 2100 : 500);
    const r = await net.request(mode === 'pot' ? 'octoEnd' : 'squidEnd', { tok: G.tok, ok: res === 'ok', ink: res === 'ink', pf: res === 'ok' && mode === 'pot' && G.pf });
    if (res === 'ink') {
      audio.sfx('escape');
      return hud.toast(mode === 'pot' ? t('💦 噗——！章魚噴了一大團墨跑掉了') : t('💦 線斷了！{name}噴了一團墨跑掉了', { name: t(sp.zh) }), 3000);
    }
    if (res !== 'ok') {
      audio.sfx('escape');
      if (res === 'quit') return;
      return hud.toast(mode === 'pot' ? t('🐙 章魚縮回壺裡了⋯⋯（還在裡面，可以再拉一次）') : t('🦑 脫鉤了⋯⋯線太鬆，牠溜走了'), 3000);
    }
    if (!r?.ok || !r.caught) return hud.toast(t('哎呀，好像沒拉上來'), 2400);
    const it = AQUA_BY_ID[r.id];
    set({ basket: { ...get().basket, [r.id]: r.count }, gdex: r.gdex });
    audio.sfx(it.rarity >= 3 ? 'legend' : 'catch');
    if (r.first && r.pc != null) setCoins(r.pc, r.gain);
    if (r.first) return aquaToast(hud, it, { first: true, gain: r.gain, found });
    const o = { icon: it.icon, name: t(it.zh), n: r.count };
    hud.toast((mode === 'pot' ? t('🐙 拉上來了：{icon} {name}（採集籃裡有 {n} 隻）', o) : t('🦑 釣到了：{icon} {name}（採集籃裡有 {n} 隻）', o)) + (mode === 'pot' && G.pf ? `・${t('✨ 全部完美！')}` : ''), 3000);
  }

  // ---------- 🐙 拔河節奏 ----------
  function potPress(now) {
    if (G.done) return;
    G.pose = PULL_POSE;
    setPose(true);
    const target = G.targets[G.i];
    if (target == null) return;
    const dt = now - target;
    if (dt < -0.55 * octoBeatLen(G.r, G.i)) return judge(t('還沒'), 'early'); // 離得很遠的亂按：不算
    if (dt < -OCTO_GOOD) return potBad(t('太快了！觸手吸更緊'), 'early');
    const perfect = Math.abs(dt) <= OCTO_PERFECT;
    G.i++;
    G.prog++;
    G.streak = 0;
    if (!perfect) G.pf = false;
    judge(perfect ? t('完美！') : t('不錯'), perfect ? 'perfect' : 'good');
    haptic(perfect ? 25 : 15);
    audio.sfx(perfect ? 'hook' : 'tap');
    layer.pull.set(G.prog / G.r.need, 0.8);
    if (G.prog >= G.r.need) finish('ok');
  }
  function potBad(text, cls) {
    G.i++;
    G.prog = Math.max(0, G.prog - 1);
    G.streak++;
    G.pf = false;
    judge(text, cls);
    G.pose = PULL_POSE;
    setPose('drag'); // 🐙 被章魚往前拖一下
    haptic(10);
    audio.sfx('splash');
    layer.pull.set(G.prog / G.r.need, 0.5);
    if (G.streak >= OCTO_INK_AT) return finish('ink');
  }
  function potTick(now) {
    const target = G.targets[G.i];
    if (target == null) return finish('slip');
    if (now > target + OCTO_GOOD) potBad(t('慢了，章魚縮回去'), 'late');
  }

  // ---------- 🦑 按住收線 ----------
  function sqTick(dt) {
    const r = G.r;
    G.next -= dt;
    if (G.burst > 0) G.burst -= dt;
    else if (G.warn > 0) {
      G.warn -= dt;
      if (G.warn <= 0) G.burst = 0.75 + r.power * 0.35;
    } else if (G.next <= 0) (G.warn = 0.5), (G.next = rnd(r.every));
    if (G.burst > 0) {
      if (G.hold) G.T += (1.05 + r.power * 0.95) * dt;
      else (G.T -= 0.55 * dt), (G.D += 0.55 * r.power * dt);
    } else if (G.hold) {
      G.T += (0.62 - G.T) * 2.4 * dt;
      const green = G.T >= SQ_GREEN[0] && G.T <= SQ_GREEN[1];
      G.D -= SQ_REEL * (green ? 1 : 0.45) * dt;
    } else (G.T -= 0.7 * dt), (G.D += 0.12 * dt);
    G.T = Math.max(0, G.T);
    G.D = Math.min(G.D, r.dist + 3);
    G.slack = G.T <= 0.03 ? G.slack + dt : 0;
    layer.pull.set(1 - Math.max(0, G.D) / r.dist, G.burst > 0 ? 1 : 0.35);
    if (G.T >= 1) return finish('ink');
    if (G.slack >= SQ_SLACK_SEC) return finish('slip');
    if (G.D <= 0) return finish('ok');
  }

  function draw() {
    if (G.mode === 'pot') {
      const now = performance.now() / 1000;
      const target = G.targets[G.i];
      const len = octoBeatLen(G.r, G.i);
      const u = target == null ? 0 : Math.max(0, Math.min(1, (target - now) / len)); // 最大到 2.35 倍：手機上不會蓋到下面那行字
      $('#oc-ring').style.transform = `translate(-50%, -50%) scale(${(1 + u * 1.35).toFixed(3)})`;
      $('#oc-ring').style.opacity = now < G.t0 + OCTO_LEAD - len ? 0.25 : 1;
      const v = Math.min(1, G.prog / G.r.need);
      $('#oc-prog').style.height = `${(v * 100).toFixed(1)}%`;
      $('#oc-octo').style.bottom = `${(v * 78).toFixed(1)}%`;
      const inks = $('#oc-inks').children;
      for (let k = 0; k < inks.length; k++) inks[k].classList.toggle('on', k < G.streak);
    } else if (G.mode === 'squid') {
      $('#oc-dist').textContent = t('還有 {m} 公尺', { m: Math.max(0, G.D).toFixed(1) });
      $('#oc-needle').style.left = `${(Math.min(1, G.T) * 100).toFixed(1)}%`;
      $('#oc-needle').classList.toggle('hot', G.T > SQ_GREEN[1]);
      $('#oc-warn').classList.toggle('on', G.warn > 0 || G.burst > 0);
      $('#oc-btn').classList.toggle('on', G.hold);
    }
  }

  function loop() {
    if (G.done) return;
    const now = performance.now() / 1000;
    const dt = Math.min(0.1, now - G.last);
    G.last = now;
    // 船沒了、換地方、被別的動作打斷：放手
    if (actions.state !== 'octo' || !lake.boat) return finish('quit');
    if (G.pose > 0 && (G.pose -= dt) <= 0) setPose(G.mode === 'squid' && G.hold);
    if (G.mode === 'pot') potTick(now);
    else sqTick(dt), G.pose <= 0 && setPose(G.hold);
    if (G.done) return;
    draw();
    G.raf = requestAnimationFrame(loop);
  }

  function showInk() {
    inkFx.hidden = false;
    inkFx.classList.remove('go');
    void inkFx.offsetWidth;
    inkFx.classList.add('go');
    clearTimeout(G.it);
    G.it = setTimeout(() => (inkFx.hidden = true), 2600);
  }

  const press = () => {
    if (G.done || !G.mode) return;
    if (G.mode === 'pot') potPress(performance.now() / 1000);
    else (G.hold = true), setPose(true);
  };
  const release = () => {
    if (G.mode === 'squid' && G.hold) (G.hold = false), setPose(false);
  };
  const quit = () => !G.done && G.mode && finish('quit');

  // 鍵盤：F／空白鍵＝拉、按住收線；E／Esc＝放手（攔在最前面，不讓遊戲本來的 F 甩竿收到）
  const KEY_PULL = new Set(['f', 'F', ' ']);
  addEventListener(
    'keydown',
    (e) => {
      if (el.hidden || G.done || e.target?.closest?.('input, textarea')) return;
      if (KEY_PULL.has(e.key)) {
        e.preventDefault();
        e.stopImmediatePropagation();
        if (!e.repeat) press();
      } else if (e.key === 'e' || e.key === 'E' || e.key === 'Escape') {
        e.preventDefault();
        e.stopImmediatePropagation();
        quit();
      }
    },
    true,
  );
  addEventListener(
    'keyup',
    (e) => {
      if (el.hidden) return;
      if (KEY_PULL.has(e.key)) e.stopImmediatePropagation(), release();
    },
    true,
  );
  const btn = $('#oc-btn');
  btn.addEventListener('pointerdown', (e) => (e.preventDefault(), btn.setPointerCapture?.(e.pointerId), press()));
  for (const ev of ['pointerup', 'pointercancel', 'lostpointercapture']) btn.addEventListener(ev, release);
  $('#oc-x').addEventListener('click', quit);
  // 手機的 F 按鈕（actions.onAction('roast')）也能拉；E＝放手
  actions.onOctoKey = (name) => {
    if (name === 'roast') G.mode === 'pot' ? press() : null;
    else if (name === 'interact') quit();
    return true;
  };

  let busy = false;
  actions.onOcto = async (oc) => {
    if (busy || !G.done && G.mode && !el.hidden) return;
    if (oc.pot != null && oc.st === 2) return hud.toast(t('🐙 有人正在拉這個章魚壺，換一個吧'), 2200);
    busy = true;
    const r = oc.pot != null ? await net.request('octoStart', { i: oc.pot }) : await net.request('squidStart', {});
    busy = false;
    if (!r?.ok) {
      const why = { busy: t('🐙 有人正在拉這個章魚壺，換一個吧'), empty: t('🐙 壺裡空空的，晚點再來'), far: t('再靠近一點'), boat: t('要坐在船上才能拉'), day: t('🦑 天亮了，集魚燈光散掉了'), soon: t('🐙 1/8 才開放') }[r?.reason];
      return hud.toast(why ?? t('再靠近一點'), 2400);
    }
    audio.sfx('plop');
    if (oc.pot != null) open('pot', r, OCTO_POTS[r.i]);
    else {
      // 🦑 線放在船邊（面向的右手邊一公尺）
      const ry = player.rotationY ?? 0;
      open('squid', r, { x: player.position.x + Math.cos(ry) * 1.1, z: player.position.z - Math.sin(ry) * 1.1 });
    }
  };
}
