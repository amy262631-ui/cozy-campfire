/**
 * 🎁 每週任務做完：挑一個獎勵（作者 12/9：臉妝併進每週，「可以拿造型，不想也能換松果」）
 *   三張卡片：👒 本週造型／😊 下一款臉妝／🌰 松果；已經有的那張灰掉
 *   伺服器：socket 'weekPick' { c: 'look' | 'face' | 'pc' }（server/handlers/weekPick.js）
 *   open(p)：p＝任務本給的 wkPick { look, lookOwned, face, pc }
 */
import { t } from '../i18n/i18n.js';

export class WeekPick {
  constructor({ modal, request, outfit, toast, onDone }) {
    Object.assign(this, { modal, request, outfit, toast, onDone });
    this.asked = new Set(); // 這次上線已經自動跳過的週（不一直跳）
  }

  /** 做完任務時自動跳一次（同一週只跳一次） */
  maybe(p) {
    if (!p || this.asked.has(p.wk)) return;
    this.asked.add(p.wk);
    this.open(p);
  }

  open(p) {
    if (!p) return;
    const o = this.outfit(p.look);
    const f = p.face ? this.outfit(p.face) : null;
    const card = (c, icon, name, sub, off) =>
      `<button type="button" class="wkp-card${off ? ' off' : ''}" data-wkp="${c}" ${off ? 'disabled' : ''}><i>${icon}</i><b>${name}</b><small>${sub}</small></button>`;
    this.modal.open(
      t('🎁 這週任務完成！挑一個獎勵'),
      `<div class="dex-note">${t('三個挑一個。喜歡造型就拿造型，不想要就換松果。')}</div>
      <div class="wkp-cards">
        ${card('look', o?.icon ?? '👒', o?.name ?? '', p.lookOwned ? t('已經有了') : t('本週造型'), p.lookOwned)}
        ${card('face', f?.icon ?? '😊', f?.name ?? t('臉妝'), f ? t('下一款臉妝') : t('臉妝全部都有了'), !f)}
        ${card('pc', '🌰', t('{n} 顆松果', { n: p.pc }), t('不要造型，換松果'), false)}
      </div>
      <div class="dex-note">${t('現在不挑也可以，之後在「📒 任務 → 🗓️ 每週」再挑')}</div>`,
      (body) => {
        for (const b of body.querySelectorAll('[data-wkp]'))
          b.addEventListener('click', async () => {
            if (b.disabled) return;
            for (const x of body.querySelectorAll('[data-wkp]')) x.disabled = true;
            const r = await this.request('weekPick', { c: b.dataset.wkp });
            if (!r?.ok) {
              this.toast(t('沒有成功，再試一次'));
              for (const x of body.querySelectorAll('[data-wkp]:not(.off)')) x.disabled = false;
              return;
            }
            this.modal.close();
            this.onDone?.(r.view);
          });
      },
    );
  }
}
