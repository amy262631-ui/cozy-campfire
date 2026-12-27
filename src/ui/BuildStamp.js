import { t } from '../i18n/i18n.js';
import { FURNITURE_BY_ID } from '../game/furniture.js';
import { simulate, cellsBetween } from './bulkPlace.js';

/**
 * 🖐️ 12/11 布置：從背包拿家具出來放（作者：「布置的方式能不能更貼近時下遊戲」）
 *
 *   點背包裡的家具 → 它變成半透明的影子：
 *     電腦：跟著滑鼠走，綠＝放得下、紅＝放不下，點一下就放
 *     手機／平板：點哪一格就放哪一格（拖曳還是轉鏡頭）
 *   放完不會結束，還有剩就可以一直點下去放（排牆、排迷宮很快）
 *   🔄 轉向（電腦按 R）、✕ 好了（電腦按 Esc）；背包用完自動結束
 *
 * 影子的畫法在 homeRoom（stampStart／stampTo／stampRotate／stampEnd），這裡只管點擊、按鍵和上面那條提示。
 *
 * 🖌️ 12/13 作者「隔間牆一片一片放太麻煩」：提示列多一顆「🖌️ 連續畫」
 *   開著的時候：按住拖過去（滑鼠、手指都一樣），經過的格子都放一件（方向照現在轉的），放開才一次送出去（整間 setFloor，可以 ↩️ 復原）
 *   開著的時候不轉鏡頭；關掉就跟原本一樣（點一下放一件、拖曳轉鏡頭）
 */
