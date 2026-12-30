import { picUrl } from './itemPic.js'; // 🖼️ 實物圖
import { t } from '../i18n/i18n.js';
import * as THREE from 'three';
import { POND, POND_SHRIMP, POND_BY_ID, POND_BAITS, POND_BAIT_BY_ID, BAIT_PRICE, BAIT_USES, baitFresh, POND_SEATS, seatLane } from '../game/shrimpPond.js';
import { GATHER_ITEMS } from '../game/gathering.js';
import { DISH_BY_ID, dishName } from '../game/cooking.js';
import { dishIcon } from './itemPic.js';
import { canMake } from '../game/materials.js';
import { aquaToast } from './AquaDex.js';

/**
 * 🎣 釣蝦（作者 12/12；1/15 開；規則在 game/shrimpPond.js、伺服器 handlers/shrimpPond.js）
 *   湖畔釣蝦池邊按 E → 坐下來（角色拿竿子，別人也看得到），鏡頭轉到池子上（作者 12/12「不要那麼 2D」：
 *   浮標、釣線、水波、泡泡、拉起來的蝦都在 3D 池子裡；下面只剩一小條操作面板）：
 *     ① 選餌、掛餌（用掉一次）
 *     ② 在池底慢慢拖著餌找「蝦窩」（方向鍵／WASD；手機：左下的搖桿）
 *     ③ 浮標輕點＝試探 → 連點＝在吃 → 整個沉下去＝拉！（空白鍵／E／按鈕）
 *        蝦在試探、在吃的時候不要動餌（一動就跑了）；太早拉跑掉、太晚拉餌被吃光
 *     ④ 餌放久不新鮮（上面那條會變短），沒有蝦理就換一個
 *   🏁 比賽：池邊按「開一場」，旁邊的人可以加入，5 分鐘比總重量
 *   餌料攤、告示牌、烤蝦爐：用 main 的 modal 開小視窗
 *
 *   setupShrimpGame({ net, hud, audio, actions, player, input, cameraRig, modal, lake, found, setCoins, get, set }) → { close() }
 */
const BUGS = GATHER_ITEMS.filter((x) => x.type === 'bug').map((x) => x.id);
const PW = POND.w - 0.35; // 浮標能到的範圍（池邊留一點）
const PD = POND.d - 0.35;
const wx = (bx) => POND.x + (bx - 0.5) * PW;
const wz = (by) => POND.z + (by - 0.5) * PD;
const rnd = (a, b) => a + Math.random() * (b - a);

