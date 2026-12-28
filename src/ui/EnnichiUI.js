/**
 * 🏮 營地緣日的前端接線（規則在 game/ennichi.js、場地在 rooms/ennichi3d.js、伺服器在 server/handlers/ennichi.js）
 *   actions.onEnnichi('goldfish')：撈金魚（gfStart → 小遊戲 → gfEnd → 帶回家／換祭典券）
 *   actions.onEnnichi('board')：看板面板（今晚 3 題、全營地進度、我的祭典券、金魚）
 */
import { t } from '../i18n/i18n.js';
import { GOLDFISH, GOLDFISH_BY_ID, GF_PRICE, ENN_TASK_TK, ENN_ALL_TK, ENN_GOAL_TK, ENN_TOOLS, ENN_CRAFTS, ENN_MAT_BY_ID, ENN_PRIZES, ENN_PRIZE_BY_ID, ENN_SNACKS, ENN_SNACK_BY_ID, ENN_LOT_TK, SHOOT_PRICE } from '../game/ennichi.js';
import { shootGame } from './ShootGame.js';
import { photoSpot } from '../rooms/ennichi3d.js';
import { TRASH } from '../game/trash.js';
import { goldfishGame } from './GoldfishGame.js';

const md = (d) => d && `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}`;
const matInfo = (id) => ENN_MAT_BY_ID[id] ?? TRASH.find((x) => x.id === id) ?? { icon: '❔', zh: id };

