/**
 * 🏕️ 12/5「你不在的時候⋯」＋ ✉️ 漂流瓶回信（規範第 14 條：新功能放獨立檔案，index.js 只留接線）
 *
 * 📬 我的信箱（12/27 作者「有一個地方收納」；原本叫「你不在的時候⋯」，上線一條一條跳）
 *   別人對他做的事記在 players[vid].ib（在不在線都記），上線、有新的就送 inbox { n 幾件沒看過 }；打開信箱 inboxInfo → 全部，ibs＝上次打開的時間
 *   k：visit 來過帳篷、like 按讚、note 留言本／郵筒、dine 吃了餐桌上的料理、water 幫菜園澆水、
 *      bottle 漂流瓶被按愛心、noteRe 主人回覆了我的留言（r＝哪一則）、reply 漂流瓶收到回信（y＝原本的信）
 *   留言類最多 IB_MSG 筆、帳篷類最多 IB_TENT 筆，留 IB_DAYS 天；帳篷類同一個人同一天只記一次、同一天合成一則
 *   留言、回覆的字從留言本拿最新的（主人改了、刪了，信箱跟著變）；作者回信從 support 拿，不另外存
 *   名字顯示時才用 vid 查（改名也會是新名字）
 *
 * 漂流瓶回信（作者 12/5「漂流瓶可以回應比較好」）
 *   撈到信的人可以回一句話給寫信的人（只有寫信的人看得到）
 *   只有真的撈到這封信的人能回；同一封一人一次；每人每天最多 REPLY_DAY 封；禁言中不能回；同一個連線 10 秒一封
 *   寫信的人在線上 → 馬上跳；不在 → 進「你不在的時候⋯」。回信存在 b.rps（最近 20 則，/admin 看得到）
 */
export const IB_MSG = 30;
export const IB_TENT = 40;
export const IB_DAYS = 14;
const TENT = ['visit', 'like', 'water', 'dine', 'flower']; // flower：從門口花車拿走一朵花（5/1）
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
 * @param {(d?: Date) => string} api.dayKey
 * @param {(vid: string) => any[]} api.notesOf 他的留言本
 * @param {(vid: string) => any[]} api.supportOf 作者回過他的信
 */
