/**
 * 💾 帳篷配置存檔（作者 12/7）：把現在的擺法（家具＋屋裡的地板、牆壁）存成 3 格，之後一鍵換回來
 *   門口擺設不存（作者 12/7）。家具是同一批：套用時整間換掉，沒擺到的回背包。
 *   伺服器：server/handlers/homeLayouts.js；前端：src/ui/LayoutSlots.js
 *
 *   存檔：homes[vid].lays = [ 格子 | null, 格子 | null, 格子 | null ]
 *     格子 = { n 名字, t 存的時間, sh 存的時候的造型, g 地板幾格, items: [{ i, x, z, r, c?, fish? }]（下面的先）, deco: { f, w, fc, wc } }
 */
export const LAYOUT_SLOTS = 3;
export const LAYOUT_NAME_MAX = 10;
/** 同一條連線多久內重複按只算第一次（規範 20） */
export const LAYOUT_GAP_MS = 2000;

/** 名字：去掉會壞畫面的字、最多 10 個字；空的就用「配置 N」（前端顯示時翻譯） */
export const cleanLayoutName = (s) =>
  [...String(s ?? '').replace(/[<>&"'`\\\n\r\t]/g, '').trim()].slice(0, LAYOUT_NAME_MAX).join('');

/** 存的時候只留要用的欄位，照「第幾層」排好（下面的先） */
export const packItems = (items = []) =>
  [...items]
    .sort((a, b) => (a.l ?? 0) - (b.l ?? 0))
    .map((it) => {
      const o = { i: it.i, x: it.x, z: it.z, r: it.r ?? 0 };
      if (it.c) o.c = it.c;
      if (it.fish != null && it.fish >= 0) o.fish = it.fish;
      return o;
    });

const keyOf = (items) =>
  packItems(items)
    .map((o) => `${o.i}|${o.x}|${o.z}|${o.r}|${o.c ?? 0}|${o.fish ?? -1}`)
    .sort()
    .join(';');
const decoKey = (d, up) => [d?.f ?? '', d?.w ?? '', d?.fc ?? '', d?.wc ?? '', ...(up ? [d?.f2 ?? '', d?.f2c ?? ''] : [])].join('|'); // up：有存二樓地板的才比

/** 現在帳篷的樣子跟這一格一不一樣（前端用來標「目前就是這一格」） */
export const sameAsHome = (lay, home) => !!lay && keyOf(lay.items) === keyOf(home?.items ?? []) && decoKey(lay.deco, lay.deco?.f2 != null) === decoKey(home?.deco, lay.deco?.f2 != null);
