/**
 * 🛒 熊老闆（作者 11/30）：每個分流一位，推著小攤車在幾個地方之間換來換去。
 *   從入口推著車走進來 → 走到擺攤的位置停下來收購 15～20 分鐘 → 推著車走回入口 → 換下一個地方
 * 名牌清楚寫「🛒 熊老闆」，不算在線人數。
 */
import { MER_ROOMS, MER_STAY, MER_SPEED } from '../src/game/merchant.js';
import { outfitCode } from '../src/game/outfits.js';
import { GOD_HAT } from '../src/game/cnyRed.js';
import { publicNpc } from './npc.js';

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const stayMs = () => (MER_STAY[0] + Math.random() * (MER_STAY[1] - MER_STAY[0])) * 60000;

/**
 * @param {object} api
 *   api.ch / api.room(id) / api.emit(roomId, ev, d) / api.emitAll(ev, d)（整個分流）
 */
export function createMerchant(api) {
  const n = {
    id: `npc-${api.ch}-bear`,
    npc: true,
    mc: 1,
    name: '🛒 熊老闆',
    sp: 2,
    fur: 4,
    rw: 0,
    ot: [outfitCode('beret_navy'), outfitCode('vest_berry')].filter(Boolean),
    room: null,
    x: 0,
    z: 0,
    ry: 0,
    a: 'idle',
    d: 0,
    e: 0,
    dirty: true,
    until: 0,
    phase: 'stay', // in 走進來／stay 擺攤／out 走出去
    spot: null,
  };

  /** 🧧 初五：換上財神帽、紅外套，推車到營火廣場待一整天；過了 0 點換回來 */
  const WEAR = n.ot;
  const GOD_WEAR = [outfitCode(GOD_HAT), outfitCode('cny_tang')].filter(Boolean);
  function setGod(on) {
    n.gd = on ? 1 : 0;
    n.ot = on ? GOD_WEAR : WEAR;
    enter('forest_main');
  }

  /** 面向房間中間（湖畔碼頭：面向岸上的步道） */
  const faceCenter = () => {
    const cz = n.room === 'lake_dock' ? 6.5 : 0;
    n.ry = Math.atan2(0 - n.x, cz - n.z);
  };

  function enter(room, quiet = false) {
    if (n.room && !quiet) {
      api.room(n.room)?.npcs.delete(n.id);
      api.emit(n.room, 'playerLeft', { id: n.id });
    }
    const sp = pick(MER_ROOMS[room].spots);
    n.room = room;
    n.spot = sp;
    n.dirty = true;
    if (quiet) {
      // 伺服器剛開：直接在攤位上（這時候還沒有人在線，io 也還沒建好）
      n.x = sp.x;
      n.z = sp.z;
      n.phase = 'stay';
      n.a = 'idle';
      n.until = Date.now() + stayMs();
      faceCenter();
      api.room(room).npcs.set(n.id, n);
      // 12/4：熊老闆 0 點才開張時，大家早就在線上 → 要告訴已經在那裡的人「熊老闆來了」，不然要重新進來才看得到
      try {
        api.emit(room, 'playerJoined', publicNpc(n));
        api.emitAll('merchantAt', { room });
      } catch {
        /* 伺服器剛開、還沒有連線 */
      }
      return;
    }
    n.x = sp.gate.x;
    n.z = sp.gate.z;
    n.phase = 'in';
    n.a = 'walk';
    n.ry = Math.atan2(sp.x - n.x, sp.z - n.z);
    api.room(room).npcs.set(n.id, n);
    api.emit(room, 'playerJoined', publicNpc(n));
    api.emitAll('merchantAt', { room });
    console.log(`[熊老闆] 分流 ${api.ch} → ${MER_ROOMS[room].zh}`);
  }

  /** 往 to 走一步；到了回傳 true */
  function stepTo(to, dt) {
    const dx = to.x - n.x, dz = to.z - n.z;
    const dist = Math.hypot(dx, dz);
    const step = MER_SPEED * dt;
    n.dirty = true;
    if (dist <= step) {
      n.x = to.x;
      n.z = to.z;
      return true;
    }
    n.x += (dx / dist) * step;
    n.z += (dz / dist) * step;
    n.ry = Math.atan2(dx, dz);
    return false;
  }

  function update(dt) {
    if (!!api.god?.() !== !!n.gd) setGod(!n.gd);
    if (n.phase === 'in') {
      if (stepTo(n.spot, dt)) {
        n.phase = 'stay';
        n.a = 'idle';
        n.until = Date.now() + stayMs();
        faceCenter();
      }
    } else if (n.phase === 'stay') {
      if (Date.now() >= n.until && !n.gd) {
        n.phase = 'out';
        n.a = 'walk';
        n.dirty = true;
      }
    } else if (n.phase === 'out') {
      if (stepTo(n.spot.gate, dt)) enter(pick(Object.keys(MER_ROOMS).filter((r) => r !== n.room)));
    }
  }

  enter(MER_ROOMS[process.env.MER_ROOM] ? process.env.MER_ROOM : pick(Object.keys(MER_ROOMS)), true); // MER_ROOM：本機測試用
  if (process.env.MER_STAY_SEC) n.until = Date.now() + Number(process.env.MER_STAY_SEC) * 1000; // 本機測試：很快就換地方
  return { n, update, remove: () => n.room && api.room(n.room)?.npcs.delete(n.id) };
}
