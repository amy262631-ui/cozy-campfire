import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { LANTERNS, LAN_NEED, LAN_MAX, RIDDLES, WISHES, SKY, lanOn, skyOn } from '../game/lantern.js';
import { YARD_BY_ID } from '../game/yardCatalog.js';

/**
 * 🏮 元宵花燈・畫面（作者 12/23 看過模擬圖）。規則 game/lantern.js、伺服器 server/handlers/lantern.js
 *   - 「🔨 手作」最上面多一區：做花燈
 *   - 走到別人家（或營地中間）的花燈按 E：猜燈謎
 *   - 2/20 晚上 8 點：右上「🏮 放天燈」，挑一句祝福，全營地一起看
 */
const CSS = `
.lan-c { text-align: center; }
.lan-q { margin: 6px 0 12px; font-size: 18px; font-weight: 700; line-height: 1.6; }
.lan-o { display: block; width: 100%; margin-top: 8px; padding: 13px; border: 0; border-radius: 14px; background: rgba(255,245,230,.12); color: inherit; font: inherit; font-size: 16px; cursor: pointer; }
.lan-o.ok { background: #3f8f5a; }
.lan-o.no { background: #a8443a; }
.lan-big { font-size: 54px; line-height: 1.2; }
.lan-w { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
.lan-w .lan-o { margin: 0; }
.lan-name { position: fixed; z-index: 6; padding: 3px 10px; border-radius: 12px; background: rgba(40,24,18,.6); color: #ffe6b8; font-size: 13px; pointer-events: none; transform: translate(-50%, 0); white-space: nowrap; }
`;
const dayNow = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10);

