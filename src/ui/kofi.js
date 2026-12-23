import { t, lang } from '../i18n/i18n.js';

/** ☕ Ko-fi 純贊助（12/23）：只給國外玩家看；不含月票、遊戲道具（不要拿來賣月票） */
const KOFI_URL = 'https://ko-fi.com/cozycampfire';

/** 🌏 看起來不是台灣的玩家（遊戲語言不是中文、或手機時區不在台灣） */
export const looksForeign = () => {
  let tz = '';
  try {
    tz = Intl.DateTimeFormat().resolvedOptions().timeZone ?? '';
  } catch {
    /* 舊瀏覽器 */
  }
  return !String(lang).startsWith('zh') || (tz && tz !== 'Asia/Taipei');
};

/** 🌏 12/23 作者：月票購買頁提醒「非台灣玩家請私訊作者」；不寫價格、不提 Ko-fi（Ko-fi 只是純贊助） */
export const abroadHtml = () =>
  `<div class="pay-abroad"><b>${t('🌏 不是台灣玩家？')}</b>${t('台灣以外的卡目前不能付款。想買月票，請先私訊作者')}<button type="button" class="mini-btn" data-abroad="1">${t('✉️ 私訊作者')}</button></div>`;
export const bindAbroad = (body, open) => body.querySelector('[data-abroad]')?.addEventListener('click', open);

export const kofiHtml = () =>
  `<div class="pf-kofi"><p>${t('如果喜歡這個營地，可以在 Ko-fi 贊助伺服器費用 ☕')}</p><a class="mini-btn" href="${KOFI_URL}" target="_blank" rel="noopener">${t('☕ 到 Ko-fi 贊助')}</a><small>${t('想讓我們知道是誰的話，在 Ko-fi 的名字欄填你的遊戲名字，我們會好好謝謝你 🔥')}</small><small>${t('純贊助（US$5 起），不包含月票或任何遊戲道具。未成年請先問爸爸媽媽。')}</small></div>`;
