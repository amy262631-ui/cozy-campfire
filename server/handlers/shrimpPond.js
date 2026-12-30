/**
 * 🎣 湖畔釣蝦場（作者 12/12；2027/1/15 開；規則在 src/game/shrimpPond.js）
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   錢包：wal.sbait = { liver: 剩幾次, worm, dough }（買的餌）
 *         wal.shang = { b: 餌, at: 掛上去的時間 }（現在掛著的餌，釣到／跑掉就沒了）
 *         wal.sbest = { 蝦 id: 最大幾公分 }
 *   全營地：campMeta.shrimpWk = { wk: 這週（週五日期）, top: { vid: { nm, id, cm } } }、campMeta.shrimpKing = 上週冠軍 { wk, nm, id, cm }
 *   比賽（每一區的湖畔一場）：c.sm = { k, host, hostNm, until, s: { vid: { nm, sid, g, n } } }（12/30：成績跟著人，不跟著連線；斷線重連回來還在）
 *
 *   回傳給 index.js 的函式都不直接碰 socket（ack 由 index 送），計數用 cntUp(vid, k)
 */
import { shrimpOpen, nearPond, pondSeat, seatsByDist, POND_SEATS, POND_BAIT_BY_ID, BAIT_PRICE, BAIT_USES, baitFresh, HOOK_MIN_SEC, pondCatch, POND_BY_ID, MATCH_SEC, MATCH_JOIN_R, shrimpWeek, POND_GRILL } from '../../src/game/shrimpPond.js';
import { AQUA_FIRST_GAIN } from '../../src/game/aquatic.js';
import { GATHER_ITEMS } from '../../src/game/gathering.js';

const BUGS = GATHER_ITEMS.filter((x) => x.type === 'bug').map((x) => x.id);

