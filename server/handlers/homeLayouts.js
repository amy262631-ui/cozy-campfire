/**
 * 💾 帳篷配置存檔（作者 12/7；規則在 src/game/homeLayouts.js，規範 14：index.js 只接線）
 *
 *   socket 'homeLayout' { op, slot, name }
 *     op 'list'  → { ok, slots }
 *     op 'save'  → 把現在的家具＋地板牆壁存進第 slot 格（覆蓋）
 *     op 'load'  → 套用第 slot 格：整間換掉，沒擺到的回背包；缺的、放不下的跳過，回傳跳過幾件
 *     op 'del'   → 清掉第 slot 格
 *     op 'name'  → 改第 slot 格的名字
 *   要在自己的帳篷裡；同一條連線 2 秒內重複送只算第一次（規範 20）
 */
import { CATALOG_BY_ID, hasColors, ALL_COLORS, fishFits, roomFor, ALL_ITEMS_CAP, gridOf, LOFT_Z } from '../../src/game/furnitureCatalog.js';
import { available, validCell, stackCheck, homeId } from '../homes.js';
import { FISH } from '../../src/fishing/fishData.js';
import { FLOOR_BY_ID, WALL_BY_ID, DECO_COLOR_BY_ID } from '../../src/game/homeDeco.js';
import { LAYOUT_SLOTS, LAYOUT_GAP_MS, cleanLayoutName, packItems } from '../../src/game/homeLayouts.js';
import { open1211 } from '../../src/game/dailySpecial.js';

