/**
 * 🏕️ 12/5「你不在的時候⋯」＋ ✉️ 漂流瓶回信（規範第 14 條：新功能放獨立檔案，index.js 只留接線）
 *
 * 你不在的時候⋯
 *   主人不在線時，別人對他做的事先記下來（players[vid].aw），下次進來 5 秒後送 awayNews，送出去才清掉
 *   k：visit 來過帳篷、like 按讚、note 留言本／郵筒、dine 吃了餐桌上的料理、water 幫菜園澆水、
 *      bottle 漂流瓶被按愛心、noteRe 主人回覆了我的留言（r＝哪一則）、reply 漂流瓶收到回信（y＝原本的信）
 *   只記人不在的時候（在線上本來就有即時提示）；最多 AWAY_MAX 筆、AWAY_DAYS 天前的不顯示；
 *   名字顯示時才用 vid 查（改名也會是新名字）
 *
 * 漂流瓶回信（作者 12/5「漂流瓶可以回應比較好」）
 *   撈到信的人可以回一句話給寫信的人（只有寫信的人看得到）
 *   只有真的撈到這封信的人能回；同一封一人一次；每人每天最多 REPLY_DAY 封；禁言中不能回；同一個連線 10 秒一封
 *   寫信的人在線上 → 馬上跳；不在 → 進「你不在的時候⋯」。回信存在 b.rps（最近 20 則，/admin 看得到）
 */
export const AWAY_MAX = 40;
export const AWAY_DAYS = 30;
export const REPLY_LEN = 40;
export const REPLY_DAY = 5;
const REPLY_GAP = 10000;
/** 📜 最多收藏幾封別人的信 */
const KEEP_MAX = 30;

/**
 * @param {object} api
 * @param {Record<string, any>} api.players 錢包（players.json）
 * @param {any[]} api.bottles 漂流瓶
 * @param {(vid: string) => any[]} api.socketsOf
 * @param {(vid: string) => string} api.nameOfVid
 * @param {(file: string, data: any) => void} api.saveJson
 * @param {() => void} api.saveBottles
 * @param {(vid: string, kind: string) => any} api.banOf
 * @param {() => string} api.dayKey
 */
