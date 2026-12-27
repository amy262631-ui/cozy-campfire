// 檢查：①畫面上的中文有沒有漏翻（程式裡的 t('…')＋目錄資料的 zh／how／hint／note）②{n} 這種空格有沒有對上 ③前端按了、伺服器卻沒人收的事件 ④帳篷前後端的價格、月票、開賣日一不一樣
// 為什麼：12/23 作者「希望不只有我主動提出，你能比我更全面掌控」→ 每次推之前自動掃一遍全遊戲
import { parse } from 'acorn';
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const HAN = /[\u4e00-\u9fff]/;
const js = (dir, skip = []) => fs.readdirSync(dir).flatMap((f) => {
  const p = path.join(dir, f);
  if (skip.includes(f)) return [];
  return fs.statSync(p).isDirectory() ? js(p, skip) : p.endsWith('.js') ? [p] : [];
});
const bad = [];
const dict = {};
for (const l of ['en', 'ja', 'ko', 'dict_ru']) dict[l] = Object.assign({}, ...Object.values(await import(`${root}src/i18n/${l}.js`)).filter((v) => v && typeof v === 'object'));

const texts = new Map(); // 中文 → 出現的地方
const emits = new Map();
const lits = (x) => {
  if (!x) return [];
  if (x.type === 'Literal') return [x.value];
  if (x.type === 'ConditionalExpression') return [...lits(x.consequent), ...lits(x.alternate)];
  if (x.type === 'LogicalExpression') return [...lits(x.left), ...lits(x.right)];
  return x.type === 'TemplateLiteral' && !x.expressions.length ? [x.quasis[0].value.cooked] : [];
};
const walk = (n, at) => {
  if (!n || typeof n.type !== 'string') return;
  if (n.type === 'CallExpression') {
    const pos = `${at}:${n.loc.start.line}`;
    if (n.callee.name === 't') for (const v of lits(n.arguments[0])) if (typeof v === 'string' && HAN.test(v) && !texts.has(v)) texts.set(v, pos);
    const a = n.arguments[0];
    if (n.callee.property?.name === 'request' && a?.type === 'Literal' && !emits.has(a.value)) emits.set(a.value, pos);
  }
  for (const k in n) if (k !== 'loc') Array.isArray(n[k]) ? n[k].forEach((c) => walk(c, at)) : n[k] && typeof n[k] === 'object' && walk(n[k], at);
};
for (const f of js(`${root}src`, ['i18n'])) walk(parse(fs.readFileSync(f, 'utf8'), { ecmaVersion: 'latest', sourceType: 'module', locations: true }), path.relative(root, f));

// 目錄資料（sources.js 只有後台看，不用翻）
for (const f of fs.readdirSync(`${root}src/game`).filter((x) => x.endsWith('.js') && x !== 'sources.js')) {
  const seen = new Set();
  const go = (v, d) => {
    if (!v || typeof v !== 'object' || seen.has(v) || d > 5 || v.isObject3D) return;
    seen.add(v);
    for (const [k, x] of Object.entries(v))
      if (typeof x !== 'string') go(x, d + 1);
      else if (['zh', 'how', 'hint', 'desc', 'czh', 'note'].includes(k) && HAN.test(x) && !texts.has(x)) texts.set(x, `src/game/${f}（${v.id ?? k}）`);
  };
  for (const v of Object.values(await import(`${root}src/game/${f}`))) go(v, 0);
}
const holes = (s) => [...new Set([...s.matchAll(/\{\w+\}/g)].map((m) => m[0]))].sort().join();
for (const [k, at] of texts) {
  const miss = Object.keys(dict).filter((l) => !(k in dict[l]));
  if (miss.length) bad.push(`漏翻 ${miss.join('、')}：「${k.slice(0, 50)}」← ${at}`);
  for (const [l, d] of Object.entries(dict)) if (d[k] && holes(d[k]) !== holes(k)) bad.push(`${l} 的 {} 對不上：「${k.slice(0, 50)}」`);
}

