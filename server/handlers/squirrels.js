/**
 * 🐿️ 4 月松鼠搗蛋（規則在 src/game/squirrel.js）；index.js 只接線
 *   松鼠只放記憶體（每個地方 3 隻，沒人在就收掉）；有動作才送一小包 'sq'，不用一直送位置
 *   一列 = [k, 從哪個點, 到哪個點, 跑了幾毫秒, 狀態, 面向的人 x, z]；狀態 0 走跑、1 吃堅果、2 被圍住、3 不見了
 */
import { sqOn, sqPetOn, sqFamilyOn, sqAt, sqNext, sqNut, sqCount, SQ_ROOMS, SQ_THINGS, SQ_MAX, SQ_DAY, SQ_FLEE, SQ_THROW, SQ_RING, SQ_EAT_MS, SQ_SPEED, SQ_BACK, SQ_GOAL, SQ_HOME } from '../../src/game/squirrel.js';

export function createSquirrels({ io, players, totals, saveJson, dayKey, hands, isEmpty, onGot, bump }) {
  const rooms = new Map(); // rkey → { room, list }
  let seq = 0;
  const camp = () => (totals.sq?.y === dayKey().slice(0, 4) ? totals.sq.n : 0);
  const posOf = (R, s) => sqAt(R.room, s.a, s.b, Date.now() - s.t);
  const row = (s) => [s.k, s.a, s.b, Date.now() - s.t, s.st, s.px, s.pz];
  const tell = (rkey, list) => io.to(rkey).emit('sq', { l: list.map(row) });
  const used = (R, but) => R.list.filter((x) => x !== but).map((x) => x.b);

  function open(rkey, room) {
    let R = rooms.get(rkey);
    if (R) return R;
    rooms.set(rkey, (R = { room, list: [] }));
    const all = SQ_ROOMS[room].S.map((_, i) => i).sort(() => Math.random() - 0.5);
    for (let i = 0; i < SQ_MAX; i++) R.list.push({ k: ++seq, a: all[i], b: all[i], t: Date.now(), st: 0, px: 0, pz: 0, next: Date.now() + 6000 + Math.random() * 9000 });
    return R;
  }
  const run = (R, s, p) => {
    s.a = s.b;
    s.b = sqNext(R.room, s.a, used(R, s), p);
    s.t = Date.now();
    s.next = s.t + 9000 + Math.random() * 9000;
  };
  /** 每秒看一次：站太久的換地方、吃完的跑走、過一下從別的地方出來 */
  function tick() {
    if (!rooms.size) return;
    const now = Date.now();
    const on = sqOn();
    for (const [rkey, R] of rooms) {
      if (!on || isEmpty(rkey)) {
        if (!on) io.to(rkey).emit('sq', { l: [], end: 1 });
        rooms.delete(rkey);
        continue;
      }
      const ch = [];
      for (const s of R.list) {
        if (now < s.next) continue;
        if (s.st === 0) run(R, s);
        else if (s.st < 3) {
          s.st = 3;
          s.next = now + (SQ_BACK[0] + Math.random() * (SQ_BACK[1] - SQ_BACK[0])) * 1000;
        } else {
          const u = used(R, s);
          const free = SQ_ROOMS[R.room].S.map((_, i) => i).filter((i) => !u.includes(i) && i !== s.b);
          s.a = s.b = free[Math.floor(Math.random() * free.length)];
          s.st = 0;
          s.t = now;
          s.next = now + 8000 + Math.random() * 8000;
        }
        ch.push(s);
      }
      if (ch.length) tell(rkey, ch);
    }
  }
  const mine = (w) => ({ n: w.sq?.d === dayKey() ? w.sq.n : 0, g: w.sq?.g ?? 0, camp: camp(), goal: SQ_GOAL, fam: sqFamilyOn(camp()) });
  const full = (w) => mine(w).n >= SQ_DAY;
  /** 還一樣：先還沒拿過的 */
  function give(w) {
    const g = w.sq?.g ?? 0;
    const miss = SQ_THINGS.map((_, i) => i).filter((i) => !(g & (1 << i)));
    const L = miss.length ? miss : SQ_THINGS.map((_, i) => i);
    const i = L[Math.floor(Math.random() * L.length)];
    w.sq = { d: dayKey(), n: mine(w).n + 1, g: g | (1 << i) };
    w.cnt ??= {};
    w.cnt.sq = sqCount(w.sq.g);
    const y = dayKey().slice(0, 4);
    if (totals.sq?.y !== y) totals.sq = { y, n: 0 };
    totals.sq.n++;
    return i;
  }
  const save = () => (saveJson('players.json', players), saveJson('totals.json', totals));
  const stop = (R, s, st, p) => {
    // 還在跑的：先跑到那個點再停下來吃
    const [A, B] = [SQ_ROOMS[R.room].S[s.a], SQ_ROOMS[R.room].S[s.b]];
    const there = s.t + (Math.hypot(A[0] - B[0], A[1] - B[1]) / SQ_SPEED) * 1000;
    Object.assign(s, { st, px: Math.round(p.x * 10) / 10, pz: Math.round(p.z * 10) / 10, next: Math.max(Date.now(), there) + SQ_EAT_MS });
  };

  /** getCtx() → { player, wal, rkey, roomId } */
  function wire(socket, getCtx) {
    let last = 0;
    const me = () => {
      const c = getCtx();
      return c.player?.vid && c.wal && c.rkey ? c : null;
    };
    const find = (c, k) => {
      const R = SQ_ROOMS[c.roomId] ? rooms.get(c.rkey) : null;
      const s = R?.list.find((x) => x.k === Number(k));
      return s ? { R, s, q: posOf(R, s) } : null;
    };
    socket.on('sqInfo', (_d, ack) => {
      const c = me();
      if (!c) return ack?.({ ok: false });
      const on = sqOn() && !!SQ_ROOMS[c.roomId];
      ack?.({ ok: true, room: c.roomId, on, l: on ? open(c.rkey, c.roomId).list.map(row) : [], me: mine(c.wal), fed: c.wal.sqf === dayKey() });
    });
    // 有人靠近：牠跑走（牽著手的人不會嚇跑牠）
    socket.on('sqNear', (d = {}) => {
      const c = me();
      const now = Date.now();
      if (!c || !sqOn() || now - last < 300 || hands.of.has(socket.id)) return;
      last = now;
      const f = find(c, d?.k);
      if (!f || f.s.st || f.q.run || Math.hypot(c.player.x - f.q.x, c.player.z - f.q.z) > SQ_FLEE + 2.5) return;
      run(f.R, f.s, c.player);
      tell(c.rkey, [f.s]);
    });
    // 🌰 丟一顆堅果
    socket.on('sqNut', (d = {}, ack) => {
      const c = me();
      if (!c || !sqOn()) return ack?.({ ok: false, reason: 'closed' });
      if (full(c.wal)) return ack?.({ ok: false, reason: 'full' });
      const nut = sqNut(c.wal.bk);
      if (!nut) return ack?.({ ok: false, reason: 'need' });
      const f = find(c, d?.k);
      if (!f || f.s.st) return ack?.({ ok: false, reason: 'gone' });
      if (Math.hypot(c.player.x - f.q.x, c.player.z - f.q.z) > SQ_THROW + 3) return ack?.({ ok: false, reason: 'far' });
      c.wal.bk[nut]--;
      if (!c.wal.bk[nut]) delete c.wal.bk[nut];
      stop(f.R, f.s, 1, c.player);
      const i = give(c.wal);
      save();
      bump('sqNut');
      tell(c.rkey, [f.s]);
      onGot(c.player.vid);
      ack?.({ ok: true, i, basket: c.wal.bk, me: mine(c.wal) });
    });
    // 🤝 牽著手圍住牠：在旁邊、手牽在一起的人都有
    socket.on('sqRing', (d = {}, ack) => {
      const c = me();
      if (!c || !sqOn()) return ack?.({ ok: false, reason: 'closed' });
      const f = find(c, d?.k);
      if (!f || f.s.st) return ack?.({ ok: false, reason: 'gone' });
      const all = (hands.of.get(socket.id) ?? [])
        .map((id) => ({ id, p: io.sockets.sockets.get(id)?.data.handCtx?.() }))
        .filter(({ p }) => p?.player?.vid && p.rkey === c.rkey && Math.hypot(p.player.x - f.q.x, p.player.z - f.q.z) <= SQ_RING + 3)
        .filter(({ p }, i, L) => L.findIndex((o) => o.p.player.vid === p.player.vid) === i);
      if (all.length < 2 || !all.some((o) => o.id === socket.id)) return ack?.({ ok: false, reason: 'alone' });
      const get = all.filter(({ p }) => players[p.player.vid] && !full(players[p.player.vid]));
      if (!get.length) return ack?.({ ok: false, reason: 'full' });
      stop(f.R, f.s, 2, { x: all.reduce((a, o) => a + o.p.player.x, 0) / all.length, z: all.reduce((a, o) => a + o.p.player.z, 0) / all.length });
      let r = { ok: true, me: mine(c.wal) };
      const got = get.map(({ id, p }) => ({ id, vid: p.player.vid, i: give(players[p.player.vid]) }));
      for (const o of got) {
        const v = { i: o.i, me: mine(players[o.vid]) };
        if (o.id === socket.id) r = { ok: true, ...v };
        else io.to(o.id).emit('sqGot', v);
        onGot(o.vid);
      }
      save();
      bump('sqRing');
      tell(c.rkey, [f.s]);
      ack?.(r);
    });
    // 🐿️ 留下來的那隻：一天餵一顆（不給獎勵，牠會開心轉圈）
    socket.on('sqFeed', (_d, ack) => {
      const c = me();
      if (!c || !sqPetOn() || c.roomId !== 'forest_main') return ack?.({ ok: false, reason: 'closed' });
      if (c.wal.sqf === dayKey()) return ack?.({ ok: false, reason: 'full' });
      if (Math.hypot(c.player.x - SQ_HOME.x, c.player.z - SQ_HOME.z) > 8) return ack?.({ ok: false, reason: 'far' });
      const nut = sqNut(c.wal.bk);
      if (!nut) return ack?.({ ok: false, reason: 'need' });
      c.wal.bk[nut]--;
      if (!c.wal.bk[nut]) delete c.wal.bk[nut];
      c.wal.sqf = dayKey();
      saveJson('players.json', players);
      bump('sqFeed');
      io.to(c.rkey).emit('sqHappy', { x: c.player.x, z: c.player.z });
      ack?.({ ok: true, basket: c.wal.bk });
    });
  }
  return { tick, wire, rooms };
}
