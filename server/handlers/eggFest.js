/**
 * 🥚 3 月彩蛋節（規則 src/game/eggFest.js）；index.js 只接線
 *   蛋全營地共用一份（不分流），存在 totals.eg，重開機也在；有人藏、有人撿才送一小包
 *   給前端的一列 = [i 編號, x, z, k 花紋, c 底色]；自己藏的另外列編號（自己的不能撿）
 */
import { egOn, egBad, egOk, egKinds, EG_ROOMS, EG_PAINT, EG_FIND, EG_GOAL, EG_BEAR, EG_MAX, EG_GAP, EG_PATTERNS, EG_COLORS } from '../../src/game/eggFest.js';
import { SQ_ROOMS } from '../../src/game/squirrel.js';
import { GATHER_ITEMS } from '../../src/game/gathering.js';

const FLOWERS = GATHER_ITEMS.filter((x) => x.type === 'flower');
/** 用掉哪一朵野花：最常見、最多的那種 */
const flowerOf = (bk) => FLOWERS.filter((x) => (bk?.[x.id] ?? 0) > 0).sort((a, b) => a.rarity - b.rarity || bk[b.id] - bk[a.id])[0]?.id;
const ALL = (1 << EG_PATTERNS.length) - 1;
const any = (n) => Math.floor(Math.random() * n);

