/**
 * 🏮 營地緣日（伺服器）。設定在 src/game/ennichi.js（規範 14：新功能放獨立檔案，index.js 只留接線）
 *
 *   info(player, wal)               看板面板要的東西：今晚 3 題、全營地進度、我的祭典券、金魚、還有幾次免費
 *   start(player, wal, roomId)      撈金魚開始：在攤位前面、緣日晚上；免費次數用完扣 5 🌰 → 伺服器出這一局水槽裡的金魚
 *   end(socket, player, wal, data)  撈完：前端說撈到第幾條，伺服器檢查（只能是這一局有的魚、數量不能太誇張）
 *   decide(socket, wal, data)       撈到的金魚：帶回家（wal.gf）或換祭典券（wal.etk）
 *   ev(socket, wal, ev, n)          任務事件（添柴、撈到幾條⋯）；做完一題自動給祭典券
 *
 * 存檔：
 *   wal.etk＝祭典券、wal.gf＝{ 金魚 id: 幾條 }（帶回家的，金魚缸做好就會出現）、wal.gfBag＝剛撈到還沒決定的
 *   wal.enn＝{ d: 哪一天, f: 今晚用了幾次免費, p: { 題目: 做了多少 }, ok: { 題目: 1 }, all: 1 }
 *   totals.enn＝{ 場次: { n: 大家撈了幾條, who: { vid: 1 }, done: 1 } }；達成送那一場的紀念燈籠（enn_lamp_YYMMDD）
 *   wal.gfL＝最新帶回家的 8 條（homes[vid].gfTank 跟著存，金魚缸畫這個）；第一次帶回家送 enn_tank
 */
import { ennLampId, isLongEnn } from '../../src/game/ennichiDates.js';
import { ennichiNow, ENNICHI_DATES, ENNICHI_STALLS, nextEnnichi, GOLDFISH_BY_ID, GF_FREE, GF_PRICE, GF_MAX, GF_IN_TANK, GF_NEAR, gfRoll, ennTasksOf, ENN_TASK_TK, ENN_ALL_TK, ENN_GOAL, ENN_GOAL_LONG, ENN_GOAL_TK, ENN_TOOL_BY_ID, ENNICHI_FROM, ENN_MAT_BY_ID, ENN_MAT_DAY, ENN_CRAFT_BY_ID, ENN_CRAFTS, ennHave, ENN_PRIZE_BY_ID, SHOOT_FREE, SHOOT_PRICE, SHOOT_SHOTS, shootShelf, ENN_SNACK_BY_ID, ENN_LOT_TK, ennLotRoll } from '../../src/game/ennichi.js';

