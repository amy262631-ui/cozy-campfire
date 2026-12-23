// 檢查：稱號（作者 12/23「幫我整體檢查稱號有無 bug、少列到」）
//   ①id、名字重複 ②分類、字、提示缺了 ③門檻跟寫的次數不一樣 ④計數沒有地方在加（永遠拿不到）⑤還沒開放的先列出來（缺 from）⑥新的蝦、章魚料理忘了算進去
import fs from 'node:fs';
import path from 'node:path';

const root = new URL('../', import.meta.url).pathname;
const { TITLES, TITLE_CATS, TITLE_RANK, TEASE, factsOf, ownedTitles, SHRIMP_DISHES, OCTO_DISHES } = await import(`${root}src/game/titles.js`);
const { DISHES } = await import(`${root}src/game/cooking.js`);
const { POT_RECIPES } = await import(`${root}src/game/potCooking.js`);
const { GATHER_BY_ID } = await import(`${root}src/game/gathering.js`);
const src = fs.readFileSync(`${root}src/game/titles.js`, 'utf8');
const bad = [];
const dup = (key) => TITLES.map((x) => x[key]).filter((v, i, a) => a.indexOf(v) !== i);
for (const v of [...dup('id'), ...dup('zh')]) bad.push(`重複：${v}`);
const zero = factsOf({});
for (const x of TITLES) {
  if (!TITLE_CATS.some((c) => c.id === x.cat)) bad.push(`${x.zh}：沒有「${x.cat}」這個分類，畫面上看不到`);
  if (!x.how || (!x.hint && !x.grant)) bad.push(`${x.zh}：少了拿法或提示`);
  const p = x.prog?.(zero);
  if (p?.some((n) => !Number.isFinite(n))) bad.push(`${x.zh}：進度算不出來（factsOf 少了欄位）`);
  if (/\{n\}/.test(x.how ?? '') !== (x.howN != null)) bad.push(`${x.zh}：how 的 {n} 和 howN 對不上`);
  if (p && x.howN != null && p[1] !== Number(String(x.howN).replace(/,/g, ''))) bad.push(`${x.zh}：寫 ${x.howN} 次，實際門檻是 ${p[1]}`);
}
for (const id of ownedTitles(zero)) bad.push(`${id}：什麼都沒做就拿到`);
for (const id of [...TITLE_RANK, ...TEASE]) if (!TITLES.some((x) => x.id === id)) bad.push(`順序表裡的 ${id} 不存在`);
// 計數：factsOf 讀的 cnt.xx，伺服器一定要有地方加
const files = (d) => fs.readdirSync(d).flatMap((f) => (['data', 'node_modules'].includes(f) ? [] : fs.statSync(path.join(d, f)).isDirectory() ? files(path.join(d, f)) : f.endsWith('.js') ? [path.join(d, f)] : []));
const server = files(`${root}server`).map((f) => fs.readFileSync(f, 'utf8')).join('\n');
const inTcount = [...server.matchAll(/(?:tcount|cntUp)\(([^\n]*)/g)].map((m) => m[1]).join('\n');
for (const k of new Set([...src.matchAll(/cnt\?\.(\w+)/g)].map((m) => m[1])))
  if (!new RegExp(`cnt(?: \\?\\?= \\{\\}\\))?\\.${k} = `).test(server) && !inTcount.includes(`'${k}'`) && !(['bath', 'swing', 'bounce'].includes(k) && server.includes(`${k}: '${k}'`))) bad.push(`計數 ${k}：伺服器沒有地方在加，相關稱號永遠拿不到`);
// 指定某一種東西的稱號：那個東西哪天開放，稱號就要寫 from（不然先列出「？？？」卻拿不到）
for (const x of TITLES) {
  const id = String(x.has ?? '').match(/f\.gd\.(\w+)/)?.[1];
  const it = id && GATHER_BY_ID[id];
  if (id && !it) bad.push(`${x.zh}：找不到東西 ${id}`);
  if (it?.from > '2026-12-20' && it.from !== x.from) bad.push(`${x.zh}：${it.zh} ${it.from} 才有，稱號要寫 from: '${it.from}'`);
}
// 蝦、章魚小管的料理
const typeOf = (n) => (typeof n === 'string' ? (n[0] === '@' ? n.slice(1) : GATHER_BY_ID[n]?.type ?? n) : n.type ?? GATHER_BY_ID[n.id]?.type ?? n.id);
for (const [list, name, ok] of [[SHRIMP_DISHES, 'SHRIMP_DISHES', (t) => ['shrimp', 'pondshrimp'].includes(t)], [OCTO_DISHES, 'OCTO_DISHES', (t) => ['octo', 'squid', 'tl_octopus'].includes(t)]]) {
  const all = [...DISHES, ...POT_RECIPES];
  for (const d of all) if (!list.includes(d.id) && (d.need ?? []).some((n) => ok(typeOf(n)) || (name === 'OCTO_DISHES' && (n.id ?? n) === 'tl_octopus'))) bad.push(`料理「${d.zh}」沒有算進 ${name}（稱號少算）`);
  for (const id of list) if (!all.some((d) => d.id === id)) bad.push(`${name} 的 ${id} 不存在`);
}
if (bad.length) {
  console.log('❌ 稱號有問題：');
  for (const b of bad) console.log(`   ${b}`);
  process.exit(1);
}
console.log(`✅ 稱號 ${TITLES.length} 個：都拿得到、門檻和文字一致、日期對`);
