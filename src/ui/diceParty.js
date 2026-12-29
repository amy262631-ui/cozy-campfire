import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { dieGeo } from '../game/furnitureGifts.js';

/**
 * 🎲 迷你桌遊組：坐在旁邊就自己玩起來（作者 12/29 19:04「坐下 顯示隨機玩家名稱 贏了之類」、19:15「A」＝坐在這桌的人）
 *   每 25 秒一局：骰子跳一跳 → 桌上冒出誰贏了；只有一個人坐就跟營地居民玩。只好看，不送松果
 *   結果用「伺服器時間的第幾局＋桌子位置」算，同一頂帳篷的人看到的一樣，不用一直傳資料；沒人坐就什麼都不做
 */
const ROUND = 25000;
const NEAR = 1.35;
// {a}＝坐在這桌的人
const LINES = [
  '🎲 {a} 贏了！',
  '🎲 {a} 贏了，再來一局！',
  '🎲 {a} 擲出兩個六，逆轉勝！',
  '🎲 {a} 的小狐狸棋子跑第一',
  '🎲 {a} 抽到「再擲一次」，直接衝到終點',
  '🎲 {a} 只差一步就贏了，好可惜',
  '🎲 {a} 被送回起點了⋯⋯',
  '🎲 {a} 偷偷多走一格，被發現了',
];
const PALS = ['🐿️ 松鼠', '🐻 熊老闆', '🦊 小狐狸', '🦉 貓頭鷹'];
// 自己一個人坐：{e}＝陪你玩的居民
const SOLO = ['🎲 {e} 贏了，牠好得意', '🎲 {e} 想了好久才走一步', '🎲 {e} 說剛剛那次不算', '🎲 {e} 輸了，還想再玩一次'];
const mix = (a, b) => {
  let h = Math.imul(a ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(b + 0x7f4a7c15, 0xc2b2ae35);
  h = Math.imul(h ^ (h >>> 15), 0x2c1b3c6d);
  return (h ^ (h >>> 13)) >>> 0;
};

export function createDiceParty({ scene, home, player, actions, remotes, bubbles, audio, net, room, myName }) {
  const sets = new Map(); // 桌子位置 → { m, p, seen, slot, dice }
  let skew = null; // 伺服器時間 − 這台的時間（第一次有人坐下才問一次）
  let wait = 0;
  let mat = null;
  const v = new THREE.Vector3();
  const sit = (a) => a === 'sofa' || a === 'eat';

  function people(p) {
    const at = (a, q) => sit(a) && Math.hypot(q.x - p.x, q.z - p.z) < NEAR && Math.abs(q.y - p.y) < 1.2;
    const list = [];
    if (at(actions.state, player.position)) list.push([net.id ?? '', myName()]);
    for (const [id, r] of remotes.players) if (!r.npc && at(r.state, r.pos)) list.push([id, r.name]);
    return list.filter((q) => q[1]).sort((a, b) => (a[0] < b[0] ? -1 : 1));
  }
  const drop = (k, s) => {
    if (s.dice) scene.remove(s.dice);
    bubbles.remove(`dice:${k}`);
    sets.delete(k);
  };
  function result(s, who) {
    const h = mix(s.slot, s.m.userData.cell.x * 64 + s.m.userData.cell.z);
    if (who.length > 1) return t(LINES[(h >>> 8) % LINES.length], { a: who[h % who.length][1] });
    if (h % 5 < 2) return t(LINES[(h >>> 8) % 5], { a: who[0][1] });
    return t(SOLO[(h >>> 8) % SOLO.length], { e: t(PALS[(h >>> 4) % PALS.length]) });
  }
  /** 兩顆骰子從棋盤上跳起來、轉幾圈、落下（1.3 秒） */
  function hop(s, k) {
    if (!s.dice) {
      mat ??= new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.7 });
      s.dice = new THREE.Group();
      for (let i = 0; i < 2; i++) s.dice.add(new THREE.Mesh(dieGeo(), mat));
      scene.add(s.dice);
    }
    s.dice.visible = k < 1;
    s.dice.position.copy(s.p);
    s.dice.children.forEach((d, i) => {
      const u = Math.min(1, k * (1.12 - i * 0.12));
      d.position.set((i ? 0.05 : -0.05) + (i ? -1 : 1) * 0.03 * u, 0.06 + Math.abs(Math.sin(u * Math.PI * 2)) * 0.24 * (1 - u * 0.75), (i ? 0.05 : -0.02) * u);
      d.rotation.set(u * 9 + i, u * 7, u * 5 + i * 2);
    });
  }
  return {
    /** 泡泡要冒在哪裡（棋盤上面） */
    headOf(id, out) {
      const s = String(id).startsWith('dice:') && sets.get(String(id).slice(5));
      if (!s) return false;
      out.copy(s.p).y -= 0.42;
      return true;
    },
    update(dt) {
      if (room() !== 'home') {
        if (sets.size) for (const [k, s] of [...sets]) drop(k, s);
        return;
      }
      if ((wait -= dt) <= 0) {
        // 一秒看兩次：哪些桌遊組旁邊有人坐
        wait = 0.5;
        const now = new Set();
        for (const m of home.diceSets) {
          const k = `${m.userData.cell.x},${m.userData.cell.z}`;
          m.getWorldPosition(v);
          const s = sets.get(k);
          const who = people(v);
          if (!who.length) continue;
          now.add(k);
          if (s) (s.m = m), s.p.copy(v);
          else sets.set(k, { m, p: v.clone(), slot: null, told: true, at: Date.now(), dice: null });
          if (skew == null) {
            skew = 0;
            net.request?.('timeNow', {})?.then?.((r) => r?.now && (skew = r.now - Date.now()));
          }
        }
        for (const [k, s] of [...sets]) if (!now.has(k)) drop(k, s);
      }
      if (!sets.size) return;
      const T = Date.now() + skew;
      for (const [k, s] of sets) {
        // 剛坐下 2 秒先玩一局（只有自己這邊先看到），之後照大家一起的時間
        const first = s.slot == null;
        const el = first ? Date.now() - s.at - 2000 : (T + mix(7, s.m.userData.cell.x * 64 + s.m.userData.cell.z) % 9000) % ROUND;
        const slot = Math.floor((T + mix(7, s.m.userData.cell.x * 64 + s.m.userData.cell.z) % 9000) / ROUND);
        if (first) {
          if (el < 0) continue;
          s.slot = slot;
          s.go = Date.now();
          s.told = false;
          audio.sfx('tap');
        } else if (slot !== s.slot && el < 1500 && Date.now() - s.go > 9000) {
          s.slot = slot;
          s.go = Date.now();
          s.told = false;
          audio.sfx('tap');
        } else if (slot !== s.slot && el >= 1500) s.slot = slot;
        const a = (Date.now() - s.go) / 1300;
        if (a <= 1.05) hop(s, a);
        else if (s.dice?.visible) s.dice.visible = false;
        if (!s.told && a > 1.05) {
          s.told = true;
          const who = people(s.p);
          if (who.length) bubbles.show(`dice:${k}`, result(s, who));
        }
      }
    },
  };
}
