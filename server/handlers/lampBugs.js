/**
 * 🔦 迷霧森林晚上照蟲（規則在 src/game/lampBugs.js）
 *   規範 14：新功能放這裡；index.js 只接線。清單只放記憶體，不存檔（重開機＝換一批，不花儲存額度）
 *   view(vid)            → { on, list: [[k, id, 樹, 角度, 高度]], next（幾毫秒後會再多一隻，沒有就 0）, left }
 *   take(vid, p, k)      → { err } 或 { id }
 *   flee(vid, k)         → 嚇跑：過一下出現在別棵樹
 */
import { lampOn, lampPick, LAMP_MAX, LAMP_NIGHT, LAMP_BACK, LAMP_FLEE, LAMP_NEAR, LAMP_TREES } from '../../src/game/lampBugs.js';
import { tzFmt } from '../../src/game/tzFmt.js';

export function createLampBugs() {
  let seq = 0;
  let night = '';
  const me = new Map(); // vid → { list, wait: [時間], got }
  /** 晚上 6 點～隔天早上 6 點算同一晚 */
  const nightKey = (now) => tzFmt('en-CA', { timeZone: 'Asia/Taipei' }).format(new Date(now - 6 * 3600000));
  const secs = ([a, b]) => (a + Math.random() * (b - a)) * 1000;
  const add = (m) => m.list.push({ k: ++seq, ...lampPick(m.list.map((x) => x.tr)) });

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
    return { on: true, list: m.list.map((x) => [x.k, x.id, x.tr, x.a, x.y]), next: m.wait.length ? Math.max(1000, Math.min(...m.wait) - Date.now() + 200) : 0, left: LAMP_NIGHT - m.got };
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
    return { id: x.id };
  }
  function flee(vid, k) {
    if (!lampOn()) return;
    const m = state(vid);
    const n = m.list.length;
    m.list = m.list.filter((o) => o.k !== k);
    if (m.list.length < n) m.wait.push(Date.now() + secs(LAMP_FLEE));
  }
  return { view, take, flee };
}
