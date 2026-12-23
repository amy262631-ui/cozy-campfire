/** 📸 每一件造型（和每一色）都要有實物圖，不然試衣間只會看到小圖示 → python3 scripts/pics/run.py */
import { existsSync } from 'node:fs';
import { OUTFITS } from '../src/game/outfits.js';
const miss = OUTFITS.filter((o) => !o.hold).flatMap((o) => [o.id, ...(o.colors ?? []).slice(1).map((_, i) => `${o.id}~${i + 1}`)]).filter((k) => !existsSync(`public/pics/o/${k}.webp`));
if (miss.length) console.log(`❌ 還沒拍實物圖：${miss.join('、')}（跑 python3 scripts/pics/run.py）`), process.exit(1);
console.log('✅ 造型都有實物圖');
