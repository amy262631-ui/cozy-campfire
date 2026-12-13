import { t } from '../i18n/i18n.js';
import { FURNITURE_BY_ID } from '../game/furniture.js';
import { stackAt, LOFT_Z } from '../game/furnitureCatalog.js';
import { simulate, leftOf } from './bulkPlace.js';

/**
 * 📋 12/13 作者「擺放能夠複製性預覽」：布置時框一塊 → 整塊變成半透明影子 → 移到別的地方 → 貼上（用背包裡的）
 *   ① 布置模式下面多一顆「📋 複製一塊」→ 在地板上拖一個長方形（這時候不轉鏡頭）
 *   ② 放開：那一塊裡所有家具（連疊在上面的）變成影子；電腦跟著滑鼠走、點一下貼上；手機點哪格就移到哪格，按「✓ 貼上」
 *   ③ 🔄 整塊轉向（R）；背包不夠的寫「還缺 ×N」，可以按「🛒 補買」一次買齊；✕ 好了（Esc）
 *   ④ 貼上用 homeEdit 'setFloor'（整間一次送，跟一鍵布置同一條路），所以可以按布置面板的「↩️ 復原」
 */
export function createBuildBulk({ homeRoom, buildPanel, camera, dom, hud, inHome, unselect, stampOn, buyMany }) {
  const bar = document.createElement('div');
  bar.className = 'stamp-bar bulk-bar';
  bar.hidden = true;
  document.getElementById('ui').appendChild(bar);
  bar.addEventListener('pointerdown', (e) => e.stopPropagation());

  let mode = ''; // '' | 'select' | 'paste'
  let sel = null; // 框選：{ id, a, b }
  let group = null; // 複製的：[{ i, c, r, dx, dz }]（同一格照疊的順序）
  let anchor = null; // 貼上的位置（左上角那一格）
  const touch = () => document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches;
  const active = () => buildPanel.active && inHome();

  const adds = () => (group && anchor ? group.map((g) => ({ i: g.i, c: g.c, r: g.r, x: anchor.x + g.dx, z: anchor.z + g.dz })) : []);
  /** 整塊要用的數量跟背包比：還缺哪些 [{ i, c, n }] */
  const missing = () => {
    const h = homeRoom.home;
    const want = new Map();
    for (const g of group ?? []) want.set(`${g.i}~${g.c ?? 0}`, (want.get(`${g.i}~${g.c ?? 0}`) ?? 0) + 1);
    return [...want].map(([k, n]) => {
      const [i, c] = k.split('~');
      return { i, c: Number(c), n: n - Math.max(0, leftOf(h, i, Number(c))) };
    }).filter((x) => x.n > 0);
  };

  const modalOpen = () => !!document.querySelector('.fish-modal.show');
  function draw() {
    bar.classList.remove('idle');
    const show = active() && !stampOn() && !(mode === '' && modalOpen()); // 沒在複製時，開了視窗（擺料理、背包⋯）就先收起來
    bar.hidden = !show;
    if (!show) return;
    if (mode === 'select') {
      bar.innerHTML = `<span class="sb-tip">${t('📋 在地板上拖一個長方形，框住要複製的那一塊')}</span><button type="button" data-bb="end">✕ ${t('取消')}<kbd>Esc</kbd></button>`;
      return;
    }
    if (mode === 'paste') {
      const miss = missing();
      const mn = miss.reduce((a, x) => a + x.n, 0);
      bar.innerHTML = `<span class="sb-what">📋 ${t('{n} 件', { n: group.length })}${mn ? ` <b class="bb-miss">${t('還缺 ×{n}', { n: mn })}</b>` : ''}</span>
        <span class="sb-tip">${touch() ? t('點地板移過去，按「✓ 貼上」') : t('移到要放的地方，點一下貼上（可以一直貼）')}</span>
        ${mn ? `<button type="button" data-bb="buy">🛒 ${t('補買')}</button>` : ''}
        <button type="button" data-bb="rot">🔄 ${t('轉向')}<kbd>R</kbd></button>
        ${touch() ? `<button type="button" data-bb="paste" class="on">✓ ${t('貼上')}</button>` : ''}
        <button type="button" data-bb="end">✕ ${t('好了')}<kbd>Esc</kbd></button>`;
      return;
    }
    bar.innerHTML = `<button type="button" data-bb="copy">📋 ${t('複製一塊')}</button>`;
    bar.classList.add('idle');
  }

  function preview() {
    if (mode === 'paste' && anchor) homeRoom.bulkShow(simulate(homeRoom.home, adds()).marks);
    else homeRoom.bulkClear();
  }
  function end() {
    mode = '';
    sel = group = anchor = null;
    homeRoom.bulkClear();
    draw();
  }
  function rotate() {
    if (!group) return;
    // 整塊順時針轉 90°（跟家具的 r＋1 同一個方向）：(dx, dz) → (dz, -dx)，再挪回從 0 開始
    let g = group.map((o) => ({ ...o, dx: o.dz, dz: -o.dx, r: ((o.r ?? 0) + 1) % 4 }));
    const mx = Math.min(...g.map((o) => o.dx));
    const mz = Math.min(...g.map((o) => o.dz));
    group = g.map((o) => ({ ...o, dx: o.dx - mx, dz: o.dz - mz }));
    preview();
  }
  /** 框起來的那一塊：同一層樓、每一格從下往上 */
  function grab(a, b) {
    const h = homeRoom.home;
    const x0 = Math.min(a.x, b.x);
    const x1 = Math.max(a.x, b.x);
    const z0 = Math.min(a.z, b.z);
    const z1 = Math.max(a.z, b.z);
    const out = [];
    for (let z = z0; z <= z1; z++)
      for (let x = x0; x <= x1; x++)
        for (const it of stackAt(h?.items, x, z)) if (FURNITURE_BY_ID[it.i]) out.push({ i: it.i, c: it.c ?? 0, r: it.r ?? 0, dx: x - x0, dz: z - z0 });
    return out;
  }
  async function paste() {
    if (mode !== 'paste' || !anchor || buildPanel.busy) return;
    const sim = simulate(homeRoom.home, adds());
    if (!sim.placed) return hud.toast(Object.keys(sim.need).length ? t('背包裡的不夠了，按「🛒 補買」') : t('那裡放不下，換個地方試試'));
    buildPanel.busy = true;
    const ok = await buildPanel.onEdit?.('setFloor', { floor: 0, items: sim.items });
    buildPanel.busy = false;
    unselect?.();
    buildPanel.render();
    if (ok) {
      const miss = group.length - sim.placed;
      hud.toast(miss ? t('📋 貼上 {n} 件（{m} 件放不下或不夠）', { n: sim.placed, m: miss }) : t('📋 貼上 {n} 件', { n: sim.placed }), 2400);
    }
    preview();
    draw();
  }

  bar.addEventListener('click', async (e) => {
    const b = e.target.closest('[data-bb]');
    if (!b) return;
    const k = b.dataset.bb;
    if (k === 'copy') (mode = 'select'), unselect?.();
    else if (k === 'rot') rotate();
    else if (k === 'paste') await paste();
    else if (k === 'buy') {
      const list = missing();
      if (list.length && (await buyMany?.(list))) hud.toast(t('🛒 補齊了，可以貼上了'));
      preview();
    } else end();
    draw();
  });

  const cellAt = (e) => {
    const c = homeRoom.cellAtScreen(e.clientX, e.clientY, camera, dom, true);
    if (!c) return null;
    return (homeRoom.buildFloorNow === 2) === c.z >= LOFT_Z ? { x: c.x, z: c.z } : null;
  };
  const rectCells = (a, b) => {
    const out = [];
    for (let z = Math.min(a.z, b.z); z <= Math.max(a.z, b.z); z++) for (let x = Math.min(a.x, b.x); x <= Math.max(a.x, b.x); x++) out.push({ x, z });
    return out;
  };
  let tap = null;
  dom.addEventListener(
    'pointerdown',
    (e) => {
      tap = null;
      if (!active() || !mode) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (mode === 'select') {
        const c = cellAt(e);
        if (!c) return;
        e.stopImmediatePropagation(); // 框選的時候不轉鏡頭
        dom.setPointerCapture?.(e.pointerId);
        sel = { id: e.pointerId, a: c, b: c };
        homeRoom.bulkMarks(rectCells(c, c), 0xffd28a);
        return;
      }
      // 貼上模式：點一下＝移過去／貼上；拖曳照樣轉鏡頭（不攔，放開時才判斷是不是點一下）
      tap = { x: e.clientX, y: e.clientY, id: e.pointerId, at: performance.now() };
    },
    { capture: true },
  );
  dom.addEventListener(
    'pointermove',
    (e) => {
      if (sel && e.pointerId === sel.id) {
        e.stopImmediatePropagation();
        const c = cellAt(e);
        if (c && (c.x !== sel.b.x || c.z !== sel.b.z)) (sel.b = c), homeRoom.bulkMarks(rectCells(sel.a, c), 0xffd28a);
        return;
      }
      if (mode === 'paste' && e.pointerType === 'mouse' && !e.buttons) {
        const c = cellAt(e);
        if (c && (!anchor || c.x !== anchor.x || c.z !== anchor.z)) (anchor = c), preview();
      }
      if (tap && e.pointerId === tap.id && Math.hypot(e.clientX - tap.x, e.clientY - tap.y) > 8) tap = null;
    },
    { capture: true },
  );
  dom.addEventListener(
    'pointerup',
    (e) => {
      if (sel && e.pointerId === sel.id) {
        e.stopImmediatePropagation();
        if (dom.hasPointerCapture?.(e.pointerId)) dom.releasePointerCapture(e.pointerId);
        const g = grab(sel.a, sel.b);
        const a = { x: Math.min(sel.a.x, sel.b.x), z: Math.min(sel.a.z, sel.b.z) };
        sel = null;
        if (!g.length) {
          homeRoom.bulkClear();
          hud.toast(t('那一塊沒有家具，再框一次'));
          return draw();
        }
        group = g;
        anchor = a;
        mode = 'paste';
        hud.toast(t('📋 複製了 {n} 件，移到要放的地方', { n: g.length }), 2600);
        preview();
        return draw();
      }
      const tp = tap;
      tap = null;
      if (!tp || e.pointerId !== tp.id || mode !== 'paste' || performance.now() - tp.at > 600) return;
      e.stopImmediatePropagation(); // 這一下是貼上用的，不要變成「選到家具」
      const c = cellAt(e);
      if (!c) return;
      if (touch()) {
        anchor = c;
        preview();
      } else {
        anchor = c;
        paste();
      }
    },
    { capture: true },
  );
  window.addEventListener('keydown', (e) => {
    if (!active() || !mode || e.target?.closest?.('input, textarea')) return;
    if (e.code === 'KeyR') rotate();
    else if (e.code === 'Escape') e.stopImmediatePropagation(), end();
  }, true);
  // 布置模式開關、拿起家具：提示列跟著出現／收起（便宜的輪詢，不用到處接線）
  setInterval(() => {
    const want = active() && !stampOn();
    if (!want && mode) end();
    if (bar.hidden === (want && !(mode === '' && modalOpen()))) draw();
  }, 300);

  return {
    end,
    get on() {
      return !!mode;
    },
  };
}