export function createEggFest({ io, players, totals, saveJson, dayKey, nameOf, bump, notify, gift }) {
  const year = () => dayKey().slice(0, 4);
  const book = () => (totals.eg?.y === year() ? totals.eg : (totals.eg = { y: year(), n: 0, seq: 0, list: [] }));
  const row = (e) => [e.i, e.x, e.z, e.k, e.c];
  const save = () => (saveJson('players.json', players), saveJson('totals.json', totals));
  const inRoom = (B, r) => B.list.filter((e) => e.r === r);
  const free = (B, r, x, z) => !egBad(EG_ROOMS[r], x, z) && inRoom(B, r).every((e) => Math.hypot(e.x - x, e.z - z) > EG_GAP);
  const put = (B, e) => {
    e = { i: ++B.seq, x: 0, z: 0, ...e, x: Math.round(e.x * 100) / 100, z: Math.round(e.z * 100) / 100 };
    B.list.push(e);
    io.emit('egAdd', { r: EG_ROOMS[e.r], e: row(e) });
    return e;
  };
  /** 熊老闆補蛋：一張地圖不到 EG_BEAR 顆就補一顆（站的點跟松鼠一樣，量過走得到） */
  function tick() {
    if (!egOn()) {
      if (totals.eg?.list?.length) (totals.eg.list = []), io.emit('egEnd'), saveJson('totals.json', totals);
      return;
    }
    const B = book();
    let add = 0;
    EG_ROOMS.forEach((id, r) => {
      if (inRoom(B, r).length >= EG_BEAR) return;
      const S = SQ_ROOMS[id].S;
      for (let n = 0; n < 12; n++) {
        const [x, z] = S[any(S.length)];
        if (!free(B, r, x, z)) continue;
        put(B, { r, x, z, k: any(EG_PATTERNS.length), c: any(EG_COLORS.length), v: '' });
        add++;
        break;
      }
    });
    if (add) saveJson('totals.json', totals);
  }
  /** 這個人今天的份（隔天歸零；手上的蛋、找過的花紋留著） */
  const mine = (w) => {
    const d = dayKey();
    const o = (w.eg ??= { b: [], g: 0, n: 0 });
    if (o.y !== year()) Object.assign(o, { y: year(), b: [], g: 0, n: 0 });
    if (o.d !== d) Object.assign(o, { d, p: 0, f: 0, free: 0 });
    return o;
  };
  const view = (w) => {
    const o = mine(w);
    const fl = flowerOf(w.bk);
    return { p: o.p, f: o.f, b: o.b, g: o.g, n: o.n, camp: book().n, goal: EG_GOAL, egg: w.bk?.egg ?? 0, white: o.free ? 0 : 1, flower: fl ? 1 : 0 };
  };
  /** 3/28 雞蛋節撿到的彩蛋：全營地一起的那條也算 */
  const extra = () => egOn() && (book().n++, io.emit('egCamp', { n: book().n }));

  /** getCtx() → { player, wal, roomId, chal } */
  function wire(socket, getCtx) {
    const me = () => {
      const c = getCtx();
      return egOn() && c.player?.vid && c.wal ? c : null;
    };
    const no = (ack, reason) => ack?.({ ok: false, reason });
    socket.on('egInfo', (_d, ack) => {
      const c = me();
      if (!c) return no(ack, 'closed');
      const r = EG_ROOMS.indexOf(c.roomId);
      const L = r < 0 ? [] : inRoom(book(), r);
      ack?.({ ok: true, room: c.roomId, l: L.map(row), own: L.filter((e) => e.v === c.player.vid).map((e) => e.i), me: view(c.wal) });
    });
    socket.on('egPaint', (d = {}, ack) => {
      const c = me();
      if (!c) return no(ack, 'closed');
      const [k, col] = [Math.floor(Number(d?.k)), Math.floor(Number(d?.c))];
      if (!egOk(k, col)) return no(ack, 'bad');
      const o = mine(c.wal);
      if (o.p >= EG_PAINT) return no(ack, 'full');
      if (o.b.length >= EG_PAINT) return no(ack, 'hold');
      const bk = (c.wal.bk ??= {});
      const fl = flowerOf(bk);
      if (!fl) return no(ack, 'flower');
      if (o.free && !(bk.egg > 0)) return no(ack, 'egg');
      // 送的白蛋先用，不浪費自己的雞蛋
      if (!o.free) o.free = 1;
      else if (--bk.egg <= 0) delete bk.egg;
      if (--bk[fl] <= 0) delete bk[fl];
      o.p++;
      o.j = 1; // 有參加 → 孵蛋後送一隻小雞（handlers/chick.js）
      o.b.push([k, col]);
      save();
      bump('egPaint');
      ack?.({ ok: true, basket: bk, me: view(c.wal) });
    });
    socket.on('egHide', (_d, ack) => {
      const c = me();
      if (!c) return no(ack, 'closed');
      const r = EG_ROOMS.indexOf(c.roomId);
      if (r < 0) return no(ack, 'room');
      const o = mine(c.wal);
      if (!o.b.length) return no(ack, 'none');
      const B = book();
      const { x, z } = c.player;
      if (egBad(c.roomId, x, z)) return no(ack, 'spot');
      if (!free(B, r, x, z)) return no(ack, 'near');
      if (inRoom(B, r).length >= EG_MAX) {
        const bear = B.list.find((e) => e.r === r && !e.v); // 滿了：先收掉熊老闆的
        if (!bear) return no(ack, 'crowd');
        B.list.splice(B.list.indexOf(bear), 1);
        io.emit('egGone', { r: c.roomId, i: bear.i });
      }
      const [k, col] = o.b.shift();
      const e = put(B, { r, x, z, k, c: col, v: c.player.vid });
      save();
      bump('egHide');
      ack?.({ ok: true, i: e.i, me: view(c.wal) });
    });
    socket.on('egFind', (d = {}, ack) => {
      const c = me();
      if (!c) return no(ack, 'closed');
      const B = book();
      const r = EG_ROOMS.indexOf(c.roomId);
      const e = B.list.find((q) => q.i === Number(d?.i) && q.r === r);
      if (!e) return no(ack, 'gone');
      if (e.v === c.player.vid) return no(ack, 'own');
      const o = mine(c.wal);
      if (o.f >= EG_FIND) return no(ack, 'full');
      if (Math.hypot(c.player.x - e.x, c.player.z - e.z) > 3.5) return no(ack, 'far');
      B.list.splice(B.list.indexOf(e), 1);
      B.n++;
      o.f++;
      o.j = 1;
      o.n++;
      const fresh = !(o.g & (1 << e.k));
      o.g |= 1 << e.k;
      const stand = fresh && o.g === ALL;
      save();
      bump('egFind');
      c.chal('hegg');
      io.emit('egGone', { r: c.roomId, i: e.i, by: socket.id, n: B.n });
      if (e.v) notify(e.v, c.player.vid, { k: e.k, c: e.c });
      if (stand) gift(c.player.vid);
      ack?.({ ok: true, k: e.k, c: e.c, name: e.v ? nameOf(e.v) : '', fresh, stand, kinds: egKinds(o.g), me: view(c.wal) });
    });
  }
  return { tick, wire, extra, book };
}
