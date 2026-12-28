/**
 * ✉️ 迷霧森林露營地：把玩家寄給作者的信抄到這份試算表的「玩家來信」分頁
 * 貼在：試算表 → 擴充功能 → Apps Script，部署成「網頁應用程式」（執行身分：我；誰可以存取：任何人）
 * 部署後給的網址只能放在 Render 的 MAIL_SHEET_URL，不要貼給別人
 */
const TAB = '玩家來信';
const HEAD = ['信的代號', '時間', '名字', '分類', '信的內容', '回了沒', '他在說什麼', '建議怎麼做', '幫你寫好的回覆', '你的決定'];

function doPost(e) {
  const lock = LockService.getScriptLock();
  lock.waitLock(15000);
  try {
    const rows = (JSON.parse(e.postData.contents).rows || []).slice(0, 50);
    const ss = SpreadsheetApp.getActiveSpreadsheet();
    let sh = ss.getSheetByName(TAB);
    if (!sh) {
      sh = ss.insertSheet(TAB);
      sh.getRange(1, 1, 1, HEAD.length).setValues([HEAD]).setFontWeight('bold');
      sh.setFrozenRows(1);
    }
    const last = sh.getLastRow();
    const ids = last > 1 ? sh.getRange(2, 1, last - 1, 1).getValues().map((r) => String(r[0]).replace(/^'/, '')) : [];
    // 前面加 ' ＝一定當成文字（信裡打 = 開頭也不會變成公式）
    const txt = (s, n) => "'" + String(s == null ? '' : s).slice(0, n);
    for (const q of rows) {
      if (!/^[a-z0-9]{6,20}$/.test(String(q.id))) continue;
      const k = ids.indexOf(String(q.id));
      if (k >= 0) {
        sh.getRange(k + 2, 6).setValue(txt(q.st, 20)); // 已經有這封：只改「回了沒」
        continue;
      }
      const at = Utilities.formatDate(new Date(Number(q.at)), 'Asia/Taipei', 'yyyy/MM/dd HH:mm');
      sh.appendRow([txt(q.id, 20), txt(at, 20), txt(q.name, 40), txt(q.cat, 20), txt(q.text, 400), txt(q.st, 20)]);
      ids.push(String(q.id));
    }
    return out({ ok: true });
  } catch (err) {
    return out({ ok: false });
  } finally {
    lock.releaseLock();
  }
}

function out(o) {
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}
