/**
 * 🤝 牽手（作者 12/26：「能有人拉著走」「誰都可」，12/28「人數限制 10 位」；迷宮裡最好用，每張地圖都能牽）
 *   main.js 只呼叫一次 setupHandHold(...)，每幀 update(dt)；誰牽誰由伺服器說（server/handlers/handHold.js）
 *   被牽的人：照前面那個人「走過的路」跟（不會切牆角），自己推搖桿 0.4 秒就放手
 */
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { RemotePlayers } from '../network/RemotePlayers.js';

const GAP = 0.8; // 前後兩個人離多遠
const SEE = 2.6; // 多近才能問
const LOST = 12; // 離太遠就先不拉（各自選了不同的起點）
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function setupHandHold({ net, hud, audio, player, remotes, actions, input, modal, sharePop, tipOnce, maze, roomId, carry, room, busy }) {
  let prev = null; // 我牽著前面的誰（id）
  let trail = []; // 前面那個人走過的路
  let joyT = 0;
  let lostT = 0;
  let stuckT = 0;
  let last = { x: 0, z: 0 };
  let near = true; // 剛牽上、剛換地圖：離太遠直接站到旁邊
  let near2 = 0;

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

  // 🤝 別人牽著誰：畫面上直接畫在那個人旁邊（RemotePlayers #rope）
  const meF = { x: 0, z: 0, speed: 0 };
  RemotePlayers.handFront = (id) => {
    if (id !== net.id) {
      const r = remotes.get(id);
      return r && { x: r.pos.x, z: r.pos.z, speed: r.speed };
    }
    return meF;
  };
  /** 自己走多快（照實際移動算） */
  const meSpeed = (dt) => {
    const p = player.position;
    const v = dt > 0 ? Math.hypot(p.x - meF.x, p.z - meF.z) / dt : 0;
    meF.speed += (Math.min(v, 9) - meF.speed) * (1 - Math.exp(-10 * dt));
    meF.x = p.x;
    meF.z = p.z;
  };

  const real = (r) => !r.npc && !r.mc;
  const followers = () => [...remotes.players.values()].filter((r) => r.hd === net.id);
  const holding = () => !!prev || followers().length > 0;
  const off = () => {
    prev = null;
    player.pull = null;
    net.socket?.emit('handOff', {});
  };
  const around = () =>
    [...remotes.players.values()]
      .filter((r) => real(r) && r.hd !== net.id && r.id !== prev)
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
      full: t('一串最多牽 10 個人'),
    })[k] ?? t('對方走開了，再試一次');

  /** 打開「要牽誰」：旁邊的人，選「我帶他走」或「請他帶我走」 */
  function ask() {
    const list = around();
    if (!list.length) return hud.toast(t('🤝 旁邊沒有人，走到朋友旁邊再牽手'), 3000);
    modal.open(
      t('🤝 牽手'),
      `<div class="dex-note">${t('對方按「好」就會牽起來。最多 10 個人牽成一串')}</div>${list
        .map(
          ({ r }) =>
            `<div class="hh-row"><b>${esc(r.name)}</b><button type="button" class="mini-btn" data-d="lead" data-id="${r.id}">${t('我帶他走')}</button><button type="button" class="mini-btn ghost" data-d="follow" data-id="${r.id}">${t('請他帶我走')}</button></div>`,
        )
        .join('')}`,
      (body) =>
        body.querySelectorAll('[data-d]').forEach((b) =>
          b.addEventListener('click', async () => {
            modal.close();
            const r = await net.request('handAsk', { to: b.dataset.id, dir: b.dataset.d }).catch(() => null);
            hud.toast(r?.ok ? t('🤝 問了，等對方按「好」') : why(r?.reason), 3000);
          }),
        ),
    );
  }

  net.on('handAsk', ({ from, name, dir } = {}) => {
    audio.sfx('ding');
    const text = dir === 'follow' ? t('🤝 <b>{name}</b> 想請你帶他走', { name: esc(name) }) : t('🤝 <b>{name}</b> 想牽著你走', { name: esc(name) });
    sharePop(
      text,
      null,
      async () => {
        const r = await net.request('handAns', { from, ok: true }).catch(() => null);
        if (!r?.ok) hud.toast(why(r?.reason), 3000);
      },
      t('好'),
      20000,
    );
    document.querySelector('.share-pop.happy .sp-x')?.addEventListener('click', () => net.request('handAns', { from, ok: false }).catch(() => null));
  });
  net.on('handNo', ({ name } = {}) => hud.toast(t('{name} 現在想自己走走', { name }), 3000));
  net.on('hand', ({ id, to } = {}) => {
    if (id !== net.id) {
      const r = remotes.get(id);
      if (r) r.hd = to ?? null;
      return;
    }
    if (to === prev) return;
    prev = to ?? null;
    trail = [];
    lostT = joyT = stuckT = 0;
    near = true;
    if (!prev) player.pull = null;
  });
  net.on('handOn', ({ name, lead } = {}) => {
    audio.sfx('bell');
    hud.toast(lead ? t('🤝 牽著 {name} 了，走走看，他會跟著你', { name }) : t('🤝 {name} 牽著你走，自己動一下就會放手', { name }), 4500);
    if (roomId() === 'maze') for (const k of maze.litStars()) net.socket?.emit('handStar', { k });
  });
  net.on('handOff', ({ name, why: w, self } = {}) => {
    if (self) (prev = null), (player.pull = null);
    hud.toast(self || !name ? t('👋 放開手了') : w === 'away' ? t('👋 {name} 沒有跟上，手放開了', { name }) : t('👋 {name} 放開手了', { name }), 2500);
  });
  net.on('handStar', ({ k } = {}) => roomId() === 'maze' && maze.lightStar(k, true));
  // 帶路的人換地圖：跟著過去（正在換地圖就等一下再試）
  net.on('handCarry', (d = {}) => {
    const go = (n) => {
      if (!prev || n > 20) return;
      if (busy()) return void setTimeout(() => go(n + 1), 300);
      near = true;
      trail = [];
      carry(d);
    };
    go(0);
  });

  /** 被牽著走：這一幀要往哪裡、多快 */
  function follow(dt) {
    const r = prev ? remotes.get(prev) : null;
    if (!prev) return (player.pull = null);
    player.pull = { x: 0, z: 0, speed: 0 };
    if (actions.state === 'free') input.markActive(); // 被牽著的人不用按：不算發呆（不會自動坐下打瞌睡）
    joyT = input.userMoving ? joyT + dt : 0;
    if (joyT > 0.4) return off();
    const p = player.position;
    const d = r ? Math.hypot(r.pos.x - p.x, r.pos.z - p.z) : 99;
    if (d > LOST || busy()) {
      if ((lostT += dt) > 18) off(); // 走散了
      return;
    }
    lostT = 0;
    if (near) {
      near = false;
      if (d > 3) p.set(r.pos.x, p.y, r.pos.z), room().resolveCollision?.(p, player.radius); // 剛換地圖：直接站到他旁邊
    }
    if (actions.state !== 'free') {
      if (d > 3.5) off(); // 自己在忙（釣魚、坐著）、他走掉了
      return;
    }
    const end = trail.at(-1);
    if (!end || Math.hypot(end.x - r.pos.x, end.z - r.pos.z) > 0.2) trail.push({ x: r.pos.x, z: r.pos.z });
    if (trail.length > 200) trail.splice(0, trail.length - 200);
    // 走到了的點、後面更近的點都跳過
    for (let i = trail.length - 1; i >= 0; i--)
      if (Math.hypot(trail[i].x - p.x, trail[i].z - p.z) < 0.35) {
        trail.splice(0, i + 1);
        break;
      }
    // 停下來後靠太近（快疊在一起）：自己輕輕退開一點
    if (r.speed < 0.3 && d < 0.66 && d > 0.05) return void (player.pull = { x: (p.x - r.pos.x) / d, z: (p.z - r.pos.z) / d, speed: 0.7 });
    let left = 0;
    let at = p;
    for (const q of [...trail, r.pos]) (left += Math.hypot(q.x - at.x, q.z - at.z)), (at = q);
    if (left < GAP + (r.speed > 0.4 ? 0 : 0.06) || d < GAP * 0.75) return void (stuckT = 0);
    const to = trail[0] ?? r.pos;
    const dx = to.x - p.x;
    const dz = to.z - p.z;
    const L = Math.hypot(dx, dz) || 1;
    player.pull = { x: dx / L, z: dz / L, speed: Math.min(9, Math.max(0, r.speed + (left - GAP) * 6)) }; // 12/27 跟前面的人一樣快＋補上落後的（原本只看落後多少，跑起來永遠差一截）
    // 卡住了（樹、石頭、門）：1.2 秒沒前進就直接站到他後面
    stuckT = Math.hypot(p.x - last.x, p.z - last.z) < 0.01 ? stuckT + dt : 0;
    last = { x: p.x, z: p.z };
    if (stuckT > 1.2) {
      stuckT = 0;
      trail = [];
      p.set(r.pos.x, p.y, r.pos.z);
      room().resolveCollision?.(p, player.radius);
    }
  }

  // ---------- 畫面：兩隻手握在一起 ----------
  const mids = new Map();
  const ME = {};
  const used = new Set();
  function hands() {
    const all = new Map([...remotes.players].map(([id, r]) => [id, { ch: r.character, pos: r.group.position, hd: r.hd }]));
    all.set(net.id, Object.assign(ME, { ch: player.character, pos: player.position, hd: prev }));
    const now = new Set();
    for (const [id, b] of all) {
      const a = b.hd && all.get(b.hd);
      if (!a || Math.hypot(a.pos.x - b.pos.x, a.pos.z - b.pos.z) > 1.7) continue;
      const m = mids.get(id) ?? mids.set(id, new THREE.Vector3()).get(id);
      m.copy(a.pos).add(b.pos).multiplyScalar(0.5);
      m.y += 0.45;
      a.ch.holdHand?.(0, m); // 前面的人：左手往後牽
      b.ch.holdHand?.(1, m); // 後面的人：右手往前牽
      now.add(a.ch).add(b.ch);
      a.ch._hhA = b.ch._hhB = m;
    }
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
      follow(dt);
      if (used.size || prev || [...remotes.players.values()].some((r) => r.hd)) hands();
      if ((near2 += dt) < 0.3) return;
      near2 = 0;
      const mates = holding();
      const tail = new Set();
      // 同一串的人不互推
      let id = prev;
      while (id && !tail.has(id)) tail.add(id), (id = remotes.get(id)?.hd);
      for (let n = -1; mates && n !== tail.size; ) {
        n = tail.size; // 找到沒有新的人為止（10 個人的順序不一定）
        for (const r of remotes.players.values()) if (r.hd && (r.hd === net.id || tail.has(r.hd))) tail.add(r.id);
      }
      for (const r of remotes.players.values()) r.noPush = tail.has(r.id);
      const inMaze = roomId() === 'maze';
      const can = inMaze && !mates && actions.state === 'free' && around().length > 0;
      btn.hidden = !(mates || can);
      const label = `🤝<small>${mates ? t('放開') : t('牽手')}</small>`;
      if (btn._l !== label) btn.innerHTML = btn._l = label;
      if (can) tipOnce('handHold', t('🤝 走在朋友旁邊可以牽手，讓一個人帶路，就不會走散了'));
    },
  };
}
