/**
 * ↩️ 12/27 主人回覆留言（玩家建議、作者「1.是 2 可」）：帳篷留言本（GuestPanel）和門口郵筒（main.js openMailbox）共用
 *   只有主人能回、一則留言回一則（60 字，可以改、可以拿掉）；大家都看得到
 *   伺服器：homeNoteRe（server/index.js）、被回的人的提示在 handlers/away.js
 */
import { t } from '../i18n/i18n.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * @param {HTMLElement} list 放留言的那一格（按鈕都用這一格統一聽）
 * @param {(at: number, text: string) => Promise<string|null>} onReply 送出；回傳錯誤的字，成功回 null
 * @param {() => void} render 重畫清單
 */
export function createNoteReply({ list, onReply, render }) {
  let at = 0; // 正在回哪一則
  let draft = '';
  let err = '';
  let busy = false;

  const send = async (text) => {
    if (busy) return;
    busy = true;
    const e = await onReply(at, text);
    busy = false;
    err = e ?? '';
    if (!e) at = 0;
    render();
  };
  list.addEventListener('click', (e) => {
    const b = e.target.closest('[data-nr]');
    if (!b) return;
    if (b.dataset.nr === 'open') {
      at = Number(b.dataset.at);
      draft = b.closest('.nr')?.querySelector('.nr-t')?.textContent ?? '';
      err = '';
      render();
      const i = list.querySelector('.nr-in');
      i?.focus();
      i?.scrollIntoView({ block: 'nearest' });
    } else if (b.dataset.nr === 'x') {
      at = 0;
      render();
    } else if (b.dataset.nr === 'del') send('');
    else if (draft.trim()) send(draft.trim());
  });
  list.addEventListener('input', (e) => e.target.classList.contains('nr-in') && (draft = e.target.value));
  list.addEventListener('keydown', (e) => {
    if (!e.target.classList.contains('nr-in')) return;
    e.stopPropagation(); // 打字時不要走路
    if (e.key === 'Enter' && !e.isComposing && draft.trim()) e.preventDefault(), send(draft.trim());
  });

  return {
    /** 一則留言下面的那一塊；mine＝我是主人 */
    html(n, mine) {
      if (mine && at === n.at)
        return `<div class="nr nr-form"><input class="join-input nr-in" maxlength="60" enterkeyhint="send" autocomplete="off" value="${esc(draft)}" placeholder="${esc(t('回一句話（60 字內）'))}"><div class="nr-btns"><button type="button" class="mini-btn" data-nr="go">${t('送出')}</button><button type="button" class="nr-b" data-nr="x">${t('取消')}</button>${n.re ? `<button type="button" class="nr-b" data-nr="del">${t('拿掉回覆')}</button>` : ''}</div>${err ? `<small class="nr-err">${esc(err)}</small>` : ''}</div>`;
      if (n.re) return `<div class="nr nr-box"><b>${t('🏠 主人回覆')}</b><span class="nr-t">${esc(n.re.t)}</span>${mine ? `<button type="button" class="nr-edit" data-nr="open" data-at="${n.at}" title="${esc(t('改回覆'))}">✏️</button>` : ''}</div>`;
      return mine ? `<div class="nr"><button type="button" class="nr-b" data-nr="open" data-at="${n.at}">${t('↩️ 回覆')}</button></div>` : '';
    },
    /** 重畫清單時包起來：正在打字的話，游標留在原本的地方 */
    keep(draw) {
      const i = document.activeElement?.classList.contains('nr-in') && list.contains(document.activeElement) ? document.activeElement : null;
      const p = i && [i.selectionStart, i.selectionEnd];
      draw();
      const j = p && list.querySelector('.nr-in');
      if (j) j.focus(), j.setSelectionRange(...p);
    },
    reset() {
      at = 0;
      err = '';
    },
  };
}
