import fs from 'fs';
const { DICT } = await import('../src/i18n/dict.js');
const { RU } = await import('../src/i18n/dict_ru.js');
const files = process.argv.slice(2);
const miss = new Set();
for (const f of files) {
  const s = fs.readFileSync(f, 'utf8');
  for (const m of s.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) {
    const k = m[1].replace(/\\'/g, "'");
    if (!/[一-鿿]/.test(k)) continue;
    if (!(k in DICT.en) || !(k in DICT.ja) || !(k in DICT.ko) || !(k in RU)) miss.add(k);
  }
}
console.log(JSON.stringify([...miss], null, 1));
