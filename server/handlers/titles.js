/**
 * 🏅 稱號櫃（作者 12/7；規則在 src/game/titles.js；index.js 只接線，規範 14）
 *
 *   socket 'titleInfo'          → { ok, own: [id], wear, prog: { id: [目前, 門檻] }, tg: [作者頒發的] }
 *   socket 'titleWear' { id }   戴上（'' ＝不戴）；同房間的人馬上看到（'titleOn' { id: socket.id, ti }）
 *   check(socket, wal)          玩家做了可能拿到稱號的事之後叫：有新的就送 'titleNew' { ids }（第一次檢查 first: true，一次說完不一個一個跳）
 *   tiOf(wal)                   頭上要顯示的代碼（publicInfo 用；沒開放、沒戴、戴的已經沒有了 → undefined）
 *   grant(vid, id) / take(vid, id)   /admin 頒發、收回作者頒發的稱號
 *
 *   錢包：wal.tw 戴的稱號 id、wal.tg 作者頒發的、wal.tSeen 已經通知過的（才知道哪些是新的）
 *   12/11（五）0:00 之前（open1211）全部不動作
 */
import { TITLES, SOCIAL_N, TITLE_BY_ID, factsOf, ownedTitles, hasTitle, titleCode, bestTitle } from '../../src/game/titles.js';
import { open1211, taipeiDay } from '../../src/game/dailySpecial.js';

const WEAR_GAP_MS = 1500;

export function createTitles({ io, players, saveJson, socketsOf }) {
  function tiOf(w) {
    if (!open1211() || !w?.tw) return undefined;
    const x = TITLE_BY_ID[w.tw];
    if (!x) return undefined;
    const f = factsOf(w);
    return hasTitle(x, f) ? titleCode(x.id, f) : undefined;
  }

  function view(w) {
    const f = factsOf(w);
    const prog = {};
    for (const x of TITLES) if (x.prog) prog[x.id] = x.prog(f).map((n) => Math.floor(n ?? 0));
    const own = ownedTitles(f);
    // 📣 12/24 社牛是「一天 10 個人」：多給今天幾個（玩家以為有留就算）
    const n = w?.sn?.d === taipeiDay().key ? w.sn.o.length : 0;
    const day = n ? { social1: [n, SOCIAL_N], social2: [n, SOCIAL_N] } : {};
    return { ok: true, own, wear: own.includes(w?.tw) ? w.tw : '', prog, day, ti: tiOf(w) ?? '' };
  }

  function check(socket, w) {
    if (!open1211() || !w) return;
    const own = ownedTitles(factsOf(w));
    if (!w.tSeen) {
      w.tSeen = own;
      // 作者 12/7 08:57：第一次（12/11 上線那天）還沒戴過 → 自動戴上最高級的，第一天大家頭上就熱鬧；之後自己換（選了「不戴」＝ '' 就不會再自動）
      let wore = '';
      const best = bestTitle(own); // 開玩笑的稱號不挑（只有那種就不自動戴）
      if (best && w.tw === undefined) {
        w.tw = wore = best;
        const ti = tiOf(w) ?? '';
        for (const r of socket.rooms) if (r !== socket.id) io.to(r).except(socket.id).emit('titleOn', { id: socket.id, ti });
        for (const s of socketsOf(socket.data.vid)) s.emit('titleOn', { id: s.id, ti, me: true });
      }
      saveJson('players.json', players);
      if (own.length) socket.emit('titleNew', { ids: own, first: true, wore });
      return;
    }
    const fresh = own.filter((id) => !w.tSeen.includes(id));
    if (!fresh.length) return;
    w.tSeen = [...new Set([...w.tSeen, ...fresh])];
    saveJson('players.json', players);
    for (const s of socketsOf(socket.data.vid)) s.emit('titleNew', { ids: fresh });
  }

  function info(socket, w, ack) {
    if (!open1211()) return ack?.({ ok: false, reason: 'later' });
    if (!w) return ack?.({ ok: false });
    check(socket, w);
    ack?.(view(w));
  }

  function wear(socket, ctx, data = {}, ack) {
    const { player, wal: w, rkey } = ctx;
    if (!open1211()) return ack?.({ ok: false, reason: 'later' });
    if (!w || !player) return ack?.({ ok: false });
    const now = Date.now();
    if (now - (socket.data.twAt ?? 0) < WEAR_GAP_MS) return ack?.({ ok: false, reason: 'tooFast' });
    socket.data.twAt = now;
    const id = String(data.id ?? '');
    if (id && !ownedTitles(factsOf(w)).includes(id)) return ack?.({ ok: false, reason: 'notOwned' });
    w.tw = id;
    saveJson('players.json', players);
    const ti = tiOf(w) ?? '';
    if (rkey) io.to(rkey).emit('titleOn', { id: socket.id, ti });
    for (const s of socketsOf(player.vid)) if (s.id !== socket.id) s.emit('titleOn', { id: s.id, ti, me: true }); // 同一個人別的裝置
    ack?.({ ok: true, wear: id, ti });
  }

  /** /admin 頒發：回傳錯誤字串或 null */
  function grant(vid, id) {
    const w = players[vid];
    const x = TITLE_BY_ID[id];
    if (!w) return '找不到這位玩家';
    if (!x?.grant && !x?.grantable) return '沒有這個稱號';
    if ((w.tg ?? []).includes(id)) return '他已經有這個稱號了';
    if (x.retired) return '這個稱號停用了，不能再頒（拿到的人會留著）';
    if (x.one && Object.values(players).some((p) => p !== w && (p?.tg ?? []).includes(id))) return '這個稱號「只給一個人」，已經頒給別人了';
    w.tg = [...(w.tg ?? []), id];
    if (w.tSeen) w.tSeen = [...new Set([...w.tSeen, id])]; // 這個用「作者頒給你」那則通知，不再跳一般的
    saveJson('players.json', players);
    for (const s of socketsOf(vid)) s.emit('titleNew', { ids: [id], grant: true });
    return null;
  }
  function take(vid, id) {
    const w = players[vid];
    if (!w || !(w.tg ?? []).includes(id)) return '他沒有這個稱號（自動拿到的收不回）';
    w.tg = w.tg.filter((x) => x !== id);
    if (w.tw === id) w.tw = '';
    w.tSeen = (w.tSeen ?? []).filter((x) => x !== id);
    saveJson('players.json', players);
    return null;
  }

  return { tiOf, view, check, info, wear, grant, take };
}
