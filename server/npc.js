/**
 * 營地居民（電腦角色）：讓營地有生活感。
 *
 * 原則（誠實、不騙人）：
 *   - 名牌清楚標示「🏕️ 營地居民」，畫面上一看就知道不是真人
 *   - 不算在線人數、不出現在統計
 *   - 不留言、不掛繪馬、不疊石頭、不掛裝飾、釣到魚也不上排行或湖畔動態
 *   - 只做「看得到的日常」：添柴、烤棉花糖、打盹、看星星、參拜、釣魚、在各地點走動
 *
 * 由伺服器統一模擬，所以同一個分流的每個人看到的居民都一樣。
 */

import { POND, pondQ, pondLocal, pondWorld } from '../src/game/pondShape.js';
import { ENTRANCE_POS } from '../src/game/entrances.js';

const polar = (a, r) => ({ x: Math.sin(a) * r, z: Math.cos(a) * r });
const rand = (a, b) => a + Math.random() * (b - a);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const faceTo = (from, to) => Math.atan2(to.x - from.x, to.z - from.z);
const jitter = (p, r = 0.4) => ({ x: p.x + rand(-r, r), z: p.z + rand(-r, r) });

/** 各地點的位置（與前端各房間的配置對應） */
const FIRE = { x: 0, z: 0 };
const DOCK_ROOT = { x: 0, z: 3.0 }; // 湖畔碼頭：碼頭和岸邊接起來的地方（前端 lakeRoom.js 碼頭從 z=2.6 伸到 -6.2）
const PLACES = {
  forest_main: {
    // 添柴火：只在火邊待一下下（挑沒有玩家的位置），添完就回自己的地方
    fireSeat: () => polar(rand(0, Math.PI * 2), 3.3), // 圓木外面（不走進圓木之間；11/28 外面多一圈圓木（離火 2.6），從 2.7 往外挪）
    // 每個居民在外圍有自己的固定位置（不佔玩家的座位、不擠在營火邊）
    own: {
      oak: polar(0.11, 5.6), // 撿柴的小橡：往祈福處的小路旁
      pudding: polar(-0.89, 5.5), // 愛睡的布丁：石塔花園前的草地打盹
      lulu: polar(-0.44, 5.6), // 看星星的露露
      song: polar(-2.69, 5.6), // 守林人阿松
    },
    shrine: () => jitter(polar(-0.15, 11.2), 0.5),
    board: () => jitter(polar(2.35, 3.6), 0.2),
    tree: () => jitter(polar(0.5, 6.7), 0.6),
    cairns: () => jitter(polar(-0.66, 8.4), 0.6),
    meadow: () => pick([polar(-0.44, 5.6), polar(-2.74, 7), polar(2.06, 7), polar(-0.99, 6.2), polar(0.11, 5.6)]),
    // 入口前 0.5 公尺（入口位置和前端共用 entrances.js）
    gate: {
      lake_dock: ENTRANCE_POS.lake_dock(-0.5),
      treehouse_music: ENTRANCE_POS.treehouse_music(-0.5),
      tent_social: ENTRANCE_POS.tent_social(-0.5),
    },
  },
  lake_dock: {
    spawn: { x: 0, z: 6 },
    gate: { forest_main: { x: 0, z: 7.6 } },
    fishSpots: [
      { x: 0, z: -5.6, face: Math.PI },
      { x: -2.6, z: 2.5, face: Math.PI },
      { x: 3.0, z: 2.6, face: Math.PI },
      { x: -5.2, z: 2.4, face: Math.PI },
    ],
    stroll: () => ({ x: rand(-6, 6), z: rand(3.6, 7) }),
  },
  treehouse_music: {
    spawn: { x: 0, z: 2.6 },
    gate: { forest_main: { x: 0, z: 3.4 } },
    spots: () => pick([{ x: 1.2, z: -1.0 }, { x: -1.7, z: 0.4 }, { x: 0.6, z: 1.6 }, { x: -1.0, z: -1.9 }, { x: 2.6, z: 0.6 }]),
  },
  tent_social: {
    spawn: { x: 0, z: 3.4 },
    gate: { forest_main: { x: 0, z: 3.9 } },
    seat: () => polar(rand(0, Math.PI * 2), 1.7),
  },
};
/** 從森林走進子房間後，在子房間的出生點出現；回森林時在入口前出現 */
const FOREST_RETURN = {
  lake_dock: ENTRANCE_POS.lake_dock(-2.4),
  treehouse_music: ENTRANCE_POS.treehouse_music(-2.4),
  tent_social: ENTRANCE_POS.tent_social(-2.4),
};