export function createShrimpPond({ players, saveJson, campMeta, saveCamp, discover, giveTo, cntUp, io, key, channels }) {
  const ROOM = 'lake_dock';
  let seq = 0;

  // ---------- 週排行榜 ----------
  function week() {
    const wk = shrimpWeek();
    const W = (campMeta.shrimpWk ??= { wk, top: {} });
    if (W.wk !== wk) {
      // 過了週五 0 點：上週第一名拿「釣蝦王」
      const best = Object.entries(W.top).sort((a, b) => b[1].cm - a[1].cm)[0];
      if (best) {
        campMeta.shrimpKing = { wk: W.wk, nm: best[1].nm, id: best[1].id, cm: best[1].cm };
        cntUp(best[0], 'sKing');
      }
      campMeta.shrimpWk = { wk, top: {} };
      saveCamp();
    }
    return campMeta.shrimpWk;
  }
  const board = () => {
    const W = week();
    const list = Object.values(W.top)
      .sort((a, b) => b.cm - a.cm)
      .slice(0, 10)
      .map((x) => ({ nm: x.nm, id: x.id, cm: x.cm }));
    return { wk: W.wk, list, king: campMeta.shrimpKing ?? null };
  };

  // ---------- 比賽 ----------
  const matchView = (c) => {
    const m = c?.sm;
    if (!m) return null;
    return { k: m.k, host: m.hostNm, until: m.until, now: Date.now(), list: Object.values(m.s).map((x) => ({ id: x.sid, nm: x.nm, g: Math.round(x.g * 10) / 10, n: x.n })).sort((a, b) => b.g - a.g) };
  };
  const sendMatch = (c) => io.to(key(c.ch, ROOM)).emit('shrimpMatch', matchView(c));
  function endMatch(c) {
    const m = c.sm;
    if (!m) return;
    const v = matchView(c);
    c.sm = null;
    const win = Object.entries(m.s).sort((a, b) => b[1].g - a[1].g)[0];
    if (win && win[1].g > 0 && v.list.length >= 2) cntUp(win[0], 'smWin'); // 只有一個人比不算贏
    io.to(key(c.ch, ROOM)).emit('shrimpMatchEnd', v);
  }
  setInterval(() => {
    const now = Date.now();
    for (const c of channels.values()) if (c.sm && now >= c.sm.until) endMatch(c);
  }, 2000);

  /** 這個座位有沒有別人（坐著在釣、或剛坐下 4 秒內狀態還沒傳到） */
  const seatTaken = (room, s, me) => {
    const now = Date.now();
    for (const q of room?.players.values() ?? []) if (q !== me && q.sseat === s && (q.a === 'shrimp' || now - (q.sseatAt ?? 0) < 4000)) return true;
    return false;
  };
  /** 🏁 斷線重連回來：比賽裡的名字換成新的連線（true＝本來就在比） */
  const rejoinMatch = (c, p) => {
    const me = c?.sm?.s[p.vid];
    if (!me) return false;
    if (me.sid !== p.id) (me.sid = p.id), sendMatch(c);
    return true;
  };
  /** 自己坐的位子還算數嗎（坐著、離座位不遠） */
  const seated = (p) => p.sseat != null && POND_SEATS[p.sseat] && Math.hypot(p.x - POND_SEATS[p.sseat].x, p.z - POND_SEATS[p.sseat].z) < 1.2;

  return {
    board,
    matchView,
    /** 🪑 坐下：找離自己最近的空位（10 個固定座位，作者 12/12） */
    sit(room, p, c, want) {
      if (!shrimpOpen()) return { err: 'later' };
      const list = seatsByDist(p.x, p.z);
      if (!list.length) return { err: 'far' };
      const free = (want != null && list.find((q) => q.s === want && !seatTaken(room, q.s, p))) || list.find((q) => !seatTaken(room, q.s, p)); // want：斷線重連，坐回原本那張
      if (!free) return { err: POND_SEATS.some((q) => !seatTaken(room, q.s, p)) ? 'side' : 'full' }; // side：這一邊滿了、別邊還有
      p.sseat = free.s;
      p.sseatAt = Date.now();
      rejoinMatch(c, p);
      return { s: free.s };
    },
    stand(p) {
      p.sseat = null;
    },
    taken: (room) => POND_SEATS.filter((q) => seatTaken(room, q.s, null)).map((q) => q.s),
    /** 買餌：一包 BAIT_USES 次 */
    buyBait(wal, b) {
      if (!shrimpOpen()) return 'later';
      const bait = POND_BAIT_BY_ID[b];
      if (!bait || bait.own) return 'bad';
      if ((wal.pc ?? 0) < BAIT_PRICE) return 'poor';
      wal.pc -= BAIT_PRICE;
      wal.sbait ??= {};
      wal.sbait[b] = (wal.sbait[b] ?? 0) + BAIT_USES;
      saveJson('players.json', players);
      return null;
    },
    /** 掛餌（用掉一次；自己的蟲從採集籃拿一隻） */
    hang(wal, p, b) {
      if (!shrimpOpen()) return 'later';
      if (!seated(p)) return 'far';
      const bait = POND_BAIT_BY_ID[b];
      if (!bait) return 'bad';
      if (bait.own) {
        const bug = BUGS.find((id) => (wal.bk?.[id] ?? 0) > 0);
        if (!bug) return 'noBait';
        wal.bk[bug]--;
        if (!wal.bk[bug]) delete wal.bk[bug];
      } else {
        if (!(wal.sbait?.[b] > 0)) return 'noBait';
        wal.sbait[b]--;
      }
      wal.shang = { b, at: Date.now() };
      saveJson('players.json', players);
      return null;
    },
    /** 拉起來（前端判斷時機對了才送）：伺服器決定釣到什麼 */
    hook(c, wal, p, vid, room) {
      const h = wal.shang;
      if (!h) return { err: 'noBait' };
      const sec = (Date.now() - h.at) / 1000;
      if (sec < HOOK_MIN_SEC) return { err: 'tooFast' };
      if (!seated(p)) return { err: 'far' };
      wal.shang = null;
      const fresh = baitFresh(h.b, sec);
      if (fresh <= 0) return { err: 'stale' };
      let n = 0;
      for (const q of room?.players.values() ?? []) if (q.a === 'shrimp' && nearPond(q.x, q.z)) n++;
      const got = pondCatch(h.b, fresh, Math.max(1, n));
      const it = POND_BY_ID[got.id];
      const first = discover(wal, got.id); // 先記圖鑑再放進籃子（12/11 的修正）
      wal.bk ??= {};
      wal.bk[got.id] = (wal.bk[got.id] ?? 0) + 1;
      wal.sbest ??= {};
      const rec = got.cm > (wal.sbest[got.id] ?? 0);
      if (rec) wal.sbest[got.id] = got.cm;
      let gain = 0;
      if (first) gain = AQUA_FIRST_GAIN[it.rarity] ?? 2;
      if (gain) giveTo(vid, gain, 'aqua');
      // 週排行榜：只記每個人這週最大的一隻
      const W = week();
      if (got.cm > (W.top[vid]?.cm ?? 0)) {
        W.top[vid] = { nm: p.name, id: got.id, cm: got.cm };
        saveCamp();
      }
      // 比賽中：算總重
      let match = null;
      const m = c?.sm;
      if (m && m.s[p.vid] && Date.now() < m.until) {
        m.s[p.vid].sid = p.id;
        m.s[p.vid].g += got.g;
        m.s[p.vid].n++;
        sendMatch(c);
        match = true;
      }
      saveJson('players.json', players);
      return { ...got, first, gain, rec, count: wal.bk[got.id], match, n };
    },
    /** 太早拉、太晚拉、餌不新鮮：餌沒了 */
    miss(wal) {
      wal.shang = null;
    },
    /** 開一場比賽（5 分鐘；同一區同時只有一場） */
    startMatch(c, p) {
      if (!shrimpOpen()) return 'later';
      if (!nearPond(p.x, p.z, MATCH_JOIN_R)) return 'far';
      if (c.sm) return 'busy';
      c.sm = { k: ++seq, host: p.id, hostNm: p.name, until: Date.now() + MATCH_SEC * 1000, s: { [p.vid]: { nm: p.name, sid: p.id, g: 0, n: 0 } } };
      sendMatch(c);
      return null;
    },
    joinMatch(c, p) {
      const m = c?.sm;
      if (!m || Date.now() >= m.until) return 'none';
      if (!nearPond(p.x, p.z, MATCH_JOIN_R)) return 'far';
      if (rejoinMatch(c, p)) return 'back';
      m.s[p.vid] = { nm: p.name, sid: p.id, g: 0, n: 0 };
      sendMatch(c);
      return null;
    },
    /** 離開湖畔、斷線：比賽裡的成績留著（回來還算），開的人走了比賽照常跑完 */
    nearGrill: (p) => Math.hypot(p.x - POND_GRILL.x, p.z - POND_GRILL.z) < 1.6,
  };
}
