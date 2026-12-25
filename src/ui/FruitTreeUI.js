/**
 * 🌳 搖樹掉水果＋木桶果樹：前端接線（規則 game/fruitTrees.js；3/15 開）
 *   main.js 只呼叫一次 setupFruitTrees(...)，回傳 { setState（進森林時）, openTub（按門口的木桶）, played（towerFx） }
 */
import { t } from '../i18n/i18n.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { FRUIT_TREES, FRUIT_SPOTS, FRUIT_BY_ID, TUB_WATER_MAX, TUB_WATER_MS } from '../game/fruitTrees.js';
import { smallIcon } from './itemPic.js';
import { bugSizeLine } from './LampBugUI.js';

export function setupFruitTrees({ net, hud, audio, actions, player, room, camp, modal, inRoom, tipOnce, took, refreshCamp }) {
  const layer = room.fruitTrees;
  let busy = false;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  const left = (ms) => {
    const m = Math.max(1, Math.ceil(ms / 60000));
    if (m >= 1440) return t('{d} 天 {h} 小時', { d: Math.floor(m / 1440), h: Math.floor((m % 1440) / 60) });
    return m >= 60 ? t('{h} 小時 {m} 分', { h: Math.floor(m / 60), m: m % 60 }) : t('{m} 分鐘', { m });
  };
  const nameOf = (id) => `${GATHER_BY_ID[id].icon} ${t(GATHER_BY_ID[id].zh)}`;

  // ---------- 迷霧森林：搖樹 ----------
  if (layer) {
    layer.onLand = (k) => inRoom() && audio.sfx(k === 'seed' ? 'ding' : 'stone');
    layer.onPick = () => inRoom() && audio.sfx('tap');
    net.on('treeFx', ({ k }) => inRoom() && layer.sway(k));
    actions.onShakeTree = async (i) => {
      if (busy) return;
      if (!net.online) return hud.toast(t('連上伺服器才能用'));
      if (layer.isDone(i)) return hud.toast(t('🌳 這種樹今天搖過了，明天會再結果'), 2200);
      const x = FRUIT_SPOTS[i];
      if (!actions.perform('shake', 1.15, Math.atan2(x.x - player.position.x, x.z - player.position.z))) return;
      busy = true;
      const [r] = await Promise.all([net.request('treeShake', { k: i }), wait(280)]);
      busy = false;
      if (r?.done) layer.setDone(r.done);
      if (!r?.ok) return hud.toast(r?.reason === 'done' ? t('🌳 這種樹今天搖過了，明天會再結果') : t('再靠近一點'), 2200);
      if (!inRoom()) return took(r);
      layer.sway(i);
      audio.sfx('kuji');
      navigator.vibrate?.(60);
      tipOnce('shake', t('🌳 果子掉下來了，走過去就撿得到！每種樹一天搖一次'));
      layer.drop(i, r, player.position, () => {
        took(r);
        const all = r.items.map((q) => `${nameOf(q.id)} ×${q.n}`).join('、');
        const first = r.items.filter((q) => q.first);
        audio.sfx(first.length || r.seed ? 'bell' : 'catch');
        hud.toast((first.length ? t('📖 圖鑑新收錄！{list}，+{n} 🌰', { list: all, n: r.gain }) : t('🧺 撿到 {list}', { list: all })) + (r.m ? bugSizeLine(r.m) : ''), first.length ? 4500 : 3000);
        if (r.seed) setTimeout(() => hud.toast(t('🌱 還有一顆{name}的種子！種在帳篷門口的「木桶果樹」裡，會長成自己的果樹', { name: t(x.zh) }), 6500), 1800);
      });
    };
  }

  // ---------- 帳篷門口：木桶果樹 ----------
  const face = (plot, yard) => Math.atan2(yard.col.x - player.position.x, yard.col.z - player.position.z);
  async function harvest(plot, yard) {
    if (busy || !actions.perform('shake', 1.15, face(plot, yard))) return;
    busy = true;
    const r = await net.request('tubHarvest', {});
    busy = false;
    if (!r?.ok) return hud.toast(t('現在還不能採'));
    camp.tubShake(plot.tent.hid);
    audio.sfx('kuji');
    await wait(900);
    took(r);
    audio.sfx('catch');
    hud.toast(t('🧺 自己種的 {list}！明天又會結果', { list: r.items.map((q) => `${nameOf(q.id)} ×${q.n}`).join('、') }), 4000);
    refreshCamp();
  }
  async function water(plot, yard, v) {
    if (busy || !actions.perform('water', 1.8, face(plot, yard))) return;
    busy = true;
    const r = await net.request('tubWater', { hid: plot.tent.hid });
    busy = false;
    if (!r?.ok) return hud.toast(t('現在不能澆水'));
    await wait(900);
    audio.sfx('tap');
    hud.toast(t('💧 幫{name}澆了水，少等 {h} 小時，謝謝你！', { name: t(FRUIT_BY_ID[v.k].zh), h: r.hours }));
    refreshCamp();
  }
  async function plant(plot, yard, k, swap) {
    if (busy) return;
    busy = true;
    const r = await net.request('tubPlant', { k, swap });
    busy = false;
    modal.close();
    if (!r?.ok) return hud.toast(t('沒有種成功，再試一次'));
    actions.perform('plant', 1.4, face(plot, yard));
    audio.sfx('bell');
    hud.toast(t('🌱 種下{name}了！4 天後結果，朋友幫忙澆水會快一點', { name: t(FRUIT_BY_ID[k].zh) }), 5000);
    refreshCamp();
  }
  async function openTub(plot, yard, swap = false) {
    if (!net.online) return hud.toast(t('連上伺服器才能用'));
    const v = await net.request('tubInfo', { hid: plot.tent.hid });
    if (!v?.ok) return;
    const kind = v.k ? FRUIT_BY_ID[v.k] : null;
    if (v.mine && v.st === 4 && !swap) return harvest(plot, yard);
    if (!v.mine) {
      if (!kind) return hud.toast(t('🌱 這個木桶還沒種東西'));
      if (v.st === 4) return hud.toast(t('{icon} 果子熟了，等主人來採', { icon: kind.icon }));
      if (v.iw) return hud.toast(t('💧 你已經幫忙澆過水了，謝謝你'));
      if (v.w >= TUB_WATER_MAX) return hud.toast(t('💧 已經有 {n} 位朋友澆過水，喝飽了', { n: v.w }));
      return water(plot, yard, v);
    }
    const seeds = FRUIT_TREES.filter((x) => x.id !== v.k);
    const has = seeds.some((x) => v.seeds[x.id] > 0);
    const list = seeds
      .map((x) => `<div class="craft-row"><i class="dex-emoji">${smallIcon(GATHER_BY_ID[x.fruit])}</i><div class="craft-info"><b>${t('{name}的種子', { name: t(x.zh) })}</b><small>${t('有 {n} 顆', { n: v.seeds[x.id] ?? 0 })}</small></div><button type="button" class="mini-btn" data-seed="${x.id}" ${v.seeds[x.id] > 0 ? '' : 'disabled'}>${t('種下去')}</button></div>`)
      .join('');
    const none = `<div class="dex-note">${t('種子要去 🍄 迷霧森林搖果樹，偶爾會掉下來')}</div>`;
    const ask = `<div class="dex-note">${t('換種別的，現在這棵{name}會收起來，要重新長 4 天', { name: kind ? t(kind.zh) : '' })}</div>`;
    const now = kind
      ? `<div class="dex-note">${v.st === 1 ? t('🌱 發芽了') : v.st === 2 ? t('🌿 小樹苗慢慢長大') : t('🌸 開花了')}　${t('再 {t} 結果', { t: left(v.left) })}<br>${t('💧 朋友澆水 {a}／{b} 位，每位少等 {h} 小時，結果還會多 1 顆', { a: v.w, b: TUB_WATER_MAX, h: (v.grown ? TUB_WATER_MS.fruit : TUB_WATER_MS.grow) / 3600e3 })}</div>`
      : '';
    const html = !kind ? (has ? '' : none) + list : swap ? ask + list : `${now}${has ? `<div class="yard-opts"><button type="button" class="mini-btn ghost" id="tub-swap">${t('🔄 換種別的果樹')}</button></div>` : ''}`;
    modal.open(kind ? t('{icon} 我的{name}', { icon: kind.icon, name: t(kind.zh) }) : t('🌳 要種哪一種果樹？'), html, (body) => {
      body.querySelector('#tub-swap')?.addEventListener('click', () => openTub(plot, yard, true));
      for (const b of body.querySelectorAll('[data-seed]')) b.addEventListener('click', () => plant(plot, yard, b.dataset.seed, swap));
    });
  }
  net.on('tubWatered', ({ name, k, hours }) => hud.toast(t('💧 {name} 幫你的{tree}澆了水，少等 {h} 小時！', { name, tree: t(FRUIT_BY_ID[k]?.zh ?? ''), h: hours }), 5000));
  return {
    setState(v) {
      layer?.setDone(v?.done);
      if (layer) setTimeout(() => inRoom() && tipOnce('fruittree', t('🌳 森林裡有果樹：走到樹旁邊搖一搖，果子會掉下來')), 5000);
    },
    openTub,
    played: (hid) => camp.tubShake(hid),
  };
}