export function createHomeLayouts(api) {
  /** 給前端看的（不送整份家具清單，只送摘要＋比對用的清單） */
  const view = (h) =>
    Array.from({ length: LAYOUT_SLOTS }, (_, k) => {
      const s = h.lays?.[k];
      return s ? { n: s.n ?? '', t: s.t ?? 0, sh: s.sh ?? 'bell', g: s.g ?? gridOf(h), items: s.items ?? [], deco: s.deco ?? null } : null;
    });

  /**
   * 存的時候地板比較小、之後擴建過：家具跟擴建時一樣往中間挪（homes.js expandHome 的規則），位置才對得上
   */
  function grow(items, from, to) {
    const out = items.map((o) => ({ ...o }));
    for (let g = from; g < to; g++) {
      const shift = g % 2 === 0 ? 1 : 0;
      if (!shift) continue;
      for (const it of out) {
        it.x += shift;
        if (it.z < LOFT_Z) it.z += shift;
      }
    }
    return out;
  }

  /** 照存的樣子一件一件擺（下面的先）；擺不了的記原因跳過 */
  function build(h, wal, lay) {
    const g = gridOf(h);
    const src = (lay.g ?? g) < g ? grow(lay.items ?? [], lay.g, g) : (lay.items ?? []);
    const h2 = { ...h, items: [] };
    const skip = { none: 0, cell: 0, tooMany: 0 };
    for (const raw of src.slice(0, ALL_ITEMS_CAP)) {
      const i = String(raw?.i ?? '');
      const x = Number(raw?.x);
      const z = Number(raw?.z);
      const f = CATALOG_BY_ID[i];
      if (!f || i === 'tent') {
        skip.none++;
        continue;
      }
      const c = hasColors(f) ? Math.floor(api.num(raw.c, 0, ALL_COLORS.length - 1, 0)) : 0;
      if (available(h2, i, c) <= 0) {
        skip.none++; // 送人、用掉了，或這件現在不在背包
        continue;
      }
      if (!validCell(x, z, g, h)) {
        skip.cell++; // 換了造型（沒有 2F）或地板變小
        continue;
      }
      const chk = stackCheck(h2, x, z, i);
      if (chk.reason) {
        skip.cell++; // 下面那件沒擺到，疊不上去
        continue;
      }
      if (!roomFor(h2, i)) {
        skip.tooMany++;
        continue;
      }
      const it = { i, x, z, r: Math.floor(api.num(raw.r, 0, 3, 0)), l: chk.l };
      if (c) it.c = c;
      if (i === 'spider_nest' && raw.n >= 0 && raw.n < 99) it.n = raw.n | 0; // 🕸️
      const fi = raw.fish == null ? -1 : Math.floor(api.num(raw.fish, -1, FISH.length - 1, -1));
      if (fi >= 0 && f.fish && !api.junk.has(fi) && fi in (wal?.dex ?? {}) && fishFits(f, FISH[fi])) it.fish = fi;
      h2.items.push(it);
    }
    return { items: h2.items, skip };
  }

  /** 地板、牆壁：沒買過的花色（理論上不會）就保持現在的 */
  function decoOf(h, d) {
    if (!d) return { deco: h.deco ?? null, bad: 0 };
    const own = h.decoOwn ?? [];
    const ok = (id, BY) => id in BY && (!BY[id].price || own.includes(id));
    const out = { ...(h.deco ?? {}) };
    let bad = 0;
    for (const [k, BY] of [['f', FLOOR_BY_ID], ['f2', FLOOR_BY_ID], ['w', WALL_BY_ID]]) {
      if (k === 'f2' && d.f2 == null) continue; // 🪵 以前存的沒有二樓地板：保持現在的
      const id = String(d[k] ?? '');
      if (!ok(id, BY)) {
        bad++;
        continue;
      }
      out[k] = id;
      const cid = String(d[`${k}c`] ?? '');
      out[`${k}c`] = cid in DECO_COLOR_BY_ID && BY[id]?.tint ? cid : '';
    }
    return { deco: out, bad };
  }

  function handle(socket, ctx, data = {}, ack) {
    const { player, roomId, homeOwner, wal, rkey } = ctx;
    if (!open1211()) return ack?.({ ok: false, reason: 'later' }); // 🗓️ 12/11（五）本週小更新一起開
    if (!player || roomId !== 'home' || homeOwner !== player.vid) return ack?.({ ok: false, reason: 'notHome' });
    const h = api.homes[player.vid];
    if (!h?.tent) return ack?.({ ok: false, reason: 'noTent' });
    const op = String(data.op ?? '');
    if (op === 'list') return ack?.({ ok: true, slots: view(h) });
    const k = Math.floor(Number(data.slot));
    if (!(k >= 0 && k < LAYOUT_SLOTS)) return ack?.({ ok: false, reason: 'bad' });
    const now = Date.now();
    // 存、套用、刪掉：2 秒內重複送只算第一次（改名不用擋）
    if (op !== 'name') {
      if (now - (socket.data.layAt ?? 0) < LAYOUT_GAP_MS) return ack?.({ ok: false, reason: 'tooFast' });
      socket.data.layAt = now;
    }
    h.lays = Array.from({ length: LAYOUT_SLOTS }, (_, j) => h.lays?.[j] ?? null);

    if (op === 'save') {
      const old = h.lays[k];
      const name = data.name != null ? cleanLayoutName(data.name) : old?.n ?? '';
      const d = h.deco ?? {};
      h.lays[k] = { n: name, t: now, sh: h.shape ?? 'bell', g: gridOf(h), items: packItems(h.items ?? []), deco: { f: d.f ?? '', w: d.w ?? '', fc: d.fc ?? '', wc: d.wc ?? '', f2: d.f2 ?? '', f2c: d.f2c ?? '' } };
      api.saveJson('homes.json', api.homes);
      api.bump?.('laySave');
      return ack?.({ ok: true, slots: view(h) });
    }
    if (op === 'name') {
      if (!h.lays[k]) return ack?.({ ok: false, reason: 'empty' });
      h.lays[k].n = cleanLayoutName(data.name);
      api.saveJson('homes.json', api.homes);
      return ack?.({ ok: true, slots: view(h) });
    }
    if (op === 'del') {
      h.lays[k] = null;
      api.saveJson('homes.json', api.homes);
      return ack?.({ ok: true, slots: view(h) });
    }
    if (op === 'load') {
      const lay = h.lays[k];
      if (!lay) return ack?.({ ok: false, reason: 'empty' });
      const { items, skip } = build(h, wal, lay);
      const dc = decoOf(h, lay.deco);
      h.items = items;
      if (dc.deco) h.deco = dc.deco;
      api.fixDine(h, player.vid); // 餐桌收起來的話，上面的料理退回主人
      api.saveJson('homes.json', api.homes);
      api.saveJson('players.json', api.players);
      const home = api.publicHome(h);
      api.io.to([rkey, `home:${player.vid}`]).emit('homeUpdate', { owner: homeId(player.vid), home });
      api.bump?.('layLoad');
      const n = skip.none + skip.cell + skip.tooMany;
      if (n) console.log(`[配置] ${player.name ?? player.vid} 套用第 ${k + 1} 格：跳過 ${n} 件`, skip);
      return ack?.({ ok: true, home, skip, decoBad: dc.bad ?? 0, placed: items.length, slots: view(h) });
    }
    return ack?.({ ok: false, reason: 'bad' });
  }

  return { handle };
}
