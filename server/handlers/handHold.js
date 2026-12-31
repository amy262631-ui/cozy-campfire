/**
 * 🤝 牽手（作者 12/26：「牽手功能 能有人拉著走」「誰都可」，12/28「人數限制 10 位」）；index.js 只接線
 *   一串最多 20 個人（作者 12/31）：m[0] 帶路，大家都照帶路的人走過的路走；要對方同意才牽
 *   handJoin＝按帶路的人頭上的「🤝 加入」→ 問帶路的人，按「好」就接到最後面；m.open＝大家都能直接加入（換人帶路、解散就關回去）
 *   只記在記憶體（斷線、伺服器重開就放手）；走路是每個人自己的畫面算（src/ui/HandHold.js），伺服器只管誰牽誰
 */
import { HAND_MAX } from '../../src/game/handTeam.js'; // 含帶路的人

const NEAR = 6; // 問的時候最多離多遠
const ASK_MS = 25000;
const AGAIN_MS = 30000; // 被拒絕後多久才能再問同一個人
const CARRY_MS = 20000; // 帶路的人換地圖，後面的人多久沒跟上就放手

export function createHandHold({ io, bump }) {
  const of = new Map(); // socket.id → 那一串 [id, id…]
  const asks = new Map(); // 「誰|問誰」→ { dir, at }
  const noes = new Map(); // 「誰|問誰」→ 什麼時候被拒絕
  const sock = (id) => io.sockets.sockets.get(id);
  const ctx = (id) => sock(id)?.data.handCtx?.() ?? null; // { player, rkey, roomId, zone, owner }
  const nameOf = (id) => ctx(id)?.player?.name ?? '';

  /** 告訴同一個地方的人：誰牽著誰 */
  function tell(id, prev) {
    const c = ctx(id);
    if (!c?.player) return;
    if (!prev) c.player.hk = c.player.ht = undefined;
    if (prev && c.player.hd === prev) return;
    c.player.hd = prev || undefined;
    if (c.rkey) io.to(c.rkey).emit('hand', { id, to: prev });
  }
  /** 整串的順序（一次送完）：hk＝[帶路的人, 排第幾]，帶路的人 ht＝[幾個人, 開放加入] */
  function tellAll(m) {
    const to = new Set();
    m.forEach((id, i) => {
      tell(id, m[i - 1] ?? null);
      const c = ctx(id);
      if (!c?.player) return;
      c.player.hk = i ? [m[0], i] : undefined;
      c.player.ht = i ? undefined : [m.length, m.open ? 1 : 0];
      if (c.rkey) to.add(c.rkey);
    });
    for (const k of to) io.to(k).emit('handTeam', { m, open: m.open ? 1 : 0 });
  }

  function drop(id, why = 'off', nm) {
    const m = of.get(id);
    if (!m) return;
    const name = nm || nameOf(id);
    if (m[0] === id) m.open = false;
    m.splice(m.indexOf(id), 1);
    of.delete(id);
    tell(id, null);
    sock(id)?.emit('handOff', { why, self: true });
    if (m.length < 2) for (const x of m.splice(0)) of.delete(x), tell(x, null), sock(x)?.emit('handOff', { name, why, end: true });
    else {
      tellAll(m);
      for (const x of m) sock(x)?.emit('handOff', { name, why });
    }
  }

  /** a 問 b；dir：lead＝我帶他走、follow＝請他帶我走 → 牽不牽得起來 */
  function check(a, b, dir, team) {
    const A = ctx(a);
    const B = ctx(b);
    if (!A?.player || !B?.player || a === b) return 'gone';
    if (A.rkey !== B.rkey || Math.hypot(A.player.x - B.player.x, A.player.z - B.player.z) > (team ? NEAR + HAND_MAX : NEAR)) return 'far'; // 隊伍很長：在尾巴按加入，離帶路的人比較遠
    const mover = dir === 'lead' ? b : a; // 被拉著走的那一個
    if (of.has(mover)) return mover === a ? 'mine' : 'busy';
    if ((of.get(dir === 'lead' ? a : b)?.length ?? 1) >= HAND_MAX) return 'full';
    return null;
  }

  /** mover 接到 front 那一串的最後面 */
  function link(front, mover) {
    const m = of.get(front) ?? [front];
    m.push(mover);
    for (const x of m) of.set(x, m);
    tellAll(m);
    sock(front)?.emit('handOn', { name: nameOf(mover), lead: true, n: m.length });
    sock(mover)?.emit('handOn', { name: nameOf(m.length > 2 ? m[0] : front), lead: false, n: m.length });
    bump?.('handHold');
  }

  function wire(socket, getCtx) {
    socket.data.handCtx = getCtx;
    let last = 0;
    socket.on('handAsk', (d = {}, ack) => {
      const to = String(d.to ?? '').slice(0, 40);
      const dir = d.dir === 'follow' ? 'follow' : 'lead';
      const now = Date.now();
      if (now - last < 1200) return ack?.({ ok: false, reason: 'tooFast' });
      last = now;
      const k = `${socket.id}|${to}`;
      if (now - (noes.get(k) ?? 0) < AGAIN_MS) return ack?.({ ok: false, reason: 'no' });
      const err = check(socket.id, to, dir);
      if (err) return ack?.({ ok: false, reason: err });
      asks.set(k, { dir, at: now });
      sock(to).emit('handAsk', { from: socket.id, name: nameOf(socket.id), dir });
      ack?.({ ok: true });
    });
    socket.on('handAns', (d = {}, ack) => {
      const from = String(d.from ?? '').slice(0, 40);
      const k = `${from}|${socket.id}`;
      const q = asks.get(k);
      asks.delete(k);
      if (!q || Date.now() - q.at > ASK_MS) return ack?.({ ok: false, reason: 'gone' });
      if (!d.ok) {
        noes.set(k, Date.now());
        sock(from)?.emit('handNo', { name: nameOf(socket.id) });
        return ack?.({ ok: true });
      }
      const err = check(from, socket.id, q.dir, q.team);
      if (err) return ack?.({ ok: false, reason: err });
      const [front, mover] = q.dir === 'lead' ? [from, socket.id] : [socket.id, from];
      link(front, mover);
      ack?.({ ok: true });
    });
    // 🤝 12/31 按隊伍的「加入」：旁邊有隊伍裡任何一個人就可以；開放加入＝直接牽上，不然問帶路的人
    socket.on('handJoin', (d = {}, ack) => {
      const id = String(d.to ?? '').slice(0, 40);
      const m = of.get(id);
      const me = getCtx();
      const now = Date.now();
      if (now - last < 1200) return ack?.({ ok: false, reason: 'tooFast' });
      last = now;
      if (!m || !me?.player) return ack?.({ ok: false, reason: 'gone' });
      if (of.has(socket.id)) return ack?.({ ok: false, reason: 'mine' });
      if (m.length >= HAND_MAX) return ack?.({ ok: false, reason: 'full' });
      const close = m.some((x) => {
        const c = ctx(x);
        return c?.rkey === me.rkey && c.player && Math.hypot(c.player.x - me.player.x, c.player.z - me.player.z) <= NEAR;
      });
      if (!close) return ack?.({ ok: false, reason: 'far' });
      if (m.open) return link(m[0], socket.id), ack?.({ ok: true, on: true });
      const k = `${socket.id}|${m[0]}`;
      if (now - (noes.get(k) ?? 0) < AGAIN_MS) return ack?.({ ok: false, reason: 'no' });
      asks.set(k, { dir: 'follow', at: now, team: true });
      sock(m[0])?.emit('handAsk', { from: socket.id, name: me.player.name, dir: 'follow', team: true });
      ack?.({ ok: true });
    });
    socket.on('handOpen', (d = {}, ack) => {
      const m = of.get(socket.id);
      if (!m || m[0] !== socket.id) return ack?.({ ok: false });
      m.open = !!d.on;
      tellAll(m);
      ack?.({ ok: true, open: m.open });
    });
    socket.on('handOff', () => drop(socket.id));
    // ⭐ 迷宮的星星石：牽著手的人一起亮（不然門只幫其中一個人開）
    socket.on('handStar', (d = {}) => {
      const m = of.get(socket.id);
      const c = getCtx();
      const s = Number(d.k);
      if (!m || c.roomId !== 'maze' || (s !== 0 && s !== 1)) return;
      for (const x of m) if (x !== socket.id && ctx(x)?.rkey === c.rkey) sock(x)?.emit('handStar', { k: s });
    });
    socket.on('disconnect', () => {
      drop(socket.id, 'left', getCtx()?.player?.name);
      for (const map of [asks, noes]) for (const k of map.keys()) if (k.startsWith(`${socket.id}|`) || k.endsWith(`|${socket.id}`)) map.delete(k);
    });
  }

  /** 叫 x 到帶路的人那裡（c＝帶路的人現在在哪） */
  function call(m, x, c) {
    const f = ctx(x);
    const rkey = c.rkey;
    if (!f || f.rkey === rkey) return;
    sock(x)?.emit('handCarry', { room: c.roomId, zone: c.zone, hid: m.hid, mine: c.roomId === 'home' && f.player?.vid === c.owner });
    setTimeout(() => {
      const now = of.get(x);
      if (now === m && ctx(m[0])?.rkey === rkey && ctx(x)?.rkey !== rkey) drop(x, 'away');
    }, CARRY_MS).unref?.();
  }

  /** 換好地方了：帶路的人 → 叫後面的人一起過去；後面的人自己跑去別的地方 → 放手 */
  function moved(id, hid) {
    const m = of.get(id);
    const c = ctx(id);
    if (!m || !c) return;
    const lead = ctx(m[0]);
    if (m[0] !== id) {
      if (lead?.rkey === c.rkey) return;
      // 12/31 帶路的人連過兩個地方：後面的人剛到第一個地方他已經走了 → 再叫一次，不要放手（自己亂跑的才放）
      if (lead?.rkey && Date.now() - (m.at ?? 0) < CARRY_MS) return call(m, id, lead);
      return drop(id, 'away');
    }
    m.at = Date.now();
    m.hid = hid;
    for (const x of m.slice(1)) call(m, x, c);
  }
  /** 主人牽著手帶回家：帳篷關著也可以一起進去 */
  const guest = (id, owner) => {
    const m = of.get(id);
    const l = m && m[0] !== id ? ctx(m[0]) : null;
    return !!l && l.player?.vid === owner && l.roomId === 'home' && l.owner === owner;
  };
  return { wire, moved, guest, drop, of };
}
