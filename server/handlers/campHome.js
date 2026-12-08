/**
 * 🏕️ 帳篷營地的營位、帳篷名（規範第 14 條：從 index.js 搬出來的搬家價格＋12/8 新的帳篷取名）
 *
 *   movePrice(vid)        這次搬家要多少松果：第一次免費；星空月票每個月前 2 次免費；其他 100
 *   tentName(socket, player, wal, { name }, ack)
 *                         🏷️ 幫自己的帳篷取名／改名（作者 12/8：第一次免費，之後 30 松果；空白＝拿掉名字，不用錢）
 *                         homes[vid].tn＝帳篷名、tnc＝取過幾次名、tnh＝改名紀錄（最近 10 筆）
 */
import { TENT_NAME_MAX, tentNamePrice } from '../../src/game/tentName.js';

export const MOVE_PRICE = 100;
const STAR_FREE_MOVES = 2;

export function createCampHome({ homes, players, passTier, saveJson, io, homeId, publicHome, cleanNameText }) {
  function movePrice(vid) {
    const h = homes[vid];
    if (!h) return MOVE_PRICE;
    if (!(h.moves > 0)) return 0;
    if (passTier(players[vid])?.id === 'star') {
      const m = new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 7);
      if (h.starMove?.m !== m || h.starMove.n < STAR_FREE_MOVES) return 0;
    }
    return MOVE_PRICE;
  }

  const lastAt = new Map(); // vid → 上次改名的時間（防連點）

  function tentName(socket, player, wal, data = {}, ack) {
    const vid = player?.vid;
    const h = vid && homes[vid];
    if (!h?.tent || !wal) return ack?.({ ok: false, reason: 'noTent' });
    const now = Date.now();
    if (now - (lastAt.get(vid) ?? 0) < 2000) return ack?.({ ok: false, reason: 'tooFast' });
    const name = cleanNameText(String(data.name ?? ''))
      .trim()
      .slice(0, TENT_NAME_MAX);
    const before = h.tn ?? '';
    if (name === before) return ack?.({ ok: true, same: true, home: publicHome(h) });
    const cost = name ? tentNamePrice(h) : 0; // 拿掉名字不用錢
    if (cost && !(wal.pc >= cost)) return ack?.({ ok: false, reason: 'poor', cost, pc: wal.pc });
    lastAt.set(vid, now);
    if (cost) wal.pc -= cost;
    if (name) {
      h.tn = name;
      h.tnc = (h.tnc ?? 0) + 1;
    } else delete h.tn;
    h.tnh = [...(h.tnh ?? []), { at: now, from: before, to: name }].slice(-10);
    saveJson('homes.json', homes);
    if (cost) {
      saveJson('players.json', players);
      socket.emit('wallet', { pc: wal.pc, delta: -cost, reason: 'buy' });
    }
    io.to(`home:${vid}`).emit('homeUpdate', { owner: homeId(vid), home: publicHome(h) });
    console.log(`[帳篷名] ${player.name}：「${before}」→「${name}」（${cost ? cost + ' 松果' : '免費'}）`);
    ack?.({ ok: true, cost, pc: wal.pc, home: publicHome(h) });
  }

  return { movePrice, tentName };
}
