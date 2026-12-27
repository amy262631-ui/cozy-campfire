/**
 * 🔦 迷霧森林晚上照蟲（規則在 src/game/lampBugs.js）
 *   規範 14：新功能放這裡；index.js 只接線。清單只放記憶體，不存檔（重開機＝換一批，不花儲存額度）
 *   view(vid)            → { on, list: [[k, id, 樹, 角度, 高度]], next（幾毫秒後會再多一隻，沒有就 0）, left }
 *   take(vid, p, k)      → { err } 或 { id }
 *   flee(vid, k)         → 嚇跑：過一下出現在別棵樹
 */
import { lampOn, lampOpen, lampPick, LAMP_MAX, LAMP_NIGHT, LAMP_BACK, LAMP_FLEE, LAMP_NEAR, LAMP_TREES, nightKey, bugStar, rollBug, SHINY_BUG } from '../../src/game/lampBugs.js';
import { GATHER_SPOTS, gatherItemAt, isNight } from '../../src/game/gathering.js';

/** 🍄🌼🍓🪨🐚 12/24 蘑菇、野花、果實、湖邊的石頭貝殼也一樣：看到什麼採到什麼 */
export const SEEN_TYPES = ['bug', 'mush', 'flower', 'fruit', 'stone', 'shell'];
const AIR = GATHER_SPOTS.map((x, i) => [i, x.type]).filter(([, t]) => SEEN_TYPES.includes(t));

export function createLampBugs({ totals, saveJson, boost = () => null }) {
  let seq = 0;
  let night = '';
  const me = new Map(); // vid → { list, wait: [時間], got }
  const secs = ([a, b]) => (a + Math.random() * (b - a)) * 1000;
  const shiny = () => (lampOpen() && Math.random() < SHINY_BUG ? 1 : 0); // ✨ 異色 2/22 才有
  const add = (m) => m.list.push({ k: ++seq, sh: shiny(), ...lampPick(m.list.map((x) => x.tr), Math.random, bugStar()) });

  function state(vid) {
    const now = Date.now();
    const nk = nightKey(now);
    if (nk !== night) me.clear(), (night = nk); // 換一晚：全部清掉（不會越存越多）
    let m = me.get(vid);
    if (!m) {
      me.set(vid, (m = { list: [], wait: [], got: 0 }));
      for (let i = 0; i < LAMP_MAX; i++) add(m);
    }
    const due = m.wait.filter((x) => x <= now).length;
    if (due) (m.wait = m.wait.filter((x) => x > now)), Array.from({ length: due }, () => m.list.length < LAMP_MAX && add(m));
    return m;
  }
  function view(vid) {
    if (!lampOn()) return { on: false, list: [], next: 0 };
    const m = state(vid);
    return { on: true, list: m.list.map((x) => [x.k, x.id, x.tr, x.a, x.y, x.sh]), next: m.wait.length ? Math.max(1000, Math.min(...m.wait) - Date.now() + 200) : 0, left: LAMP_NIGHT - m.got };
  }
  function take(vid, p, k) {
    if (!lampOn()) return { err: 'day' };
    const m = state(vid);
    const x = m.list.find((o) => o.k === k);
    if (!x) return { err: 'gone' };
    const [tx, tz] = LAMP_TREES[x.tr];
    if (!(Math.hypot(p.x - tx, p.z - tz) <= LAMP_NEAR + 2)) return { err: 'far' };
    m.list = m.list.filter((o) => o !== x);
    m.got++;
    if (m.got + m.list.length + m.wait.length < LAMP_NIGHT) m.wait.push(Date.now() + secs(LAMP_BACK));
    return { id: x.id, sh: x.sh };
  }
  function flee(vid, k) {
    if (!lampOn()) return;
    const m = state(vid);
    const n = m.list.length;
    m.list = m.list.filter((o) => o.k !== k);
    if (m.list.length < n) m.wait.push(Date.now() + secs(LAMP_FLEE));
  }

  // ---- 🦋 捕蟲網的蟲（作者 12/24：看到什麼就抓到什麼）：每人 8 個點各自先決定好是哪一種；換白天／晚上重新決定 ----
  let airKey = '';
  const airs = new Map(); // vid → { 點: { id, sh } }
  const typeOf = Object.fromEntries(AIR);
  const airPick = (i) => ({ id: gatherItemAt(typeOf[i] ?? 'bug', isNight(), Math.random, undefined, boost(typeOf[i])).id, sh: typeOf[i] === 'bug' ? shiny() : 0 });
  function airOf(vid) {
    const k = `${isNight() ? 'n' : 'd'}${nightKey()}`;
    if (k !== airKey) airs.clear(), (airKey = k);
    let a = airs.get(vid);
    if (!a) airs.set(vid, (a = Object.fromEntries(AIR.map(([i]) => [i, airPick(i)]))));
    return a;
  }
  const air = (vid) => Object.entries(airOf(vid)).map(([i, x]) => [Number(i), x.id, x.sh]); // 🦋 飛的蟲 12/27 提早換新樣子（作者 15:44）；比大小、異色、照蟲還是 2/22
  /** 抓走第 i 個點那一隻，下次長回來是新的 */
  function airTake(vid, i) {
    const a = airOf(vid);
    const x = a[i] ?? airPick(i);
    a[i] = airPick(i);
    return x;
  }

  // ---- 📏 比大小、✨ 異色 ----
  /** 量大小、記自己最大的和全營地最大的 → { cm, best（破自己紀錄）, top（全營地最大）, sh } */
  function measure(w, vid, name, id, sh) {
    const cm = rollBug(id);
    w.bugM ??= {};
    const old = w.bugM[id];
    const best = !(old >= cm);
    if (best) w.bugM[id] = cm;
    if (sh) (w.bugS ??= {})[id] = (w.bugS[id] ?? 0) + 1;
    totals.bugTop ??= {};
    const t = totals.bugTop[id];
    const top = !t || cm > t[0];
    if (top) (totals.bugTop[id] = [cm, name, vid]), saveJson('totals.json', totals);
    return { cm, best: best && old != null, top, sh: sh ? 1 : 0 };
  }
  /** 圖鑑用：自己最大、抓過幾隻異色、全營地最大（名字） */
  const book = (w, vid) => ({ max: w.bugM ?? {}, sh: w.bugS ?? {}, top: Object.fromEntries(Object.entries(totals.bugTop ?? {}).map(([id, [cm, n, v]]) => [id, [cm, n, v === vid ? 1 : 0]])), star: bugStar() });
  return { view, take, flee, air, airTake, measure, book };
}