export function createEnnichi(api) {
  const plays = new Map(); // vid → { fish, at }
  const shoots = new Map(); // vid → { shelf, need, at }：🎯 射的這一局
  const goalNeed = (st) => Number(process.env.ENN_GOAL) || (isLongEnn(ENNICHI_DATES[st.set]) ? ENN_GOAL_LONG : ENN_GOAL);
  const setKey = (st) => (st.test ? `test-${st.day}` : ENNICHI_DATES[st.set]?.[0] ?? st.day);
  const goalOf = (st) => ((api.totals.enn ??= {})[setKey(st)] ??= { n: 0, who: {} });
  const front = (id) => ENNICHI_STALLS.find((s) => s.id === id)?.front;
  /** 換到新的一晚：任務、免費次數重來 */
  const mine = (wal, st) => {
    if (wal.enn?.d !== st.day) wal.enn = { d: st.day, f: 0, p: {}, ok: {} };
    return wal.enn;
  };
  const tkGive = (wal, n) => {
    wal.etk = (wal.etk ?? 0) + n;
    return wal.etk;
  };
  const view = (wal, vid) => {
    const st = ennichiNow();
    const me = st.on ? mine(wal, st) : { p: {}, ok: {}, f: 0 };
    const g = st.on ? goalOf(st) : null;
    return {
      ok: true,
      on: st.on,
      night: st.night,
      nights: ENNICHI_DATES[st.set]?.length ?? 2,
      next: nextEnnichi(),
      free: st.on ? Math.max(0, GF_FREE - me.f) : GF_FREE,
      sfree: st.on ? Math.max(0, SHOOT_FREE - (me.s ?? 0)) : SHOOT_FREE, // 🎯 射的今晚免費還剩幾局
      price: GF_PRICE,
      tk: wal.etk ?? 0,
      gf: wal.gf ?? {},
      bag: wal.gfBag ?? null,
      tools: wal.etool ?? {}, // 🛒 買過的緣日工具
      crafts: ENN_CRAFTS.map((x) => ({ id: x.id, have: x.need.map(([id]) => ennHave(wal, id)), got: x.kind === 'yard' ? !!api.homeOf(vid)?.yard?.own?.includes(x.id) : 0 })),
      emat: wal.emat ?? {},
      shop: st.test || st.day >= ENNICHI_FROM, // 1/14 起才賣
      tasks: st.on ? ennTasksOf(st.day).map((x) => ({ id: x.id, zh: x.zh, need: x.need, have: Math.min(x.need, me.p[x.id] ?? 0), done: !!me.ok[x.id] })) : [],
      all: !!me.all,
      goal: g ? { n: g.n, need: goalNeed(st), done: !!g.done, me: !!g.who[vid] } : null,
    };
  };

  /** 任務事件：做完一題 → 給 2 張；3 題都做完 → 再給 3 張 */
  function ev(socket, wal, name, n = 1) {
    const st = ennichiNow();
    if (!st.on || !wal || n <= 0) return;
    const me = mine(wal, st);
    const tasks = ennTasksOf(st.day);
    let gain = 0;
    const done = [];
    for (const x of tasks) {
      if (x.ev !== name || me.ok[x.id]) continue;
      me.p[x.id] = (me.p[x.id] ?? 0) + n;
      if (me.p[x.id] >= x.need) {
        me.ok[x.id] = 1;
        gain += ENN_TASK_TK;
        done.push(x.zh);
      }
    }
    if (!done.length) return;
    let all = false;
    if (!me.all && tasks.every((x) => me.ok[x.id])) {
      me.all = 1;
      all = true;
      gain += ENN_ALL_TK;
    }
    tkGive(wal, gain);
    api.saveJson('players.json', api.players);
    socket?.emit('ennTask', { done, all, gain, tk: wal.etk });
    console.log(`[緣日] ${socket?.data?.name ?? ''} 做完任務：${done.join('、')}${all ? '（3 題全做完）' : ''}`);
  }

  /** 🐠 撈金魚開始 */
  function start(player, wal, roomId) {
    const st = ennichiNow();
    if (!st.on) return { ok: false, reason: 'later', next: nextEnnichi() };
    if (!player?.vid || !wal || roomId !== 'forest_main') return { ok: false };
    const f = front('goldfish');
    if (Math.hypot(player.x - f.x, player.z - f.z) > GF_NEAR + 1.5) return { ok: false, reason: 'far' };
    if (wal.gfBag) return { ok: false, reason: 'bag', bag: wal.gfBag }; // 上一次撈到的還沒決定
    const me = mine(wal, st);
    let paid = 0;
    if (me.f >= GF_FREE) {
      if ((wal.pc ?? 0) < GF_PRICE) return { ok: false, reason: 'poor', price: GF_PRICE };
      wal.pc -= GF_PRICE;
      paid = GF_PRICE;
    } else me.f++;
    const fish = gfRoll();
    plays.set(player.vid, { fish, at: Date.now(), paid });
    api.saveJson('players.json', api.players);
    return { ok: true, fish, free: Math.max(0, GF_FREE - me.f), paid, pc: wal.pc, net: !!wal.etool?.gf_net };
  }

  /** 撈完：got＝撈到這一局第幾條（index） */
  function end(socket, player, wal, data = {}) {
    const p = player?.vid && plays.get(player.vid);
    if (!p || !wal) return { ok: false };
    plays.delete(player.vid);
    const sec = (Date.now() - p.at) / 1000;
    if (sec > 180) return { ok: false, reason: 'late' };
    const idx = [...new Set((Array.isArray(data.got) ? data.got : []).map((i) => Math.floor(Number(i))).filter((i) => i >= 0 && i < p.fish.length))];
    const cap = Math.min(GF_MAX, Math.floor(sec / 1.2)); // 一條至少要 1.2 秒（瞄準、撈起來）
    const got = idx.slice(0, Math.max(0, cap)).map((i) => p.fish[i]);
    const bag = {};
    for (const id of got) bag[id] = (bag[id] ?? 0) + 1;
    const n = got.length;
    ev(socket, wal, 'gfPlay', 1);
    if (n) {
      wal.gfBag = bag;
      wal.cnt ??= {};
      wal.cnt.gf = (wal.cnt.gf ?? 0) + n;
      if (got.includes('gf_gold')) wal.cnt.gfGold = (wal.cnt.gfGold ?? 0) + 1;
      ev(socket, wal, 'gf', n);
      if (got.some((id) => GOLDFISH_BY_ID[id]?.tk >= 3)) ev(socket, wal, 'gfRare', 1);
      addGoal(player.vid, n);
      api.titles?.check(socket, wal); // 🐠 撈金魚高手、✨ 金色好運
      if (got.includes('gf_gold')) console.log(`[緣日] ✨ ${player.name} 撈到金色金魚`);
    }
    api.saveJson('players.json', api.players);
    return { ok: true, bag: wal.gfBag ?? null, n };
  }

  /** 撈到的金魚：keep＝帶回家，不然換祭典券 */
  function decide(socket, wal, data = {}) {
    const bag = wal?.gfBag;
    if (!bag) return { ok: false };
    delete wal.gfBag;
    const n = Object.values(bag).reduce((a, b) => a + b, 0);
    if (data.keep) {
      wal.gf ??= {};
      for (const [id, k] of Object.entries(bag)) wal.gf[id] = (wal.gf[id] ?? 0) + k;
      // 🐟 金魚缸裡游最新 5 條；第一次帶回家送一個金魚缸（作者 12/19 10:10）
      wal.gfL = [...(wal.gfL ?? []), ...Object.entries(bag).flatMap(([id, k]) => Array(k).fill(id))].slice(-GF_IN_TANK);
      const vid = socket?.data?.vid;
      if (vid) {
        api.homeOf(vid).gfTank = wal.gfL;
        api.saveJson('homes.json', api.homes);
        if (api.grantGift(vid, 'enn_tank')) console.log(`[緣日] 🐟 ${socket.data.name ?? ''} 第一次帶金魚回家，送金魚缸`);
      }
      ev(socket, wal, 'keep', n);
      api.saveJson('players.json', api.players);
      return { ok: true, keep: true, gf: wal.gf, tk: wal.etk ?? 0 };
    }
    const gain = Object.entries(bag).reduce((a, [id, k]) => a + (GOLDFISH_BY_ID[id]?.tk ?? 1) * k, 0);
    tkGive(wal, gain);
    ev(socket, wal, 'trade', 1);
    api.saveJson('players.json', api.players);
    return { ok: true, keep: false, gain, tk: wal.etk, gf: wal.gf ?? {} };
  }

  /** 🐟 全營地目標：大家一起撈（所有分流加在一起）；達成 → 有撈過的人每人 5 張＋紀念燈籠先記著 */
  let lastCast = 0;
  function addGoal(vid, n) {
    const st = ennichiNow();
    const g = goalOf(st);
    g.n += n;
    g.who[vid] = 1;
    const need = goalNeed(st);
    if (!g.done && g.n >= need) {
      g.done = 1;
      for (const v of Object.keys(g.who)) {
        const w = api.players[v];
        if (!w) continue;
        tkGive(w, ENN_GOAL_TK);
        if (!st.test) api.grantGift(v, ennLampId(ENNICHI_DATES[st.set][0])); // 🏮 這一場的紀念燈籠（木牌寫日期）
        else api.grantGift(v, ennLampId(ENNICHI_DATES[0][0]));
        for (const s of api.socketsOf(v)) s.emit('ennGoalDone', { tk: w.etk, gain: ENN_GOAL_TK });
      }
      api.io.emit('ennGoal', { n: g.n, need, done: 1 });
      console.log(`[緣日] 🎉 全營地目標達成（${g.n}/${need}），${Object.keys(g.who).length} 人拿獎勵`);
    } else if (Date.now() - lastCast > 5000) {
      lastCast = Date.now();
      api.io.emit('ennGoal', { n: g.n, need, done: g.done ? 1 : 0 });
    }
    api.saveJson('totals.json', api.totals);
  }

  /** 🛒 買緣日工具（買一次永久） */
  function buy(socket, wal, data = {}) {
    const x = ENN_TOOL_BY_ID[String(data.id ?? '')];
    const st = ennichiNow();
    if (!x || !wal) return { ok: false };
    if (!st.test && st.day < ENNICHI_FROM) return { ok: false, reason: 'later' };
    if (wal.etool?.[x.id]) return { ok: false, reason: 'have' };
    if ((wal.pc ?? 0) < x.price) return { ok: false, reason: 'poor' };
    wal.pc -= x.price;
    (wal.etool ??= {})[x.id] = 1;
    api.saveJson('players.json', api.players);
    socket.emit('wallet', { pc: wal.pc, delta: -x.price, reason: 'ennTool' });
    console.log(`[緣日] 🛒 ${socket?.data?.name ?? ''} 買了${x.zh}`);
    return { ok: true, id: x.id, tools: wal.etool, pc: wal.pc };
  }

  /** 🐻 熊老闆的限量材料（每人每天各 2 個）：near＝熊老闆在旁邊（index.js 判斷） */
  function matBuy(socket, wal, data = {}, near = false) {
    const x = ENN_MAT_BY_ID[String(data.id ?? '')];
    const st = ennichiNow();
    if (!x || !wal) return { ok: false };
    if (!st.test && st.day < ENNICHI_FROM) return { ok: false, reason: 'later' };
    if (!near) return { ok: false, reason: 'far' };
    if (wal.emd?.d !== st.day) wal.emd = { d: st.day };
    if ((wal.emd[x.id] ?? 0) >= ENN_MAT_DAY) return { ok: false, reason: 'limit' };
    if ((wal.pc ?? 0) < x.price) return { ok: false, reason: 'poor' };
    wal.pc -= x.price;
    wal.emd[x.id] = (wal.emd[x.id] ?? 0) + 1;
    (wal.emat ??= {})[x.id] = (wal.emat[x.id] ?? 0) + 1;
    api.saveJson('players.json', api.players);
    socket.emit('wallet', { pc: wal.pc, delta: -x.price, reason: 'ennMat' });
    return { ok: true, emat: wal.emat, left: ENN_MAT_DAY - wal.emd[x.id] };
  }
  const matView = (wal) => {
    const d = ennichiNow().day;
    const used = wal?.emd?.d === d ? wal.emd : {};
    return { on: ennichiNow().test || d >= ENNICHI_FROM, list: Object.values(ENN_MAT_BY_ID).map((x) => ({ ...x, left: ENN_MAT_DAY - (used[x.id] ?? 0), have: wal?.emat?.[x.id] ?? 0 })) };
  };

  /** 🛠️ 緣日手作：材料（垃圾袋→採集籃→熊老闆材料）＋松果 → 家具或門口擺設 */
  function craft(socket, wal, data = {}) {
    const x = ENN_CRAFT_BY_ID[String(data.id ?? '')];
    const st = ennichiNow();
    const vid = socket?.data?.vid;
    if (!x || !wal || !vid) return { ok: false };
    if (!st.test && st.day < ENNICHI_FROM) return { ok: false, reason: 'later' };
    const h = api.homeOf(vid);
    if (x.kind === 'furn' && !h.tent) return { ok: false, reason: 'noTent' };
    if (x.kind === 'yard' && (h.yard?.own ?? []).includes(x.id)) return { ok: false, reason: 'have' };
    if (x.need.some(([id, n]) => ennHave(wal, id) < n)) return { ok: false, reason: 'need' };
    if ((wal.pc ?? 0) < x.pc) return { ok: false, reason: 'poor' };
    for (const [id, n] of x.need) {
      let left = n;
      for (const bag of [wal.tbag, wal.bk, wal.emat]) {
        if (!bag || left <= 0) continue;
        const k = Math.min(left, bag[id] ?? 0);
        if (!k) continue;
        bag[id] -= k;
        if (!bag[id]) delete bag[id];
        left -= k;
      }
    }
    if (x.pc) {
      wal.pc -= x.pc;
      socket.emit('wallet', { pc: wal.pc, delta: -x.pc, reason: 'ennCraft' });
    }
    if (x.kind === 'furn') {
      h.inv[x.id] = (h.inv[x.id] ?? 0) + 1;
    } else {
      h.yard ??= { own: [] };
      h.yard.own ??= [];
      h.yard.own.push(x.id);
    }
    api.saveJson('homes.json', api.homes);
    api.saveJson('players.json', api.players);
    console.log(`[緣日] 🛠️ ${socket.data.name ?? ''} 做了${x.zh}`);
    return { ok: true, id: x.id, kind: x.kind, home: api.publicHome?.(h), basket: wal.bk ?? {}, tbag: wal.tbag ?? {}, emat: wal.emat ?? {}, pc: wal.pc };
  }

  /** 🎁 給一樣緣日小物（家具，放進帳篷背包） */
  const givePrize = (vid, id) => {
    const h = api.homeOf(vid);
    h.inv[id] = (h.inv[id] ?? 0) + 1;
    api.saveJson('homes.json', api.homes);
    return h;
  };

  /** 🍡 祭典小吃放進「我的料理」（可以吃、請客、捐博物館）；料理圖鑑也算看過了 */
  const giveSnack = (socket, wal, id) => {
    wal.dish ??= {};
    wal.dish[id] = (wal.dish[id] ?? 0) + 1;
    (wal.cooked ??= {})[id] = 1;
    wal.cnt ??= {};
    wal.cnt.snack = (wal.cnt.snack ?? 0) + 1;
    ev(socket, wal, 'snack', 1);
  };

  /** 🎯 射的開始：攤位前面、緣日晚上；每晚免費 3 局，之後 5 🌰。伺服器排架子＋每一格要打中幾發才會倒（Infinity＝這局怎麼打都不倒） */
  function shootStart(player, wal, roomId) {
    const st = ennichiNow();
    if (!st.on) return { ok: false, reason: 'later', next: nextEnnichi() };
    if (!player?.vid || !wal || roomId !== 'forest_main') return { ok: false };
    const f = front('shoot');
    if (Math.hypot(player.x - f.x, player.z - f.z) > GF_NEAR + 1.5) return { ok: false, reason: 'far' };
    const me = mine(wal, st);
    let paid = 0;
    if ((me.s ?? 0) >= SHOOT_FREE) {
      if ((wal.pc ?? 0) < SHOOT_PRICE) return { ok: false, reason: 'poor', price: SHOOT_PRICE };
      wal.pc -= SHOOT_PRICE;
      paid = SHOOT_PRICE;
    } else me.s = (me.s ?? 0) + 1;
    const shelf = shootShelf();
    const need = shelf.map((id) => {
      const h = ENN_PRIZE_BY_ID[id].hard;
      if (h === 1) return Math.random() < 0.55 ? 1 : 2;
      if (h === 2) return Math.random() < 0.5 ? 2 : 99;
      return Math.random() < 0.4 ? 3 : 99;
    });
    shoots.set(player.vid, { shelf, need, at: Date.now() });
    api.saveJson('players.json', api.players);
    return { ok: true, shelf, need, shots: SHOOT_SHOTS, free: Math.max(0, SHOOT_FREE - (me.s ?? 0)), paid, pc: wal.pc };
  }
  /** 射的打完：hits＝每一格打中幾發；伺服器自己算哪幾樣倒了 */
  function shootEnd(socket, player, wal, data = {}) {
    const p = player?.vid && shoots.get(player.vid);
    if (!p || !wal) return { ok: false };
    shoots.delete(player.vid);
    if (Date.now() - p.at > 180000) return { ok: false, reason: 'late' };
    const hits = p.shelf.map((_, i) => Math.max(0, Math.floor(Number(data.hits?.[i]) || 0)));
    if (hits.reduce((a, b) => a + b, 0) > SHOOT_SHOTS) return { ok: false, reason: 'cheat' };
    const won = p.shelf.filter((id, i) => hits[i] >= p.need[i]);
    ev(socket, wal, 'shootPlay', 1);
    let h = null;
    for (const id of won) h = givePrize(player.vid, id);
    if (won.length) {
      ev(socket, wal, 'shootWin', won.length);
      wal.cnt ??= {};
      wal.cnt.shoot = (wal.cnt.shoot ?? 0) + won.length;
      if (won.includes('enn_foxdoll')) console.log(`[緣日] 🦊 ${player.name} 射的打倒小狐狸公仔`);
      api.titles?.check(socket, wal);
    }
    api.saveJson('players.json', api.players);
    return { ok: true, won, home: h ? api.publicHome?.(h) : null };
  }
  /** 🎐 抽籤（3 張）：小吃當場吃、小物放進背包 */
  function lottery(socket, wal) {
    const st = ennichiNow();
    const vid = socket?.data?.vid;
    if (!wal || !vid) return { ok: false };
    if (!st.test && st.day < ENNICHI_FROM) return { ok: false, reason: 'later' };
    if ((wal.etk ?? 0) < ENN_LOT_TK) return { ok: false, reason: 'tk' };
    wal.etk -= ENN_LOT_TK;
    const r = ennLotRoll();
    let h = null;
    if (r.prize) h = givePrize(vid, r.prize);
    else giveSnack(socket, wal, r.snack);
    api.saveJson('players.json', api.players);
    return { ok: true, ...r, tk: wal.etk, home: h ? api.publicHome?.(h) : null, dishes: wal.dish };
  }
  /** 🎁 兌換架：用祭典券直接換小物 */
  function exchange(socket, wal, data = {}) {
    const x = ENN_PRIZE_BY_ID[String(data.id ?? '')];
    const st = ennichiNow();
    const vid = socket?.data?.vid;
    if (!x || !wal || !vid) return { ok: false };
    if (!st.test && st.day < ENNICHI_FROM) return { ok: false, reason: 'later' };
    if ((wal.etk ?? 0) < x.tk) return { ok: false, reason: 'tk' };
    wal.etk -= x.tk;
    const h = givePrize(vid, x.id);
    api.saveJson('players.json', api.players);
    return { ok: true, id: x.id, tk: wal.etk, home: api.publicHome?.(h) };
  }
  /** 🍡 小吃：用祭典券換、當場吃 */
  function snack(socket, wal, data = {}) {
    const x = ENN_SNACK_BY_ID[String(data.id ?? '')];
    const st = ennichiNow();
    if (!x || !wal) return { ok: false };
    if (!st.test && st.day < ENNICHI_FROM) return { ok: false, reason: 'later' };
    if ((wal.etk ?? 0) < x.tk) return { ok: false, reason: 'tk' };
    wal.etk -= x.tk;
    giveSnack(socket, wal, x.id);
    api.saveJson('players.json', api.players);
    return { ok: true, snack: x.id, tk: wal.etk, dishes: wal.dish };
  }

  return { info: (wal, vid) => (wal ? view(wal, vid) : { ok: false }), start, end, decide, ev, buy, matBuy, matView, craft, shootStart, shootEnd, lottery, exchange, snack };
}
