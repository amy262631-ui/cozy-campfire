/**
 * 🌀 12/13 作者的 20×20 迷宮（全部用 🪵 原木隔間牆）：只有一條路從大門走到最裡面的終點房間
 *   伺服器 /stats「🌀 迷宮配置」用這個算好，存進作者帳篷的配置存檔，作者在遊戲裡按「套用」就整間換好
 *
 *   格子：x 0～grid-1（左→右），z 0～grid-1（裡面→大門）；大門在 z＝grid-1 中間兩格（門口走道，牆擋不住，所以不放牆）
 *   終點房間：最裡面中間 2×2（z 0～1），後排放大餐桌，前排入口那一格放 🏁 終點地墊；只從前排進得去
 *   牆：一片牆貼在格子的一邊（r 0 北、1 西、2 南、3 東），一格最多兩片（WALLS_PER_CELL）
 *   演算法：隨機深度優先（長長的走廊、很長的死路）＋試很多個種子，挑「正確的路最長」的那一個
 *   🍽️ 12/13 作者「死路裡放小餐桌＋黑暗料理誤導」：decoys 張小餐桌放在死路盡頭（2 張挑離終點最近的死路，其他挑最深的、彼此隔開）
 *      那一格不放牆（牆都放在隔壁格），椅子對著進來的那一邊；沒有終點地墊，走到也不會贏
 */
