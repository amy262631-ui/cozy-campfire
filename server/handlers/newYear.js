/**
 * 🎆 2027 跨年活動（伺服器）。設定在 src/game/newYear.js（規範 14：新功能放獨立檔案，index.js 只留接線）
 *
 *   tick()                        每 5 秒：前 5 分鐘公告、前 10 秒倒數、煙火開始（彩虹營火＋灑禮物盒）
 *   pick(wal, tr)                 撿禮物盒（pickTrash 叫）：每一場每人最多 3 個
 *   claimHat(socket, player, wal) 心願大樹下領 2027 髮箍
 *   spark(socket, player, on)     拿起／收起仙女棒（同一個房間的人都看得到）
 *   onWish(player, wal, entry)    活動期間第一張繪馬 → 紅繩金邊（entry.ny）＋送迷你桌面煙火筒
 *
 * 存檔：wal.ny = { s: { 場次 id: 撿了幾個 }, w: 1（第一張繪馬送過了） }；totals.ny = { warn: {}, count: {}, show: {} }（每場只做一次）
 */
import { HB_SHOW } from '../../src/game/cnyRed.js'; // 🧧 除夕 0 點的新春煙火（同一套）
import { NY_SHOWS, NY_SHOW, NY_HAT, NY_FURN, NY_SPARK_R, NY_BOX_XZ, taipeiMs, nyOn, nyHatOn } from '../../src/game/newYear.js';

