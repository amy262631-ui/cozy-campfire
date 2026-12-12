import { t } from '../i18n/i18n.js';

/**
 * 😊 密頻表情符號（作者 12/12「密頻能有表情符號」）
 *   輸入框左邊一顆 😊，點開一排排表情，點一下插到游標的位置；最上面一排是「最近用過」（記在這台裝置）。
 *   作者 12/12「手機應該就是鍵盤內建吧」、「平板用鍵盤符號吧」：觸控裝置（手機、平板）都不顯示這顆（style.css pointer: coarse），只給電腦。
 *   伺服器 dmSend 本來就收表情（只濾控制字元、200 字）。
 *
 *   用法（main.js openDm）：bar 裡放 dmEmojiBtn()，綁定 bindDmEmoji(body, input)
 */
const GROUPS = [
  ['😊', '😀😄😆😂🤣😊🥰😍😘😋😎🤗🤭😴🥺😢😭😤😡😱🤔😅🙃😇'],
  ['👍', '👍👏🙏👋🤝💪✌️👌🫶🙌🤞☝️👀💯✨🔥💤❓❗⭕❌✅'],
  ['❤️', '❤️🧡💛💚💙💜🤎🖤🤍💕💖💗💘💝🌸🌹🌷🍀🌈⭐🌙☀️❄️'],
  ['🦊', '🦊🐻🐰🐱🐶🐼🐨🐸🐥🐧🦉🦌🐿️🦔🐟🐠🦐🦀🦑🪼🐙🦋🐝🐞'],
  ['🏕️', '🏕️⛺🔥🪵🌲🍂🍁🎣🛶🚣🌊🎄🎁🧧🏮🎆🎉🍢🍡🍠🌽🍄🍵☕'],
];
const RECENT_KEY = 'cozy-dm-emoji';
const split = (s) => [...new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(s)].map((x) => x.segment);
const recent = () => {
  try {
    const a = JSON.parse(localStorage.getItem(RECENT_KEY) || '[]');
    return Array.isArray(a) ? a.slice(0, 8) : [];
  } catch {
    return [];
  }
};
const remember = (e) => {
  try {
    localStorage.setItem(RECENT_KEY, JSON.stringify([e, ...recent().filter((x) => x !== e)].slice(0, 8)));
  } catch {
    /* 無痕模式存不了就算了 */
  }
};

export const dmEmojiBtn = () => `<button type="button" class="dm-gift dm-emo" id="dm-emo" title="${t('表情符號')}" aria-label="${t('表情符號')}">😊</button>`;

export function bindDmEmoji(body, inp) {
  const btn = body.querySelector('#dm-emo');
  const bar = btn?.closest('.dm-bar');
  if (!btn || !bar || !inp) return;
  const pane = document.createElement('div');
  pane.className = 'dm-emo-pane';
  pane.hidden = true;
  const draw = () => {
    const r = recent();
    pane.innerHTML =
      (r.length ? `<div class="dm-emo-row"><small>${t('最近用過')}</small>${r.map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>` : '') +
      GROUPS.map(([, s]) => `<div class="dm-emo-row">${split(s).map((e) => `<button type="button" data-e="${e}">${e}</button>`).join('')}</div>`).join('');
  };
  bar.before(pane);
  const touch = matchMedia('(pointer: coarse)').matches;
  btn.addEventListener('click', () => {
    if (pane.hidden) draw();
    pane.hidden = !pane.hidden;
    btn.classList.toggle('on', !pane.hidden);
  });
  // pointerdown 擋掉預設：點表情時輸入框不會失去焦點（電腦），手機也不會跳出鍵盤
  pane.addEventListener('pointerdown', (e) => e.preventDefault());
  pane.addEventListener('click', (e) => {
    const b = e.target.closest('[data-e]');
    if (!b) return;
    const em = b.dataset.e;
    const v = inp.value;
    const a = inp.selectionStart ?? v.length;
    const z = inp.selectionEnd ?? v.length;
    const next = v.slice(0, a) + em + v.slice(z);
    if (next.length > (inp.maxLength > 0 ? inp.maxLength : 200)) return;
    inp.value = next;
    const at = a + em.length;
    inp.setSelectionRange?.(at, at);
    if (!touch) inp.focus();
    remember(em);
  });
}
