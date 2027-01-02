/**
 * 帳號與「我的帳篷」的資料規則（伺服器端）。
 *
 * 帳號（選填）：帳號＋密碼 → 對應到一個訪客代號（vid）。松果、帳篷、家具都記在 vid 底下，
 * 所以登入之後，換手機、換電腦都會回來。密碼用 scrypt 加鹽雜湊，不存原始密碼。
 */
import { NEW_TENTS_READY } from '../src/game/newTentFlag.js';
import crypto from 'node:crypto';

import { FURNITURE_CATALOG, CATALOG_BY_ID, canStackOn, stackAt, gridOf, expandPrice, maxItems, ownMax, MAX_STACK, GRID_BASE, moveStack, LOFT_Z, loftRows, hasLoft, canAddTo } from '../src/game/furnitureCatalog.js';

/** 家具價格（資料在 src/game/furnitureCatalog.js，前後端共用） */
export const SHOP = {
  tent: 30,
  ...Object.fromEntries(FURNITURE_CATALOG.filter((f) => !f.gift && !f.craft).map((f) => [f.id, f.price])),
};
export { gridOf, expandPrice, maxItems, ownMax, canStackOn, stackAt, MAX_STACK, CATALOG_BY_ID, moveStack, hasLoft };

// ---------- 帳號 ----------
const NAME_RE = /^[\p{L}\p{N}_]{3,16}$/u;

export function hashPassword(pass, salt = crypto.randomBytes(16).toString('hex')) {
  const hash = crypto.scryptSync(String(pass), salt, 64).toString('hex');
  return { salt, hash };
}

export function checkPassword(pass, rec) {
  const { hash } = hashPassword(pass, rec.salt);
  return crypto.timingSafeEqual(Buffer.from(hash, 'hex'), Buffer.from(rec.hash, 'hex'));
}

/** 檢查帳號密碼格式，錯誤時回傳原因代碼 */
export function validateCredentials(user, pass) {
  if (!NAME_RE.test(String(user ?? ''))) return 'badName';
  if (String(pass ?? '').length < 6 || String(pass).length > 64) return 'badPass';
  return null;
}

// ---------- 帳篷 ----------
/** 帳篷風格（免費切換；跟 src/game/tentStyles.js 一致） */
export const TENT_STYLES = new Set(['classic', 'forest', 'stripe', 'night', 'sakura', 'redspot', 'rainbow', 'patch', 'ember', 'log']);
/** 🎁 分享禮物（小舖買不到）：id → 怎麼拿到（share＝分享一次；refN＝N 位朋友透過連結來玩） */
export const GIFTS = { postcard: 'share', foxlamp: 'ref1', rainbow: 'ref3', telescope: 'ref5', ember: 'pass' };
export const GIFT_FURNITURE = new Set(FURNITURE_CATALOG.filter((f) => f.gift).map((f) => f.id));
/** 🏕️ 中價位新帳篷開賣日（作者 11/12：先隱藏，下週推出時改成那天，跟 src/game/tentShapes.js 的 TENTS_LAUNCH 一樣） */
const TENTS_LAUNCH = '2026-11-15'; // 🏕️ 作者 11/15 開賣（跟 src/game/tentShapes.js 一樣）
/** 帳篷造型：價格（鐘形帳買帳篷就有）、剛買下時換上的花色（跟 src/game/tentShapes.js 一致） */
export const TENT_SHAPES = {
  bell: { price: 0 },
  aframe: { price: 15, style: 'forest' },
  dome: { price: 20, style: 'night' },
  yurt: { price: 25, style: 'classic' },
  circus: { price: 35, style: 'stripe' },
  mushroom: { price: 40, style: 'redspot' },
  // 🏕️ 中間價位（作者 11/12）
  snail: { price: 120, style: 'classic', from: TENTS_LAUNCH }, // 🐌 蝸牛殼屋
  pumpkin: { price: 180, style: 'classic', from: '2027-10-01' }, // 🎃 南瓜屋（萬聖節才上架）
  greenhouse: { price: 200, style: 'classic', from: TENTS_LAUNCH }, // 🌸 花園溫室
  wafu: { price: 250, style: 'log', from: TENTS_LAUNCH }, // 🏮 和風小屋
  cabin: { price: 500, style: 'log' }, // 🏡 雙層小木屋
  // 🎫 月票小屋：要有月票才能買（pass＝需要的等級），買了永久保留
  stardome: { price: 300, style: 'log', pass: 1 }, // 🔭 玻璃星空圓頂屋（兩種月票）
  treehouse: { price: 500, style: 'log', pass: 2 }, // 🌳 私人樹屋（星空月票）
  // 🎄 高級小屋（作者 11/15：提早一起開賣）：11/15 起在小舖賣（from＝台北日期），之後一直賣；用松果買、不用月票
  igloo: { price: 800, style: 'classic', from: '2026-11-15' }, // 🐻‍❄️ 北極熊雪屋（作者 11/12：800，屋裡直接有冰塊燈、雪地毯、窗外飄雪）
  whale: { price: 0, style: 'classic', from: '2026-11-27', fish: true }, // 🐳 藍鯨帳篷：買不到，⛵ 坐船釣到藍鯨寶寶才送
  houseboat: { price: 1500, style: 'log', from: '2026-11-15', pass: 1 }, // 作者 11/15：改成有月票才能買 // ⛵ 船屋（地中海配色）
  machiya: { price: 800, style: 'log', from: '2027-01-14' }, // 🏯 緣日二層町屋（有二樓）
  // ⛺ 1/14 新帳篷（總開關 src/game/newTentFlag.js）
  ...(NEW_TENTS_READY
    ? {
        toast: { price: 280, style: 'classic', from: '2027-01-14' }, // 🍞 吐司麵包屋（12/20 作者）
        teapot: { price: 320, style: 'classic', pass: 1, from: '2027-01-14' }, // 🫖 茶壺屋（12/23 作者；14:48 改成兩種月票都能買）
        train: { price: 380, style: 'classic', pass: 1, from: '2027-01-14' }, // 🚃 森林小火車（12/23 作者；14:48 改成兩種月票都能買）
        bookhouse: { price: 450, style: 'classic', from: '2027-01-14' }, // 📚 書本屋（12/23 作者）
        lighthouse: { price: 600, style: 'classic', pass: 2, from: '2027-02-03' }, // 🗼 燈塔小屋（星空月票）
        cloud: { price: 550, style: 'classic', from: '2027-03-01' }, // ☁️ 雲朵屋（大家都能買）
        bubble: { price: 500, style: 'classic', pass: 1, from: '2027-03-01' }, // 🫧 湖底泡泡屋（兩種月票）
        moonhouse: { price: 600, style: 'classic', pass: 2, from: '2027-04-01' }, // 🌙 月亮屋（星空月票）
        froghouse: { price: 450, style: 'classic', from: '2027-04-01' }, // 🐸 荷葉青蛙屋（大家都能買）
        tuliphouse: { price: 450, style: 'classic', from: '2027-05-01' }, // 🌷 鬱金香小屋（大家都能買）
        hivehouse: { price: 480, style: 'classic', pass: 1, from: '2027-05-01' }, // 🐝 蜂巢小屋（兩種月票）
        balloon: { price: 1500, style: 'classic', from: '2027-02-03' }, // 🎈 熱氣球小屋（大家都能買，有二樓）
      }
    : {}),
};

