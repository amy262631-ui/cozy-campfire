import { t } from '../i18n/i18n.js';
import { dexIcon } from './itemPic.js';
import { shrimpOpen } from '../game/shrimpPond.js';
import { octoOpen } from '../game/octopus.js';
import { tideOpen } from '../game/tidal.js';
import { AQUA_ITEMS as ALL_AQUA, aquaOpen, aquaItemOpen, nightDayOpen, CAGE_MIN, CAGE_PRICE } from '../game/aquatic.js';

/** 已經開放的水中生物（12/25 的螃蟹、水母那天才出現在圖鑑） */
const openItems = () => ALL_AQUA.filter((x) => aquaItemOpen(x));

/**
 * 🦐 水中生物圖鑑頁＋摸到、收籠的提示（12/11；規則在 game/aquatic.js）
 *   圖鑑跟採集圖鑑分開（採集圖鑑、標本櫃的總數不變）；找到過的用採集的 gdex 記
 */
const stars = (r) => '★'.repeat(r);

/** 圖鑑頁（fishingUI.extraTabs 的一頁） */
export function aquaDexTab({ found, basket }) {
  return {
    id: 'aqua',
    label: t('🦐 水中生物'),
    hidden: () => !aquaOpen(),
    title: () => t('🦐 水中生物 {n}／{total}', { n: openItems().filter((x) => found(x.id)).length, total: openItems().length }),
    render: () => {
      const AQUA_ITEMS = openItems();
      const card = (x) =>
        found(x.id)
          ? `<div class="dex-card rarity-${x.rarity}">${dexIcon(x)}<b>${t(x.zh)}</b><small>${stars(x.rarity)}</small><em>${t('採集籃裡 ×{n}', { n: basket()[x.id] ?? 0 })}</em></div>`
          : `<div class="dex-card unknown"><i class="dex-emoji">${x.icon}</i><b>${t('？？？')}</b><small>${stars(x.rarity)}</small><em>${t(x.hint)}</em></div>`;
      const grp = (type, title) => `<div class="dex-note">${title}</div><div class="dex-grid">${AQUA_ITEMS.filter((x) => x.type === type || (type === 'tideshell' && x.type === 'tidebig')).map(card).join('')}</div>`;
      return `<div class="dex-note">${t('🐚 湖畔的水邊冒泡泡的地方，走過去按 E 摸蜆仔；附近一起摸的人越多，越容易摸到黃金蜆。')}</div>
        <div class="dex-note">${t('🪤 水底籠子：碼頭兩邊的木樁按 E 放籠子（第一次 {p} 🌰 買），掛一個餌，{m} 分鐘後回來收。蟲蟲多抓一隻、魚稀有的比較多、蔬菜普通。', { p: CAGE_PRICE, m: CAGE_MIN })}</div>
        ${grp('clam', t('🐚 摸蜆仔'))}
        ${grp('shrimp', t('🪤 水底籠子'))}
        ${nightDayOpen() ? `<div class="dex-note">${t('🔦 晚上 6 點～早上 6 點：湖畔岸邊有螃蟹、岸邊淺水和碼頭兩邊飄著水母。在湖畔按 E 打開手電筒，照到的才會亮起來、才撈得到，走近再按 E 撈。同一區大家看到同一批，先到先撈；湖畔的人越多，冒得越快，月光蟹、極光水母也比較常出現。')}</div>${grp('crab', t('🦀 夜間照水・螃蟹'))}${grp('jelly', t('🪼 夜間照水・水母'))}` : ''}
        ${tideOpen() ? `<div class="dex-note">${t('🦪 潮間帶：每天 6、11、16、19、21 點湖畔退水 40 分鐘。左邊木樁用蚵刀撬牡蠣、中間濕沙冒泡的小洞用耙子挖貝、右邊的石頭翻開看看；工具在岸上的「🧰 潮間帶工具」買。大家一起挖，稀有的比較好遇到。')}</div>${grp('oyster', t('🦪 撬牡蠣'))}${grp('tideshell', t('⛏️ 挖貝'))}${grp('tiderock', t('🪨 翻石頭'))}` : ''}
        ${shrimpOpen() ? `<div class="dex-note">${t('🎣 湖畔岸上的釣蝦場：餌料攤買餌、池邊坐下來，在池底拖著餌找蝦窩，浮標沉下去才拉。旁邊告示牌有教學和本週排行榜。')}</div>${grp('pondshrimp', t('🎣 釣蝦場'))}` : ''}
        ${octoOpen() ? `<div class="dex-note">${t('🐙 湖中間的紅白浮標是章魚壺：坐船划過去，壺旁邊冒泡泡就是有章魚，按 F 拉繩子。外圈縮到中間那一下按「拉！」，連續 3 次沒拉好牠會噴墨跑掉。')}</div>${grp('octo', t('🐙 章魚壺'))}
        <div class="dex-note">${t('🦑 晚上 6 點～早上 6 點，湖面會亮起幾團集魚燈光：把船划進光裡按 F 夜釣。按住收線，跳出「！」的時候放手，張力保持在綠色那段收得最快。')}</div>${grp('squid', t('🦑 夜釣'))}` : ''}
        <div class="dex-note">${t('抓到的放在採集籃，可以煮料理、賣給熊老闆，也能放進帳篷的蝦蟹缸')}</div>`;
    },
  };
}

/** 摸到蜆仔、收籠子的提示：第一次抓到 → 圖鑑新收錄；摸蜆仔有人一起 → 說一聲 */
export function aquaToast(hud, it, { first, gain, count, together, found }) {
  if (first) {
    const all = openItems();
    const n = all.filter((x) => found(x.id)).length;
    return hud.toast(t('🦐 水中生物新收錄：{icon} {name}！+{n} 🌰（{c}／{t}）', { icon: it.icon, name: t(it.zh), n: gain, c: n, t: all.length }), 4500);
  }
  hud.toast(t('🐚 摸到{icon} {name}（採集籃裡有 {n} 個）', { icon: it.icon, name: t(it.zh), n: count }) + (together >= 2 ? `・${t('👥 {n} 個人一起摸，黃金蜆比較好遇到', { n: together })}` : ''), 2600);
}
