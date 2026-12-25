/**
 * 🗺️ 每週藏寶圖：前端接線（規則 game/treasureMap.js；1/25 開）
 *   main.js 只呼叫一次 setupTreasureMap(...)；update 每幀、prompt／hint／interact 站在 ✕ 旁邊時比房間自己的先
 */
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { kit } from '../scene/bakeColors.js';
import { taipeiDay } from '../game/dailySpecial.js';
import { tmOpen, tmWeek, tmSpot, tmDaysLeft, tmPicks, TM_NEED, TM_DIGS, TM_R, TM_SHOW, TM_HINT } from '../game/treasureMap.js';
import { canMake } from '../game/materials.js';

const pic = (id) => `/pics/t/${id}.webp`;
const today = () => taipeiDay().key;
const SHOW_IN = new Set(['forest_main', 'mist_forest', 'lake_dock', 'campground']);

export function setupTreasureMap({ net, hud, audio, actions, player, scene, modal, confirmBuy, tipOnce, roomId, groundY, getBasket, setBasket, setHome, frame }) {
  let S = null; // 伺服器給的 { w, done, s, n, hint }
  let digs = 0;
  let busy = false;
  let pinned = false;
  const LS = 'cc_tmap';
  const seen = () => {
    try {
      return JSON.parse(localStorage.getItem(LS) ?? '{}');
    } catch {
      return {};
    }
  };
  const mark = (o) => {
    try {
      localStorage.setItem(LS, JSON.stringify({ ...seen(), ...o }));
    } catch {
      /* 無痕 */
    }
  };

  // ---------- 右上角的小地圖 ----------
  const pin = document.createElement('div');
  pin.className = 'tmap-pin';
  pin.hidden = true;
  pin.innerHTML = `<button type="button" class="tmap-open" aria-label="${t('這週的藏寶圖')}"><img alt=""></button><button type="button" class="tmap-x" aria-label="${t('收起來')}">✕</button>`;
  (document.getElementById('ui') ?? document.body).append(pin);
  pin.querySelector('.tmap-open').addEventListener('click', () => open());
  pin.querySelector('.tmap-x').addEventListener('click', () => ((pinned = false), mark({ pin: -1 })));
  const showPin = () => {
    pinned = true;
    mark({ pin: S.w });
    pin.querySelector('img').src = pic(tmSpot(S.w).id);
  };

  // ---------- 地上的 ✕、坑、寶箱 ----------
  let G = null;
  const build = () => {
    const mat = (o = {}) => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, ...o });
    const mesh = (f, m) => {
      const k = kit();
      f(k);
      return k.done(m);
    };
    const g = new THREE.Group();
    const X = mesh((k) => {
      for (const s of [-1, 1]) k.ball(0.3, 0xd9482f, 0, 0, 0, { s: [1, 0.05, 0.2], r: [0, (s * Math.PI) / 4, 0], seg: 18, seg2: 6 });
    }, mat({ emissive: 0xc83a22, emissiveIntensity: 0.55, transparent: true }));
    X.position.y = 0.025;
    const dirt = mesh((k) => {
      k.cyl(0.36, 0.4, 0.03, 0x5a3f2c, 0, 0.012, 0, { seg: 18 });
      k.cyl(0.26, 0.24, 0.012, 0x35241a, 0, 0.03, 0, { seg: 16 });
      for (let i = 0; i < 9; i++) k.ball(0.075 + (i % 3) * 0.02, i % 2 ? 0x7a563c : 0x6a4932, Math.sin(i * 0.698) * 0.42, 0.02, Math.cos(i * 0.698) * 0.42, { s: [1.2, 0.6, 1], seg: 8, seg2: 6 });
    }, mat());
    const box = new THREE.Group();
    const body = mesh((k) => {
      k.box(0.34, 0.17, 0.23, 0xa9713f, 0, 0.085, 0);
      for (const x of [-0.13, 0.13]) k.box(0.035, 0.18, 0.24, 0xe8bf6a, x, 0.086, 0);
      k.ball(0.12, 0xffe08a, 0, 0.15, 0, { s: [1.15, 0.35, 0.75], seg: 12, seg2: 7 });
    }, mat({ emissive: 0x3a2410, emissiveIntensity: 0.6 }));
    const lid = new THREE.Group();
    lid.add(mesh((k) => {
      k.add(new THREE.CylinderGeometry(0.115, 0.115, 0.34, 16, 1, false, 0, Math.PI), 0xb97f49, 0, 0, 0.115, { r: [0, 0, Math.PI / 2] });
      for (const x of [-0.13, 0.13]) k.add(new THREE.CylinderGeometry(0.121, 0.121, 0.035, 16, 1, false, 0, Math.PI), 0xe8bf6a, x, 0, 0.115, { r: [0, 0, Math.PI / 2] });
      k.ball(0.028, 0xffe08a, 0, 0.0, 0.232, { seg: 8, seg2: 6 });
    }, mat({ side: THREE.DoubleSide })));
    lid.position.set(0, 0.17, -0.115);
    box.add(body, lid);
    g.add(X, dirt, box);
    g.visible = false;
    scene.add(g);
    return (G = { g, X, dirt, box, lid, t: 9 });
  };
  const here = () => S && !S.done && tmOpen() && roomId() === tmSpot(S.w).room;
  const dist = () => {
    const q = tmSpot(S.w);
    return Math.hypot(player.position.x - q.x, player.position.z - q.z);
  };
  const near = () => !busy && here() && actions.state === 'free' && dist() < TM_R;

  // ---------- 面板 ----------
  const act = async (ev, data = {}) => {
    const r = await net.request(ev, data);
    if (r?.ok) {
      if (S && r.w !== S.w) digs = 0;
      S = r;
      if (r.basket) setBasket(r.basket);
    }
    return r;
  };
  const load = async () => {
    if (!tmOpen() || !net.online) return;
    const r = await act('tmapInfo');
    if (!r?.ok) return;
    const L = seen();
    if (!S.done && L.pin === S.w) showPin();
    else pinned = false;
    if (!S.done && L.said !== S.w) {
      mark({ said: S.w });
      setTimeout(() => hud.toast(t('🗺️ 這週的藏寶圖來了！打開「🎒 背包 → 🗺️ 藏寶圖」看看'), 6000), 9000);
    }
  };
  const bits = (n) => `<div class="tmap-bits">${[0, 1, 2, 3].map((i) => (i < n ? `<i style="background-image:url(${pic('pond')});background-position:${i % 2 ? '100%' : '0'} ${i > 1 ? '100%' : '0'}"></i>` : '<i class="no">?</i>')).join('')}</div>`;
  const shell = (title, html, bind) => {
    const box = frame('tmap');
    modal.open(title, box.wrap(`<div class="tmap">${html}</div>`), (body) => (box.bind(body), bind?.(body)));
  };
  const draw = () => {
    const q = tmSpot(S.w);
    const full = S.s >= TM_NEED;
    let h = `<div class="dex-note">${S.done ? t('這週挖到了！下週一換新的地圖') : t('畫的是營地的哪裡？走過去找 ✕，挖三下')}　·　${t('還有 {n} 天', { n: tmDaysLeft(today()) })}</div>
      <img class="tmap-pic${S.done ? " small" : ""}" src="${pic(q.id)}" alt="">`;
    if (S.hint && !S.done) h += `<div class="tmap-hint">💡 ${t(q.hint)}</div>`;
    if (!S.done) h += `<button type="button" class="shop-buy-tent" id="tm-go">${t('知道了，去找找看')}</button>${S.hint ? '' : `<button type="button" class="mini-btn ghost" id="tm-hint">${t('💡 給我提示（野花 3 朵）')}</button>`}`;
    h += `<div class="tmap-h">${t('✨ 碎片 {n}／{m}', { n: S.s, m: TM_NEED })}</div>${bits(S.s)}`;
    h += full ? `<button type="button" class="shop-buy-tent" id="tm-pick">${t('🎁 選一件家具')}</button>` : `<div class="dex-note">${t('集滿 4 片，選一件小舖現有的家具帶回家')}</div>`;
    shell(t('🗺️ 這週的藏寶圖'), h, (b) => {
      const on = (id, f) => b.querySelector(id)?.addEventListener('click', f);
      on('#tm-go', () => (showPin(), modal.close(), tipOnce('tmap', t('🗺️ 小地圖放在右上角，點一下可以放大'))));
      on('#tm-hint', async () => {
        if (!canMake(getBasket() ?? {}, TM_HINT)) return hud.toast(t('野花不夠 3 朵。去 🍄 迷霧森林或營火旁採一些'), 3500);
        const r = await act('tmapHint');
        if (!r?.ok) return hud.toast(t('沒有成功，再試一次'));
        audio.sfx('ding');
        draw();
      });
      on('#tm-pick', drawPick);
    });
  };
  const drawPick = () => {
    const L = tmPicks();
    shell(t('🎁 選一件家具'), `<div class="dex-note">${t('用掉 4 片碎片，選一件帶回家')}</div><div class="tmap-grid">${L.map((f) => `<button type="button" data-f="${f.id}"><img src="/pics/f/${f.id}.webp" alt="" loading="lazy"><small>${t(f.zh)}</small></button>`).join('')}</div>`, (b) => {
      for (const c of b.querySelectorAll('[data-f]')) c.addEventListener('click', async () => {
        const f = L.find((x) => x.id === c.dataset.f);
        if (busy || !(await confirmBuy().ask({ icon: f.icon, title: t('🎁 選這一件？'), name: t(f.zh), img: `/pics/f/${f.id}.webp`, desc: t('用 4 片藏寶碎片換這一件'), yes: t('就選這件') }))) return;
        busy = true;
        const r = await act('tmapPick', { id: f.id });
        busy = false;
        if (!r?.ok) return hud.toast({ noTent: t('先有自己的帳篷，才有地方放家具'), tooMany: t('這件你已經有很多了，選別的吧') }[r?.reason] ?? t('沒有成功，再試一次'), 3500);
        if (r.home) setHome(r.home);
        audio.sfx('bell');
        hud.toast(t('🎁 {name}放進背包了，回帳篷擺出來吧', { name: t(f.zh) }), 4500);
        draw();
      });
    });
  };
  const open = async () => {
    if (!net.online) return hud.toast(t('連上伺服器才能用'));
    if (!(await act('tmapInfo'))?.ok) return hud.toast(t('還沒連上伺服器，等一下再試'));
    mark({ seen: S.w });
    draw();
  };
  async function dig() {
    const q = tmSpot(S.w);
    if (!actions.perform('plant', 1.0, Math.atan2(q.x - player.position.x, q.z - player.position.z))) return;
    busy = true;
    await new Promise((r) => setTimeout(r, 620));
    audio.sfx('chop');
    navigator.vibrate?.(40);
    digs++;
    G && (G.t = 0);
    if (digs < TM_DIGS) return void (busy = false);
    const r = await act('tmapDig');
    if (!r?.ok) {
      busy = false;
      digs = 0;
      return hud.toast(r?.reason === 'done' ? t('🗺️ 這週已經挖過了，下週一換新的地圖') : t('再靠近一點'), 2500);
    }
    if (G) G.open = 0;
    audio.sfx('daikichi');
    pinned = false;
    hud.toast(t('✨ 挖到藏寶碎片了！{n}／{m}', { n: S.s, m: TM_NEED }), 3500);
    setTimeout(() => {
      busy = false;
      if (roomId() === q.room && !modal.isOpen) draw();
      setTimeout(() => G && !busy && (G.open = null), 4000);
    }, 1900);
  }
  setInterval(() => S && tmOpen() && tmWeek(today()) !== S.w && load(), 60000); // 開著遊戲過了星期一
  return {
    load,
    open,
    /** 背包分頁亮紅點：這週還沒打開看過 */
    dot: () => !!S && !S.done && seen().seen !== S.w,
    prompt: () => (near() ? t('<kbd>E</kbd> ⛏️ 挖挖看（{n}／{m}）', { n: digs, m: TM_DIGS }) : null),
    hint: () => (near() ? ['⛏️', t('挖挖看')] : null),
    interact: () => near() && (dig(), true),
    update(dt, time) {
      const show = pinned && S && !S.done && SHOW_IN.has(roomId());
      if (pin.hidden === !!show) pin.hidden = !show;
      const opening = G?.open != null;
      const d = here() || opening ? dist() : 99;
      if (d > TM_SHOW && !opening) return void (G && (G.g.visible = false));
      if (!G) build();
      const q = tmSpot(S.w);
      G.g.visible = roomId() === q.room;
      G.g.position.set(q.x, groundY(q.x, q.z), q.z);
      G.t += dt;
      G.X.visible = digs === 0 && !opening;
      G.X.material.opacity = Math.min(1, (TM_SHOW - d) / 1.8) * (0.85 + Math.sin(time * 2.6) * 0.15);
      G.dirt.visible = digs > 0 || opening;
      const k = opening ? 1 : digs / TM_DIGS;
      G.dirt.scale.setScalar((0.55 + k * 0.45) * (1 + Math.max(0, 0.25 - G.t) * 0.6));
      G.box.visible = opening;
      if (opening) {
        G.open += dt;
        const u = Math.min(1, G.open / 0.5);
        G.box.position.y = -0.12 + u * 0.16 + Math.sin(u * Math.PI) * 0.2;
        G.box.rotation.y = Math.atan2(player.position.x - q.x, player.position.z - q.z);
        G.lid.rotation.x = -Math.min(1, Math.max(0, (G.open - 0.55) / 0.35)) * 1.9;
      }
    },
  };
}
