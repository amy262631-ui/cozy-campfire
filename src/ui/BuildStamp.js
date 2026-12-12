import { t } from '../i18n/i18n.js';
import { FURNITURE_BY_ID } from '../game/furniture.js';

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
 */
export function createBuildStamp({ homeRoom, buildPanel, camera, dom, hud, inHome, unselect }) {
  const bar = document.createElement('div');
  bar.className = 'stamp-bar';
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
  const draw = () => {
    const s = homeRoom.stamping;
    bar.hidden = !s;
    if (!s) return;
    const f = FURNITURE_BY_ID[s.i];
    bar.innerHTML = `<span class="sb-what">${f?.icon ?? ''} ${f?.name ?? ''} <b>×${Math.max(0, left(s.i, s.c))}</b></span>
      <span class="sb-tip">${t('點地板放下，可以一直放')}</span>
      <button type="button" data-sb="rot">🔄 ${t('轉向')}<kbd>R</kbd></button>
      <button type="button" data-sb="end">✕ ${t('好了')}<kbd>Esc</kbd></button>`;
  };
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sb]');
    if (!b) return;
    if (b.dataset.sb === 'rot') homeRoom.stampRotate();
    else end();
  });

  function start(i, c = 0) {
    if (left(i, c) <= 0) return;
    const r = homeRoom.stamping?.i === i ? homeRoom.stamping.r : 0; // 換同一種的別的顏色：方向留著
    homeRoom.stampStart(i, c, r);
    // 手機一開始就先放在中間的空格給他看（之後點哪格就放哪格）
    const fc = homeRoom.freeCell?.();
    if (fc) homeRoom.stampTo(fc);
    draw();
  }
  function end() {
    homeRoom.stampEnd();
    draw();
  }

  async function placeAt(cell) {
    const s = homeRoom.stamping;
    if (!s || !cell || buildPanel.busy) return;
    if (!homeRoom.stampTo(cell)) return hud.toast(t('那一格放不下，換一格試試'));
    buildPanel.busy = true;
    const ok = await buildPanel.onEdit?.('place', { x: cell.x, z: cell.z, i: s.i, r: s.r, ...(s.c ? { c: s.c } : {}) });
    buildPanel.busy = false;
    unselect?.(); // 一直放的時候，剛放的那件頭上不跳小按鈕（擋畫面）
    buildPanel.render();
    if (!on()) return;
    if (ok && left(s.i, s.c) <= 0) return end(); // 背包裡的用完了
    homeRoom.stampTo(cell); // 重新算這格還放不放得下（疊上去的話）
    draw();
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
      down = { x: e.clientX, y: e.clientY, id: e.pointerId, at: performance.now() };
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
    else if (e.code === 'Escape') end();
  });

  return {
    start,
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
