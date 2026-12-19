import { t } from '../i18n/i18n.js';

/**
 * 📜 我的漂流瓶（作者 12/15：「回信看過一次就找不回來」→ 背包加一頁）
 *   上面：自己丟過的信（收到幾顆 💗、被撿到幾次、誰回了什麼）
 *   下面：收藏的別人的信（撿到信時按「📌 收藏」，最多 30 封，可以拿掉）
 *   伺服器 server/handlers/away.js：myBottles、keep（socket 'myBottles'、'bottleKeep'）
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const day = (at) => {
  if (!at) return '';
  const d = new Date(at);
  return `${d.getMonth() + 1}/${d.getDate()}`;
};

export async function openBottleBook({ modal, request, toast, back, frame = null }) {
  // 🎒 12/19 frame：從背包打開時包背包框（上面的分頁列一直在，就不用「← 回背包」）
  const r = await request('myBottles', {});
  if (!r?.ok) return toast(t('現在打不開，等一下再試'));
  let sub = 'mine'; // 🎒 12/19 分兩頁：我丟的／收藏的（作者確認的示意圖）
  const draw = (mine, kept) => {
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
    modal.open(
      t('📜 我的漂流瓶'),
      (frame ? frame.wrap : (x) => x)(`<div class="ttl-tabs bb-tabs"><button type="button" class="ttl-tab${sub === 'mine' ? ' on' : ''}" data-bsub="mine">${t('🍾 我丟出去的信')} <small>${mine.length}</small></button><button type="button" class="ttl-tab${sub === 'kept' ? ' on' : ''}" data-bsub="kept">${t('📌 收藏的信（{n}／30）', { n: kept.length })}</button></div>${sub === 'mine' ? mineHtml : keptHtml}
       ${frame ? '' : `<button type="button" class="mini-btn bb-back">${t('← 回背包')}</button>`}`),
      (body) => {
        frame?.bind(body);
        for (const b of body.querySelectorAll('[data-bsub]')) b.addEventListener('click', () => ((sub = b.dataset.bsub), draw(mine, kept)));
        body.querySelector('.bb-back')?.addEventListener('click', () => back?.());
        for (const b of body.querySelectorAll('[data-del]'))
          b.addEventListener('click', async () => {
            b.disabled = true;
            const x = await request('bottleKeep', { k: Number(b.dataset.del), op: 'del' });
            if (x?.ok) draw(mine, x.kept ?? []);
            else b.disabled = false;
          });
      },
    );
  };
  draw(r.mine ?? [], r.kept ?? []);
}
