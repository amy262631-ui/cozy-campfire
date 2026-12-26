/** 📸 每一件商品都要有實物圖（造型、家具、門口擺設、帳篷、釣竿），不然小舖只會看到小圖示 → python3 scripts/pics/run.py */
import { existsSync } from 'node:fs';
import { picKeys } from './pics/keys.js';
import { FISH } from '../src/fishing/fishData.js';
import { hasFishShape } from '../src/fishing/fishShapes.js';
// 🐟 12/26：每一種魚都要有自己的樣子（fishShapes.js 的 SPEC），不然會是舊的橢圓模型（竹節魚、魟魚、海豹、藍鯨漏過一次）
const old = FISH.map((f, i) => (f.junk || hasFishShape(i) ? null : `${i} ${f.name}`)).filter(Boolean);
if (old.length) console.log(`❌ 這些魚還沒有新樣子：${old.join('、')}（fishShapes.js 的 SPEC）`), process.exit(1);
const all = picKeys();
const miss = all.filter((k) => !existsSync(`public/pics/${k}.webp`));
if (miss.length) console.log(`❌ 還沒拍實物圖：${miss.join('、')}（跑 python3 scripts/pics/run.py ${miss.slice(0, 6).join(' ')}）`), process.exit(1);
console.log(`✅ ${all.length} 件商品都有實物圖、每種魚都有自己的樣子`);