export function initLantern({ scene, camera, net, hud, audio, modal, home, setHome, basket, setBasket, setDishes, refreshCamp, roomOf, goFire, needHtml, canMake, tipOnce, afterKid }) {
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.appendChild(css);
  const say = (m, ms = 4500) => hud.toast(m, ms)?.classList?.add('wrap');

  // ---------- 🔨 做花燈 ----------
  const craftHtml = () => {
    if (!lanOn(dayNow())) return '';
    const own = home()?.yard?.own ?? [];
    return `<div class="dex-note">${t('🏮 元宵花燈（2/12～2/20）：做好掛在帳篷門口，不佔擺設的格子，永久留著')}</div>${LANTERNS.map((x) => {
      const y = YARD_BY_ID[x.id];
      const has = own.includes(x.id);
      return `<div class="craft-row"><i class="dex-emoji">${y.icon}</i><div class="craft-info"><b>${t(y.zh)}</b><div class="needs">${has ? t('✅ 做好了') : needHtml(x.need)}</div></div>${has ? '' : `<button type="button" class="mini-btn" data-lan="${x.id}" ${canMake(basket(), x.need) && net.online ? '' : 'disabled'}>${t('做一個')}</button>`}</div>`;
    }).join('')}<div class="dex-note" style="margin-top:12px">${t('🔨 手作家具')}</div>`;
  };
  const bindCraft = (body, redraw) => {
    for (const b of body.querySelectorAll('[data-lan]'))
      b.addEventListener('click', async () => {
        b.disabled = true;
        const r = await net.request('lanCraft', { id: b.dataset.lan });
        if (!r?.ok) {
          hud.toast(r?.reason === 'noTent' ? t('要先有自己的帳篷') : t('材料不夠喔'));
          return void (b.disabled = false);
        }
        setBasket(r.basket);
        setHome(r.home);
        audio.sfx('bell');
        const name = t(YARD_BY_ID[b.dataset.lan].zh);
        say(r.hung ? t('🏮 {name}做好了！已經掛在你的帳篷門口', { name }) : t('🏮 {name}做好了！門口最多掛 {n} 盞，到小舖「🏠 布置 → 門口」可以換', { name, n: LAN_MAX }), 5000);
        refreshCamp();
        if (body.isConnected && modal.isOpen) redraw();
      });
  };

  // ---------- 🏮 猜燈謎 ----------
  async function openRiddle(hid, id, owner) {
    const r = await net.request('lanAsk', { hid, id });
    if (!r?.ok) return hud.toast(t('沒有成功，再試一次'));
    const title = hid === 'pub' ? t('🏮 營地的花燈') : r.own ? t('🏮 我的花燈') : t('🏮 {name} 的花燈', { name: owner || t('旅人') });
    if (r.own) return modal.open(title, `<div class="lan-c"><div class="lan-big">🏮</div><div class="dex-note">${r.n ? t('今天有 {n} 個人來猜你的燈謎', { n: r.n }) : t('掛著花燈，等大家來猜燈謎')}</div></div>`);
    if (r.off) return hud.toast(t('🏮 花燈亮亮的，真漂亮'));
    const left = r.got ? t('今天的湯圓拿到了，還是可以繼續猜') : t('今天猜對 {a}/{b} 題，猜對 {b} 題送你一碗湯圓', { a: Math.min(r.n, LAN_NEED), b: LAN_NEED });
    if (r.did != null) return modal.open(title, `<div class="lan-c"><div class="lan-big">${r.did ? '🥳' : '🏮'}</div><div class="lan-q">${r.did ? t('這一題猜對了！') : t('這一題猜過了，明天會換新的')}</div><div class="dex-note">${left}<br>${t('去找別盞花燈繼續猜')}</div></div>`);
    const R = RIDDLES[r.q];
    modal.open(
      title,
      `<div class="lan-c"><div class="dex-note">${t('猜猜看，是什麼？')}</div><div class="lan-q">${t(R[0])}</div>${r.o.map((k) => `<button type="button" class="lan-o" data-k="${k}">${t(R[k])}</button>`).join('')}<div class="dex-note" id="lan-left" style="margin-top:12px">${left}</div></div>`,
      (body) => {
        const bs = [...body.querySelectorAll('[data-k]')];
        for (const b of bs)
          b.addEventListener('click', async () => {
            for (const x of bs) x.disabled = true;
            const a = await net.request('lanAns', { hid, id, k: Number(b.dataset.k) });
            if (!a?.ok) return modal.isOpen && body.isConnected && modal.close(), hud.toast(t('沒有成功，再試一次'));
            b.classList.add(a.right ? 'ok' : 'no');
            bs.find((x) => x.dataset.k === '1')?.classList.add('ok');
            audio.sfx(a.right ? 'bell' : 'plop');
            if (a.gift) {
              setDishes(a.dishes);
              if (!body.isConnected || !modal.isOpen) say(t('猜對 {n} 題，送你一碗彩色湯圓！到「🎒 背包 → 🍲 料理」吃', { n: LAN_NEED })); // 先關掉視窗也要說
              body.querySelector('#lan-left').innerHTML = `<div class="lan-big">🥣</div>${t('猜對 {n} 題，送你一碗彩色湯圓！到「🎒 背包 → 🍲 料理」吃', { n: LAN_NEED })}`;
            } else body.querySelector('#lan-left').textContent = a.right ? (a.got ? t('猜對了！') : t('猜對了！再 {n} 題就有湯圓', { n: Math.max(0, LAN_NEED - a.n) })) : t('差一點！去猜別盞花燈');
          });
      },
    );
  }

  // ---------- 🏮 天燈 ----------
  let chip = null;
  const setChip = () => {
    const on = skyOn() && net.online;
    if (!on) return chip && (chip.remove(), (chip = null));
    if (chip) return;
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'xev-chip tip-glow';
    chip.textContent = t('🏮 放天燈');
    chip.addEventListener('click', openSky);
    document.getElementById('ui').append(chip);
    afterKid(20, () => say(t('🏮 元宵放天燈開始了！到營火廣場，點右上「🏮 放天燈」一起放'), 6000));
  };
  function openSky() {
    if (roomOf() !== 'forest_main') {
      say(t('🏮 天燈在營火廣場放，帶你過去'), 3000);
      return goFire();
    }
    modal.open(t('🏮 放天燈'), `<div class="lan-c"><div class="dex-note">${t('挑一句祝福，寫在天燈上')}</div><div class="lan-w">${WISHES.map((w, k) => `<button type="button" class="lan-o" data-w="${k}">${t(w)}</button>`).join('')}</div></div>`, (body) => {
      for (const b of body.querySelectorAll('[data-w]'))
        b.addEventListener('click', async () => {
          modal.close();
          const r = await net.request('lanSky', { k: Number(b.dataset.w) });
          if (!r?.ok) return hud.toast(r?.reason === 'tooFast' ? t('等一下再放下一盞') : t('天燈時間結束了'));
          say(t('🏮 你的天燈飛上去了！今晚第 {n} 盞', { n: r.n }), 4000);
        });
    });
  }
  // ⚡ 天燈一次畫完（最多 40 盞），沒有人放的時候什麼都不做
  const N = 40;
  let mesh = null;
  const fly = []; // { x, z, t0, s, a, el }
  const M = new THREE.Object3D();
  const V = new THREE.Vector3();
  const LIFE = 32;
  function build() {
    const geo = new THREE.LatheGeometry([[0, 0.8], [0.24, 0.77], [0.36, 0.62], [0.35, 0.3], [0.25, 0]].map((p) => new THREE.Vector2(...p)), 14);
    const n = geo.attributes.position.count;
    const c = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const k = 1 - geo.attributes.position.getY(i) / 0.8; // 下面比較亮（有火）
      c.set([1, 0.3 + k * 0.3, 0.06 + k * 0.2], i * 3);
    }
    geo.setAttribute('color', new THREE.BufferAttribute(c, 3));
    mesh = new THREE.InstancedMesh(geo, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }), N);
    mesh.frustumCulled = false;
    mesh.count = 0;
    scene.add(mesh);
  }
  net.on('lanSky', ({ x, z, k, name }) => {
    if (roomOf() !== 'forest_main') return;
    if (!mesh) build();
    if (fly.length >= N) fly.shift().el?.remove();
    const el = document.createElement('div');
    el.className = 'lan-name';
    el.textContent = `${name}：${t(WISHES[k] ?? '')}`;
    el.hidden = true;
    document.body.append(el);
    fly.push({ x: x + (Math.random() - 0.5) * 0.8, z: z + (Math.random() - 0.5) * 0.8, t0: performance.now() / 1000, s: 0.85 + Math.random() * 0.3, a: Math.random() * 6.28, el });
    audio.sfx('ding');
  });
  function update() {
    if (!fly.length) return;
    const now = performance.now() / 1000;
    const here = roomOf() === 'forest_main';
    while (fly.length && (now - fly[0].t0 > LIFE || !here)) fly.shift().el?.remove();
    mesh.count = fly.length;
    fly.forEach((f, i) => {
      const p = now - f.t0;
      const y = 1.3 + p * 0.28 + p * p * 0.012;
      M.position.set(f.x + Math.sin(p * 0.5 + f.a) * 0.5 + Math.sin(f.a) * p * 0.09, y, f.z + Math.cos(p * 0.4 + f.a) * 0.5 + Math.cos(f.a) * p * 0.09);
      M.rotation.set(Math.sin(p * 0.9 + f.a) * 0.08, p * 0.1, 0);
      M.scale.setScalar(f.s * Math.min(1, p * 1.5, (LIFE - p) * 0.5));
      M.updateMatrix();
      mesh.setMatrixAt(i, M.matrix);
      // 祝福：剛放的 7 秒才寫，不要滿天都是字
      V.copy(M.position).project(camera);
      const show = p < 7 && V.z < 1 && Math.abs(V.x) < 0.95 && Math.abs(V.y) < 0.9;
      f.el.hidden = !show;
      if (show) (f.el.style.left = `${((V.x + 1) / 2) * innerWidth}px`), (f.el.style.top = `${((1 - V.y) / 2) * innerHeight}px`);
    });
    mesh.instanceMatrix.needsUpdate = true;
  }
  setInterval(() => {
    setChip();
    if (net.online && lanOn(dayNow())) afterKid(120, () => tipOnce(`lan_${SKY.day}`, t('🏮 元宵到了！「🔨 手作」可以做花燈掛門口；到帳篷營地找花燈猜燈謎，猜對 {n} 題送湯圓', { n: LAN_NEED })));
  }, 5000);
  return { craftHtml, bindCraft, openRiddle, update, openSky };
}