export function setupEnnichi({ net, hud, audio, actions, modal, confirmBuy, coins, setCoins, nightLayer, onCraft, player }) {
  let tools = {};
  /** 🔦 強光手電筒：買過就把湖畔自己的燈換成大一號 */
  const applyTools = (tl) => {
    tools = tl ?? {};
    nightLayer?.()?.setStrong?.(!!tools.torch2);
  };
  net.on('joined', () => setTimeout(() => net.request('ennInfo', {}).then((r) => r?.ok && applyTools(r.tools)), 2500));
  let busy = false;
  const fishList = (bag) =>
    GOLDFISH.filter((g) => bag?.[g.id])
      .map((g) => `<span class="enn-fish" style="--c:${g.color}">${g.icon} ${t(g.zh)} ×${bag[g.id]}</span>`)
      .join('');

  /** 撈到的金魚：帶回家 or 換祭典券 */
  function decide(bag) {
    const n = Object.values(bag).reduce((a, b) => a + b, 0);
    const tk = Object.entries(bag).reduce((a, [id, k]) => a + (GOLDFISH_BY_ID[id]?.tk ?? 1) * k, 0);
    modal.open(
      t('🐠 撈到 {n} 條金魚！', { n }),
      `<div class="enn-bag">${fishList(bag)}</div>
       <div class="dex-note">${t('要帶回家養，還是換成祭典券？')}</div>
       <div class="enn-two"><button type="button" class="mini-btn" data-k="keep">${t('🏠 帶回家')}<small>${t('第一次帶回家送你一個金魚缸')}</small></button>
       <button type="button" class="mini-btn" data-k="tk">${t('🎫 換 {n} 張祭典券', { n: tk })}<small>${t('紅 1・紅白 2・黑 3・金 10')}</small></button></div>`,
      (box) => {
        for (const b of box.querySelectorAll('[data-k]'))
          b.addEventListener('click', async () => {
            const r = await net.request('gfDecide', { keep: b.dataset.k === 'keep' });
            modal.close();
            if (!r?.ok) return;
            hud.toast(r.keep ? t('🏠 金魚帶回家了！') : t('🎫 換到 {n} 張祭典券（共 {all} 張）', { n: r.gain, all: r.tk }));
          });
      },
    );
  }

  async function goldfish() {
    if (busy) return;
    busy = true;
    try {
      const r = await net.request('gfStart', {});
      if (!r?.ok) {
        if (r?.reason === 'bag') return decide(r.bag);
        if (r?.reason === 'later') return hud.toast(r.next ? t('🏮 緣日還沒開始，下一場 {a}～{b} 晚上 6 點', { a: md(r.next[0]), b: md(r.next.at(-1)) }) : t('🏮 緣日還沒開始'));
        if (r?.reason === 'poor') return hud.toast(t('今晚的免費次數用完了，再玩一次要 🌰 {n}', { n: r.price }));
        if (r?.reason === 'far') return hud.toast(t('走到撈金魚攤前面再按'));
        return;
      }
      if (r.paid) setCoins?.(r.pc);
      hud.toast(r.paid ? t('🌰 -{n}　開始撈金魚！', { n: r.paid }) : t('免費撈金魚（今晚還剩 {n} 次）', { n: r.free }));
      const res = await goldfishGame(r.fish, { audio, net: r.net });
      const e = await net.request('gfEnd', { got: res.got });
      if (e?.ok && e.bag) setTimeout(() => decide(e.bag), res.r === 'quit' ? 0 : 900);
      else if (e?.ok) hud.toast(t('這次沒撈到⋯下次慢慢移網子試試'));
    } finally {
      busy = false;
    }
  }

  const prizeName = (id) => `${ENN_PRIZE_BY_ID[id]?.icon ?? ''} ${t(ENN_PRIZE_BY_ID[id]?.zh ?? '')}`;

  /** 🎯 射的 */
  async function shoot() {
    if (busy) return;
    busy = true;
    try {
      const r = await net.request('shootStart', {});
      if (!r?.ok) {
        if (r?.reason === 'later') return hud.toast(t('🏮 緣日還沒開始'));
        if (r?.reason === 'poor') return hud.toast(t('今晚的免費次數用完了，再玩一局要 🌰 {n}', { n: r.price }));
        if (r?.reason === 'far') return hud.toast(t('走到射的攤前面再按'));
        return;
      }
      hud.toast(r.paid ? t('🌰 -{n}　開始射的！', { n: r.paid }) : t('免費射的（今晚還剩 {n} 局）', { n: r.free }));
      const res = await shootGame(r.shelf, r.need, r.shots, { audio });
      const e = await net.request('shootEnd', { hits: res.hits });
      if (!e?.ok) return;
      if (e.home) onCraft?.({ home: e.home });
      if (e.won?.length) {
        audio?.sfx('bell');
        hud.toast(t('🎁 拿到 {x}！放進帳篷的背包了', { x: e.won.map(prizeName).join('、') }), 3500);
      } else hud.toast(t('這局沒打倒⋯下次再挑戰！'));
    } finally {
      busy = false;
    }
  }

  async function board() {
    const r = await net.request('ennInfo', {});
    if (!r?.ok) return;
    const own = GOLDFISH.filter((g) => r.gf?.[g.id]);
    const goal = r.goal;
    const pct = goal ? Math.min(100, Math.round((goal.n / goal.need) * 100)) : 0;
    const head = r.on
      ? `<div class="enn-head">${r.nights > 2 ? t('🧧 新春緣日第 {n} 晚', { n: r.night + 1 }) : r.night === 1 ? t('今晚是第二晚') : t('今晚是第一晚')}・${t('晚上 6 點～12 點')}</div>`
      : `<div class="enn-head">${r.next ? (r.next.length > 2 ? t('🧧 新春緣日 {a}～{b} 每晚 6 點～12 點', { a: md(r.next[0]), b: md(r.next.at(-1)) }) : t('下一場 {a}（五）～{b}（六）晚上 6 點～12 點', { a: md(r.next[0]), b: md(r.next[1]) })) : ''}</div>`;
    const tasks = r.on
      ? `<b class="enn-sub">${t('✅ 今晚的任務')}</b>${r.tasks
          .map((x) => `<div class="enn-task ${x.done ? 'done' : ''}"><span>${x.done ? '✔️' : '⬜'} ${t(x.zh)}</span><small>${x.done ? t('完成') : `${x.have}/${x.need}`}・🎫 ${ENN_TASK_TK}</small></div>`)
          .join('')}<div class="dex-note">${r.all ? t('🎉 3 題都做完了！') : t('3 題全做完再加 🎫 {n}', { n: ENN_ALL_TK })}</div>`
      : `<div class="dex-note">${t('緣日晚上這裡會有今晚的 3 題任務')}</div>`;
    const goalHtml = goal
      ? `<b class="enn-sub">${t('🐟 全營地目標：大家一起撈 {need} 條', { need: goal.need })}</b><div class="enn-bar"><i style="width:${pct}%"></i><span>${goal.n} / ${goal.need}</span></div><div class="dex-note">${goal.done ? t('🎉 達成了！有撈過的人都拿到 🎫 {n}＋紀念燈籠', { n: ENN_GOAL_TK }) : t('達成時，這場有撈過金魚的人每人 🎫 {n}＋紀念燈籠', { n: ENN_GOAL_TK })}</div>`
      : '';
    modal.open(
      t('🏮 營地緣日'),
      `${head}
       <div class="enn-mine"><span>🎫 ${t('祭典券')} <b>${r.tk}</b></span><span>🐠 ${t('撈金魚')}：${r.on ? t('今晚免費還剩 {n} 次', { n: r.free }) : t('每晚免費 3 次')}${r.on && !r.free ? t('（之後一次 🌰 {n}）', { n: GF_PRICE }) : ''}</span><span>🎯 ${t('射的')}：${r.on ? t('今晚免費還剩 {n} 局', { n: r.sfree }) : t('每晚免費 3 局')}${r.on && !r.sfree ? t('（之後一局 🌰 {n}）', { n: SHOOT_PRICE }) : ''}</span></div>
       ${tasks}${goalHtml}
       <b class="enn-sub">${t('🏠 帶回家的金魚')}</b><div class="enn-bag">${own.length ? fishList(r.gf) : `<small>${t('還沒有，去撈金魚攤撈撈看')}</small>`}</div>
       ${r.shop ? `<b class="enn-sub">${t('🎫 用祭典券換')}</b>
         <div class="enn-task"><span>🎐 ${t('祭典抽籤')}<small style="display:block;opacity:.75">${t('抽到小吃放進「我的料理」，抽到小物放進背包')}</small></span><button type="button" class="mini-btn" data-lot ${r.tk >= ENN_LOT_TK ? '' : 'disabled'}>🎫 ${ENN_LOT_TK}</button></div>
         <div class="enn-snacks">${ENN_SNACKS.map((x) => `<button type="button" class="mini-btn" data-snack="${x.id}" ${r.tk >= x.tk ? '' : 'disabled'}>${x.icon} ${t(x.zh)}<small>🎫 ${x.tk}</small></button>`).join('')}</div>
         <div class="enn-snacks">${ENN_PRIZES.map((x) => `<button type="button" class="mini-btn" data-swap="${x.id}" ${r.tk >= x.tk ? '' : 'disabled'}>${x.icon} ${t(x.zh)}<small>🎫 ${x.tk}</small></button>`).join('')}</div>` : ''}
       ${r.shop ? `<b class="enn-sub">${t('🛒 緣日商店')}</b>${ENN_TOOLS.map((x) => `<div class="enn-task"><span>${x.icon} ${t(x.zh)}<small style="display:block;opacity:.75">${t(x.how)}</small></span>${r.tools?.[x.id] ? `<small>${t('已經有了')}</small>` : `<button type="button" class="mini-btn" data-buy="${x.id}">🌰 ${x.price}</button>`}</div>`).join('')}<div class="dex-note">${t('🦊 狐狸面具、🎽 祭典法被在營地小舖的「🏮 緣日」')}</div>` : ''}
       ${r.shop ? `<b class="enn-sub">${t('🛠️ 緣日手作')}</b><div class="dex-note">${t('用撿來的垃圾做（回收桶選「留著做手作」，或直接用垃圾袋裡的）；🧵 祭典紅布、✨ 金箔紙跟熊老闆買，每人每天各 2 個')}</div>${ENN_CRAFTS.map((x) => {
         const c = r.crafts?.find((y) => y.id === x.id) ?? { have: [] };
         const ok = x.need.every(([, n], i) => (c.have[i] ?? 0) >= n);
         const chips = x.need.map(([id, n], i) => { const m = matInfo(id); return `<span class="need ${(c.have[i] ?? 0) >= n ? 'ok' : ''}">${m.icon} ${t(m.zh)} ${Math.min(c.have[i] ?? 0, n)}/${n}</span>`; }).join('');
         return `<div class="enn-task enn-craft"><span><b>${x.icon} ${t(x.zh)}</b><small style="display:block;opacity:.75">${x.kind === 'yard' ? t('門口擺設') : t('家具')}${x.pc ? `・🌰 ${x.pc}` : ''}</small><span class="mer-needs">${chips}</span></span>${c.got ? `<small>${t('已經有了')}</small>` : `<button type="button" class="mini-btn" data-craft="${x.id}" ${ok ? '' : 'disabled'}>${t('🛠️ 做')}</button>`}</div>`;
       }).join('')}` : ''}
       ${r.bag ? `<button type="button" class="mini-btn enn-wide" data-bag>${t('🪣 剛撈到的金魚還沒決定，按這裡')}</button>` : ''}`,
      (box) => {
        box.querySelector('[data-bag]')?.addEventListener('click', () => decide(r.bag));
        const tkReason = (q) => (q?.reason === 'tk' ? t('祭典券不夠喔 🎫') : q?.reason === 'later' ? t('還沒開賣喔') : t('沒換成，再試一次吧'));
        box.querySelector('[data-lot]')?.addEventListener('click', async () => {
          const q = await net.request('ennLot', {});
          if (!q?.ok) return hud.toast(tkReason(q));
          if (q.snack) {
            onCraft?.({ dishes: q.dishes });
            audio?.sfx('bell');
            hud.toast(t('🎐 抽到 {x}！放進「我的料理」了，打開料理就能吃', { x: `${ENN_SNACK_BY_ID[q.snack].icon} ${t(ENN_SNACK_BY_ID[q.snack].zh)}` }), 3500);
            return board();
          }
          if (q.home) onCraft?.({ home: q.home });
          audio?.sfx('bell');
          hud.toast(t('🎐 抽到 {x}！放進帳篷的背包了', { x: prizeName(q.prize) }), 3500);
          board();
        });
        for (const b of box.querySelectorAll('[data-snack]'))
          b.addEventListener('click', async () => {
            const q = await net.request('ennSnack', { id: b.dataset.snack });
            if (!q?.ok) return hud.toast(tkReason(q));
            onCraft?.({ dishes: q.dishes });
            audio?.sfx('bell');
            hud.toast(t('{icon} 換到{name}！放進「我的料理」了，打開料理就能吃', { icon: ENN_SNACK_BY_ID[q.snack].icon, name: t(ENN_SNACK_BY_ID[q.snack].zh) }), 3500);
            board();
          });
        for (const b of box.querySelectorAll('[data-swap]'))
          b.addEventListener('click', async () => {
            const x = ENN_PRIZE_BY_ID[b.dataset.swap];
            const q = await net.request('ennSwap', { id: x.id });
            if (!q?.ok) return hud.toast(tkReason(q));
            if (q.home) onCraft?.({ home: q.home });
            audio?.sfx('bell');
            hud.toast(t('🎁 換到 {x}！放進帳篷的背包了', { x: prizeName(x.id) }), 3000);
            board();
          });
        for (const b of box.querySelectorAll('[data-craft]'))
          b.addEventListener('click', async () => {
            const x = ENN_CRAFTS.find((y) => y.id === b.dataset.craft);
            if (x.pc && confirmBuy && !(await confirmBuy().ask({ icon: x.icon, name: t(x.zh), price: x.pc, coins: coins?.() }))) return;
            b.disabled = true;
            const q = await net.request('ennCraft', { id: x.id });
            if (!q?.ok) return (b.disabled = false), hud.toast(({ need: t('材料還不夠喔'), poor: t('松果不夠喔 🌰'), noTent: t('先買帳篷，才能放家具 ⛺'), have: t('已經有了'), later: t('還沒開賣喔') })[q?.reason] ?? t('沒做成，再試一次吧'));
            onCraft?.(q);
            audio?.sfx('bell');
            hud.toast(x.kind === 'yard' ? t('🛠️ 做好{name}了！到帳篷營地的小舖「🏠 布置 → 門口」擺出來', { name: t(x.zh) }) : t('🛠️ 做好{name}了！放進帳篷的背包了', { name: t(x.zh) }));
            board();
          });
        for (const b of box.querySelectorAll('[data-buy]'))
          b.addEventListener('click', async () => {
            const x = ENN_TOOLS.find((y) => y.id === b.dataset.buy);
            if (confirmBuy && !(await confirmBuy().ask({ icon: x.icon, name: t(x.zh), price: x.price, coins: coins?.() }))) return;
            const q = await net.request('ennBuy', { id: x.id });
            if (!q?.ok) return hud.toast(q?.reason === 'poor' ? t('松果不夠喔 🌰') : q?.reason === 'have' ? t('已經有了') : t('還沒開賣喔'));
            applyTools(q.tools);
            audio?.sfx('bell');
            hud.toast(t('🛒 買到{name}了！', { name: t(x.zh) }));
            board();
          });
      },
    );
  }

  /** 📸 探頭拍照：走到比較近的那個洞後面、面向前面（大家看得到臉從洞裡露出來） */
  const photo = () => {
    if (!player) return;
    const p0 = player.position;
    const i = [0, 1].sort((a, b) => Math.hypot(p0.x - photoSpot(a).x, p0.z - photoSpot(a).z) - Math.hypot(p0.x - photoSpot(b).x, p0.z - photoSpot(b).z))[0];
    const sp = photoSpot(i);
    player.position.x = sp.x;
    player.position.z = sp.z;
    player.rotationY = sp.ry;
    audio?.sfx('tap');
    hud.toast(i === 0 ? t('📸 變成狐狸了！請朋友站到前面看你，或按截圖存起來') : t('📸 變成金魚了！請朋友站到前面看你，或按截圖存起來'), 3500);
  };
  actions.onEnnichi = (kind) => (kind === 'goldfish' ? goldfish() : kind === 'shoot' ? shoot() : kind === 'photo' ? photo() : board());

  net.on('ennTask', ({ done, all, gain, tk }) => {
    audio?.sfx('bell');
    hud.toast(`${t('✅ 緣日任務完成：{x}', { x: done.map((x) => t(x)).join('、') })}　🎫 +${gain}${all ? `　${t('🎉 3 題全做完！')}` : ''}（${t('共 {n} 張', { n: tk })}）`);
  });
  net.on('ennGoalDone', ({ gain }) => {
    audio?.sfx('bell');
    hud.toast(t('🎉 全營地撈金魚目標達成！你也有撈，🎫 +{n}，這一場的紀念燈籠也放進背包了 🏮', { n: gain }));
  });
  net.on('ennGoal', () => {}); // 全營地進度（看板打開時再拿最新的）
  return { goldfish, board };
}
