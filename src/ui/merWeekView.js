import { t } from '../i18n/i18n.js';
import { FURNITURE_BY_ID } from '../game/furniture.js';
import { MER_TRADE_BY_ID } from '../game/merchant.js';
import { MER_NEW } from '../game/merWeekly.js';

/**
 * 🐻 1/1 起熊老闆交換分頁（本週新貨＋舊貨架，規則在 game/merWeekly.js）
 *   v：伺服器 merView（v.week 有東西才用這個畫面）
 *   card(x, st, label, cls)、jobHtml、pvHtml：main.js 原本的卡片、委託、3D 預覽（共用）
 *   回傳 { html, pick }：pick＝3D 預覽先看哪一件
 */
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

export function merWeekHtml(v, { card, jobHtml, pvHtml, pick }) {
  const w = v.week;
  const firstNew = w.news.find((x) => !x.got)?.id ?? w.news[0]?.id;
  const firstOld = w.old.find((x) => !x.got)?.id ?? w.old[0]?.id;
  if (!pick || !FURNITURE_BY_ID[pick]) pick = firstNew ?? firstOld;
  const newCards = w.news.map((st) => card(MER_TRADE_BY_ID[st.id], st, t('🆕 本週新貨：{name}'), 'mer-mon')).join('');
  // 下一款新貨什麼時候來（只寫一個月內的，太遠的先不說）
  const next = MER_NEW.find((x) => x.from > w.wk && Date.parse(x.from) - Date.parse(w.wk) < 31 * 86400000);
  const nextLine = next ? `<div class="dex-note">${t('下一款新貨：{d}（星期五）上架', { d: next.from.slice(5).split('-').map(Number).join('/') })}</div>` : '';
  const oldPick = w.old.find((x) => x.id === pick);
  const oldCard = oldPick ? card(MER_TRADE_BY_ID[oldPick.id], oldPick, t('📦 舊貨：{name}')) : '';
  const shelf = w.old
    .map((st) => {
      const f = FURNITURE_BY_ID[st.id];
      return `<button type="button" class="mer-other ${st.got ? 'got' : ''}${pick === st.id ? ' on' : ''}" data-mpv="${st.id}">${f?.icon ?? ''} ${esc(f?.name ?? st.id)}${st.got ? ' ✅' : ''}</button>`;
    })
    .join('');
  const sets = w.sets
    .map((s) => {
      const f = FURNITURE_BY_ID[s.id];
      return `<div class="mer-bonus ${s.got ? 'got' : ''}">${s.got ? `${f?.icon ?? '🎁'} ${esc(f?.name ?? '')} ✅` : `🎁 ${s.id === 'mer_sign' ? t('基本 5 款都換到，熊老闆會再送你一個神秘的東西') : s.id === 'mer_belly' ? t('春天的 4 件新貨都換到，還有一個神秘的東西') : s.id === 'mer_rocker' ? t('新春到櫻花的 5 件新貨都換到，還有一個神秘的東西') : t('招財熊老闆 4 件都換到，還有一個神秘的東西')}（${s.n}/${s.of}）`}</div>`;
    })
    .join('');
  const html = `<div class="dex-note">${t('🐻 「每週五我會帶 1 款新貨來；以前的都放在舊貨架，一週可以挑 2 款」')}</div>
    ${pvHtml(pick)}
    ${newCards || `<div class="dex-note">${t('這週沒有新貨，看看舊貨架吧')}</div>`}
    ${nextLine}
    ${jobHtml}
    <div class="dex-note"><b>${t('📦 舊貨架')}</b>・${w.oldLeft > 0 ? t('這週還能換 {n} 款', { n: w.oldLeft }) : t('這週的 {n} 款換完了，下週五再來', { n: w.oldMax })}</div>
    <div class="mer-others">${shelf}</div>
    ${oldCard || `<div class="dex-note">${t('點上面的擺飾，看要用什麼換')}</div>`}
    ${sets}
    <div class="dex-note">${t('每款每人只能換 1 個；換到的擺飾會放進帳篷的背包；魚、料理會從最多的那種開始拿')}</div>`;
  return { html, pick };
}
