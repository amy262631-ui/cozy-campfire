/**
 * ◀ ▶ 橫向分頁的左右箭頭（作者 12/9：電腦版稱號分類要一直點下一個，手機平板可以左右滑，電腦不行）
 *   addScrollArrows(el)：el 是會橫向捲動的那一排（例如 .ttl-tabs）
 *   - 排得下就不顯示；捲到最左／最右，那一邊的箭頭就藏起來
 *   - 電腦滑鼠滾輪上下滾，也會讓這一排左右捲
 *   - 手機平板照樣用手指滑（箭頭也在，比較小）
 */
export function addScrollArrows(el) {
  if (!el || el.parentElement?.classList.contains('harrow-wrap')) return;
  const wrap = document.createElement('div');
  wrap.className = 'harrow-wrap';
  el.before(wrap);
  wrap.append(el);
  const mk = (dir) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `harrow harrow-${dir}`;
    b.setAttribute('aria-label', dir === 'l' ? '◀' : '▶');
    b.textContent = dir === 'l' ? '◀\uFE0E' : '▶\uFE0E'; // \uFE0E：用文字樣子，不要變成彩色表情
    b.addEventListener('click', (e) => {
      e.stopPropagation();
      el.scrollBy({ left: (dir === 'l' ? -1 : 1) * Math.max(120, el.clientWidth * 0.7), behavior: 'smooth' });
    });
    wrap.append(b);
    return b;
  };
  const L = mk('l');
  const R = mk('r');
  const sync = () => {
    const max = el.scrollWidth - el.clientWidth;
    L.hidden = !(max > 2 && el.scrollLeft > 2);
    R.hidden = !(max > 2 && el.scrollLeft < max - 2);
  };
  el.addEventListener('scroll', sync, { passive: true });
  el.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || el.scrollWidth <= el.clientWidth) return;
      el.scrollLeft += e.deltaY;
      e.preventDefault();
    },
    { passive: false },
  );
  if (typeof ResizeObserver !== 'undefined') new ResizeObserver(sync).observe(el);
  requestAnimationFrame(sync);
  setTimeout(sync, 300);
}