/** 居民名單：每個人有自己喜歡的地點和事情 */
// 11/07 作者：居民有點煩，只留看星星和添柴火兩位，而且少走動（也省伺服器流量）。
// 阿樂、布丁、咪咪、阿松先拿掉（翻譯和程式都還在，要加回來只要放回這個清單）。
export const RESIDENTS = [
  { key: 'oak', name: '撿柴的小橡', sp: 0, fur: 1, home: 'forest_main', likes: ['wood', 'nap', 'nap'], calm: true },
  { key: 'lulu', name: '看星星的露露', sp: 3, fur: 0, home: 'forest_main', likes: ['stars'], calm: true },
];

const WALK_SPEED = 1.25;
/** 🪵 營火圓木座位最外緣（fireSeats.js：內圈離火 1.56～1.9、11/28 加的外圈 2.58～2.62、半徑到 0.31）＋身體，直線擦到這圈就要繞 */
const LOG_RING = 3.05;
const AROUND_R = 3.4;

/**
 * 建立一個分流的居民。
 * @param {object} api 伺服器提供的工具
 *   api.ch                   分流編號
 *   api.room(id)             取得房間 { players: Map, npcs: Map }
 *   api.emit(roomId, ev, d)  通知某個房間
 *   api.addWood(npc)         添柴（伺服器更新火勢並通知）
 *   api.packFish()           隨機一條小魚（給「舉魚」的畫面用，不上排行）
 */
