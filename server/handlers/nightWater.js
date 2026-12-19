/**
 * 🔦 夜間照水（12/25；規則在 src/game/aquatic.js）
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   每一區（分流）的湖畔碼頭一份清單 c.nw = [{ k, id, x, z, exp }]，大家看到同一批，先到先撈
 *   tick()                 每 5 秒：晚上、湖畔有人才冒；過期的離開；有變化就廣播 'nightWater'
 *   view(c)                給前端的清單 { list: [[k, id, x, z]], on }
 *   pick(c, wal, vid, p, k, d) → { err } 或 { id, count, first, gain, rare }（🪼 水母要先 hold、d.ok 撈中才給；沒撈中就散掉）
 *   hold(c, vid, p, k)      🪼 12/13 開始撈水母：留給這個人 JELLY_HOLD_MS，別人看到「撈撈中」
 *   let(c, vid, k)          🪼 撈到一半放棄：放開，水母留著給別人（走掉、斷線、時間到由 tick 放開）
 *   torch(p, on)            開關手電筒 → 回傳要不要廣播（只是畫面：別人看得到你的光，撈還是要自己開燈）
 */
import { tideNow, OYSTER_POSTS } from '../../src/game/tidal.js'; // 🦪 12/25 潮間帶
import { GATHER_SPOTS } from '../../src/game/gathering.js';
import { shrimpOpen } from '../../src/game/shrimpPond.js'; // 🦐 蝦池開了，螃蟹不冒在池子湖那側的座位前
import { nightWaterOn, nwPick, nwSpotFree, CAGE_SPOTS, nwSpeed, nwMax, NW_LIFE, NW_EVERY, NW_NEAR, AQUA_FIRST_GAIN, AQUA_BY_ID, jellyNet, JELLY_HOLD_MS, JELLY_MIN_MS } from '../../src/game/aquatic.js';