export function createAway(api) {
  const { players, bottles } = api;

  /** 記一筆（主人在線上就不記） */
  function log(owner, k, from, x, y) {
    if (!owner || !from || owner === from || !players[owner] || api.socketsOf(owner).length) return;
    const w = players[owner];
    w.aw ??= [];
    const e = { k, v: from, at: Date.now() };
    if (x != null) e.x = String(x).slice(0, 40);
    if (y != null) e.y = String(y).slice(0, 20);
    w.aw.push(e);
    if (w.aw.length > AWAY_MAX) w.aw = w.aw.slice(-AWAY_MAX);
    api.saveJson('players.json', players);
  }

  /**
   * ↩️ 12/27 主人回覆留言：讓留言的人知道。r＝那則留言的時間
   *   在線上 → 馬上跳（只有第一次回才跳，之後改字不再吵）；不在 → 寫進「你不在的時候⋯」，主人又改、拿掉就跟著改
   */
  function noteRe(owner, to, r, text, first) {
    const w = to && to !== owner && players[to];
    if (!w) return;
    const old = w.aw?.find((e) => e.k === 'noteRe' && e.r === r && e.v === owner);
    if (old) {
      if (text) old.x = text;
      else w.aw = w.aw.filter((e) => e !== old);
      return api.saveJson('players.json', players);
    }
    if (!text || !first) return;
    const on = api.socketsOf(to);
    for (const s of on) s.emit('noteRe', { name: api.nameOfVid(owner), text });
    if (on.length) return;
    log(owner === to ? null : to, 'noteRe', owner, text);
    const e = w.aw?.at(-1);
    if (e?.k === 'noteRe') Object.assign(e, { r, x: text });
  }

  /** 整理成小卡要的樣子：{ visit: [名字], like: [名字], note: [{n,x}], dine: [{n,x}], water: [名字], bottle: [{n,x}], reply: [{n,x,y}] } */
  function view(w) {
    const cut = Date.now() - AWAY_DAYS * 86400e3;
    const list = (w?.aw ?? []).filter((e) => e.at > cut);
    if (!list.length) return null;
    const out = {};
    for (const e of list) {
      const n = api.nameOfVid(e.v);
      const g = (out[e.k] ??= []);
      if (e.k === 'reply') g.push({ n, x: e.x ?? '', y: e.y ?? '' });
      else if (e.k === 'note' || e.k === 'noteRe' || e.k === 'bottle' || e.k === 'dine') g.push({ n, x: e.x ?? '' });
      else if (!g.includes(n)) g.push(n);
    }
    return out;
  }

  /** 登入時叫：5 秒後送小卡（送出去才清掉；那時已經斷線就留到下次） */
  function deliver(socket, wal) {
    if (!wal?.aw?.length) return;
    setTimeout(() => {
      if (!socket.connected || !wal.aw?.length) return;
      const v = view(wal);
      delete wal.aw;
      api.saveJson('players.json', players);
      if (v) socket.emit('awayNews', v);
    }, 5000);
  }

  /** socket.on('bottleReply')：player、wal 是這個連線現在的玩家和錢包 */
  function bottleReply(socket, player, wal, data = {}, ack) {
    const b = bottles.find((x) => x.k === Number(data.k));
    if (!b || !player?.vid || !wal || b.v === player.vid) return ack?.({ ok: false });
    if (!(b.rv ?? []).includes(player.vid)) return ack?.({ ok: false });
    if (api.banOf(player.vid, 'mute')) return ack?.({ ok: false, reason: 'muted' });
    const text = String(data.text ?? '').replace(/\s+/g, ' ').trim().slice(0, REPLY_LEN);
    if (!text) return ack?.({ ok: false, reason: 'empty' });
    b.rp ??= [];
    if (b.rp.includes(player.vid)) return ack?.({ ok: false, reason: 'done' });
    const d0 = api.dayKey();
    if (wal.brd?.d !== d0) wal.brd = { d: d0, n: 0 };
    if (wal.brd.n >= REPLY_DAY) return ack?.({ ok: false, reason: 'day' });
    const now = Date.now();
    if (now - (socket.data.lastBottleReply ?? 0) < REPLY_GAP) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.lastBottleReply = now;
    wal.brd.n++;
    b.rp.push(player.vid);
    (b.rps ??= []).push({ v: player.vid, t: text, at: now });
    if (b.rps.length > 20) b.rps.shift();
    api.saveBottles();
    api.saveJson('players.json', players);
    const orig = b.text.slice(0, 16);
    if (players[b.v]) players[b.v].bnew = 1; // 📜 背包「漂流瓶」分頁亮紅點
    for (const s2 of api.socketsOf(b.v)) s2.emit('bottleReply', { name: player.name, text: orig, reply: text });
    log(b.v, 'reply', player.vid, text, orig);
    ack?.({ ok: true });
  }

  /**
   * 📜 我的漂流瓶（作者 12/15）：自己丟過的信（愛心數、回信）＋收藏的別人的信
   *   回信內容本來就記在 b.rps（最多 20 則）；收藏存在 wal.bkp（複製一份，原本的瓶子被清掉也還在，最多 KEEP_MAX）
   */
  function myBottles(player, wal) {
    if (!player?.vid || !wal) return { ok: false };
    const mine = bottles
      .filter((b) => b.v === player.vid)
      .slice(-30)
      .reverse()
      .map((b) => ({ k: b.k, text: b.text, at: b.at, hearts: (b.hv ?? []).length, read: b.read ?? 0, rps: (b.rps ?? []).map((r) => ({ n: api.nameOfVid(r.v) || '?', t: r.t, at: r.at })) }));
    const kept = wal.bkp ?? [];
    delete wal.bnew;
    return { ok: true, mine, kept };
  }
  /** 收藏撿到的信（op: 'del' 拿掉） */
  function keep(player, wal, data = {}) {
    if (!player?.vid || !wal) return { ok: false };
    const k = Number(data.k);
    wal.bkp ??= [];
    if (data.op === 'del') {
      wal.bkp = wal.bkp.filter((x) => x.k !== k);
      api.saveJson('players.json', players);
      return { ok: true, kept: wal.bkp };
    }
    const b = bottles.find((x) => x.k === k);
    if (!b || b.v === player.vid || !(b.rv ?? []).includes(player.vid)) return { ok: false };
    if (wal.bkp.some((x) => x.k === k)) return { ok: true, kept: wal.bkp };
    if (wal.bkp.length >= KEEP_MAX) return { ok: false, reason: 'full' };
    wal.bkp.push({ k, text: b.text, name: api.nameOfVid(b.v) || b.name || '', at: b.at });
    api.saveJson('players.json', players);
    return { ok: true, kept: wal.bkp };
  }

  return { log, noteRe, view, deliver, bottleReply, myBottles, keep };
}