export function createResidents(api) {
  const list = RESIDENTS.map((def) => {
    const n = {
      id: `npc-${api.ch}-${def.key}`,
      npc: true,
      def,
      name: `🏕️ ${def.name}`,
      fur: def.fur,
      sp: def.sp,
      rw: 0,
      room: def.home,
      x: 0,
      z: 0,
      ry: 0,
      a: 'idle',
      d: 0,
      e: 0,
      dirty: true,
      plan: [],
      step: null,
      wait: rand(0, 4),
    };
    const start = def.home === 'forest_main' ? PLACES.forest_main.own[def.key] ?? PLACES.forest_main.meadow() : PLACES[def.home].spawn;
    n.x = start.x;
    n.z = start.z;
    api.room(n.room).npcs.set(n.id, n);
    return n;
  });

  /** 自己的固定位置（在外圍）；沒有的話挑一個草地 */
  const ownSpot = (n) => jitter(PLACES.forest_main.own[n.def.key] ?? PLACES.forest_main.meadow(), 0.25);
  /** 挑一個 2 公尺內沒有玩家的位置（試幾次都有人就用最後一個） */
  function freeSpot(n, make) {
    let p = make();
    for (let i = 0; i < 8; i++) {
      let near = false;
      for (const h of api.room(n.room).players.values()) if (Math.hypot(h.x - p.x, h.z - p.z) < 2) near = true;
      if (!near) return p;
      p = make();
    }
    return p;
  }

  /** 從 A 走到 B：在森林裡，路線會繞過營火 */
  function route(n, to) {
    const pts = [];
    // 湖畔碼頭：碼頭伸進湖裡，碼頭上和岸上之間一定要先走到碼頭根部，不能斜斜穿過湖面
    if (n.room === 'lake_dock') {
      const onDock = (p) => p.z < 2.0 && Math.abs(p.x) < 1.4;
      if (onDock(n) !== onDock(to)) pts.push({ x: DOCK_ROOT.x, z: DOCK_ROOT.z });
    }
    pts.push(to);
    return pts.map((p) => ({ type: 'go', to: p }));
  }

  /** 🪵 森林裡從現在的位置走到 to：直線會擦到營火、圓木那圈，就回傳沿著圓木外面繞的轉折點（出發當下才算，位置才準） */
  function aroundFire(n, to) {
    const pts = [];
    {
      const ax = n.x, az = n.z;
      const dx = to.x - ax, dz = to.z - az;
      const len2 = dx * dx + dz * dz || 1;
      const u = Math.max(0, Math.min(1, -(ax * dx + az * dz) / len2));
      const cx = ax + dx * u, cz = az + dz * u;
      // 🪵 作者 11/24：居民去添柴常卡在圓木座位那圈 → 圓木最外緣約 2.25 公尺，直線會擦進去就沿著圓木外面（2.8）繞
      if (Math.hypot(cx, cz) < LOG_RING) {
        const a0 = Math.atan2(ax, az);
        let span = Math.atan2(to.x, to.z) - a0;
        while (span > Math.PI) span -= Math.PI * 2;
        while (span < -Math.PI) span += Math.PI * 2;
        const r0 = Math.max(AROUND_R, Math.hypot(ax, az));
        const steps = Math.max(1, Math.ceil(Math.abs(span) / 0.5));
        for (let i = 1; i < steps; i++) pts.push(polar(a0 + (span * i) / steps, Math.min(r0, AROUND_R + 0.4)));
      }
    }
    return pts;
  }

  /** 從 A 到 B 若會經過湖：回傳沿著湖岸外圈的轉折點 */
  function aroundPond(a, b) {
    let hits = false;
    for (let i = 1; i < 20; i++) {
      const u = i / 20;
      if (pondQ(a.x + (b.x - a.x) * u, a.z + (b.z - a.z) * u, 0.7) < 1) {
        hits = true;
        break;
      }
    }
    if (!hits) return [];
    const ang = (p) => {
      const [lp, lq] = pondLocal(p.x, p.z);
      return Math.atan2(lq / POND.b, lp / POND.a);
    };
    const t0 = ang(a);
    let t1 = ang(b);
    // 兩個方向都算，避開靠營火那一側（湖和營火之間比較窄），除非另一邊遠很多
    let d = t1 - t0;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    const other = d > 0 ? d - Math.PI * 2 : d + Math.PI * 2;
    const passesFire = (span) => {
      for (let i = 1; i < 10; i++) if (Math.sin(t0 + (span * i) / 10) < -0.8) return true;
      return false;
    };
    const span = passesFire(d) && !passesFire(other) && Math.abs(other) < Math.abs(d) * 2.2 ? other : d;
    const steps = Math.max(2, Math.ceil(Math.abs(span) / 0.45));
    const out = [];
    for (let i = 1; i < steps; i++) {
      const th = t0 + (span * i) / steps;
      const [x, z] = pondWorld(Math.cos(th) * (POND.a + 1.1), Math.sin(th) * (POND.b + 1.0));
      out.push({ x, z });
    }
    return out;
  }

  const act = (a, min, max, extra = {}) => ({ type: 'act', a, t: rand(min, max), ...extra });

  /** 換到另一個房間：走到入口 → 消失 → 在新房間出現 */
  function travel(n, to) {
    const gate = PLACES[n.room].gate?.[to];
    if (!gate) return [];
    return [...route(n, gate), { type: 'room', to }];
  }

  /** 依喜好挑下一件事 */
  function nextPlan(n) {
    const F = PLACES.forest_main;
    const like = pick(n.def.likes);
    // 不在家：做完一兩件事就回家
    if (n.room !== n.def.home && Math.random() < 0.35) {
      return n.room === 'forest_main' ? travel(n, n.def.home) : travel(n, 'forest_main');
    }
    if (n.room === 'forest_main') {
      switch (like) {
        case 'wood': {
          // 走到火邊（沒人的位置）丟一根柴，馬上回自己的地方
          // 🪵 12/18 作者：小橡一直在火邊繞圈 → 以前添柴位置是整圈隨便挑，常挑到火的另一邊、要繞半圈過去再繞回來
          //   改成只挑靠自己家那一側（左右各約 60 度），直直走過去、直直走回家
          const home = ownSpot(n);
          const ha = Math.atan2(home.x, home.z);
          const seat = freeSpot(n, () => polar(ha + rand(-1.05, 1.05), 3.3));
          return [...route(n, seat), { type: 'face', to: FIRE }, act('addWood', 1.8, 1.8, { wood: true }), ...route(n, ownSpot(n)), { type: 'face', to: FIRE }, act('idle', n.def.calm ? 40 : 8, n.def.calm ? 90 : 20)];
        }
        case 'roast':
        case 'nap': {
          // 不再坐到營火邊（會擋到玩家）：在自己的位置裹毯子發呆
          const p = freeSpot(n, () => ownSpot(n));
          return [...route(n, p), { type: 'face', to: FIRE }, act(like === 'nap' ? 'blanket' : 'idle', n.def.calm ? 90 : 30, n.def.calm ? 200 : 90)];
        }
        case 'stars': {
          // 安靜型：就在自己的位置附近看星星，很久才換一次
          if (n.def.calm) return [...route(n, freeSpot(n, () => ownSpot(n))), act('stargaze', 90, 240)];
          const p = freeSpot(n, F.meadow);
          return [...route(n, p), act('stargaze', 25, 60)];
        }
        case 'pray': {
          const p = F.shrine();
          return [...route(n, p), { type: 'face', to: polar(-0.15, 13.2) }, act('pray', 3, 3), act('idle', 3, 8)];
        }
        case 'board': {
          const p = F.board();
          return [...route(n, p), { type: 'face', to: polar(2.1, 4.4) }, act('idle', 3, 6), ...route(n, ownSpot(n))];
        }
        case 'tree': {
          const p = F.tree();
          return [...route(n, p), { type: 'face', to: polar(0.5, 8.4) }, act('idle', 6, 14)];
        }
        case 'cairns': {
          const p = F.cairns();
          return [...route(n, p), act('pray', 3, 3), act('idle', 4, 8)];
        }
        case 'patrol':
          return [...route(n, F.meadow()), act('idle', 2, 5), ...route(n, F.tree()), act('idle', 3, 6)];
        case 'visitLake':
          return travel(n, 'lake_dock');
        case 'visitTent':
          return travel(n, 'treehouse_music'); // ☕ 交流帳篷 11/13 拿掉了
        default: {
          // 在子房間才會做的事（釣魚、樹屋聽歌⋯）：回到自己的家
          if (n.def.home !== 'forest_main') return travel(n, n.def.home);
          return [...route(n, ownSpot(n)), { type: 'face', to: FIRE }, act('idle', 8, 20)];
        }
      }
    }
    if (n.room === 'lake_dock') {
      const L = PLACES.lake_dock;
      if (like === 'fish' || n.def.home === 'lake_dock') {
        if (like === 'stroll') return [...route(n, L.stroll()), act('idle', 4, 9)];
        if (like === 'visitForest') return travel(n, 'forest_main');
        const s = pick(L.fishSpots);
        return [...route(n, s), { type: 'faceAngle', ry: s.face }, act('fish', 20, 45), act('reel', 1.6, 2.2), act('showFish', 3.5, 3.5, { fish: true })];
      }
      return [...route(n, L.stroll()), act('idle', 5, 10), ...travel(n, 'forest_main')];
    }
    if (n.room === 'treehouse_music') {
      const T = PLACES.treehouse_music;
      if (like === 'visitTent') return travel(n, 'forest_main');
      const p = T.spots();
      return [...route(n, p), act(like === 'wave' ? 'wave' : 'idle', like === 'wave' ? 2.4 : 8, like === 'wave' ? 2.4 : 20)];
    }
    if (n.room === 'tent_social') {
      const p = PLACES.tent_social.seat();
      return [...route(n, p), { type: 'face', to: { x: 0, z: 0 } }, act('idle', 15, 40)];
    }
    // 專注帳篷不去（那裡要安靜）
    return travel(n, 'forest_main');
  }

  function setAction(n, a) {
    if (n.a !== a) {
      n.a = a;
      n.dirty = true;
    }
  }

  function changeRoom(n, to) {
    const from = n.room;
    api.room(from).npcs.delete(n.id);
    api.emit(from, 'playerLeft', { id: n.id });
    const p = to === 'forest_main' ? FOREST_RETURN[from] ?? PLACES.forest_main.meadow() : PLACES[to].spawn;
    n.room = to;
    n.x = p.x + rand(-0.3, 0.3);
    n.z = p.z + rand(-0.3, 0.3);
    n.ry = to === 'forest_main' ? faceTo(n, FIRE) : Math.PI;
    n.a = 'idle';
    n.e = 0;
    n.dirty = true;
    api.room(to).npcs.set(n.id, n);
    api.emit(to, 'playerJoined', publicNpc(n));
  }

  /** 有沒有真人在附近（打招呼用） */
  function humanNear(n, r = 3) {
    for (const p of api.room(n.room).players.values()) if (Math.hypot(p.x - n.x, p.z - n.z) < r) return true;
    return false;
  }

  /**
   * 🔍 12/18 作者回報「NPC 小柴一直在原地走繞」：先記 log 找原因（同一位居民 1 分鐘最多 1 行）
   *   [居民] 名字 原因 ｜在哪裡 → 要去哪 ｜擋路的玩家和他在做什麼
   */
  function npcLog(n, why, to) {
    const now = Date.now();
    if (now - (n.logAt ?? 0) < 60000) return;
    n.logAt = now;
    const b = n.blockBy;
    const f = (v) => Math.round(v * 10) / 10;
    console.log(`[居民] ${n.name} ${why} ｜${n.room} (${f(n.x)},${f(n.z)}) → (${f(to?.x ?? 0)},${f(to?.z ?? 0)}) ｜擋路：${b ? `${b.name ?? '?'}（${b.a ?? '?'}，${b.zz ? '掛機' : '在線'}）` : '沒有'}`);
  }

  /**
   * ☕ 12/31 作者：沒人請新朋友喝熱可可 → 露露、小橡走過去請他（規則在 handlers/cocoa.js）
   *   at()：新朋友現在在哪 { x, z }（走了＝null）；serve(n)：走到了；fail()：走不到或人不見了
   *   回傳 false＝現在沒有居民可以去
   */
  function visit(at, serve, fail) {
    const p0 = at();
    const free = list.filter((n) => n.room === 'forest_main' && !n.busy);
    if (!p0 || !free.length) return false;
    const n = pick(free);
    /** 站在他旁邊 1.1 公尺：不踩進營火河畔、不擠進圓木那一圈，挑離自己最近的 */
    const beside = (p) => {
      const c = Array.from({ length: 12 }, (_, i) => ({ x: p.x + Math.sin(i * 0.5236) * 1.1, z: p.z + Math.cos(i * 0.5236) * 1.1 })).filter((q) => pondQ(q.x, q.z, 0.3) >= 1 && Math.hypot(q.x, q.z) > 3.2);
      if (!c.length) return polar(Math.atan2(p.x, p.z), 3.3); // 他坐在圓木上：站在他背後的外圈
      return c.reduce((a, b) => (Math.hypot(a.x - n.x, a.z - n.z) <= Math.hypot(b.x - n.x, b.z - n.z) ? a : b));
    };
    const go = (tries) => {
      const p = at();
      if (!p) return end(fail);
      if (Math.hypot(p.x - n.x, p.z - n.z) < 2.4) {
        n.plan = [{ type: 'face', to: p }, { type: 'call', fn: () => end(() => serve(n)) }, act('eat', 2.6, 2.6), act('idle', 2, 3)];
        return;
      }
      if (tries > 3) return end(fail);
      n.plan = [{ type: 'go', to: beside(p) }, { type: 'call', fn: () => go(tries + 1) }];
    };
    const end = (fn) => {
      n.busy = false;
      fn?.();
    };
    n.busy = true;
    n.step = null;
    n.wait = 0;
    n.e = n.d = 0;
    setAction(n, 'idle');
    go(0);
    return true;
  }

  function update(dt) {
    for (const n of list) {
      if (n.wait > 0) {
        n.wait -= dt;
        continue;
      }
      if (!n.step) {
        if (!n.plan.length) {
          n.plan = nextPlan(n);
          // 偶爾跟附近的真人打招呼（安靜型很少打招呼）
          if (humanNear(n) && Math.random() < (n.def.calm ? 0.08 : 0.25)) n.plan.unshift(act('wave', 2.4, 2.4));
          if (!n.plan.length) {
            n.wait = 2;
            continue;
          }
        }
        n.step = n.plan.shift();
        n.step.left = n.step.t;
        // 要走的直線會穿過營火河畔：改成沿著湖岸外圈繞過去（出發當下才算，位置才準）
        if (n.step.type === 'go' && n.room === 'forest_main' && !n.step.direct) {
          const via = aroundPond(n, n.step.to);
          if (!via.length) via.push(...aroundFire(n, n.step.to));
          if (via.length) {
            n.plan.unshift(...via.slice(1).map((p) => ({ type: 'go', to: p, direct: true })), { ...n.step, direct: true });
            n.step = { type: 'go', to: via[0], direct: true };
          }
        }
      }
      const s = n.step;
      if (s.type === 'go') {
        const dx = s.to.x - n.x;
        const dz = s.to.z - n.z;
        const d = Math.hypot(dx, dz);
        // 🪵 卡住保險：走一段路花了正常時間的 2 倍＋4 秒還沒到，就不走了（添柴的話就地放柴，不在原地一直卡）
        s.used = (s.used ?? 0) + dt;
        s.need ??= d / WALK_SPEED * 2 + 4;
        if (s.used > s.need) {
          npcLog(n, '走太久放棄', s.to);
          n.step = null;
          n.blocked = 0;
          setAction(n, 'idle');
          continue;
        }
        if (d < 0.08) {
          n.sides = 0;
          n.step = null;
          setAction(n, 'idle');
          continue;
        }
        // 前面有真人：先停下來讓路；等太久就往旁邊繞一步
        const ux = dx / d;
        const uz = dz / d;
        let blocked = false;
        // 🚶 12/28 作者「玩家掛機擋住他」：繞了 6 次還過不去 → 6 秒內直接從旁邊擠過去（不然人掛機多久他就卡多久）
        if (n.pass > 0) n.pass -= dt;
        else for (const p of api.room(n.room).players.values()) {
          const px = p.x - n.x;
          const pz = p.z - n.z;
          const ahead = px * ux + pz * uz;
          if (ahead > 0 && ahead < 1.1 && Math.abs(px * uz - pz * ux) < 0.7) blocked = true;
        }
        if (blocked) {
          n.blockBy = [...api.room(n.room).players.values()].find((p) => {
            const px = p.x - n.x;
            const pz = p.z - n.z;
            const ahead = px * ux + pz * uz;
            return ahead > 0 && ahead < 1.1 && Math.abs(px * uz - pz * ux) < 0.7;
          });
          n.blocked = (n.blocked ?? 0) + dt;
          setAction(n, 'idle');
          if (n.blocked > 1.5) {
            n.blocked = 0;
            // 往旁邊繞一步；繞的那一步不能踩進營火河畔、不能走出碼頭（碼頭上就乖乖等）
            const side = Math.random() < 0.5 ? 1 : -1;
            const cands = [side, -side].map((sd) => ({ x: n.x + uz * sd * 1.1 + ux * 0.3, z: n.z - ux * sd * 1.1 + uz * 0.3 }));
            const ok = cands.find((q) => (n.room === 'forest_main' ? pondQ(q.x, q.z, 0.5) >= 1 && Math.hypot(q.x, q.z) > 2.2 : n.room === 'lake_dock' ? n.z > DOCK_ROOT.z && q.z > DOCK_ROOT.z - 0.2 : true));
            n.sides = (n.sides ?? 0) + 1;
            if (n.sides % 3 === 0) npcLog(n, `被擋住、已經繞了 ${n.sides} 次`, s.to);
            if (n.sides >= 6) {
              n.sides = 0;
              n.pass = 6;
            } else if (ok) {
              if (!s.side) n.plan.unshift(s); // 繞完再繼續原本的目標（繞路的那一步又被擋：換一邊繞，不要再排進去，會越排越多）
              n.step = { type: 'go', to: ok, direct: true, side: true };
            }
          }
          continue;
        }
        n.blocked = 0;
        const k = Math.min(1, (WALK_SPEED * dt) / d);
        n.x += dx * k;
        n.z += dz * k;
        n.ry = Math.atan2(dx, dz);
        setAction(n, 'walk');
        n.dirty = true;
      } else if (s.type === 'face') {
        n.ry = faceTo(n, s.to);
        n.dirty = true;
        n.step = null;
      } else if (s.type === 'faceAngle') {
        n.ry = s.ry;
        n.dirty = true;
        n.step = null;
      } else if (s.type === 'call') {
        n.step = null;
        s.fn();
      } else if (s.type === 'room') {
        changeRoom(n, s.to);
        n.step = null;
      } else if (s.type === 'act') {
        if (s.left === s.t) {
          // 剛開始這個動作
          setAction(n, s.a);
          n.d = 0;
          n.e = s.fish ? api.packFish() : 0;
          n.dirty = true;
        }
        s.left -= dt;
        if (s.roast) {
          n.d = Math.min(0.6, n.d + dt / 30);
          n.dirty = true;
        }
        if (s.wood && !s.done && s.t - s.left > 1.4) {
          s.done = true;
          api.addWood(n);
        }
        if (s.left <= 0) {
          n.e = 0;
          n.d = 0;
          setAction(n, 'idle');
          n.step = null;
        }
      }
    }
  }

  function remove() {
    for (const n of list) api.room(n.room).npcs.delete(n.id);
  }

  return { visit, list, update, remove };
}

/** 傳給前端的居民資料（npc: true → 名牌顯示成營地居民） */
export const publicNpc = (n) => ({
  id: n.id,
  name: n.name,
  fur: n.fur,
  sp: n.sp,
  rw: 0,
  npc: true,
  ot: n.ot, // 🛒 熊老闆的帽子、背心
  gd: n.gd || undefined, // 🧧 初五扮財神
  mc: n.mc, // 🛒 熊老闆（前端加上小攤車）
  s: [Math.round(n.x * 100) / 100, Math.round(n.z * 100) / 100, Math.round(n.ry * 1000) / 1000, n.a, Math.round(n.d * 100) / 100, n.e | 0],
});
