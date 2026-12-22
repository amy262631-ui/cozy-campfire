/**
 * 🛡️ 12/22 伺服器門口（規範 14：新功能放獨立檔案，index.js 只留接線）
 *   ① 假名稱：'constructor'、'__proto__' 這種每個物件天生就有的名字，拿去查價目表會查到「不是商品的東西」，
 *      價錢算不出來 → 松果變成 NaN → 之後買什麼都不會被擋。這種資料整包不理
 *   ② 空白資料（null）→ 當成 {}，不然很多功能會印錯誤
 *   ③ 松果不是正常數字：印出是誰，改成 0（0 就買不了東西；總共賺過多少 tot 沒動，作者可以用後台補）
 */
const NAMES = Object.getOwnPropertyNames(Object.prototype).join('|');
const FAKE = new RegExp(`^(.{0,16}[_:~.])?(${NAMES}|prototype)(?=$|[.~:])`);
const TEXT = new Set(['text', 'name', 'nm', 'msg', 'user', 'pass']); // 玩家自己打的字不檢查
const FAST = new Set(['state', 'boatMove', 'shrimpFloat', 'rpTap']); // 一直送的（只有數字）不檢查，省電腦力

/** 裡面有沒有假名稱（最多看 4 層） */
export function hasFake(v, depth = 0) {
  if (typeof v === 'string') return v.length < 80 && FAKE.test(v);
  if (!v || typeof v !== 'object' || depth > 4) return false;
  if (Array.isArray(v)) return v.some((x) => hasFake(x, depth + 1));
  for (const k of Object.keys(v)) if (FAKE.test(k) || (!TEXT.has(k) && hasFake(v[k], depth + 1))) return true;
  return false;
}

/** 松果壞掉的修成 0；回傳有沒有修 */
export function fixCoins(w, who) {
  if (!w || (typeof w.pc === 'number' && Number.isFinite(w.pc))) return false;
  console.log(`[松果壞掉] ⚠️ ${who} 的松果是「${w.pc}」→ 先改成 0（總共賺過 ${w.tot ?? '?'}）`);
  w.pc = 0;
  if (!Number.isFinite(w.tot)) w.tot = 0;
  return true;
}

/** 接在每條連線上：getWal() → 這位玩家的錢包、getName() → 名字 */
export function guardSocket(socket, getWal, getName) {
  let told = 0;
  socket.use((packet, next) => {
    if (packet[1] === null) packet[1] = {};
    if (!FAST.has(packet[0]) && typeof packet[1] === 'object' && hasFake(packet[1])) {
      if (told++ < 3) console.log(`[擋掉] ⚠️ ${getName() ?? '?'} 送了假名稱：${packet[0]} ${JSON.stringify(packet[1]).slice(0, 120)}`);
      const ack = packet[packet.length - 1];
      if (typeof ack === 'function') ack({ ok: false, reason: 'bad' });
      return;
    }
    const w = getWal();
    if (w && !Number.isFinite(w.pc)) fixCoins(w, getName());
    next();
  });
}
