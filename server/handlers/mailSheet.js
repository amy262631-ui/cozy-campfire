/**
 * ✉️ 玩家來信抄一份到作者的 Google 試算表「玩家來信」（作者 12/28 22:10「能即時看到信件」、22:12「可以」）
 *   環境變數 MAIL_SHEET_URL＝試算表裡那段程式（docs/玩家來信_試算表程式.gs）給的網址；沒設定就什麼都不做
 *   只送：信的代號、時間、名字、分類、內容、回了沒。玩家編號、帳號都不送
 *   送失敗不影響玩家寄信；先記著，10 分鐘後再送（試算表那邊同一封只會有一行，重送沒關係）
 */
const RETRY_MS = 10 * 60 * 1000;
const OLD_MS = 30 * 86400000; // 開機時把 30 天內還沒回的補過去
const CAT = { bug: '🐞 問題', idea: '💡 建議', pay: '💳 贊助、月票', other: '其他' };

export function createMailSheet({ list, url = process.env.MAIL_SHEET_URL ?? '', send = fetch }) {
  const on = /^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(url.trim());
  const wait = new Map(); // 還沒送成功的
  let busy = false;
  let timer = null;
  const row = (x, st) => ({ id: x.id, at: x.at, name: String(x.name ?? ''), cat: CAT[x.c] ?? CAT.other, text: String(x.t ?? ''), st: st ?? (x.re ? '✅ 已回覆' : '還沒回') });
  async function flush() {
    if (busy || !wait.size) return;
    busy = true;
    const rows = [...wait.values()].slice(0, 50);
    try {
      const r = await send(url.trim(), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ rows }), signal: AbortSignal.timeout(20000) });
      const j = await r.json();
      if (!j?.ok) throw new Error('試算表沒收到');
      for (const q of rows) if (wait.get(q.id) === q) wait.delete(q.id);
    } catch (e) {
      console.log(`[來信試算表] 沒送成，等一下再試：${e?.name ?? ''}`); // 不要印網址
      timer ??= setTimeout(() => ((timer = null), flush()), RETRY_MS);
      timer.unref?.();
      return;
    } finally {
      busy = false;
    }
    if (wait.size) flush();
  }
  const push = (x, st) => {
    if (!on || !x) return;
    wait.set(x.id, row(x, st));
    flush();
  };
  return {
    on,
    /** 新的信、回覆了 */
    push,
    del: (x) => push(x, '🗑️ 已刪除'),
    /** 開機：還沒回的補一次 */
    start() {
      if (!on) return;
      const now = Date.now();
      for (const x of list()) if (!x.re && now - x.at < OLD_MS) wait.set(x.id, row(x));
      flush();
    },
  };
}
