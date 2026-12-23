/**
 * 👗 營地穿搭比賽（伺服器）。規則在 src/game/contest.js
 * 存檔 contest.json：{ used: [比過的主題], m: { '2027-03': { opts, tv: { vid: 選哪個 }, th, e: { 編號: 參賽 }, vt: { vid: { d, n, p } } } }, hist: { '2027-03': { th, n, top: [參賽] } } }
 *   參賽：{ v: vid, n: 名字, f: [毛色, 動物, 尾巴, 耳朵], ot, oc, p: 姿勢, w: 被選幾次, s: 出現幾次 }；不存照片
 * 玩家身上：wal.ctB = [拿過哪幾場的徽章]、wal.ctG = [領過哪幾場的名次]、wal.cnt.ct1～ct3＝第 1～3 名幾次
 */
import crypto from 'node:crypto';
import { CT_THEMES, CT_THEME_BY_ID, CT_COST, CT_VOTES, CT_POSES, ctPhase } from '../../src/game/contest.js';
import { canMake, takeMaterials } from '../../src/game/materials.js';

const HIST = 12; // 前 3 名的名單留幾場

export function createContest(api, data) {
  data.used ??= [];
  data.m ??= {};
  data.hist ??= {};
  const save = () => api.saveJson('contest.json', data);
  const pend = new Map(); // vid → [左邊編號, 右邊編號]（現在正在選的那一組，只認這一組）

  /** 這一場的資料；沒有就抽 3 個主題 */
  function monthOf(ym) {
    if (data.m[ym]) return data.m[ym];
    // 正常、搞笑、難題各抽 1 個；比過的先不抽，哪一類抽完了那一類就重來（留著最近比過的不要馬上又出現）
    const opts = [undefined, 'fun', 'hard'].map((k) => {
      const all = CT_THEMES.filter((x) => x.k === k).map((x) => x.id);
      let a = all.filter((id) => !data.used.includes(id));
      if (!a.length) {
        const last = data.used.filter((id) => all.includes(id)).at(-1);
        data.used = data.used.filter((id) => !all.includes(id) || id === last);
        a = all.filter((id) => id !== last);
      }
      return a[crypto.randomInt(a.length)];
    });
    for (let i = 2; i; i--) {
      const j = crypto.randomInt(i + 1);
      [opts[i], opts[j]] = [opts[j], opts[i]];
    }
    data.m[ym] = { opts, tv: {}, e: {}, vt: {} };
    save();
    return data.m[ym];
  }
  /** 票選結束：最多票的那個（一樣多就排前面的） */
  function themeOf(ym) {
    const M = monthOf(ym);
    if (!M.th) {
      const n = [0, 0, 0];
      for (const k of Object.values(M.tv)) n[k]++;
      M.th = M.opts[n.indexOf(Math.max(...n))];
      M.tv = {};
      data.used.push(M.th);
      save();
    }
    return M.th;
  }
  /** 投票結束：算前 3 名，參賽資料只留前 3 名 */
  function settle(ym) {
    if (data.hist[ym]) return data.hist[ym];
    const M = data.m[ym];
    if (!M) return null;
    const th = themeOf(ym);
    const all = Object.values(M.e);
    const score = (e) => (e.w + 1) / (e.s + 2); // 出現次數少的不會因為 1 比 0 就衝第一
    const top = all.sort((a, b) => score(b) - score(a) || b.w - a.w || a.t - b.t).slice(0, 3).map(({ v, n, f, ot, oc, p }) => ({ v, n, f, ot, oc, p }));
    data.hist[ym] = { th, n: all.length, top };
    delete data.m[ym];
    for (const k of Object.keys(data.hist).sort().slice(0, -HIST)) delete data.hist[k];
    pend.clear();
    save();
    api.log(`[穿搭比賽] ${ym} 結束：${all.length} 人參加，前 3 名 ${top.map((x) => x.n).join('、')}`);
    return data.hist[ym];
  }
  /** 上線、打開舞台時：把還沒領的名次記到身上（投票結束時不在線上也領得到） */
  function claim(wal, vid) {
    if (!wal || !vid) return 0;
    let got = 0;
    for (const [ym, h] of Object.entries(data.hist)) {
      const k = h.top.findIndex((x) => x.v === vid);
      if (k < 0 || wal.ctG?.includes(ym)) continue;
      wal.ctG = [...(wal.ctG ?? []), ym];
      wal.cnt ??= {};
      if (k === 0) wal.cnt.ct1 = (wal.cnt.ct1 ?? 0) + 1;
      else if (k === 1) wal.cnt.ct2 = (wal.cnt.ct2 ?? 0) + 1;
      else wal.cnt.ct3 = (wal.cnt.ct3 ?? 0) + 1;
      got = k + 1;
    }
    if (got) api.savePlayers();
    return got;
  }
  const pub = (e) => ({ f: e.f, ot: e.ot, oc: e.oc, p: e.p });
  const mineOf = (M, vid) => Object.values(M?.e ?? {}).find((e) => e.v === vid);
  const usedOf = (M, vid) => (M.vt[vid]?.d === api.dayKey() ? M.vt[vid].n : 0);

  function info(wal, vid) {
    const P = ctPhase(api.dayKey());
    if (P.ph === 'off') return { ok: true, ph: 'off' };
    // 換到下一段了：上一場先算好
    for (const ym of Object.keys(data.m)) if (ym < P.ym || (ym === P.ym && (P.ph === 'show' || P.ph === 'rest'))) settle(ym);
    const won = claim(wal, vid);
    const out = { ok: true, ...P, won, badges: (wal?.ctB ?? []).map((x) => x.split('|')) };
    if (P.ph === 'theme') {
      const M = monthOf(P.ym);
      return { ...out, opts: M.opts, my: M.tv[vid] ?? null };
    }
    if (P.ph === 'join' || P.ph === 'vote') {
      const M = monthOf(P.ym);
      const me = mineOf(M, vid);
      return { ...out, th: themeOf(P.ym), n: Object.keys(M.e).length, me: me ? pub(me) : null, left: Math.max(0, CT_VOTES - usedOf(M, vid)) };
    }
    const h = data.hist[P.ym] ?? (data.m[P.ym] ? settle(P.ym) : null);
    return { ...out, th: h?.th ?? null, n: h?.n ?? 0, top: (h?.top ?? []).map((x) => ({ ...pub(x), n: x.n, me: x.v === vid })) };
  }

  function pickTheme(vid, k) {
    const P = ctPhase(api.dayKey());
    if (P.ph !== 'theme') return { ok: false, reason: 'later' };
    if (![0, 1, 2].includes(k)) return { ok: false };
    const M = monthOf(P.ym);
    if (!(vid in M.tv)) api.bump('ctTheme');
    M.tv[vid] = k;
    save();
    return { ok: true, my: k };
  }

  /** 拍照報名：看伺服器上這個人現在穿什麼（不相信前端送來的） */
  function join(wal, player, pose) {
    const P = ctPhase(api.dayKey());
    if (P.ph !== 'join') return { ok: false, reason: 'later' };
    if (!wal || !player?.vid || !CT_POSES[pose]) return { ok: false };
    if (!player.ot?.some((x) => x)) return { ok: false, reason: 'bare' };
    if (!canMake((wal.bk ??= {}), CT_COST)) return { ok: false, reason: 'need' };
    takeMaterials(wal.bk, CT_COST);
    const M = monthOf(P.ym);
    const old = Object.keys(M.e).find((k) => M.e[k].v === player.vid);
    const e = { v: player.vid, n: player.name, f: [player.fur | 0, player.sp | 0, player.tl || '', player.er || ''], ot: [...player.ot], oc: player.oc ? [...player.oc] : undefined, p: pose, w: 0, s: 0, t: Date.now() };
    M.e[old ?? crypto.randomBytes(4).toString('hex')] = e;
    const badge = `${P.ym}|${themeOf(P.ym)}`;
    if (!wal.ctB?.includes(badge)) wal.ctB = [...(wal.ctB ?? []), badge];
    save();
    api.savePlayers();
    if (!old) api.bump('ctJoin');
    return { ok: true, basket: wal.bk, me: pub(e), n: Object.keys(M.e).length };
  }

  /** 拿一組來選：出現次數少的先、自己的不出現、看過的那一組不再出現 */
  function pair(vid, skip = false) {
    const P = ctPhase(api.dayKey());
    if (P.ph !== 'vote') return { ok: false, reason: 'later' };
    const M = monthOf(P.ym);
    const v = M.vt[vid]?.d === api.dayKey() ? M.vt[vid] : (M.vt[vid] = { d: api.dayKey(), n: 0, p: M.vt[vid]?.p ?? [] });
    const left = CT_VOTES - v.n;
    if (left <= 0) return { ok: true, left: 0 };
    let now = pend.get(vid);
    if (now && skip) v.p.push(now.slice().sort().join('-'));
    if (now && (skip || !now.every((k) => M.e[k]))) now = null;
    if (!now) {
      const ids = Object.keys(M.e).filter((k) => M.e[k].v !== vid);
      const seen = new Set(v.p);
      let best = null;
      const rank = new Map(ids.map((k) => [k, M.e[k].s + Math.random() * 1.5]));
      ids.sort((a, b) => rank.get(a) - rank.get(b));
      for (let i = 0; i < ids.length && !best; i++) for (let j = i + 1; j < ids.length && !best; j++) if (!seen.has([ids[i], ids[j]].sort().join('-'))) best = [ids[i], ids[j]];
      if (!best) return pend.delete(vid), { ok: true, left, none: true };
      now = Math.random() < 0.5 ? best : [best[1], best[0]];
      pend.set(vid, now);
    }
    return { ok: true, left, pair: now.map((k) => pub(M.e[k])) };
  }
  function vote(vid, k) {
    const P = ctPhase(api.dayKey());
    const now = pend.get(vid);
    if (P.ph !== 'vote') return { ok: false, reason: 'later' };
    const M = monthOf(P.ym);
    const v = M.vt[vid];
    if (!now || ![0, 1].includes(k) || v?.d !== api.dayKey() || v.n >= CT_VOTES || !now.every((x) => M.e[x])) return pair(vid);
    M.e[now[0]].s++;
    M.e[now[1]].s++;
    M.e[now[k]].w++;
    v.n++;
    v.p.push(now.slice().sort().join('-'));
    pend.delete(vid);
    save();
    api.bump('ctVote');
    return pair(vid);
  }
  /** 後台、測試看狀況 */
  const themeZh = (id) => CT_THEME_BY_ID[id]?.zh ?? '';
  return { info, pickTheme, join, pair, vote, claim, themeZh };
}