export function createNewYear(api) {
  // 本機測試：NY_TEST='2026-12-31T22:54' 假裝現在是那個時間（台北時間；Render 不要設）
  const OFF = (process.env.NY_TEST && taipeiMs(process.env.NY_TEST) - Date.now()) || 0; // 格式寫錯（NaN）就當沒設
  const clock = () => Date.now() + OFF;
  const day = () => api.dayKey(new Date(clock()));
  const on = () => nyOn(day());
  const hatOn = () => nyHatOn(day()); // 髮箍 12/30 就可以領

  const roomsOf = (rooms) => [...api.channels.values()].flatMap((c) => rooms.map((r) => api.key(c.ch, r)));

  function tick() {
    const now = clock();
    const st = (api.totals.ny ??= { warn: {}, count: {}, show: {} });
    for (const s of [...NY_SHOWS, HB_SHOW]) {
      const t = taipeiMs(s.at);
      // ① 前 5 分鐘：全營地公告
      if (!st.warn[s.id] && now >= t - NY_SHOW.warnMin * 60000 && now < t) {
        st.warn[s.id] = 1;
        api.saveJson('totals.json', api.totals);
        api.io.emit('nySoon', { id: s.id, min: Math.max(1, Math.round((t - now) / 60000)) });
        console.log(`[跨年] ${s.zh} 公告`);
      }
      // ② 前 10 秒：倒數（送「還剩幾毫秒」，前端不用跟自己的時鐘比）
      if (!st.count[s.id] && now >= t - NY_SHOW.countSec * 1000 - 5000 && now < t) {
        st.count[s.id] = 1;
        api.io.emit('nyCount', { id: s.id, ms: t - now });
      }
      // ③ 時間到：煙火、彩虹營火、灑禮物盒（晚開機的話 3 分鐘內都還會補放）
      if (!st.show[s.id] && now >= t && now < t + NY_SHOW.ms) {
        st.show[s.id] = 1;
        api.saveJson('totals.json', api.totals);
        const left = t + NY_SHOW.ms - now;
        for (const k of roomsOf(NY_SHOW.rooms)) api.io.to(k).emit('nyShow', { id: s.id, ms: left });
        for (const k of roomsOf(['forest_main'])) api.io.to(k).emit('rainbowFire', { until: Date.now() + left, ms: left });
        api.io.emit('nyShowAll', { id: s.id, ms: left }); // 不在現場的人：提示一下；12/28 多送還剩多久 → 看到提示才走過來的人也看得到煙火
        setTimeout(() => drop(s.id), Math.max(0, NY_SHOW.boxAt - (now - t)));
        console.log(`[跨年] 🎆 ${s.zh} 煙火開始`);
      }
    }
  }

  /** 🎆 12/28 正在放的那一場（中途才上線的人補看）；沒有就 undefined */
  function showing() {
    const now = clock();
    for (const s of [...NY_SHOWS, HB_SHOW]) {
      const left = taipeiMs(s.at) + NY_SHOW.ms - now;
      if (left > 3000 && left <= NY_SHOW.ms) return { id: s.id, ms: left };
    }
  }

  /** 每個分流的營火廣場灑一圈禮物盒（跟聖誕雪橇同一套：混在垃圾清單裡撿） */
  function drop(showId) {
    for (const c of api.channels.values()) {
      c.trash ??= {};
      const list = (c.trash.fire ??= []);
      const [a, b] = NY_SHOW.boxN;
      const here = NY_SHOW.rooms.reduce((s, r) => s + (c.rooms.get(r)?.players.size ?? 0), 0); // 在營火、湖畔看煙火的人
      const n = Math.min(NY_SHOW.boxMax, Math.max(a + Math.floor(Math.random() * (b - a + 1)), here * NY_SHOW.boxCap));
      const exp = Date.now() + NY_SHOW.keepMin * 60000;
      for (let i = 0; i < n; i++) {
        const ang = Math.random() * Math.PI * 2;
        const r = 3 + Math.random() * 9; // 離營火 3～12 公尺，不要掉進營火
        list.push({ k: api.nextTrashKey(), x: Math.sin(ang) * r, z: Math.cos(ang) * r, item: showId === HB_SHOW.id ? HB_SHOW.item : 'nygift', egg: true, ny: showId, exp });
      }
      api.io.to(api.trashKeys(c, 'forest_main')).emit('trash', { room: 'forest_main', list: api.publicTrash(c, 'fire') });
    }
  }

  /** 撿禮物盒：可以撿 → { gain, left }；不行 → { reason } */
  function pick(wal, tr) {
    wal.ny ??= {};
    wal.ny.s ??= {};
    const id = tr.ny ?? 'x';
    const n = wal.ny.s[id] ?? 0;
    if (n >= NY_SHOW.boxCap) return { reason: 'xcap', cap: NY_SHOW.boxCap };
    wal.ny.s[id] = n + 1;
    return { gain: id === HB_SHOW.id ? HB_SHOW.gain : NY_SHOW.boxGain, left: NY_SHOW.boxCap - n - 1 };
  }

  /** 心願大樹下領 2027 髮箍 */
  function claimHat(socket, player, wal, roomId) {
    if (!hatOn()) return { ok: false, reason: 'later' };
    if (!player?.vid || !wal || roomId !== 'forest_main') return { ok: false };
    if ((wal.outfits ?? []).includes(NY_HAT)) return { ok: false, reason: 'have' };
    api.grantOutfit(player.vid, NY_HAT, 'ny');
    api.bump('nyHat');
    return { ok: true, id: NY_HAT };
  }

  /** 拿起／收起仙女棒（同一個房間的人都看得到；離開活動期間就不能拿） */
  function spark(socket, player, roomId, rkey, data = {}) {
    if (!player) return { ok: false };
    const want = !!data.on;
    if (want) {
      if (!on()) return { ok: false, reason: 'later' };
      if (roomId !== 'forest_main' || Math.hypot(player.x - NY_BOX_XZ.x, player.z - NY_BOX_XZ.z) > NY_SPARK_R + 1.5) return { ok: false, reason: 'far' };
    }
    player.nys = want ? 1 : 0;
    if (rkey) api.io.to(rkey).emit('nySpark', { id: socket.id, on: player.nys });
    if (want) api.bump('nySpark');
    return { ok: true, on: player.nys };
  }

  /** 活動期間第一張繪馬：紅繩金邊、送迷你桌面煙火筒 */
  function onWish(player, wal, entry) {
    if (!on() || !player?.vid || !wal) return;
    wal.ny ??= {};
    if (wal.ny.w) return;
    wal.ny.w = 1;
    entry.ny = 1;
    setTimeout(() => api.grantGift(player.vid, NY_FURN), 1500);
    api.bump('nyWish');
  }

  return { tick, pick, claimHat, spark, onWish, on, hatOn, day, showing };
}
