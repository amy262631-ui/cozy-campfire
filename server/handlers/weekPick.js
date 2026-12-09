/**
 * 🎁 每週任務做完：自己挑獎勵（作者 12/9：「臉妝併進每週造型，可以拿造型、不想也能換松果」「不想要太多分支都在拿造型」）
 *   三選一：👒 本週造型／😊 下一款臉妝（照 MAKEUP_ORDER 順序）／🌰 WEEKLY_DUP_PC 顆松果
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   wal.wkPend = { wk, look }：這週做完了、還沒挑（隔週也可以挑；下一週又做完時還沒挑 → 舊的自動換松果）
 *   pend(vid, look)        做完 5 題時叫
 *   view(vid)              給任務本：{ wk, look, lookOwned, face, pc } 或 null
 *   pick(vid, c)           c：'look' | 'face' | 'pc' → 回傳錯誤字串或 null
 */
export function createWeekPick({ players, saveJson, grantOutfit, giveTo, MAKEUP_ORDER, WEEKLY_DUP_PC }) {
  const nextFace = (w) => MAKEUP_ORDER.find((m) => !(w.outfits ?? []).includes(m)) ?? null;

  function pick(vid, c) {
    const w = players[vid];
    const p = w?.wkPend;
    if (!p) return 'none';
    if (c === 'look') {
      if ((w.outfits ?? []).includes(p.look)) return 'owned';
      grantOutfit(vid, p.look, 'qweek');
    } else if (c === 'face') {
      const f = nextFace(w);
      if (!f) return 'owned';
      grantOutfit(vid, f, 'stamp');
    } else if (c === 'pc') giveTo(vid, WEEKLY_DUP_PC, 'weeklyPc');
    else return 'bad';
    delete w.wkPend;
    saveJson('players.json', players);
    return null;
  }

  function pend(vid, wk, look) {
    const w = players[vid];
    if (!w) return;
    if (w.wkPend) pick(vid, 'pc'); // 上一次的還沒挑：先換成松果（不會不見）
    w.wkPend = { wk, look };
    saveJson('players.json', players);
  }

  function view(vid) {
    const w = players[vid];
    const p = w?.wkPend;
    if (!p) return null;
    return { wk: p.wk, look: p.look, lookOwned: (w.outfits ?? []).includes(p.look), face: nextFace(w), pc: WEEKLY_DUP_PC };
  }

  return { pend, view, pick };
}