export function createNightWater({ channels, io, key, players, saveJson, discover, giveTo }) {
  let seq = 0;
  const ROOM = 'lake_dock';
  const LAKE_FIXED = [...GATHER_SPOTS.filter((s) => s.room === ROOM).flatMap((s) => (s.mv ? [s, { x: s.mv[0], z: s.mv[1] }] : [s])), ...CAGE_SPOTS, ...OYSTER_POSTS.map(([x, z]) => ({ x, z })), { x: -7.6, z: 2.3 }]; // 石頭、貝殼、蜆仔點、籠子木樁、🦪 潮間帶木樁、工具攤
  /** torches：湖畔開著手電筒的人（socket id；作者 12/12「旁邊的玩家看得到嗎」→ 大家看得到彼此的光） */
  const view = (c) => ({ on: nightWaterOn(), list: (c.nw ?? []).map((x) => [x.k, x.id, x.x, x.z, x.hold && x.hold.until > Date.now() ? 1 : 0]), torches: [...(c.rooms.get(ROOM)?.players ?? [])].filter(([, p]) => p.torch).map(([id]) => id) });
  const send = (c) => io.to(key(c.ch, ROOM)).emit('nightWater', view(c));

  function tick() {
    const on = nightWaterOn();
    const now = Date.now();
    for (const c of channels.values()) {
      const n = c.rooms.get(ROOM)?.players.size ?? 0;
      const list = (c.nw ??= []);
      let changed = false;
      // 天亮了、沒人了：全部離開
      if ((!on || !n) && list.length) {
        c.nw = [];
        c.nwNext = 0;
        if (n) send(c);
        continue;
      }
      if (!on || !n) continue;
      const keep = list.filter((x) => x.exp > now);
      if (keep.length !== list.length) (c.nw = keep), (changed = true);
      // 🪼 12/13 作者：撈到一半的人走掉、斷線、時間到 → 放開，旁邊的人可以接手（「撈撈中」牌子也拿掉）
      const here = new Set([...(c.rooms.get(ROOM)?.players.values() ?? [])].map((p) => p.vid));
      for (const x of c.nw) if (x.hold && (x.hold.until <= now || !here.has(x.hold.vid))) delete x.hold, (changed = true);
      if (!c.nwNext) c.nwNext = now + 5000 + Math.random() * 10000; // 一進來不用等太久
      else if (c.nw.length < nwMax(n) && now >= c.nwNext) {
        const it = nwPick(n);
        // 不跟垃圾、採集點、籠子木樁、其他螃蟹水母擠在一起（作者 12/11）
        const p = nwSpotFree(it.type, { trash: c.trash?.shore ?? [], spots: LAKE_FIXED, live: c.nw, block: (p) => p.z > 2.6 && p.x > 0.6 && p.x < 11.6 && shrimpOpen() }, Math.random, tideNow().low); // 🦪 退水時水母不冒在變成濕沙的地方
        if (p) {
          c.nw.push({ k: ++seq, id: it.id, ...p, exp: now + (NW_LIFE[0] + Math.random() * (NW_LIFE[1] - NW_LIFE[0])) * 1000 });
          c.nwNext = now + ((NW_EVERY[0] + Math.random() * (NW_EVERY[1] - NW_EVERY[0])) * 1000) / nwSpeed(n);
          changed = true;
        } else c.nwNext = now + 5000;
      }
      if (changed) send(c);
    }
  }

  const isJelly = (x) => AQUA_BY_ID[x.id]?.type === 'jelly';
  const heldByOther = (x, vid) => x.hold && x.hold.vid !== vid && x.hold.until > Date.now();

  function hold(c, vid, p, k) {
    if (!nightWaterOn()) return { err: 'day' };
    const x = c?.nw?.find((o) => o.k === k);
    if (!x || !isJelly(x)) return { err: 'gone' };
    if (!(Math.hypot(p.x - x.x, p.z - x.z) <= NW_NEAR + 2)) return { err: 'far' };
    if (heldByOther(x, vid)) return { err: 'busy' };
    const now = Date.now();
    x.hold = { vid, at: now, until: now + JELLY_HOLD_MS };
    x.exp = Math.max(x.exp, x.hold.until + 2000); // 撈到一半不會剛好游走
    send(c);
    return { id: x.id, ...jellyNet(x.id) };
  }

  /** 🪼 撈到一半按 ✕ 放棄：水母留著、放開給別人撈 */
  function let_(c, vid, k) {
    const x = c?.nw?.find((o) => o.k === k);
    if (!x?.hold || x.hold.vid !== vid) return false;
    delete x.hold;
    send(c);
    return true;
  }

  function pick(c, wal, vid, p, k, d = {}) {
    if (!nightWaterOn()) return { err: 'day' };
    const x = c?.nw?.find((o) => o.k === k);
    if (!x) return { err: 'gone' };
    if (!(Math.hypot(p.x - x.x, p.z - x.z) <= NW_NEAR + 2)) return { err: 'far' }; // 還沒送過位置（NaN）也算太遠
    if (isJelly(x)) {
      // 🪼 要自己先開始撈（hold），撈中才算；沒撈中（或太快、留太久）水母就散掉
      if (heldByOther(x, vid)) return { err: 'busy' };
      if (x.hold?.vid !== vid) return { err: 'gone' };
      const ok = d.ok === true && Date.now() - x.hold.at >= jellyNet(x.id).need * JELLY_MIN_MS && Date.now() <= x.hold.until + 3000;
      c.nw = c.nw.filter((o) => o !== x);
      send(c);
      if (!ok) return { err: 'escaped' };
    } else {
      c.nw = c.nw.filter((o) => o !== x);
      send(c);
    }
    const first = discover(wal, x.id); // 先記圖鑑再放進籃子（gdex 還沒建的人會從籃子補，順序反了第一次就不算）
    wal.bk ??= {};
    wal.bk[x.id] = (wal.bk[x.id] ?? 0) + 1;
    let gain = 0;
    if (first) {
      gain = AQUA_FIRST_GAIN[AQUA_BY_ID[x.id]?.rarity] ?? 2;
      giveTo(vid, gain, 'aqua');
    }
    saveJson('players.json', players);
    return { id: x.id, count: wal.bk[x.id], first, gain, rare: isJelly(x) && AQUA_BY_ID[x.id]?.rarity >= 3 };
  }

  function torch(p, on) {
    const v = !!on && nightWaterOn();
    if (!!p.torch === v) return false;
    p.torch = v;
    return true;
  }

  return { tick, view, pick, hold, let: let_, torch };
}
