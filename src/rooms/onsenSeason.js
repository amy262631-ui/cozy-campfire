import { isAutumn, isSakura, isSnowSeason } from '../game/season.js';

/**
 * ❄️🌸🌿🍁 溫泉谷跟著季節換（作者 12/24「所以溫泉區是長年櫻花還是會改變」→ 可）
 *   日期跟營火廣場同一套（game/season.js）：冬 11/27～元宵、春 ～3/31、秋 10/1～11/26、其他是夏
 *   ⚡ 只換顏色和飄的東西，模型一樣；走進溫泉谷的時候才看是哪一季
 *   leaf 樹葉、dome 天空（下→上）、bits 地上和水面的花瓣落葉、fall 飄什麼
 */
const LOOK = {
  winter: { leaf: [0xdfe8ee, 0xc6d4dd, 0xf2f7fa], bits: null, fall: 'snow', c: ['.92,.96,1.', '1.,1.,1.'], dome: [0x7f90b4, 0x40568a, 0x17234a], fog: 0x5a6c92, ground: 0xb7c4d2, far: 0x8495a8, pine: 0x47685c, snow: 1 },
  spring: { leaf: [0xf7b9cf, 0xfad0de, 0xf29dbb], bits: [0xf7b9cf, 0xfad0de, 0xf29dbb], fall: 'petal', c: ['.8,.22,.38', '.92,.45,.6'], dome: [0x8a6a96, 0x575290, 0x252b5a], fog: 0x5b5f8c, ground: 0x6f8b62, far: 0x465c4a, pine: 0x3a5c48 },
  summer: { leaf: [0x6fae5a, 0x88c26c, 0x5a994d], bits: [0xffffff, 0xfff3b0, 0xf7d94c], fall: 'fly', c: ['.75,1.,.3', '1.,.95,.35'], dome: [0x6f97a0, 0x376680, 0x16305a], fog: 0x466a78, ground: 0x5d8d55, far: 0x3a5c46, pine: 0x2f5a42 },
  autumn: { leaf: [0xdb6a32, 0xeb9440, 0xc2452c], bits: [0xdb6a32, 0xeb9440, 0xc2452c], fall: 'petal', c: ['.72,.12,.03', '.85,.3,.04'], dome: [0xc98260, 0x84506c, 0x2c2856], fog: 0x755862, ground: 0x868050, far: 0x564e38, pine: 0x4c5a3a },
};
export const onsenSeason = () => (isSnowSeason() ? 'winter' : isSakura() ? 'spring' : isAutumn() ? 'autumn' : 'summer');
export const seasonLook = () => LOOK[onsenSeason()];

/** ❄️ 積雪：朝上的那幾面刷白（合成一塊的模型，直接改頂點顏色）；太低的（石板路、水面花瓣）不刷 */
export function snowCap(geo, minY = 0.09) {
  const { position: p, normal: n, color: c } = geo.attributes;
  if (!c) return;
  for (let i = 0; i < p.count; i++) {
    if (p.getY(i) < minY) continue;
    const k = Math.min(1, Math.max(0, (n.getY(i) - 0.42) / 0.3)) * 0.92;
    if (k > 0) c.setXYZ(i, c.getX(i) + (0.86 - c.getX(i)) * k, c.getY(i) + (0.92 - c.getY(i)) * k, c.getZ(i) + (0.97 - c.getZ(i)) * k);
  }
}