export function createAway(api) {
  const { players, bottles } = api;

  /** 舊的「你不在的時候」（aw）搬進信箱 */
  const boxOf = (w) => {
    if (w.aw) {
      w.ib = [...(w.ib ?? []), ...w.aw];
      delete w.aw;
    }
    return (w.ib ??= []);
  };
  const push = (vid, more) => {
    const n = rows(vid).filter((x) => x.new).length;
    for (const s of api.socketsOf(vid)) s.emit('inbox', { n, ...more });
  };

  /** 記一筆；r＝哪一則留言（那則的時間） */
  function log(owner, k, from, x, y, r) {
    if (!owner || !from || owner === from || !players[owner]) return;
    const w = players[owner];
    if (w.blk?.includes(from)) return; // 🚫 封鎖的人：不進信箱、不亮紅點
    const ib = boxOf(w);
    const tent = TENT.includes(k);
    const d = api.dayKey();
    if (tent && k !== 'dine' && ib.some((e) => e.k === k && e.v === from && api.dayKey(new Date(e.at)) === d)) return;
    const e = { k, v: from, at: Date.now() };
    if (x != null) e.x = String(x).slice(0, 60);
    if (y != null) e.y = String(y).slice(0, 20);
    if (r) e.r = r;
    ib.push(e);
    const same = ib.filter((q) => TENT.includes(q.k) === tent);
    if (same.length > (tent ? IB_TENT : IB_MSG)) ib.splice(ib.indexOf(same[0]), 1);
    api.saveJson('players.json', players);
    push(owner);
  }

  /** ↩️ 12/27 主人回覆留言：讓留言的人知道（只有第一次回；之後改字、拿掉，信箱會自己跟著變） */
  function noteRe(owner, to, r, text, first) {
    if (!to || to === owner || !players[to] || !text || !first) return;
    for (const s of api.socketsOf(to)) s.emit('noteRe', { name: api.nameOfVid(owner), text });
    log(to, 'noteRe', owner, text, null, r);
  }

  /** 信箱裡的每一列（新的在前面）；new＝還沒看過 */
  function rows(vid) {
    const w = players[vid];
    if (!w) return [];
    const now = Date.now();
    const seen = w.ibs ?? 0;
    const ib = boxOf(w);
    const keep = ib.filter((e) => now - e.at < (e.at > seen ? 2 : 1) * IB_DAYS * 86400e3); // 沒看過的多留一倍
    if (keep.length !== ib.length) w.ib = keep;
    const out = [];
    const group = new Map();
    for (const e of keep) {
      const n = api.nameOfVid(e.v) || '?';
      const fresh = e.at > seen;
      if (TENT.includes(e.k) || e.k === 'bottle' || e.k === 'egg') {
        const d = api.dayKey(new Date(e.at));
        const id = e.k === 'bottle' ? `b${d}${e.x}` : e.k === 'egg' ? `e${d}` : d; // egg：彩蛋節藏的蛋被找到（3/26～28），同一天合成一則
        let g = group.get(id);
        if (!g) group.set(id, (g = e.k === 'bottle' ? { k: 'bottle', x: e.x ?? '', names: [] } : e.k === 'egg' ? { k: 'egg', names: [], n: 0 } : { k: 'tent' })), out.push(g);
        g.at = e.at;
        g.new ||= fresh;
        if (e.k === 'dine') (g.dine ??= []).push({ n, x: e.x ?? '' });
        else {
          if (e.k === 'egg') g.n++;
          const L = e.k === 'bottle' || e.k === 'egg' ? g.names : (g[e.k] ??= []);
          if (!L.includes(n)) L.push(n);
        }
        continue;
      }
      const o = { k: e.k, n, at: e.at, x: e.x ?? '', new: fresh };
      if (e.k === 'note' || e.k === 'noteRe') {
        const book = api.notesOf(e.k === 'note' ? vid : e.v);
        const note = e.r && book.find((q) => q.at === e.r);
        if (e.r && !note && (book.length < 30 || e.r > book[0].at)) continue; // 刪掉了（留言本滿 30 則、太舊被擠掉的照樣留著）
        if (e.k === 'noteRe') {
          if (note && !note.re) continue; // 主人拿掉回覆了
          if (note) o.x = note.re.t;
        } else Object.assign(o, { r: e.r, can: !!note, re: note?.re && { t: note.re.t } });
      }
      out.push(o);
    }
    for (const q of api.supportOf(vid)) if (now - q.reAt < IB_DAYS * 86400e3 || !q.seen) out.push({ k: 'sup', at: q.reAt ?? q.at, x: q.re.slice(0, 80), new: !q.seen });
    return out.sort((p, q) => q.at - p.at);
  }

  /** 登入時叫：5 秒後說有幾件新的 */
  function deliver(socket, vid) {
    setTimeout(() => {
      if (!socket.connected || !players[vid]) return;
      const L = rows(vid).filter((x) => x.new);
      socket.emit('inbox', { n: L.length, hello: 1 });
    }, 5000);
  }
  /** 打開信箱：全部看過了 */
  function open(vid) {
    const list = rows(vid);
    if (!players[vid]) return { ok: false };
    if (list.some((x) => x.new)) {
      players[vid].ibs = Date.now();
      api.seeSupport(vid);
      api.saveJson('players.json', players);
      push(vid);
    }
    return { ok: true, rows: list };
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
    const last = (b) => b.rps?.at(-1)?.at ?? b.at; // 剛有人回信的排最上面
    const mine = bottles
      .filter((b) => b.v === player.vid)
      .slice(-30)
      .sort((p, q) => last(q) - last(p))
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

  return { log, noteRe, push, deliver, open, bottleReply, myBottles, keep };
}
