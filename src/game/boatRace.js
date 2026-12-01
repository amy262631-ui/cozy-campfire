/**
 * 🚣 划船競速（作者 11/28 定案）：前端、伺服器共用的規則
 *   週末白天 10:30、16:30 的小活動（10 分鐘）：
 *   前 5 分鐘在湖畔碼頭報名（免費）→ 時間到倒數 3、2、1 一起出發
 *   每人一艘免費的比賽小獨木舟（不占租船的 8 個停船位，船跟船互相穿過、不會撞）
 *   繞 4 個浮標兩圈，再衝過終點線（就是出發的那條線）
 *   最快的前三名 15／10／6 🌰，有划到終點的人都 +3 🌰
 */
export const BOAT_RACE = {
  signSec: 5 * 60, // 報名幾秒（伺服器可以用 BRACE_SIGN_SEC 改短，本機測試用）
  countMs: 4000, // 報名結束後幾毫秒出發（倒數 3、2、1）
  speed: 4, // 比賽時大家一樣快（公尺／秒）；不分走路跑步，吃料理加速也不算
  laps: 2,
  cpR: 2.6, // 船的中心離浮標多近算繞到
  finishGain: 3, // 划到終點 +3
  minSec: 18, // 不可能比這更快（防作弊）
  kind: 'canoe', // 比賽船：小獨木舟
};
/** 4 個浮標（照這個順序是「左邊 → 左後 → 右後 → 右邊」＝從碼頭看是**順時針**；作者 12/1 抓到以前標成逆時針） */
// 作者 11/28 20:04：起跑線離碼頭的停船位遠一點（不要跟剛租的船疊在一起）→ 起跑線往湖心挪 2.5 公尺，浮標也一起往外挪
export const RACE_BUOYS = [
  { x: -11, z: -18 },
  { x: -7.5, z: -26 },
  { x: 7.5, z: -26 },
  { x: 11, z: -18 },
];
/** 出發／終點線：碼頭前面一條橫線（z 一樣，x 從 -halfW 到 +halfW） */
export const RACE_LINE = { z: -14, halfW: 7 };
/** 依序要碰到的點：浮標×2 圈，最後一個是終點線（{ finish: true }） */
export const raceCpsOf = (buoys = RACE_BUOYS) => [...Array.from({ length: BOAT_RACE.laps }, () => buoys).flat().map((p, i) => ({ ...p, i, lap: Math.floor(i / buoys.length) + 1, n: (i % buoys.length) + 1 })), { finish: true, i: BOAT_RACE.laps * buoys.length, x: 0, z: RACE_LINE.z }];
export const RACE_CPS = raceCpsOf(RACE_BUOYS);

/**
 * 🧭 作者 11/30：每一場的路線不一樣——逆時針、順時針、蛇行、8 字（浮標位置也會小小地變）
 *   伺服器每場抽一次，送給大家；{ kind, buoys: [{x,z}×4] }
 */
export const ROUTE_KINDS = {
  ccw: { icon: '⭕', zh: '逆時針繞圈' },
  cw: { icon: '🔄', zh: '順時針繞圈' },
  snake: { icon: '🐍', zh: '蛇行（左右左右往外划）' },
  eight: { icon: '♾️', zh: '8 字繞法（中間會交叉）' },
};
export function makeBoatRoute(rnd = Math.random) {
  const kinds = Object.keys(ROUTE_KINDS);
  const kind = kinds[Math.floor(rnd() * kinds.length)];
  const j = (a) => (rnd() * 2 - 1) * a;
  const mir = rnd() < 0.5 ? -1 : 1; // 左右翻過來
  let pts;
  if (kind === 'ccw' || kind === 'cw') {
    pts = RACE_BUOYS.map((p) => [p.x + j(1.5), p.z + j(1.2)]);
    // 🧭 作者 12/1「規則寫順時針，實際是逆時針」：從碼頭往湖看，RACE_BUOYS 的順序（左→左後→右後→右）是順時針，
    //   所以「逆時針」要倒過來走（以前寫反了）
    if (kind === 'ccw') pts.reverse();
  } else if (kind === 'snake') {
    const w = 4.5 + rnd() * 2;
    pts = [[-w, -17.5], [w, -20.5], [-w, -23.5], [w, -26.5]].map(([x, z]) => [x * mir + j(0.8), z + j(0.4)]);
  } else {
    pts = [[-10, -18], [9, -26], [10, -18], [-9, -26]].map(([x, z]) => [x * mir + j(1.2), z + j(0.8)]);
  }
  const buoys = pts.map(([x, z]) => ({ x: Math.round(Math.max(-14.5, Math.min(14.5, x)) * 100) / 100, z: Math.round(Math.max(-26.8, Math.min(-16.5, z)) * 100) / 100 }));
  return { kind, buoys };
}
/** 出發位置：終點線後面排成兩排（人多就往後排），船頭朝湖心 */
export function raceGrid(i) {
  const per = 11; // 一排 11 艘、兩排 22 艘（再多就疊在一起，反正比賽船互相穿過）
  const k = i % (per * 2);
  const row = Math.floor(k / per);
  const col = k % per;
  return { x: (col - (per - 1) / 2) * 1.3, z: RACE_LINE.z + 1.2 + row * 1.5, ry: Math.PI };
}
/** 碰到第 i 個點了嗎（x, z＝船的中心；pad＝伺服器多放寬一點） */
export function raceTouch(i, x, z, pad = 0, cps = RACE_CPS) {
  const c = cps[i];
  if (!c) return false;
  if (c.finish) return Math.abs(x) <= RACE_LINE.halfW + pad && z >= RACE_LINE.z - pad && z <= RACE_LINE.z + 3 + pad;
  return Math.hypot(x - c.x, z - c.z) <= BOAT_RACE.cpR + pad;
}
