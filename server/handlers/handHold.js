/**
 * 🤝 牽手（作者 12/26：「牽手功能 能有人拉著走」「誰都可」，12/28「人數限制 10 位」）；index.js 只接線
 *   一串最多 10 個人：m[0] 帶路，後面每個人跟著前一個；要對方同意才牽
 *   只記在記憶體（斷線、伺服器重開就放手）；走路是每個人自己的畫面算（src/ui/HandHold.js），伺服器只管誰牽誰
 */
export const HAND_MAX = 10; // 含帶路的人；數字也寫在 HandHold.js 的說明文字
const NEAR = 6; // 問的時候最多離多遠
const ASK_MS = 25000;
const AGAIN_MS = 30000; // 被拒絕後多久才能再問同一個人
const CARRY_MS = 15000; // 帶路的人換地圖，後面的人多久沒跟上就放手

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
    c.player.hd = prev || undefined;
    if (c.rkey) io.to(c.rkey).emit('hand', { id, to: prev });
  }
  const tellAll = (m) => m.forEach((id, i) => tell(id, m[i - 1] ?? null));

  function drop(id, why = 'off', nm) {
    const m = of.get(id);
    if (!m) return;
    const name = nm || nameOf(id);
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
  function check(a, b, dir) {
    const A = ctx(a);
    const B = ctx(b);
    if (!A?.player || !B?.player || a === b) return 'gone';
    if (A.rkey !== B.rkey || Math.hypot(A.player.x - B.player.x, A.player.z - B.player.z) > NEAR) return 'far';
    const mover = dir === 'lead' ? b : a; // 被拉著走的那一個
    if (of.has(mover)) return mover === a ? 'mine' : 'busy';
    if ((of.get(dir === 'lead' ? a : b)?.length ?? 1) >= HAND_MAX) return 'full';
    return null;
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
      const err = check(from, socket.id, q.dir);
      if (err) return ack?.({ ok: false, reason: err });
      const [front, mover] = q.dir === 'lead' ? [from, socket.id] : [socket.id, from];
      const m = of.get(front) ?? [front];
      m.push(mover);
      for (const x of m) of.set(x, m);
      tellAll(m);
      for (const x of [front, mover]) sock(x)?.emit('handOn', { name: nameOf(x === front ? mover : front), lead: x === front, n: m.length });
      bump?.('handHold');
      ack?.({ ok: true });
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

  /** 換好地方了：帶路的人 → 叫後面的人一起過去；後面的人自己跑去別的地方 → 放手 */
  function moved(id, hid) {
    const m = of.get(id);
    const c = ctx(id);
    if (!m || !c) return;
    const lead = ctx(m[0]);
    if (m[0] !== id) return lead?.rkey === c.rkey ? undefined : drop(id, 'away');
    const rkey = c.rkey;
    for (const x of m.slice(1)) {
      const f = ctx(x);
      if (!f || f.rkey === rkey) continue;
      sock(x)?.emit('handCarry', { room: c.roomId, zone: c.zone, hid, mine: c.roomId === 'home' && f.player?.vid === c.owner });
      setTimeout(() => {
        const now = of.get(x);
        if (now === m && ctx(m[0])?.rkey === rkey && ctx(x)?.rkey !== rkey) drop(x, 'away');
      }, CARRY_MS).unref?.();
    }
  }
  /** 主人牽著手帶回家：帳篷關著也可以一起進去 */
  const guest = (id, owner) => {
    const m = of.get(id);
    const l = m && m[0] !== id ? ctx(m[0]) : null;
    return !!l && l.player?.vid === owner && l.roomId === 'home' && l.owner === owner;
  };
  return { wire, moved, guest, drop, of };
}
