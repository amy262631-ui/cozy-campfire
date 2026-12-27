import { t } from '../i18n/i18n.js';

/**
 * 📜 我的漂流瓶（作者 12/15：「回信看過一次就找不回來」）；12/27 從背包搬進 📬 我的信箱的一個分頁（作者「收納在我的信箱」）
 *   我丟出去的信（收到幾顆 💗、被撿到幾次、誰回了什麼）／收藏的信（撿到信時按「📌 收藏」，最多 30 封，可以拿掉）
 *   伺服器 server/handlers/away.js：myBottles、keep（socket 'myBottles'、'bottleKeep'）
 *   @returns {{ load: () => Promise<boolean>, draw: (box: HTMLElement) => void }}
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (at) => {
  if (!at) return '';
  const d = new Date(at);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export function bottleBook(request) {
  let sub = 'mine'; // 🎒 12/19 分兩頁：我丟的／收藏的（作者確認的示意圖）
  let mine = [];
  let kept = [];
  let ok = false;
  const load = async () => {
    const r = await request('myBottles', {}).catch(() => null);
    if (r?.ok) [mine, kept, ok] = [r.mine ?? [], r.kept ?? [], true];
    return ok;
  };
  const draw = (box) => {
    if (!ok) return void (box.innerHTML = `<div class="dex-note">${t('現在打不開，等一下再試')}</div>`);
    const mineHtml = mine.length
      ? mine
          .map(
            (b) => `<div class="bb-card">
              <div class="bb-text">${esc(b.text)}</div>
              <div class="bb-meta">${day(b.at)}・💗 ${b.hearts}・${t('被撿到 {n} 次', { n: b.read })}</div>
              ${b.rps.length ? b.rps.map((x) => `<div class="bb-reply">✉️ <b>${esc(x.n)}</b>：${esc(x.t)}</div>`).join('') : `<div class="bb-meta">${t('還沒有人回信')}</div>`}
            </div>`,
          )
          .join('')
      : `<div class="dex-note">${t('還沒丟過漂流瓶。釣魚時按旁邊的「🍾 寫信」')}</div>`;
    const keptHtml = kept.length
      ? kept
          .slice()
          .reverse()
          .map(
            (b) => `<div class="bb-card">
              <div class="bb-text">${esc(b.text)}</div>
              <div class="bb-meta">—— ${esc(b.name)}・${day(b.at)} <button type="button" class="mini-btn bb-del" data-del="${Number(b.k)}">${t('拿掉')}</button></div>
            </div>`,
          )
          .join('')
      : `<div class="dex-note">${t('撿到喜歡的信，按「📌 收藏」就會放在這裡')}</div>`;
    box.innerHTML = `<div class="ttl-tabs bb-tabs"><button type="button" class="ttl-tab${sub === 'mine' ? ' on' : ''}" data-bsub="mine">${t('🍾 我丟出去的信')} <small>${mine.length}</small></button><button type="button" class="ttl-tab${sub === 'kept' ? ' on' : ''}" data-bsub="kept">${t('📌 收藏的信（{n}／30）', { n: kept.length })}</button></div>${sub === 'mine' ? mineHtml : keptHtml}`;
    for (const b of box.querySelectorAll('[data-bsub]')) b.addEventListener('click', () => ((sub = b.dataset.bsub), draw(box)));
    for (const b of box.querySelectorAll('[data-del]'))
      b.addEventListener('click', async () => {
        b.disabled = true;
        const x = await request('bottleKeep', { k: Number(b.dataset.del), op: 'del' }).catch(() => null);
        if (!x?.ok) return void (b.disabled = false);
        kept = x.kept ?? [];
        if (box.isConnected && box.querySelector('[data-bsub]')) draw(box);
      });
  };
  return { load, draw };
}
