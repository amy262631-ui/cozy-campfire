/**
 * 🤝 牽手（作者 12/26：「能有人拉著走」「誰都可」；迷宮裡最好用，每張地圖都能牽）
 *   main.js 只呼叫一次 setupHandHold(...)，每幀 update(dt)；誰牽誰由伺服器說（server/handlers/handHold.js）
 *   12/31（作者「6、7 個就容易跟不上」「20 人」「接很緊」）：大家都照「帶路的人走過的路」走，排第 k 個就往回 k×HAND_GAP 公尺，
 *     中間有人卡住也不會拖到後面；每支手機只記一條路。別人也畫在這條路上（RemotePlayers #rope）
 *   隊伍 2 個人以上：帶路的人頭上有「🤝 加入 3/20」，按了接到最後面。自己推搖桿 0.4 秒就放手
 */
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { RemotePlayers } from '../network/RemotePlayers.js';
import { HAND_MAX, HAND_GAP } from '../game/handTeam.js';

const SEE = 2.6; // 多近才能問
const LOST = 12; // 離太遠就先不拉（各自選了不同的起點）
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function setupHandHold({ camera, lowFx, bubbles, net, hud, audio, player, remotes, actions, input, modal, sharePop, tipOnce, maze, roomId, carry, room, busy }) {
  let prev = null; // 我牽著前面的誰（id）
  let lead = null; // 帶路的人（id；自己帶路＝net.id）
  let my = 0; // 我排第幾（0＝帶路）
  let team = null; // 我這一隊 { n, open }
  const paths = new Map(); // 帶路的人 → 走過的路 { P: [{x,z}…], x, z, speed, on }
  let joyT = 0;
  let lostT = 0;
  let stuckT = 0;
  let last = { x: 0, z: 0 };
  let near = true; // 剛牽上、剛換地圖：離太遠直接站到旁邊
  let near2 = 0;
  let carryN = 0;

  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'bait-btn hand-btn';
  btn.hidden = true;
  btn.addEventListener('pointerdown', (e) => e.stopPropagation());
  btn.addEventListener('click', (e) => {
    e.stopPropagation();
    holding() ? off() : ask();
  });
  document.getElementById('ui').appendChild(btn);

  // ---------- 帶路的人走過的路 ----------
  const STEP = 0.12;
  const KEEP = Math.ceil(((HAND_MAX + 2) * HAND_GAP) / STEP);
  const WALKS = new Set(['idle', 'walk', 'run', 'free']);
  const meF = { x: 0, z: 0, speed: 0 };
  /** 自己走多快（照實際移動算） */
  const meSpeed = (dt) => {
    const p = player.position;
    const v = dt > 0 ? Math.hypot(p.x - meF.x, p.z - meF.z) / dt : 0;
    meF.speed += (Math.min(v, 9) - meF.speed) * (1 - Math.exp(-10 * dt));
    meF.x = p.x;
    meF.z = p.z;
  };
  /** 每幀記一次；路突然跳很遠（傳送、換地圖）＝重新開始 */
  function track(id, x, z, speed, on) {
    let q = paths.get(id);
    if (!q) paths.set(id, (q = { P: [], x, z, speed: 0, on: true }));
    q.used = true;
    q.on = on;
    if (!on) return; // 坐船、騎車、坐下：先不算路，大家原地等
    const e = q.P.at(-1);
    if (Math.hypot(q.x - x, q.z - z) > 3) q.P.length = 0;
    if (!e || !q.P.length || Math.hypot(e.x - x, e.z - z) > STEP) q.P.push({ x, z });
    if (q.P.length > KEEP) q.P.splice(0, q.P.length - KEEP);
    q.x = x;
    q.z = z;
    q.speed = speed;
  }
  function tracks() {
    for (const q of paths.values()) q.used = false;
    if (team && lead === net.id) track(net.id, player.position.x, player.position.z, meF.speed, actions.state === 'free');
    for (const r of remotes.players.values()) if (r.ht) track(r.id, r.pos.x, r.pos.z, r.speed, WALKS.has(r.target.a));
    for (const [id, q] of paths) if (!q.used) paths.delete(id);
  }
  /** 排第 k 個要站哪裡；路還不夠長 → null */
  function slot(id, k, out) {
    const q = paths.get(id);
    if (!q?.on) return null;
    let left = k * HAND_GAP;
    let { x, z } = q;
    for (let i = q.P.length - 1; i >= 0; i--) {
      const c = q.P[i];
      const L = Math.hypot(c.x - x, c.z - z);
      if (L >= left && L > 0) {
        out.x = x + ((c.x - x) * left) / L;
        out.z = z + ((c.z - z) * left) / L;
        return out;
      }
      left -= L;
      x = c.x;
      z = c.z;
    }
    return null;
  }
  const S1 = { x: 0, z: 0 };
  const S2 = { x: 0, z: 0 };
  RemotePlayers.handSlot = (r) => slot(r.hk[0], r.hk[1], S1);
  /** 剛牽上、多一個人：路不夠長的話，把後面的人現在站的地方接在路的尾巴（才不會散開） */
  function seed(ids) {
    const q = paths.get(ids[0]);
    if (!q) return;
    let e = q.P[0] ?? q;
    let len = 0;
    for (let i = q.P.length - 1, a = q; i >= 0; a = q.P[i--]) len += Math.hypot(q.P[i].x - a.x, q.P[i].z - a.z);
    for (let i = 1; i < ids.length; i++) {
      if (len >= i * HAND_GAP) continue;
      const p = ids[i] === net.id ? player.position : remotes.get(ids[i])?.pos;
      if (!p) return;
      const d = Math.hypot(p.x - e.x, p.z - e.z);
      if (d > 4) return;
      if (d < 0.05) continue;
      e = { x: p.x, z: p.z };
      q.P.unshift(e);
      len += d;
    }
  }

  const real = (r) => !r.npc && !r.mc;
  const holding = () => !!prev || !!team;
  const alone = () => {
    prev = lead = team = null;
    my = 0;
    player.pull = null;
  };
  const off = () => {
    alone();
    net.socket?.emit('handOff', {});
  };
  const around = () =>
    [...remotes.players.values()]
      .filter((r) => real(r) && !(lead && (r.id === lead || r.hk?.[0] === lead)))
      .map((r) => ({ r, d: Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z) }))
      .filter((q) => q.d < SEE)
      .sort((a, b) => a.d - b.d)
      .slice(0, 5);
  const why = (k) =>
    ({
      tooFast: t('慢慢來，等一下再問'),
      no: t('對方剛剛說先不要，等一下再問'),
      far: t('走近一點再牽手'),
      busy: t('他已經牽著別人的手了'),
      mine: t('你已經牽著別人的手了，先放開再牽'),
      full: t('隊伍滿了，最多 {n} 個人', { n: HAND_MAX }),
    })[k] ?? t('對方走開了，再試一次');

  /** 接到那一隊的最後面（to＝隊伍裡任何一個人） */
  async function join(to) {
    const r = await net.request('handJoin', { to }).catch(() => null);
    if (!r?.ok) hud.toast(why(r?.reason), 3000);
    else if (!r.on) hud.toast(t('🤝 問了，等帶路的人按「好」'), 3000);
  }
  const teamOf = (r) => (r.ht ? r : r.hk ? remotes.get(r.hk[0]) : null);

  /** 打開「要牽誰」：旁邊的人，選「我帶他走」或「請他帶我走」；他已經有隊伍 → 接到最後面；自己帶路 → 開放加入的開關 */
  function ask() {
    const list = around();
    const boss = team && lead === net.id;
    if (!list.length && !boss) return hud.toast(t('🤝 旁邊沒有人，走到朋友旁邊再牽手'), 3000);
    const row = ({ r }) => {
      const b = teamOf(r);
      const inTeam = !!(r.ht || r.hk);
      const n = b?.ht?.[0];
      const acts = !inTeam
        ? `<button type="button" class="mini-btn" data-d="lead" data-id="${r.id}">${t('我帶他走')}</button>${team ? '' : `<button type="button" class="mini-btn ghost" data-d="follow" data-id="${r.id}">${t('請他帶我走')}</button>`}`
        : team
          ? `<small>${t('他已經牽著別人的手了')}</small>`
          : `<button type="button" class="mini-btn" data-j="${r.id}"${n >= HAND_MAX ? ' disabled' : ''}>${n >= HAND_MAX ? t('滿了') : n ? t('接到隊伍最後面（{n} 人）', { n }) : t('接到隊伍最後面')}</button>`;
      return `<div class="hh-row"><b>${esc(r.name)}</b>${acts}</div>`;
    };
    modal.open(
      t('🤝 牽手'),
      `${boss ? `<div class="hh-row hh-open"><b>${t('🔓 大家都能直接加入')}</b><button type="button" class="mini-btn${team.open ? '' : ' ghost'}" data-open>${team.open ? t('開') : t('關')}</button></div><div class="dex-note">${t('打開後，別人按你頭上的「加入」就直接牽上，不用你按「好」')}</div>` : ''}<div class="dex-note">${t('對方按「好」就會牽起來。最多 {n} 個人牽成一串', { n: HAND_MAX })}</div>${list.map(row).join('')}`,
      (body) => {
        body.querySelectorAll('[data-d]').forEach((b) =>
          b.addEventListener('click', async () => {
            modal.close();
            const r = await net.request('handAsk', { to: b.dataset.id, dir: b.dataset.d }).catch(() => null);
            hud.toast(r?.ok ? t('🤝 問了，等對方按「好」') : why(r?.reason), 3000);
          }),
        );
        body.querySelectorAll('[data-j]').forEach((b) => b.addEventListener('click', () => (modal.close(), join(b.dataset.j))));
        body.querySelector('[data-open]')?.addEventListener('click', async (e) => {
          const b = e.currentTarget;
          const r = await net.request('handOpen', { on: !team?.open }).catch(() => null);
          if (!r?.ok) return;
          b.textContent = r.open ? t('開') : t('關');
          b.classList.toggle('ghost', !r.open);
        });
      },
    );
  }

  // 好幾個人一起問：一個一個跳，不會蓋掉前一個
  const asks = [];
  let asking = null;
  net.on('handAsk', (q = {}) => {
    if (asking?.from === q.from) return;
    asks.push({ ...q, until: performance.now() + 24000 });
    if (!asking) nextAsk();
  });
  function nextAsk() {
    do asking = asks.shift() ?? null;
    while (asking && asking.until < performance.now() + 1500);
    if (!asking) return;
    const { from, name, dir, team: tm, until } = asking;
    const me = asking;
    const done = () => {
      if (asking !== me) return;
      asking = null;
      setTimeout(() => !asking && nextAsk(), 250);
    };
    const ms = Math.min(asks.length ? 12000 : 20000, until - performance.now());
    audio.sfx('ding');
    const text = tm ? t('🤝 <b>{name}</b> 想加入隊伍', { name: esc(name) }) : dir === 'follow' ? t('🤝 <b>{name}</b> 想請你帶他走', { name: esc(name) }) : t('🤝 <b>{name}</b> 想牽著你走', { name: esc(name) });
    sharePop(
      text,
      null,
      async () => {
        done();
        const r = await net.request('handAns', { from, ok: true }).catch(() => null);
        if (!r?.ok) hud.toast(why(r?.reason), 3000);
      },
      t('好'),
      ms,
    );
    document.querySelector('.share-pop.happy .sp-x')?.addEventListener('click', () => (done(), net.request('handAns', { from, ok: false }).catch(() => null)));
    setTimeout(done, ms + 50);
  }
  net.on('handNo', ({ name } = {}) => hud.toast(t('{name} 現在想自己走走', { name }), 3000));
  // 誰放開了（to＝null）；整串的順序看 handTeam
  net.on('hand', ({ id, to } = {}) => {
    if (id === net.id) return void (to || alone());
    const r = remotes.get(id);
    if (!r) return;
    r.hd = to ?? null;
    if (!to) r.hk = r.ht = null;
  });
  net.on('handTeam', ({ m = [], open } = {}) => {
    m.forEach((id, i) => {
      const r = id === net.id ? null : remotes.get(id);
      if (r) {
        r.hd = m[i - 1] ?? null;
        r.hk = i ? [m[0], i] : null;
        r.ht = i ? null : [m.length, open];
      }
      if (id !== net.id) return;
      if (lead !== m[0] || !team) (near = true), (lostT = joyT = stuckT = 0);
      prev = m[i - 1] ?? null;
      lead = m[0];
      my = i;
      team = { n: m.length, open: !!open };
      if (!prev) player.pull = null;
    });
    tracks();
    seed(m);
  });
  net.on('handOn', ({ name, lead: boss, n = 2 } = {}) => {
    audio.sfx('bell');
    hud.toast(boss ? (n > 2 ? t('🤝 {name} 加入隊伍了，現在 {n} 個人', { name, n }) : t('🤝 牽著 {name} 了，走走看，他會跟著你', { name })) : t('🤝 {name} 牽著你走，自己動一下就會放手', { name }), 4500);
    if (boss && lead === net.id) tipOnce('handOpen', t('🤝 想讓大家直接加入？😊 表情 → 牽手，打開「大家都能直接加入」'));
    if (roomId() === 'maze') for (const k of maze.litStars()) net.socket?.emit('handStar', { k });
  });
  net.on('handOff', ({ name, why: w, self } = {}) => {
    if (self) alone();
    hud.toast(self || !name ? t('👋 放開手了') : w === 'away' ? t('👋 {name} 沒有跟上，手放開了', { name }) : t('👋 {name} 放開手了', { name }), 2500);
  });
  net.on('handStar', ({ k } = {}) => roomId() === 'maze' && maze.lightStar(k, true));
  // 帶路的人換地圖：跟著過去（正在換地圖就等一下再試）
  net.on('handCarry', (d = {}) => {
    const mine = ++carryN; // 又換地方了：只去最新的那個
    const go = (n) => {
      if (!prev || n > 60 || mine !== carryN) return;
      if (busy()) return void setTimeout(() => go(n + 1), 300);
      near = true;
      carry(d);
    };
    go(0);
  });

  /** 被牽著走：這一幀要往哪裡、多快 */
  function follow(dt) {
    if (!prev) return (player.pull = null);
    const L = remotes.get(lead);
    player.pull = { x: 0, z: 0, speed: 0 };
    if (actions.state === 'free') input.markActive(); // 被牽著的人不用按：不算發呆（不會自動坐下打瞌睡）
    joyT = input.userMoving ? joyT + dt : 0;
    if (joyT > 0.4) return off();
    const p = player.position;
    const q = paths.get(lead);
    const far = L ? Math.hypot(L.pos.x - p.x, L.pos.z - p.z) : 99;
    const on = !!q?.on;
    const goal = L ? slot(lead, my, S2) : null;
    const d = goal ? Math.hypot(goal.x - p.x, goal.z - p.z) : 0;
    if (!L || busy() || (!on && far > LOST + my * HAND_GAP)) {
      if ((lostT += dt) > 18) off(); // 走散了
      return;
    }
    lostT = 0;
    const land = (x, z) => {
      p.set(x, p.y, z);
      room().resolveCollision?.(p, player.radius);
      stuckT = 0;
    };
    if (near) {
      near = false;
      // 剛換地圖、離很遠：站到帶路的人旁邊（一人一個位子，不會全部疊在一起）
      if (far > 3 + my * HAND_GAP) return land(L.pos.x + Math.sin(my * 2.4) * 0.6 * Math.sqrt(my), L.pos.z + Math.cos(my * 2.4) * 0.6 * Math.sqrt(my));
    }
    if (actions.state !== 'free') {
      if (d > 3.5) off(); // 自己在忙（釣魚、坐著）、他走掉了
      return;
    }
    if (!goal) {
      // 路還不夠長：先站著等；離太遠就走近，跟前面的人疊在一起就退開一點
      const f = remotes.get(prev);
      const fd = f ? Math.hypot(f.pos.x - p.x, f.pos.z - p.z) : 9;
      if (fd <= 0.05) player.pull = { x: Math.sin(my * 2.4), z: Math.cos(my * 2.4), speed: 0.7 }; // 完全疊在一起
      else if (fd < HAND_GAP - 0.1) player.pull = { x: (p.x - f.pos.x) / fd, z: (p.z - f.pos.z) / fd, speed: 0.7 };
      else if (on && far > my * HAND_GAP + 1) player.pull = { x: (L.pos.x - p.x) / far, z: (L.pos.z - p.z) / far, speed: Math.min(6, far) };
      return;
    }
    if (d > 3) return land(goal.x, goal.z); // 落後太多（手機頓住、被擋住）：直接回到自己的位子
    if (d < 0.05) return void (stuckT = 0);
    player.pull = { x: (goal.x - p.x) / d, z: (goal.z - p.z) / d, speed: Math.min(9, q.speed * 0.6 + d * 7) };
    // 卡住了（樹、石頭、門）
    stuckT = d > 0.5 && Math.hypot(p.x - last.x, p.z - last.z) < 0.01 ? stuckT + dt : 0;
    last = { x: p.x, z: p.z };
    if (stuckT > 0.8) land(goal.x, goal.z);
  }

  // ---------- 帶路的人頭上「🤝 加入 3/20」（最近的 2 隊；自己有隊伍就不顯示） ----------
  const V = new THREE.Vector3();
  const pills = [0, 1].map(() => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'hand-join';
    b.hidden = true;
    b.addEventListener('pointerdown', (e) => e.stopPropagation());
    b.addEventListener('click', (e) => (e.stopPropagation(), b._id && join(b._id)));
    document.getElementById('ui').appendChild(b);
    return b;
  });
  let bosses = [];
  const pickBosses = () => {
    bosses = team || actions.state !== 'free' ? [] : [...remotes.players.values()].filter((r) => r.ht?.[0] >= 2 && Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z) < 5.5).slice(0, 2);
  };
  function placePills() {
    pills.forEach((b, i) => {
      const r = bosses[i];
      const ok = !!(r?.ht && r.group.parent) && !team; // 🐛 1/2 一定要是 true／false：附近沒有隊伍時是 undefined，下面比對不到，按鈕就卡在畫面上
      if (ok) {
        // 放在名字、稱號上面；他在說話就再放到泡泡上面，不重疊（作者 12/31 09:35）
        V.copy(r.group.position);
        V.y += (r.tag.position.y + r.tag.scale.y / 2) * r.group.scale.y + 0.07;
        const say = bubbles?.items.get(r.id);
        if (say) V.y = Math.max(V.y, say.sprite.position.y + say.sprite.scale.y / 2 + 0.05);
        V.project(camera);
        if (((1 - V.y) / 2) * innerHeight < 175) V.copy(r.group.position).setY(r.group.position.y - 0.35).project(camera); // 太靠近上面的選單：改放腳邊
      }
      const show = ok && V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.95;
      if (b.hidden === show) b.hidden = !show;
      if (!show) return;
      const full = r.ht[0] >= HAND_MAX;
      const label = full ? t('滿了 {n}/{m}', { n: r.ht[0], m: HAND_MAX }) : t('🤝 加入 {n}/{m}', { n: r.ht[0], m: HAND_MAX });
      if (b._l !== label) b.textContent = b._l = label;
      if (b.disabled !== full) b.disabled = full;
      b._id = r.id;
      b.style.transform = `translate(${((V.x + 1) / 2) * innerWidth}px, ${((1 - V.y) / 2) * innerHeight}px) translate(-50%, -100%)`;
    });
  }

  // ---------- 畫面：兩隻手握在一起 ----------
  const mids = new Map();
  const ME = {};
  const used = new Set();
  function hands() {
    const now = new Set();
    Object.assign(ME, { ch: player.character, pos: player.position });
    const at = (id) => {
      if (id === net.id) return ME;
      const r = remotes.get(id);
      return r ? { ch: r.character, pos: r.group.position } : null;
    };
    const link = (id, hd) => {
      const a = at(hd);
      const b = at(id);
      if (!a || !b || Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) > 1.7) return;
      const m = mids.get(id) ?? mids.set(id, new THREE.Vector3()).get(id);
      m.copy(a.pos).add(b.pos).multiplyScalar(0.5);
      m.y += 0.45;
      a.ch.holdHand?.(0, m); // 前面的人：左手往後牽
      b.ch.holdHand?.(1, m); // 後面的人：右手往前牽
      now.add(a.ch).add(b.ch);
      a.ch._hhA = b.ch._hhB = m;
    };
    if (prev) link(net.id, prev);
    for (const r of remotes.players.values()) if (r.hd) link(r.id, r.hd);
    for (const c of new Set([...used, ...now])) {
      if (!c._hhA) c.holdHand?.(0, null);
      if (!c._hhB) c.holdHand?.(1, null);
      c._hhA = c._hhB = null;
    }
    used.clear();
    for (const c of now) used.add(c);
  }

  return {
    ask,
    holding,
    following: () => !!prev,
    update(dt) {
      meSpeed(dt);
      tracks();
      follow(dt);
      if (used.size || prev || [...remotes.players.values()].some((r) => r.hd)) hands();
      placePills();
      if ((near2 += dt) < 0.3) return;
      near2 = 0;
      const mates = holding();
      pickBosses();
      // 同一隊的人不互推；人多時離鏡頭遠一點的隊員動作更新少一點（不卡）
      const calm = lowFx ? 5 : 8;
      for (const r of remotes.players.values()) {
        r.noPush = !!lead && (r.id === lead || r.hk?.[0] === lead);
        r.calm = !!r.hk && r.hk[1] > 3 && Math.hypot(r.pos.x - camera.position.x, r.pos.z - camera.position.z) > calm;
        if (mids.size > 40 && !r.hd) mids.delete(r.id);
      }
      const inMaze = roomId() === 'maze';
      const can = inMaze && !mates && actions.state === 'free' && around().length > 0;
      btn.hidden = !(mates || can);
      const label = `🤝<small>${mates ? t('放開') : t('牽手')}</small>`;
      if (btn._l !== label) btn.innerHTML = btn._l = label;
      if (can) tipOnce('handHold', t('🤝 走在朋友旁邊可以牽手，讓一個人帶路，就不會走散了'));
    },
  };
}