// 📱 iOS 16.3 以前看不懂 (?<=…)、(?<!…)：只要有一個，整個遊戲打不開
for (const f of js(`${root}src`)) if (/\/[^\n]*\(\?<[=!]/.test(fs.readFileSync(f, 'utf8'))) bad.push(`${path.relative(root, f)} 用了 (?<= 或 (?<!，舊 iPhone 會打不開`);

// 🔤 太新的小圖案（12/27 作者回報「挖到前面沒有圖案」）：2024 年以後的都不要用；2021～2022 的要在 public/fonts/emoji-new.woff2 裡（src/ui/emojiFix.js）
const NEW16 = [0x1f6d8, 0x1fa89, 0x1fa8a, 0x1fa8e, 0x1fa8f, 0x1fabe, 0x1fac6, 0x1fac8, 0x1facd, 0x1fadc, 0x1fadf, 0x1fae9, 0x1faea, 0x1faef];
const NEW14 = [[0x1f6dc, 0x1f6df], [0x1fa75, 0x1fa77], [0x1fa7b, 0x1fa7c], [0x1fa87, 0x1fa88], [0x1faa9, 0x1faaf], [0x1fab7, 0x1fabf], [0x1fac3, 0x1fac5], [0x1face, 0x1facf], [0x1fad7, 0x1fadb], [0x1fae0, 0x1fae8], [0x1faf0, 0x1faf8]];
const FONT = new Set([0x1f6dd, 0x1f6de, 0x1f6df, 0x1fa75, 0x1fa76, 0x1fa77, 0x1faa9, 0x1fab7, 0x1fab8, 0x1faba, 0x1fabb, 0x1fabc, 0x1fad7, 0x1fad8, 0x1fad9, 0x1fadb, 0x1fae0, 0x1fae1, 0x1fae7, 0x1faf6]);
for (const f of [...js(`${root}src`), ...js(`${root}server`, ['data', 'node_modules'])])
  for (const ch of new Set(fs.readFileSync(f, 'utf8'))) {
    const c = ch.codePointAt(0);
    if (NEW16.includes(c)) bad.push(`${path.relative(root, f)} 用了太新的圖案 U+${c.toString(16)}，很多手機會變框框，換一個`);
    else if (NEW14.some(([a, b]) => c >= a && c <= b) && !FONT.has(c)) bad.push(`${path.relative(root, f)} 的 ${ch} 不在小字型裡：重做 public/fonts/emoji-new.woff2（做法看 docs/交接說明.md）並加進 FONT`);
  }

const server = js(`${root}server`, ['data', 'node_modules']).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
if (/\bkey\(chan,/.test(server)) bad.push('伺服器有 key(chan, …)：要用 rkey 或 key(chan.ch, …)，不然沒人收得到');
const heard = new Set([...server.matchAll(/\.on\(\s*'([^']+)'/g)].map((m) => m[1]));
for (const [ev, at] of emits) if (!heard.has(ev)) bad.push(`按了「${ev}」伺服器沒有人收 ← ${at}`);

const { TENT_SHAPES } = await import(`${root}src/game/tentShapes.js`);
const homes = fs.readFileSync(`${root}server/homes.js`, 'utf8');
for (const x of TENT_SHAPES) {
  const row = homes.match(new RegExp(`^\\s*${x.id}: \\{([^}]*price[^}]*)\\}`, 'm'))?.[1];
  if (!row) continue;
  const get = (k) => row.match(new RegExp(`\\b${k}: '?([\\w-]+)`))?.[1] ?? '';
  for (const k of ['price', 'pass', 'from']) if (!(k === 'from' && /^[A-Z]/.test(get(k))) && get(k) !== String(x[k] ?? '')) bad.push(`帳篷 ${x.id} 的 ${k} 前後端不一樣：畫面 ${x[k] ?? '無'}、伺服器 ${get(k) || '無'}`);
}

if (bad.length) {
  console.log(`❌ 文字、按鈕、價格有 ${bad.length} 個問題：`);
  for (const b of bad) console.log(`   ${b}`);
  process.exit(1);
}
console.log(`✅ ${texts.size} 句中文四語都有翻、${emits.size} 種按鈕伺服器都有收、帳篷前後端價格日期一致`);