/** 帳篷的公開代號：不能把 vid（等同登入憑證）給別人看，所以給雜湊過的代號 */
export const homeId = (vid) => crypto.createHash('sha256').update(`cozy-home:${vid}`).digest('base64url').slice(0, 12);

export function newHome() {
  return { tent: false, inv: {}, items: [], open: true };
}

/** 背包裡某樣家具還有幾個沒擺出來 */
export function available(home, id, c = 0) {
  // 🎨 有配色的：cinv['sofa~2'] 記第 2 色有幾件；原色＝總數扣掉有配色的
  if (c) return (home.cinv?.[`${id}~${c}`] ?? 0) - home.items.filter((x) => x.i === id && x.c === c).length;
  const colored = Object.entries(home.cinv ?? {}).reduce((a, [k, n]) => (k.startsWith(`${id}~`) ? a + n : a), 0);
  return (home.inv[id] ?? 0) - colored - home.items.filter((x) => x.i === id && !x.c).length;
}

export function cellFree(home, x, z) {
  return !home.items.some((it) => it.x === x && it.z === z);
}

/** 格子在不在這頂帳篷的地板上（擴建過的帳篷格子比較多） */
export const validCell = (x, z, grid = GRID_BASE, home = null) =>
  Number.isInteger(x) &&
  Number.isInteger(z) &&
  x >= 0 &&
  x < grid &&
  ((z >= 0 && z < grid) || (hasLoft(home) && z >= LOFT_Z && z < LOFT_Z + loftRows(grid))); // 🏡 小木屋二樓

/**
 * 在 (x, z) 這一格最上面再放一件 id，可以的話回傳新的層數，不行回傳原因代碼。
 */
export function stackCheck(home, x, z, id) {
  const stack = stackAt(home.items, x, z);
  if (!canAddTo(stack, id)) {
    if (stack.length >= MAX_STACK && !stack.some((it) => CATALOG_BY_ID[it.i]?.shelf)) return { reason: 'stackFull' };
    return { reason: stack.length ? 'noStack' : 'taken' };
  }
  return { l: stack.length };
}

/**
 * 擴建帳篷：地板往外多一圈。原本的家具跟著平移到新地板的中間（左、前各多一格就往右下挪一格），
 * 外圍只多一格的那一邊交替（偶數→奇數往右下、奇數→偶數不動），讓家具一直留在帳篷中央附近。
 */
export function expandHome(home) {
  const g = gridOf(home);
  const next = g + 1;
  const shift = g % 2 === 0 ? 1 : 0;
  for (const it of home.items) {
    it.x += shift;
    if (it.z < LOFT_Z) it.z += shift; // 二樓從最後面數第幾排，不用跟著挪
  }
  home.grid = next;
  return next;
}