export function createBuildStamp({ homeRoom, buildPanel, camera, dom, hud, inHome, unselect }) {
  const bar = document.createElement('div');
  bar.className = 'stamp-bar';
  const touch = () => document.body.classList.contains('touch') || matchMedia('(pointer: coarse)').matches;
  let put = 0; // 這次拿起來之後放了幾件
  bar.hidden = true;
  document.getElementById('ui').appendChild(bar);
  bar.addEventListener('pointerdown', (e) => e.stopPropagation());

  /** 背包裡這件（這個顏色）還有幾個沒擺出來 */
  const left = (i, c) => {
    const h = homeRoom.home ?? {};
    const items = h.items ?? [];
    if (c) return (h.cinv?.[`${i}~${c}`] ?? 0) - items.filter((x) => x.i === i && x.c === c).length;
    const colored = Object.entries(h.cinv ?? {}).reduce((a, [k, n]) => (k.startsWith(`${i}~`) ? a + n : a), 0);
    return (h.inv?.[i] ?? 0) - colored - items.filter((x) => x.i === i && !x.c).length;
  };

  const on = () => !!homeRoom.stamping;
  let paint = false; // 🖌️ 連續畫
  let stroke = null; // 正在畫的那一筆：{ id, cells: [{x,z}], last }
  const draw = () => {
    const s = homeRoom.stamping;
    bar.hidden = !s;
    const f = s && FURNITURE_BY_ID[s.i];
    buildPanel.setHold(s ? `${f?.name ?? ''} ×${Math.max(0, left(s.i, s.c))}` : null); // 上面那顆寫拿著什麼、還有幾個
    if (!s) return;
    const tops = paint ? [] : homeRoom.topCells(s.i); // ⬆️ 小東西：放得上去的桌子、櫃子亮綠色
    if (!paint) homeRoom.bulkClear(), tops.length && homeRoom.bulkMarks(tops, 0x8fe39a);
    const btn = (id, ic, label, key, cls = '') => `<button type="button" data-sb="${id}" class="${cls}"><i>${ic}</i><span>${label}</span>${key ? `<kbd>${key}</kbd>` : ''}</button>`;
    bar.innerHTML = `<span class="sb-tip">${paint ? t('按住拖過去，一路放下去（放開才送出）') : tops.length ? t('點地板，或點綠色的桌子、櫃子放上去') : t('點地板放下，可以一直放')}</span>
      <div class="sb-row">${btn('end', '✕', put ? t('好了') : t('放回背包'), 'Esc')}${btn('rot', '🔄', t('轉向'), 'R')}${btn('paint', '🖌️', t('連續畫'), 'B', paint ? 'on' : '')}${touch() && !paint ? btn('put', '✓', t('放這裡'), '', 'go') : ''}</div>`;
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sb]');
    if (!b) return;
    if (b.dataset.sb === 'rot') homeRoom.stampRotate();
    else if (b.dataset.sb === 'paint') (paint = !paint), draw();
    else if (b.dataset.sb === 'put') putHere();
    else end();
  });
  /** ✓ 放這裡（手機）：放在影子現在的位置，影子再跳到下一個空格 */
  async function putHere() {
    const cell = homeRoom.stamping?.cell;
    if (!cell) return hud.toast(t('先點地板，選要放的地方'));
    if (!(await placeAt(cell)) || !on()) return;
    const fc = homeRoom.freeCell?.();
    if (fc) homeRoom.stampTo(fc);
  }

  function start(i, c = 0) {
    if (left(i, c) <= 0) return;
    put = 0;
    paint = false;
    const r = homeRoom.stamping?.i === i ? homeRoom.stamping.r : 0; // 換同一種的別的顏色：方向留著
    homeRoom.stampStart(i, c, r);
    // 手機一開始就先放在中間的空格給他看（之後點哪格就放哪格）
    const fc = homeRoom.freeCell?.();
    if (fc) homeRoom.stampTo(fc);
    draw();
  }
  function end() {
    stroke = null;
    homeRoom.bulkClear?.();
    homeRoom.stampEnd();
    draw();
  }

  // 🖌️ 連續畫：一筆畫完才送出（中途只畫影子，綠＝放得下、紅＝放不下或背包不夠）
  const strokeAdds = (st = stroke) => {
    const s = homeRoom.stamping;
    return st.cells.map((c) => ({ i: s.i, c: s.c, r: s.r, x: c.x, z: c.z }));
  };
  function strokeAdd(cell) {
    if (!stroke || !cell) return;
    const from = stroke.last;
    const path = from ? cellsBetween(from, cell) : [cell];
    for (const c of path) if (!stroke.cells.some((o) => o.x === c.x && o.z === c.z)) stroke.cells.push({ x: c.x, z: c.z });
    stroke.last = { x: cell.x, z: cell.z };
    homeRoom.bulkShow(simulate(homeRoom.home, strokeAdds()).marks);
  }
  async function strokeEnd() {
    const st = stroke;
    stroke = null;
    if (!st?.cells.length || !homeRoom.stamping) return homeRoom.bulkClear?.();
    const sim = simulate(homeRoom.home, strokeAdds(st));
    homeRoom.bulkClear();
    if (!sim.placed) return hud.toast(Object.keys(sim.need).length ? t('背包裡的不夠了，先去小舖買') : t('那些格子放不下，換個地方試試'));
    buildPanel.busy = true;
    const ok = await buildPanel.onEdit?.('setFloor', { floor: 0, items: sim.items });
    buildPanel.busy = false;
    unselect?.();
    buildPanel.render();
    if (ok) {
      const miss = st.cells.length - sim.placed;
      hud.toast(miss ? t('🖌️ 放了 {n} 件（{m} 格放不下）', { n: sim.placed, m: miss }) : t('🖌️ 放了 {n} 件', { n: sim.placed }), 2200);
    }
    if (!on()) return;
    const s = homeRoom.stamping;
    if (ok && left(s.i, s.c) <= 0) return end();
    draw();
  }

  async function placeAt(cell) {
    const s = homeRoom.stamping;
    if (!s || !cell || buildPanel.busy) return false;
    if (!homeRoom.stampTo(cell)) return hud.toast(t('那一格放不下，換一格試試')), false;
    buildPanel.busy = true;
    const ok = await buildPanel.onEdit?.('place', { x: cell.x, z: cell.z, i: s.i, r: s.r, ...(s.c ? { c: s.c } : {}) });
    buildPanel.busy = false;
    unselect?.(); // 一直放的時候，剛放的那件頭上不跳小按鈕（擋畫面）
    buildPanel.render();
    if (ok) put++;
    if (!on()) return ok;
    if (ok && left(s.i, s.c) <= 0) return end(), ok; // 背包裡的用完了
    homeRoom.stampTo(cell); // 重新算這格還放不放得下（疊上去的話）
    draw();
    return ok;
  }

  /** 🖐️ 12/27 從下面那一排直接拖出來：影子跟著手指，放開就放下；拖到外面放開＝不放 */
  function dragFrom(i, c, ev) {
    start(i, c);
    if (!on()) return;
    bar.hidden = true;
    const at = (e) => homeRoom.putCellAt(e.clientX, e.clientY - (e.pointerType === 'mouse' ? 0 : 34), camera, dom, i); // 手機：影子在手指上面一點，才看得到
    const move = (e) => e.pointerId === ev.pointerId && homeRoom.stampTo(at(e));
    const up = async (e) => {
      if (e.pointerId !== ev.pointerId) return;
      window.removeEventListener('pointermove', move, true);
      window.removeEventListener('pointerup', up, true);
      window.removeEventListener('pointercancel', up, true);
      const cell = e.type === 'pointerup' ? at(e) : null;
      if (cell && on()) await placeAt(cell);
      if (on()) end();
    };
    window.addEventListener('pointermove', move, true);
    window.addEventListener('pointerup', up, true);
    window.addEventListener('pointercancel', up, true);
    move(ev);
  }

  // 點擊：只算「按下去沒怎麼動就放開」；拖曳照舊轉鏡頭
  let down = null;
  const active = () => on() && buildPanel.active && inHome();
  dom.addEventListener(
    'pointerdown',
    (e) => {
      down = null;
      if (!active()) return;
      if (e.pointerType === 'mouse' && e.button !== 0) return;
      if (paint && !buildPanel.busy) {
        // 🖌️ 這一筆不轉鏡頭：攔下來
        e.stopImmediatePropagation();
        dom.setPointerCapture?.(e.pointerId);
        stroke = { id: e.pointerId, cells: [], last: null };
        strokeAdd(homeRoom.cellAtScreen(e.clientX, e.clientY, camera, dom, true));
        return;
      }
      down = { x: e.clientX, y: e.clientY, id: e.pointerId, at: performance.now() };
    },
    { capture: true },
  );
  dom.addEventListener(
    'pointermove',
    (e) => {
      if (!stroke || e.pointerId !== stroke.id) return;
      e.stopImmediatePropagation();
      strokeAdd(homeRoom.cellAtScreen(e.clientX, e.clientY, camera, dom, true));
    },
    { capture: true },
  );
  for (const ev of ['pointerup', 'pointercancel'])
    dom.addEventListener(
      ev,
      (e) => {
        if (!stroke || e.pointerId !== stroke.id) return;
        e.stopImmediatePropagation();
        if (dom.hasPointerCapture?.(e.pointerId)) dom.releasePointerCapture(e.pointerId);
        if (ev === 'pointercancel') return (stroke = null), homeRoom.bulkClear();
        strokeEnd();
      },
      { capture: true },
    );
  dom.addEventListener('pointermove', (e) => {
    if (!active()) return;
    if (e.pointerType === 'mouse' && !e.buttons) homeRoom.stampTo(homeRoom.cellAtScreen(e.clientX, e.clientY, camera, dom)); // 滑鼠移過去就看得到放下來的樣子
    if (down && e.pointerId === down.id && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 8) down = null; // 拖曳＝轉鏡頭
  });
  dom.addEventListener('pointerup', (e) => {
    const d = down;
    down = null;
    if (!d || e.pointerId !== d.id || !active() || performance.now() - d.at > 600) return;
    placeAt(homeRoom.cellAtScreen(e.clientX, e.clientY, camera, dom));
  });
  window.addEventListener('keydown', (e) => {
    if (!active() || e.target?.closest?.('input, textarea')) return;
    if (e.code === 'KeyR') homeRoom.stampRotate();
    else if (e.code === 'KeyB') (paint = !paint), draw();
    else if (e.code === 'Escape') end();
  });

  return {
    start,
    dragFrom,
    end,
    get on() {
      return on();
    },
    /** 家具資料更新了（別的地方放、收、買）：數字跟著變，用完就結束 */
    refresh() {
      const s = homeRoom.stamping;
      if (s && left(s.i, s.c) <= 0) return end();
      draw();
    },
  };
}
