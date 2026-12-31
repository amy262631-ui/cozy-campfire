/**
 * ☕ 請新朋友喝熱可可（規則 src/game/cocoa.js、畫面 src/ui/CocoaUI.js）；index.js 只接線
 *   wal.ccOn＝第一趟還沒結束、wal.ccRdy＝馬克杯冒出來了（新手任務做完）、wal.ccOff＝什麼時候離開的、wal.cc＝這一趟被誰請過 [玩家編號⋯]；第一趟結束就只留 wal.ccEnd
 *   沒人請 → 露露、小橡走過去請，別的地圖由熊老闆請（都記 wal.ccBear）；第一次被請送一個馬克杯（wal.ccMug）；請過幾位＝wal.cnt.cocoa（稱號「暖心的人」，同一個網路的不算）
 */
import { COCOA_BACK, COCOA_BEAR, COCOA_READY, COCOA_READY2, COCOA_NEAR } from '../../src/game/cocoa.js';

export function createCocoa({ io, players, dayKey, save, bump, socketsOf, giveMug, bearOf, residentsOf, titled }) {
  const first = (w) => !!w?.fd && w.fd === dayKey();
  const on = (w) => !!w?.ccOn; // 第一次來的這一趟
  /** 1＝可以被請（第一趟、而且新手任務做完了） */
  const left = (w) => (w?.ccOn && w.ccRdy ? 1 : 0);
  /** 進來時：第一趟開始／斷線回來接著算／離開太久就結束 */
  function join(w, vid) {
    if (!w) return;
    const go = w.ccOn ? !w.ccOff || Date.now() - w.ccOff < COCOA_BACK : first(w) && !w.ccEnd;
    if (go) w.ccOn = 1;
    else if (w.ccOn) {
      delete w.ccOn;
      delete w.cc;
      delete w.ccRdy;
      w.ccEnd = 1;
    }
    delete w.ccOff;
    if (go && w.ccRdy) arm(vid, COCOA_BEAR);
    else if (go) readyIn(vid, w.kid ? COCOA_READY : COCOA_READY2);
  }
  const waits = new Map(); // 玩家編號 → 等著冒馬克杯的計時
  /** ms 之後冒出馬克杯（同一張地圖的人馬上看到），再等一下沒人請就由居民、熊老闆請 */
  function readyIn(vid, ms) {
    clearTimeout(waits.get(vid));
    waits.set(
      vid,
      setTimeout(() => {
        waits.delete(vid);
        const w = players[vid];
        const s = socketsOf(vid)[0];
        if (!on(w) || w.ccRdy || !s) return;
        w.ccRdy = 1;
        save();
        const c = ctx(s.id);
        if (c?.rkey) io.to(c.rkey).emit('cocoaOn', { id: s.id });
        arm(vid, COCOA_BEAR);
      }, TEST ? Math.min(ms, TEST * 1000) : ms),
    );
  }
  /** 離開時（這個人已經沒有別的連線才叫） */
  function leave(w, vid) {
    disarm(vid);
    clearTimeout(waits.get(vid));
    waits.delete(vid);
    if (!w?.ccOn) return;
    w.ccOff = Date.now();
    save();
  }
  // ---------- 🏕️🐻 沒人請 → 居民、熊老闆請 ----------
  const TEST = Number(process.env.COCOA_SEC) || 0; // 本機測試：幾秒後熊老闆就請（Render 不要設）
  const BUSY = new Set(['fish', 'reel', 'roast', 'showFish', 'eat', 'addWood', 'walk', 'run']);
  const timers = new Map(); // 玩家編號 → { at, t }
  function disarm(vid) {
    clearTimeout(timers.get(vid)?.t);
    timers.delete(vid);
  }
  /** 過 ms 之後看看要不要請；已經排了更早的就不動 */
  function arm(vid, ms, tries = 0) {
    const w = players[vid];
    if (!left(w) || w.ccBear || w.cc?.length) return;
    const wait = TEST ? Math.min(ms, TEST * 1000) : ms;
    const at = Date.now() + wait;
    if ((timers.get(vid)?.at ?? Infinity) <= at) return;
    disarm(vid);
    timers.set(vid, { at, t: setTimeout(() => (timers.delete(vid), bear(vid, tries)), wait) });
  }
  function bear(vid, tries) {
    const w = players[vid];
    const s = socketsOf(vid)[0];
    const c = s && ctx(s.id);
    if (!left(w) || w.ccBear || w.cc?.length || !c?.player) return;
    if (BUSY.has(c.player.a) && tries < 12) return arm(vid, 10000, tries + 1); // 正在釣魚、走路：10 秒後再看（最多等 2 分鐘）
    /** by：lulu 露露、oak 小橡、bear 熊老闆；from：那個角色的 id（熊老闆不在這張地圖＝null） */
    const serve = (by, from) => {
      const now = ctx(s.id);
      if (!left(w) || w.ccBear || w.cc?.length || !now?.player) return; // 走過去的時候已經有人請了
      w.ccBear = 1;
      save();
      bump?.('cocoaBear');
      if (now.rkey) io.to(now.rkey).emit('cocoa', { from, to: s.id, tn: now.player.name, by });
      mug(vid, w);
    };
    const boss = () => {
      const now = ctx(s.id);
      serve('bear', now?.rkey ? bearOf(now.rkey) : null);
    };
    const home = residentsOf?.(c.rkey); // 只有營火廣場有居民
    // 熊老闆也在營火廣場：三個輪流（1/3 是他）；不然露露、小橡走過去
    if (!home || (bearOf(c.rkey) && Math.random() < 1 / 3)) return boss();
    const rk = c.rkey;
    const at = () => {
      const x = ctx(s.id);
      return x?.player && x.rkey === rk && !w.cc?.length ? { x: x.player.x, z: x.player.z } : null;
    };
    if (!home.visit(at, (n) => serve(n.def.key, n.id), boss)) boss();
  }
  /** 第一次被請：杯子送他留作紀念（沒帳篷也先放背包，買了帳篷就看得到） */
  function mug(vid, w) {
    if (w.ccMug) return;
    w.ccMug = 1;
    save();
    giveMug(vid);
  }
  const ctx = (id) => io.sockets.sockets.get(id)?.data.handCtx?.() ?? null; // 跟牽手共用：{ player, rkey⋯ }

  function wire(socket) {
    let last = 0;
    /** 老朋友的畫面第一次看到某個新朋友時問一次：我還能不能請他（重新整理後才不會又冒出來） */
    socket.on('cocoaCan', (d = {}, ack) => {
      const me = ctx(socket.id)?.player?.vid;
      const w = players[ctx(String(d.to ?? '').slice(0, 40))?.player?.vid];
      ack?.({ ok: !!me && !!left(w) && !w.cc?.includes(me) && !on(players[me]) && !first(players[me]) });
    });
    socket.on('cocoaGive', (d = {}, ack) => {
      const to = String(d.to ?? '').slice(0, 40);
      const A = ctx(socket.id);
      const B = ctx(to);
      const now = Date.now();
      if (now - last < 1200) return ack?.({ ok: false, reason: 'tooFast' });
      last = now;
      const me = A?.player?.vid;
      const him = B?.player?.vid;
      if (!me || !him || me === him || !A.rkey || A.rkey !== B.rkey) return ack?.({ ok: false, reason: 'gone' });
      if (Math.hypot(A.player.x - B.player.x, A.player.z - B.player.z) > COCOA_NEAR + 2) return ack?.({ ok: false, reason: 'far' }); // 多 2 公尺：對方正在走
      if (on(players[me]) || first(players[me])) return ack?.({ ok: false, reason: 'new' });
      const w = players[him];
      if (w?.cc?.includes(me)) return ack?.({ ok: false, reason: 'again' });
      if (!left(w)) return ack?.({ ok: false, reason: 'end' });
      (w.cc ??= []).push(me);
      disarm(him);
      // 🏅 請過幾位不同的新朋友；同一個網路的不算（免得用自己的小帳號刷稱號）
      const net = socket.data.netKey;
      const mine = players[me];
      if (mine && (!net || net !== io.sockets.sockets.get(to)?.data.netKey)) {
        mine.cnt ??= {};
        mine.cnt.cocoa = (mine.cnt.cocoa ?? 0) + 1;
        titled?.(socket, mine);
      }
      save();
      bump?.('cocoa');
      io.to(A.rkey).emit('cocoa', { from: socket.id, to, fn: A.player.name, tn: B.player.name });
      mug(him, w);
      ack?.({ ok: true });
    });
  }
  return { wire, left, join, leave, kidDone: (vid) => on(players[vid]) && !players[vid].ccRdy && readyIn(vid, COCOA_READY) };
}
