import { createPairFx } from '../scene/pairFx.js';
import { EMOTE_IDS } from './emotes.js';
import { isOpen } from '../game/dailySpecial.js';

/**
 * 👯 雙人動作彩蛋（作者 12/12：「設計兩人一起做動作有彩蛋」）
 *   規則（作者選的）：兩個人站在 2.2 公尺內、5 秒內一起做動作就觸發；不用解鎖、不用邀請；只有特效、不給東西
 *   12/18 作者：「時間改鬆一點，不要每個動作都要同時」→ 1.5 秒改 5 秒（一個人先做，另一個 5 秒內跟著做就算）
 *   每種動作都有：兩個人做一樣的動作 → 那一組的特效；另外 😭＋💕＝安慰
 *   不經過伺服器：每個人的畫面自己判斷（大家都看得到別人的動作、時間差不多），所以旁邊的人也看得到同一個彩蛋
 *
 *   作者 12/12「營火三人在跳舞、拜拜怎麼辦」：
 *     - 三個人以上一起做：同一群只播一次雙人特效（附近 3 公尺內 4 秒內播過同一組就不再播），不會一直疊
 *     - 營火旁 3 人跳舞＝彩虹營火、3 人拜拜＝魔法陣，照舊由伺服器觸發；雙人的先出來當「預告」，第三個人加入就變大彩蛋
 *
 *   setupPairEmotes({ scene, player, remotes, RemotePlayers }) → { start(a), update(dt) }
 *     start(a)：自己開始做動作（main 的 lastMyState 那裡呼叫）
 */
/** 12/18（五）開（新功能週五上）；本機測試：網址 ?pair=1 */
const pairOpen = () => isOpen({ from: '2026-12-18' }) || /[?&]pair=1/.test(location.search);
export const PAIR_NEAR = 2.2;
export const PAIR_WINDOW = 5000; // 12/18：1.5 秒 → 5 秒（作者：不要都要同時）
/** 兩個動作 → 哪一組（排序後的「a|b」） */
const COMBO = {
  'wave|wave': 'wave',
  'salute|salute': 'salute',
  'bye|bye': 'bye',
  'pray|pray': 'pray',
  'dance|dance': 'dance',
  'clap|clap': 'clap',
  'jump|jump': 'jump',
  'heart|heart': 'heart',
  'bow|bow': 'bow',
  'think|think': 'think',
  'cry|cry': 'cry',
  'cry|heart': 'comfort',
};
export const pairKind = (a, b) => COMBO[[a, b].sort().join('|')] ?? null;

export function setupPairEmotes({ scene, player, remotes, RemotePlayers }) {
  const fx = createPairFx(scene);
  const recent = new Map(); // id（自己＝''）→ { a, at }
  const done = new Map(); // 「id|id|kind」→ 時間（同一組 3 秒內不重複）
  const lastFx = []; // 最近播過的：{ kind, x, z, at }（三人以上同一群只播一次）
  const hA = player.position.clone();
  const hB = player.position.clone();

  const who = (id) => (id === '' ? { pos: player.position, ch: player.character } : (() => {
    const r = remotes.get(id);
    return r && r.group.parent ? { pos: r.pos, ch: r.character } : null;
  })());

  function start(id, a) {
    if (!EMOTE_IDS.has(a) || !pairOpen()) return;
    const now = performance.now();
    recent.set(id, { a, at: now });
    const me = who(id);
    if (!me) return;
    for (const [oid, o] of recent) {
      if (oid === id || now - o.at > PAIR_WINDOW) continue;
      const kind = pairKind(a, o.a);
      if (!kind) continue;
      const other = who(oid);
      if (!other || Math.hypot(me.pos.x - other.pos.x, me.pos.z - other.pos.z) > PAIR_NEAR) continue;
      const key = [id, oid].sort().join('|') + '|' + kind;
      if (now - (done.get(key) ?? 0) < PAIR_WINDOW + 1000) continue; // 同一組播過就等 6 秒（等待時間變長了，不然會連播兩次）
      const mx = (me.pos.x + other.pos.x) / 2;
      const mz = (me.pos.z + other.pos.z) / 2;
      if (lastFx.some((f) => f.kind === kind && now - f.at < PAIR_WINDOW + 1000 && Math.hypot(f.x - mx, f.z - mz) < 3)) {
        done.set(key, now); // 這一群剛播過：第三個人加入不再疊一次
        return;
      }
      done.set(key, now);
      lastFx.push({ kind, x: mx, z: mz, at: now });
      if (lastFx.length > 8) lastFx.shift();
      me.ch.getHeadWorldPosition(hA);
      other.ch.getHeadWorldPosition(hB);
      fx.play(kind, hA, hB);
      return;
    }
  }
  RemotePlayers.onState = (r, a) => start(r.id, a);

  return {
    start: (a) => start('', a),
    update(dt) {
      fx.update(dt);
      if (recent.size > 40) for (const [k, o] of recent) if (performance.now() - o.at > PAIR_WINDOW) recent.delete(k);
    },
  };
}