const SIDE = { n: [0, -1, 0], w: [-1, 0, 1], s: [0, 1, 2], e: [1, 0, 3] };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** 一個種子做一個迷宮；做不出來（某格牆超過兩片）回傳 null */
export function mazeOnce(grid, seed, { wall = 'wall_log', table = 'k_dtable_l', goal = 'goal_mat', decoy = 'k_dtable_s', decoys = 6 } = {}) {
  const rand = rng(seed);
  const mid = Math.floor(grid / 2) - 1; // 20 → 9：中間兩格是 9、10
  const inG = (x, z) => (x === mid || x === mid + 1) && (z === 0 || z === 1);
  const inE = (x, z) => (x === mid || x === mid + 1) && z === grid - 1;
  const node = (x, z) => (inG(x, z) ? 'G' : inE(x, z) ? 'E' : `${x},${z}`);
  const inside = (x, z) => x >= 0 && z >= 0 && x < grid && z < grid;
  const cellsOf = new Map();
  for (let z = 0; z < grid; z++) for (let x = 0; x < grid; x++) {
    const k = node(x, z);
    if (!cellsOf.has(k)) cellsOf.set(k, []);
    cellsOf.get(k).push({ x, z });
  }
  /** 這個節點可以打通到哪些（別的節點的格子對） */
  const links = (k) => {
    const out = [];
    for (const c of cellsOf.get(k))
      for (const [dx, dz] of Object.values(SIDE)) {
        const d = { x: c.x + dx, z: c.z + dz };
        if (!inside(d.x, d.z)) continue;
        const k2 = node(d.x, d.z);
        if (k2 === k) continue;
        if (k2 === 'G' && !(d.z === 1 && c.z !== 0)) continue; // 進終點：只能到前排
        if (k === 'G' && !(c.z === 1 && d.z !== 0)) continue;
        out.push({ a: c, b: d, k2 });
      }
    return out;
  };
  const open = new Set(); // 打通的格子對 "x,z|x,z"
  const pair = (a, b) => (a.x < b.x || (a.x === b.x && a.z < b.z) ? `${a.x},${a.z}|${b.x},${b.z}` : `${b.x},${b.z}|${a.x},${a.z}`);
  const seen = new Set(['E']);
  const stack = ['E'];
  while (stack.length) {
    const k = stack.at(-1);
    const next = links(k).filter((l) => !seen.has(l.k2));
    if (!next.length) {
      stack.pop();
      continue;
    }
    const l = next[Math.floor(rand() * next.length)];
    seen.add(l.k2);
    open.add(pair(l.a, l.b));
    if (l.k2 !== 'G') stack.push(l.k2); // 終點房間是死路的盡頭：進去就不再往外挖
  }
  if (seen.size !== cellsOf.size) return null;
  // 正確的路有多長（大門走到終點房間）＋死路在哪裡
  const adj = new Map();
  for (const p of open) {
    const [a, b] = p.split('|').map((t) => t.split(',').map(Number));
    const ka = node(a[0], a[1]);
    const kb = node(b[0], b[1]);
    adj.set(ka, [...(adj.get(ka) ?? []), kb]);
    adj.set(kb, [...(adj.get(kb) ?? []), ka]);
  }
  const dist = new Map([['E', 0]]);
  const bfs = ['E'];
  while (bfs.length) {
    const k = bfs.shift();
    for (const k2 of adj.get(k) ?? []) if (!dist.has(k2)) dist.set(k2, dist.get(k) + 1), bfs.push(k2);
  }
  const leaves = [...adj].filter(([k, v]) => v.length === 1 && k !== 'G' && k !== 'E').map(([k, v]) => {
    const [x, z] = k.split(',').map(Number);
    const [nx, nz] = v[0] === 'E' ? [mid, grid - 1] : v[0] === 'G' ? [mid, 1] : v[0].split(',').map(Number);
    return { k, x, z, d: dist.get(k), toG: Math.abs(x - mid - 0.5) + z, r: nx !== x ? 1 : 0 };
  });
  // 🍽️ 假餐桌：先挑 2 個離終點最近（又夠深）的死路，再挑最深的，彼此至少隔 5 格
  const pick = [];
  const far = (l) => pick.every((o) => Math.abs(o.x - l.x) + Math.abs(o.z - l.z) >= 5);
  for (const l of [...leaves].filter((l) => l.d > 20).sort((a, b) => a.toG - b.toG)) if (pick.length < Math.min(2, decoys) && far(l)) pick.push(l);
  for (const l of [...leaves].sort((a, b) => b.d - a.d)) if (pick.length < decoys && far(l) && !pick.includes(l)) pick.push(l);
  const isDecoy = (x, z) => pick.some((o) => o.x === x && o.z === z);
  // 每一條沒打通的邊放一片牆：放在牆比較少的那一格（不放在門口走道、終點房間、假餐桌那一格）
  const walls = new Map(); // "x,z" → [r]
  const count = (c) => walls.get(`${c.x},${c.z}`)?.length ?? 0;
  const edges = [];
  for (let z = 0; z < grid; z++)
    for (let x = 0; x < grid; x++)
      for (const [dx, dz, r] of [SIDE.e, SIDE.s]) {
        const a = { x, z };
        const b = { x: x + dx, z: z + dz };
        if (!inside(b.x, b.z) || node(a.x, a.z) === node(b.x, b.z) || open.has(pair(a, b))) continue;
        edges.push({ a, b, ra: r, rb: (r + 2) % 4 });
      }
  for (const e of edges) {
    const okA = !inE(e.a.x, e.a.z) && !inG(e.a.x, e.a.z) && !isDecoy(e.a.x, e.a.z);
    const okB = !inE(e.b.x, e.b.z) && !inG(e.b.x, e.b.z) && !isDecoy(e.b.x, e.b.z);
    let useA = okA && (!okB || count(e.a) <= count(e.b));
    if (!okA && !okB) return null;
    const [c, r] = useA ? [e.a, e.ra] : [e.b, e.rb];
    if (count(c) >= 2) {
      const [c2, r2] = useA ? [e.b, e.rb] : [e.a, e.ra];
      if (!(useA ? okB : okA) || count(c2) >= 2) return null;
      walls.set(`${c2.x},${c2.z}`, [...(walls.get(`${c2.x},${c2.z}`) ?? []), r2]);
      continue;
    }
    walls.set(`${c.x},${c.z}`, [...(walls.get(`${c.x},${c.z}`) ?? []), r]);
  }
  const deadEnds = [...adj].filter(([k, v]) => v.length === 1 && k !== 'G' && k !== 'E').length;
  // 終點房間的入口在哪一格 → 那一格鋪終點地墊；後排兩格放大餐桌（兩格寬，放在左邊那格）
  const gEntry = [...open].map((p) => p.split('|').map((s) => s.split(',').map(Number))).flat().find(([x, z]) => inG(x, z));
  const items = [
    { i: table, x: mid, z: 0, r: 0 },
    { i: goal, x: gEntry[0], z: gEntry[1], r: 0 },
    ...pick.map((o) => ({ i: decoy, x: o.x, z: o.z, r: o.r })),
  ];
  for (const [k, rs] of walls) {
    const [x, z] = k.split(',').map(Number);
    for (const r of rs) items.push({ i: wall, x, z, r });
  }
  return { seed, items, walls: items.length - 2 - pick.length, path: dist.get('G'), deadEnds, decoys: pick.map((o) => ({ x: o.x, z: o.z, d: o.d })), open };
}

/** 試很多種子，挑正確的路最長的（越長越難走） */
export function makeMaze(grid = 20, { tries = 300, from = 1, ...opt } = {}) {
  let best = null;
  for (let s = from; s < from + tries; s++) {
    const m = mazeOnce(grid, s, opt);
    if (m && (!best || m.path > best.path)) best = m;
  }
  return best;
}
