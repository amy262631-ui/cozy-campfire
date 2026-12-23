/** 📸 每一件商品都要有實物圖（造型、家具、門口擺設、帳篷、釣竿），不然小舖只會看到小圖示 → python3 scripts/pics/run.py */
import { existsSync } from 'node:fs';
import { picKeys } from './pics/keys.js';
const all = picKeys();
const miss = all.filter((k) => !existsSync(`public/pics/${k}.webp`));
if (miss.length) console.log(`❌ 還沒拍實物圖：${miss.join('、')}（跑 python3 scripts/pics/run.py ${miss.slice(0, 6).join(' ')}）`), process.exit(1);
console.log(`✅ ${all.length} 件商品都有實物圖`);
