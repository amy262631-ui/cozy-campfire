// 檢查：前端 net.on('某事件') 聽的伺服器通知，有沒有列進 NetworkClient 轉發清單
// 用法：npm run check（跟 check-i18n 一起跑）
// 為什麼：NetworkClient 只轉發清單裡的事件，沒列進去的會被「默默丟掉」、不會報錯
//   出過兩次：11/17 好友密頻 dm、socialBadge 等 9 個；12/5 新手禮補發的 nbBack
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../src', import.meta.url).pathname;
const nc = fs.readFileSync(path.join(root, 'network/NetworkClient.js'), 'utf8');

// ① 轉發清單：for (const ev of ['a', 'b', ...]) socket.on(ev, ...)
const listSrc = nc.match(/for \(const ev of \[([^\]]+)\]\)/)?.[1];
if (!listSrc) {
  console.log('❌ 找不到 NetworkClient 的轉發清單（for (const ev of [...])），檢查程式要跟著改');
  process.exit(1);
}
const allowed = new Set([...listSrc.matchAll(/'([^']+)'/g)].map((m) => m[1]));
// ② NetworkClient 自己發的（status、joined、rejected⋯）
for (const m of nc.matchAll(/this\.#emit\('([^']+)'/g)) allowed.add(m[1]);

// ③ 前端所有 net.on('事件')
const used = new Map(); // 事件 → 第一次出現的位置
(function walk(d) {
  for (const f of fs.readdirSync(d)) {
    const p = path.join(d, f);
    if (fs.statSync(p).isDirectory()) walk(p);
    else if (p.endsWith('.js') && !p.includes(`${path.sep}i18n${path.sep}`)) {
      const src = fs.readFileSync(p, 'utf8');
      for (const m of src.matchAll(/\bnet\.on\(\s*'([^']+)'/g)) {
        if (used.has(m[1])) continue;
        const line = src.slice(0, m.index).split('\n').length;
        used.set(m[1], `${path.relative(path.dirname(root), p)}:${line}`);
      }
    }
  }
})(root);

const missing = [...used].filter(([ev]) => !allowed.has(ev));
if (missing.length) {
  console.log('❌ 這些伺服器通知前端有在聽，但沒列進 src/network/NetworkClient.js 的轉發清單（會被默默丟掉）：');
  for (const [ev, at] of missing) console.log(`   ${ev}　← ${at}`);
  process.exit(1);
}
console.log(`✅ 伺服器通知轉發清單：前端聽的 ${used.size} 種事件都有列進去`);