export function setupShrimpGame(ctx) {
  const { net, hud, audio, actions, player, input, cameraRig, modal, lake, found, setCoins, get, set } = ctx;
  if (!lake.shrimpPond) return { close() {} };
  const pond = lake.shrimpPond;
  const rig = pond.rig;
  const rodTip = new THREE.Vector3();
  const focus = new THREE.Vector3(POND.x, -0.65, POND.z); // 鏡頭看池子（ThirdPersonCamera 會再往上加 1）
  let camSaved = null;
  let camOcc = null;
  const request = (ev, d) => net.request(ev, d);

  const root = document.getElementById('ui');
  root.insertAdjacentHTML(
    'beforeend',
    `<div class="sg" id="sg" hidden><div class="sg-card">
      <div class="sg-head"><b>${t('🎣 釣蝦')}</b><button type="button" class="sg-help" id="sg-help">${t('📖 教學')}</button><span class="sg-match" id="sg-match"></span><button type="button" class="sg-x" id="sg-x" aria-label="${t('關閉')}">✕</button></div>
      <div class="sg-baits" id="sg-baits"></div>
      <div class="sg-fresh"><i id="sg-fresh"></i></div>
      <div class="sg-msg" id="sg-msg"></div>
      <div class="sg-btns"><button type="button" class="sg-hang" id="sg-hang"></button><button type="button" class="sg-flick" id="sg-flick">${t('〰️ 抖一下')}</button><button type="button" class="sg-pull" id="sg-pull">${t('🎣 揚竿！')}</button></div>
    </div></div>`,
  );
  const el = root.querySelector('#sg');
  const $ = (id) => el.querySelector(id);

  const S = {
    open: false,
    info: null,
    skew: 0,
    sel: 'dough',
    hang: null, // { b, at（本機時間） }
    bx: 0.5,
    by: 0.55,
    seat: null,
    spots: [],
    phase: 'none', // none 沒掛餌 | wait 等蝦 | nibble 試探 | tug 在吃 | sink 沉下去 | busy 等伺服器 | show 看結果
    pt: 0, // 這個階段還剩幾秒
    nib: 0, // 還要點幾下
    dip: 0, // 浮標往下的量（0～1）
    moved: 0,
    result: null,
    match: null,
    mskew: 0,
    last: 0,
  };
  if (/[?&]shrimp=1/.test(location.search)) window.__shrimpS = S; // 本機測試用（網址 ?shrimp=1 才有）
  // 🦐 12/19 池子變大、每人一格釣區 → 蝦窩生在自己的釣區裡（一格 1～2 個）
  const newSpot = () => {
    const L = S.lane ?? { x0: 0.12, x1: 0.88, y0: 0.15, y1: 0.85 };
    const r = rnd(0.07, 0.1);
    return { x: rnd(L.x0 + r * 0.6, L.x1 - r * 0.6), y: rnd(L.y0 + r, L.y1 - r), r, life: rnd(30, 60), bub: rnd(1, 4) };
  };
  S.spots = [newSpot(), newSpot()];

  const fresh = () => (S.hang ? baitFresh(S.hang.b, (Date.now() - S.hang.at) / 1000) : 0);
  const msg = (s) => ($('#sg-msg').textContent = s);
  const bugCount = () => BUGS.reduce((a, id) => a + (get().basket?.[id] ?? 0), 0);
  const have = (b) => (POND_BAIT_BY_ID[b]?.own ? bugCount() : (S.info?.bait?.[b] ?? 0));

  function renderBaits() {
    $('#sg-baits').innerHTML = POND_BAITS.map((b) => `<button type="button" class="sg-bait${S.sel === b.id ? ' on' : ''}${have(b.id) ? '' : ' off'}" data-b="${b.id}"><i>${b.icon}</i>${t(b.zh)}<small>×${have(b.id)}</small></button>`).join('');
    $('#sg-hang').textContent = S.hang ? t('🔄 換新的餌') : t('🪝 掛餌下去');
  }
  function renderMatch() {
    const m = S.match;
    const box = $('#sg-match');
    if (!m) {
      box.innerHTML = `<button type="button" class="sg-mbtn" data-m="start">${t('🏁 開一場（5 分鐘）')}</button>`;
      return;
    }
    const left = Math.max(0, Math.ceil((m.until - (Date.now() + S.mskew)) / 1000));
    const me = m.list.find((x) => x.id === net.id);
    // 自己排第一個：手機很窄，不然只看得到第一名（12/30 檢查）
    const rank = m.list.map((x, i) => [`${['🥇', '🥈', '🥉'][i] ?? `#${i + 1}`}${x === me ? t('你') : x.nm} ${x.g}g`, x]);
    const top = [...rank.filter((r) => r[1] === me), ...rank.slice(0, 3).filter((r) => r[1] !== me)].map((r) => r[0]).join('　');
    box.innerHTML = `<span class="sg-mt">🏁 ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</span><span class="sg-ml">${top}</span>${me ? '' : `<button type="button" class="sg-mbtn" data-m="join">${t('加入')}</button>`}`;
  }

  // ---------- 開、關 ----------
  async function openGame() {
    if (S.open || S.sitting) return;
    if (actions.state !== 'free') return;
    // 🪑 10 個固定座位：伺服器找離自己最近的空位（作者 12/12）
    S.sitting = true;
    const sr = await request('shrimpSit');
    S.sitting = false;
    if (!sr?.ok) return hud.toast(sr?.reason === 'full' ? t('🪑 池邊 10 個位子都坐滿了，等一下有人離開再來') : sr?.reason === 'side' ? t('🪑 這一邊坐滿了，池子另一邊還有位子') : t('走近池邊的椅子再按 E'), 3000);
    if (S.open || actions.state !== 'free') return;
    const seat = POND_SEATS[sr.s];
    lake.shrimpSpot = seat;
    S.seat = seat;
    S.lane = seatLane(seat, PW, PD);
    S.bx = (S.lane.x0 + S.lane.x1) / 2; // 上次掛的餌還在：浮標也要在自己這一格（12/30）
    S.by = (S.lane.y0 + S.lane.y1) / 2;
    S.spots = [newSpot(), newSpot()];
    actions.start('shrimp');
    S.open = true;
    el.hidden = false;
    rig.show(true);
    // 鏡頭：在角色背後、稍微往下看池子（棚子不會擋到）
    camSaved = { ...cameraRig.target };
    const cur = cameraRig.target.yaw;
    const yaw = seat.face + Math.PI;
    Object.assign(cameraRig.target, { yaw: cur + Math.atan2(Math.sin(yaw - cur), Math.cos(yaw - cur)), pitch: 0.95, distance: 4.4 });
    // 池子很長：鏡頭看「自己的位子往池心一半」的地方
    focus.set((seat.x + POND.x) / 2 + (seat.x - POND.x) * 0.15, -0.65, (seat.z + POND.z) / 2);
    cameraRig.focusTarget = focus;
    cameraRig.focusMix = 0.9;
    cameraRig.holdIdle = true; // 🎥 12/28 等蝦的時候 1 分鐘沒動，不要切成掛機巡航（鏡頭會跑到棚子外的暗處，畫面全黑）
    // 棚子變淡、也不算擋住鏡頭（不然鏡頭會被拉到角色後腦勺）
    pond.fadeRoof(true);
    camOcc = cameraRig.occluders;
    cameraRig.occluders = camOcc.filter((o) => o !== pond.roof);
    S.phase = S.hang ? 'wait' : 'none';
    msg(t('選一種餌，按「掛餌下去」'));
    const r = await request('shrimpInfo');
    if (r?.ok) {
      S.info = r;
      S.skew = (r.now ?? Date.now()) - Date.now();
      S.match = r.match;
      if (r.match) S.mskew = (r.match.now ?? Date.now()) - Date.now();
      if (r.hang) {
        S.hang = { b: r.hang.b, at: r.hang.at - S.skew };
        S.phase = 'wait';
        msg(t('在池底慢慢拖著餌，找蝦子躲的地方'));
      }
    }
    renderBaits();
    renderMatch();
    S.last = performance.now();
    requestAnimationFrame(loop);
    setTimeout(() => S.open && teach(), 600);
  }
  /** 🔌 12/30 釣到一半斷線重連：伺服器忘了我坐哪 → 坐回同一張椅子、比賽接著比（不然一直說「坐到池邊才能釣」） */
  async function resit() {
    if (!S.open || S.sitting) return;
    S.sitting = true;
    let r = null;
    for (let i = 0; i < 8 && S.open && net.online; i++) {
      await new Promise((ok) => setTimeout(ok, 700)); // 等伺服器收到我現在站在哪
      r = await request('shrimpSit', { s: S.seat.s });
      if (r?.ok || (r && r.reason !== 'far')) break;
    }
    S.sitting = false;
    if (!S.open || !net.online) return;
    if (!r?.ok || r.s !== S.seat.s) return close(), hud.toast(t('剛剛斷線了，再坐一次就能繼續釣'), 4000); // 位子被坐走了
    const q = await request('shrimpInfo');
    if (!S.open || !q?.ok) return;
    S.info = q;
    S.match = q.match;
    if (q.match) S.mskew = (q.match.now ?? Date.now()) - Date.now();
    renderBaits();
    renderMatch();
  }
  net.on('joined', resit);
  function close() {
    if (!S.open) return;
    S.open = false;
    el.hidden = true;
    rig.show(false);
    request('shrimpFloat', { h: 0 });
    request('shrimpStand');
    rig.clearCatch();
    cameraRig.holdIdle = false;
    if (cameraRig.focusTarget === focus) cameraRig.focusTarget = null;
    if (camSaved) Object.assign(cameraRig.target, camSaved, { yaw: cameraRig.target.yaw });
    camSaved = null;
    pond.fadeRoof(false);
    if (camOcc) cameraRig.occluders = camOcc;
    camOcc = null;
    if (actions.state === 'shrimp') actions.stop();
    lake.shrimpSpot = null;
  }

  // ---------- 掛餌、拉 ----------
  async function hangBait() {
    if (S.phase === 'busy' || S.phase === 'show') return;
    const b = S.sel;
    if (!have(b)) return hud.toast(POND_BAIT_BY_ID[b].own ? t('採集籃裡沒有蟲蟲（森林裡揮網抓）') : t('沒有{b}了，到旁邊的餌料攤買', { b: t(POND_BAIT_BY_ID[b].zh) }), 3000);
    S.phase = 'busy';
    const r = await request('shrimpHang', { b });
    if (!r?.ok) {
      S.phase = S.hang ? 'wait' : 'none';
      return hud.toast(r?.reason === 'far' ? t('坐到池邊才能釣') : t('沒有成功，再試一次'));
    }
    S.info = { ...(S.info ?? {}), bait: r.bait };
    if (r.basket) set({ basket: r.basket });
    S.hang = { b, at: r.at - ((r.now ?? Date.now()) - Date.now()) };
    // 從自己坐的那一邊、往池心一點的地方下餌
    // 🦐 12/19 自己那一格釣區的中間下餌
    const L = seatLane(S.seat, PW, PD);
    S.lane = L;
    S.bx = (L.x0 + L.x1) / 2;
    S.by = (L.y0 + L.y1) / 2;
    S.flicks = [];
    S.phase = 'wait';
    rig.ripple(wx(S.bx), wz(S.by), true);
    audio.sfx('splash');
    msg(t('在池底慢慢拖著餌，找蝦子躲的地方'));
    renderBaits();
  }
  /**
   * 〰️ 12/19 抖一下（作者同意）：餌在蝦窩上等的時候輕輕抖竿逗蝦 → 蝦比較快來咬；4 秒內抖超過 2 下會把蝦嚇跑（蝦窩換地方）
   *   試探、在吃的時候抖＝動到餌，蝦跑掉（跟拖餌一樣）
   */
  function flick() {
    if (!S.hang || S.phase === 'busy' || S.phase === 'show' || S.phase === 'none') return msg(t('先掛餌下去'));
    S.dip = Math.max(S.dip, 0.18);
    rig.ripple(wx(S.bx), wz(S.by));
    audio.sfx('tap');
    if (S.phase === 'nibble' || S.phase === 'tug') {
      S.phase = 'wait';
      S.pt = 0;
      return msg(t('蝦子在咬的時候不要抖！被嚇跑了'));
    }
    if (S.phase === 'sink') return;
    const now = performance.now();
    S.flicks = (S.flicks ?? []).filter((x) => now - x < 4000).concat(now);
    if (S.flicks.length > 2) {
      S.flicks = [];
      S.pt = 0;
      const i = S.spots.findIndex((sp) => Math.hypot(sp.x - S.bx, sp.y - S.by) < sp.r);
      if (i >= 0) S.spots[i] = newSpot();
      return msg(t('抖太多下，蝦子都嚇跑了⋯⋯慢慢再找'));
    }
    if (S.pt > 0) {
      S.pt *= 0.55; // 在蝦窩上：等的時間少一半左右
      return msg(t('〰️ 逗一下⋯⋯好像有蝦靠過來了'));
    }
    msg(t('〰️ 抖了一下，這裡好像沒有蝦'));
  }
  async function pull() {
    if (S.phase === 'none') return msg(t('先掛餌下去'));
    if (S.phase === 'busy' || S.phase === 'show') return;
    if (S.phase === 'wait') return msg(t('什麼都沒有⋯⋯餌還在，繼續找'));
    if (S.phase === 'nibble' || S.phase === 'tug') {
      S.phase = 'none';
      S.hang = null;
      request('shrimpMiss', { why: 'early' });
      audio.sfx('escape');
      msg(t('太心急了！蝦子嚇跑了，連餌都帶走了'));
      renderBaits();
      return;
    }
    // sink：拉！
    S.phase = 'busy';
    audio.sfx('hook');
    const r = await request('shrimpHook');
    S.hang = null;
    if (!r?.ok) {
      S.phase = 'none';
      msg(r?.reason === 'stale' ? t('餌不新鮮了，蝦子不吃') : t('空空的⋯⋯跑掉了'));
      renderBaits();
      return;
    }
    set({ basket: r.basket, gdex: r.gdex });
    if (r.gain && r.pc != null) setCoins(r.pc, r.gain);
    S.info = { ...(S.info ?? {}), best: r.best };
    const it = POND_BY_ID[r.id];
    S.result = { it, cm: r.cm, g: r.g, rec: r.rec, first: r.first, t: 0 };
    rig.catchShow(GATHER_ITEMS.find((x) => x.id === r.id) ?? it, r.cm, rodTip);
    rig.ripple(wx(S.bx), wz(S.by), true);
    S.phase = 'show';
    S.pt = 2.2;
    audio.sfx(r.first || r.rec ? 'bell' : 'catch');
    msg(t('🦐 {name} {cm} 公分（{g} 公克）{rec}', { name: t(it.zh), cm: r.cm, g: r.g, rec: r.rec ? t('　🏆 新紀錄！') : '' }));
    if (r.first) setTimeout(() => aquaToast(hud, { ...it, zh: it.zh }, { first: true, gain: r.gain, found }), 900);
    renderBaits();
  }

  // ---------- 畫面 ----------
  let sendAcc = 0;
  let sentOn = false;
  function loop(now) {
    if (!S.open) return;
    if (actions.state !== 'shrimp') return close(); // 被別的事情打斷（換地方、被叫走）
    const dt = Math.min(0.05, (now - S.last) / 1000);
    S.last = now;
    step(dt);
    draw(now / 1000);
    // 🎣 讓旁邊的人看到我的浮標（一秒 5 次；沒掛餌送一次「收起來」）
    sendAcc += dt;
    const on = !!S.hang || S.phase === 'show';
    if ((on && sendAcc > 0.2) || (!on && sentOn)) {
      sendAcc = 0;
      sentOn = on;
      request('shrimpFloat', { h: on ? 1 : 0, x: S.bx, y: S.by, d: S.phase === 'sink' || S.phase === 'show' ? 1 : S.dip });
    }
    if (S.match) renderMatchTick();
    requestAnimationFrame(loop);
  }
  let mtAcc = 0;
  function renderMatchTick() {
    mtAcc += 1;
    if (mtAcc % 30 === 0) renderMatch(); // 大約半秒更新一次倒數
  }

  function step(dt) {
    // 蝦窩慢慢換地方
    for (let i = 0; i < S.spots.length; i++) {
      const s = S.spots[i];
      s.life -= dt;
      s.bub -= dt;
      if (s.bub <= 0) {
        s.bub = rnd(1.8, 3.2);
        rig.bubble(wx(s.x + rnd(-0.03, 0.03)), wz(s.y + rnd(-0.03, 0.03))); // 冒一小串泡泡（提示）
      }
      if (s.life <= 0 && S.phase !== 'nibble' && S.phase !== 'tug' && S.phase !== 'sink') S.spots[i] = newSpot();
    }
    // 移動餌：方向鍵／WASD／手機搖桿（照鏡頭的方向：往上推＝往鏡頭前面）
    const mvIn = input.getMoveVector();
    let mv = 0;
    if (Math.hypot(mvIn.x, mvIn.y) > 0.15 && S.hang && S.phase !== 'busy' && S.phase !== 'show') {
      const c = Math.cos(cameraRig.yaw);
      const s = Math.sin(cameraRig.yaw);
      const dx = c * mvIn.x - s * mvIn.y;
      const dz = -s * mvIn.x - c * mvIn.y;
      const sp = 0.45; // 每秒幾公尺（慢慢拖）
      const ox = S.bx;
      const oy = S.by;
      const L = S.lane ?? (S.seat ? seatLane(S.seat, PW, PD) : { x0: 0.04, x1: 0.96, y0: 0.04, y1: 0.96 }); // 🦐 12/19 只能在自己的釣區裡拖
      S.bx = Math.max(L.x0, Math.min(L.x1, S.bx + (dx * sp * dt) / PW));
      S.by = Math.max(L.y0, Math.min(L.y1, S.by + (dz * sp * dt) / PD));
      mv = Math.hypot(S.bx - ox, S.by - oy);
    }
    const f = fresh();
    $('#sg-fresh').style.width = `${Math.round(f * 100)}%`;
    $('#sg-fresh').style.background = f > 0.5 ? '#7ade7a' : f > 0.2 ? '#ffc24a' : '#e8704a';
    S.dip *= Math.exp(-6 * dt);
    if (S.phase === 'wait') {
      if (!S.hang) return;
      if (f <= 0) return msg(t('餌不新鮮了，蝦子都不理⋯⋯換一個吧'));
      const spot = S.spots.find((s) => Math.hypot(s.x - S.bx, s.y - S.by) < s.r);
      if (!spot || mv > 0) {
        S.pt = 0;
        return;
      }
      // 停在蝦窩上：等一下下就會有蝦來試探（越新鮮越快）
      if (!S.pt) S.pt = rnd(1.5, 4.5) / (0.35 + f);
      S.pt -= dt;
      if (S.pt <= 0) {
        S.phase = 'nibble';
        S.nib = 1 + Math.floor(Math.random() * 3);
        S.pt = rnd(0.6, 1.1);
        msg(t('浮標動了一下⋯⋯不要動！'));
      }
    } else if (S.phase === 'nibble' || S.phase === 'tug') {
      if (mv > 0.002) {
        // 一動就嚇跑
        S.phase = 'wait';
        S.pt = 0;
        msg(t('蝦子被嚇跑了，慢慢再找'));
        return;
      }
      S.pt -= dt;
      if (S.pt <= 0) {
        if (S.phase === 'nibble') {
          S.dip = 0.35;
          rig.ripple(wx(S.bx), wz(S.by));
          audio.sfx('plop');
          S.nib--;
          S.pt = rnd(0.7, 1.3);
          if (S.nib <= 0) {
            S.phase = 'tug';
            S.nib = 3 + Math.floor(Math.random() * 3);
            S.pt = 0.35;
            msg(t('在吃了⋯⋯等它整個沉下去'));
          }
        } else {
          S.dip = 0.6;
          rig.ripple(wx(S.bx), wz(S.by));
          audio.sfx('plop');
          S.nib--;
          S.pt = rnd(0.25, 0.45);
          if (S.nib <= 0) {
            S.phase = 'sink';
            S.pt = 0.55 + f * 0.45; // 沉下去的時間（越新鮮越久，比較好拉）
            rig.ripple(wx(S.bx), wz(S.by), true);
            audio.sfx('splash');
            msg(t('沉下去了！快揚竿！'));
          }
        }
      }
    } else if (S.phase === 'sink') {
      S.dip = 1;
      S.pt -= dt;
      if (S.pt <= 0) {
        S.phase = 'none';
        S.hang = null;
        request('shrimpMiss', { why: 'late' });
        msg(t('太慢了⋯⋯餌被吃光了'));
        renderBaits();
      }
    } else if (S.phase === 'show') {
      S.pt -= dt;
      if (S.result) S.result.t += dt;
      if (S.pt <= 0) {
        S.phase = 'none';
        S.result = null;
        msg(t('再掛一個餌試試看'));
      }
    }
  }

  /** 3D：浮標、釣線（竿子尖端＝角色前面、手的高度） */
  function draw(time) {
    const f = S.seat?.face ?? 0;
    rodTip.set(player.position.x + Math.sin(f) * 0.95, 1.2, player.position.z + Math.cos(f) * 0.95);
    if (!S.hang && S.phase !== 'show') return rig.set(wx(S.bx), wz(S.by), 1, rodTip, time); // 沒掛餌：浮標收起來（線也收到竿子）
    rig.set(wx(S.bx), wz(S.by), S.phase === 'sink' || S.phase === 'show' ? 1 : S.dip, rodTip, time);
  }

  // ---------- 輸入（移動交給 InputController：方向鍵、WASD、手機搖桿；這裡只接「拉」和「離開」） ----------
  window.addEventListener(
    'keydown',
    (e) => {
      if (!S.open || e.target.closest?.('input, textarea')) return;
      if (e.code === 'Space' || e.code === 'KeyE') pull();
      else if (e.code === 'Escape') close();
      else return;
      e.preventDefault();
      e.stopImmediatePropagation();
    },
    true,
  );
  el.addEventListener('pointerdown', (e) => e.stopPropagation());
  $('#sg-x').addEventListener('click', close);
  $('#sg-hang').addEventListener('click', hangBait);
  $('#sg-pull').addEventListener('click', pull);
  $('#sg-flick').addEventListener('click', flick);
  $('#sg-help').addEventListener('click', () => teach(true));
  // 🎣 12/19 手機：在畫面上往上滑＝揚竿（跟按按鈕一樣）
  {
    let sy = null;
    window.addEventListener('pointerdown', (e) => S.open && !e.target.closest?.('.sg, .fish-modal') && (sy = e.clientY), true);
    window.addEventListener('pointerup', (e) => {
      if (S.open && sy != null && sy - e.clientY > 60) pull();
      sy = null;
    }, true);
  }
  /** 📖 第一次坐下來自動教學（新的抖一下、揚竿、自己的釣區）；右上「📖 教學」可以再看 */
  function teach(force = false) {
    try {
      if (!force && localStorage.getItem('cc_sg_tut2')) return;
      localStorage.setItem('cc_sg_tut2', '1');
    } catch {
      /* 記不住就每次教 */
    }
    modal.open(
      t('🎣 釣蝦怎麼玩'),
      `<ol class="sg-tut">
        <li>${t('🪝 選一種餌，按「掛餌下去」')}</li>
        <li>${t('🧭 用搖桿（電腦方向鍵）在自己前面那一格慢慢拖餌，找冒小泡泡的蝦窩')}</li>
        <li>${t('〰️ 停在蝦窩上可以按「抖一下」逗蝦，比較快來咬；抖太多下會嚇跑')}</li>
        <li>${t('👀 浮標輕點＝在試探、連點＝在吃：這時候不要動、不要抖！')}</li>
        <li>${t('🎣 浮標整個沉下去，馬上按「揚竿！」（手機也可以往上滑），太早太晚蝦都會跑')}</li>
      </ol>`,
    );
  }
  $('#sg-baits').addEventListener('click', (e) => {
    const b = e.target.closest('[data-b]');
    if (!b) return;
    S.sel = b.dataset.b;
    renderBaits();
  });
  $('#sg-match').addEventListener('click', async (e) => {
    const b = e.target.closest('[data-m]');
    if (!b) return;
    const r = await request(b.dataset.m === 'start' ? 'shrimpMatchStart' : 'shrimpMatchJoin');
    if (r?.match) (S.match = r.match), (S.mskew = (r.match.now ?? Date.now()) - Date.now());
    if (!r?.ok) hud.toast(r?.reason === 'busy' ? t('已經有一場在比了，按「加入」') : t('沒有成功，再試一次'));
    else hud.toast(b.dataset.m === 'start' ? t('🏁 比賽開始！5 分鐘比誰釣得重') : t('🏁 加入比賽了！'));
    renderMatch();
  });

  // ---------- 別人的浮標（作者 12/12） ----------
  const otherTip = new THREE.Vector3();
  net.on('shrimpFloat', (m) => {
    const st = POND_SEATS[m.s];
    if (!st) return;
    otherTip.set(st.x + Math.sin(st.face) * 0.95, 1.2, st.z + Math.cos(st.face) * 0.95);
    rig.setOther(m.id, !!m.h, wx(m.x), wz(m.y), m.d, otherTip);
  });

  // ---------- 比賽的通知 ----------
  net.on('shrimpMatch', (m) => {
    S.match = m;
    if (m) S.mskew = (m.now ?? Date.now()) - Date.now();
    if (S.open) renderMatch();
  });
  net.on('shrimpMatchCall', ({ nm }) => hud.toast(t('🏁 {nm} 在釣蝦池開了一場比賽！到池邊按 E 坐下來，按「加入」', { nm }), 5000));
  net.on('shrimpMatchEnd', (v) => {
    S.match = null;
    if (S.open) renderMatch();
    const me = v.list.findIndex((x) => x.id === net.id);
    if (me < 0 && !S.open) return;
    const top = v.list
      .slice(0, 3)
      .map((x, i) => `${['🥇', '🥈', '🥉'][i]} ${x.nm} ${x.g}g`)
      .join('　');
    hud.toast(t('🏁 釣蝦比賽結束！{top}', { top: top || t('沒有人釣到') }), 7000);
    if (me === 0 && v.list.length >= 2) audio.sfx('bell');
  });
  // 有人在烤蝦爐烤：冒煙
  net.on('cooked', ({ dish }) => {
    if (DISH_BY_ID[dish]?.pond || DISH_BY_ID[dish]?.pondOk) pond.smoke();
  });

  // ---------- 餌料攤、告示牌、烤蝦爐 ----------
  function stallView() {
    const row = (b) =>
      b.own
        ? `<div class="craft-row"><i class="dex-emoji">${b.icon}</i><div class="craft-info"><b>${t(b.zh)}</b><small>${t(b.desc)}</small><div class="needs">${t('採集籃裡有 {n} 隻', { n: bugCount() })}</div></div></div>`
        : `<div class="craft-row"><i class="dex-emoji">${b.icon}</i><div class="craft-info"><b>${t(b.zh)}</b><small>${t(b.desc)}</small><div class="needs">${t('還有 {n} 次', { n: S.info?.bait?.[b.id] ?? 0 })}</div></div><button type="button" class="mini-btn" data-buy="${b.id}">${t('{p} 🌰 買一包（{n} 次）', { p: BAIT_PRICE, n: BAIT_USES })}</button></div>`;
    modal.open(t('🪱 釣蝦餌料攤'), `<div class="dex-note">${t('每次掛下去用一次（釣到、跑掉、被吃光都算）。剛掛上的餌最新鮮，蝦子來得快、比較容易大隻。')}</div>${POND_BAITS.map(row).join('')}`, (body) =>
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-buy]');
        if (!b) return;
        b.disabled = true;
        const r = await request('shrimpBait', { b: b.dataset.buy });
        if (!r?.ok) return (b.disabled = false), hud.toast(r?.reason === 'poor' ? t('松果不夠，需要 {n} 🌰', { n: BAIT_PRICE }) : t('沒有成功，再試一次'));
        S.info = { ...(S.info ?? {}), bait: r.bait };
        if (r.pc != null) setCoins(r.pc, -BAIT_PRICE);
        audio.sfx('ding');
        stallView();
      }),
    );
  }
  async function signView() {
    const r = await request('shrimpInfo');
    if (r?.ok) S.info = r;
    const best = S.info?.best ?? {};
    const tips = [
      ['🪱', t('旁邊的餌料攤買餌（一包 {p} 🌰 用 {n} 次），也可以用採集籃裡的蟲', { p: BAIT_PRICE, n: BAIT_USES })],
      ['🪑', t('走到池邊按 E 坐下來，選餌、按「掛餌下去」')],
      ['🫧', t('在池底慢慢拖著餌（方向鍵／WASD，手機用搖桿），冒泡泡的地方就是蝦窩')],
      ['🔴', t('浮標輕點一下＝在試探，連點＝在吃，這時候千萬不要動餌')],
      ['❗', t('浮標整個沉下去才拉（空白鍵／E／「揚竿！」）。太早拉蝦跑掉，太慢拉餌被吃光')],
      ['⏳', t('餌放久不新鮮（上面那條變短），蝦子就不理了，換一個新的')],
      ['👥', t('池邊一起釣的人越多，越容易釣到大隻、稀有的蝦')],
      ['🏁', t('池邊按「開一場」：旁邊的人可以加入，5 分鐘比誰釣得重')],
      ['🔥', t('釣到的蝦可以拿去旁邊的烤蝦爐烤，或煮胡椒蝦')],
    ];
    const kinds = POND_SHRIMP.map((x) => {
      const has = found(x.id);
      return `<div class="craft-row">${has && picUrl(x) ? `<img src="${picUrl(x)}" alt="" loading="lazy" width="48" height="48" style="border-radius:10px">` : `<i class="dex-emoji">${has ? x.icon : '❔'}</i>`}<div class="craft-info"><b>${has ? t(x.zh) : t('？？？')}</b><small>${has ? t('{a}～{b} 公分', { a: x.cm[0], b: x.cm[1] }) : t(x.hint)}</small>${best[x.id] ? `<div class="needs">${t('🏆 我的最大：{cm} 公分', { cm: best[x.id] })}</div>` : ''}</div></div>`;
    }).join('');
    const bd = S.info?.board;
    const rank = bd?.list?.length
      ? bd.list.map((x, i) => `<div class="craft-row"><b>${i + 1}.</b><div class="craft-info"><b>${x.nm}</b><small>${POND_BY_ID[x.id]?.icon ?? ''} ${t(POND_BY_ID[x.id]?.zh ?? '')} ${x.cm} ${t('公分')}</small></div></div>`).join('')
      : `<div class="dex-note">${t('這週還沒有人上榜，快來當第一個！')}</div>`;
    const king = bd?.king ? `<div class="dex-note">${t('👑 上週釣蝦王：{nm}（{name} {cm} 公分）', { nm: bd.king.nm, name: t(POND_BY_ID[bd.king.id]?.zh ?? ''), cm: bd.king.cm })}</div>` : '';
    modal.open(
      t('🪧 湖畔釣蝦場'),
      `<div class="dex-note"><b>${t('📖 怎麼釣')}</b></div>${tips.map(([i, s]) => `<div class="craft-row"><i class="dex-emoji">${i}</i><div class="craft-info"><small>${s}</small></div></div>`).join('')}
       <div class="dex-note"><b>${t('🏆 本週最大的一隻（每週五重新算，第一名拿稱號「釣蝦王」）')}</b></div>${king}${rank}
       <div class="dex-note"><b>${t('🦐 池子裡的蝦')}</b></div>${kinds}`,
    );
  }
  function grillView() {
    const dishes = ['grill_tshrimp', 'pepper_shrimp'].map((id) => DISH_BY_ID[id]);
    const row = (d) => {
      const ok = canMake(get().basket ?? {}, d.need);
      const need = d.need.map((n) => (n.type === 'pondshrimp' ? t('釣蝦場的蝦 ×{n}', { n: n.n }) : `${t(GATHER_ITEMS.find((x) => x.id === n.id)?.zh ?? (n.id === 'garlic' ? '大蒜' : n.id))} ×${n.n}`)).join('、');
      return `<div class="craft-row"><i class="dex-emoji">${dishIcon(d)}</i><div class="craft-info"><b>${dishName(d, t)}</b><div class="needs">${need}</div></div><button type="button" class="mini-btn" data-grill="${d.id}" ${ok ? '' : 'disabled'}>${t('烤')}</button></div>`;
    };
    modal.open(t('🔥 烤蝦爐'), `<div class="dex-note">${t('釣到的蝦直接在這裡烤！鹽烤泰國蝦只有這裡烤得出來；胡椒蝦在營火也能煮。')}</div>${dishes.map(row).join('')}`, (body) =>
      body.addEventListener('click', async (e) => {
        const b = e.target.closest('[data-grill]');
        if (!b) return;
        b.disabled = true;
        const r = await request('cook', { id: b.dataset.grill, at: 'pond', n: 1 });
        if (!r?.ok) return (b.disabled = false), hud.toast(r?.reason === 'need' ? t('材料不夠喔') : t('站到烤蝦爐旁邊才能烤'));
        set({ basket: r.basket, dishes: r.dishes, cooked: r.cooked });
        const d = DISH_BY_ID[b.dataset.grill];
        audio.sfx('bell');
        pond.smoke();
        hud.toast(r.first ? t('🔥 第一次烤出「{icon} {name}」！+{n} 🌰', { icon: d.icon, name: dishName(d, t), n: r.gain }) : t('🔥 烤好了：{icon} {name}（在背包的料理裡）', { icon: d.icon, name: dishName(d, t) }), 4000);
        grillView();
      }),
    );
  }

  actions.onShrimp = (k) => {
    if (k === 'stall') {
      if (!S.info) request('shrimpInfo').then((r) => r?.ok && ((S.info = r), stallView()));
      else stallView();
    } else if (k === 'sign') signView();
    else if (k === 'grill') grillView();
    else if (k === 'pond') openGame();
  };
  return { close };
}
