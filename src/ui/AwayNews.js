/**
 * ✉️ 漂流瓶回信（前端）。伺服器那邊在 server/handlers/away.js
 * 「你不在的時候⋯」12/27 搬進 📬 我的信箱（ui/InboxUI.js），這裡只剩漂流瓶
 */
import { t } from '../i18n/i18n.js';

const esc = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/**
 * 接上伺服器的 bottleReply（不跳視窗，只提示一句）
 * @param {{ net: any, hud: any, audio: any }} o
 */
export function initAwayNews({ net, hud, audio }) {
  // 自己的漂流瓶收到回信（在線上）→ 提示
  net.on('bottleReply', ({ name, text, reply }) => {
    audio.sfx('bell');
    hud.toast(t('✉️ {name} 回了你的漂流瓶「{text}⋯」：「{reply}」', { name, text, reply }), 8000); // 📬 信箱裡也有，不再寫進聊天紀錄
  });
}

/** 漂流瓶信紙下面的回信框 */
export function replyBoxHtml({ name, replied }) {
  return `<div class="btl-reply">${
    replied
      ? `<div class="dex-note">${t('✉️ 已經回過信了')}</div>`
      : `<input type="text" class="btl-reply-in" id="btl-reply-in" maxlength="40" enterkeyhint="send" placeholder="${esc(t('✉️ 回一句話給 {name}', { name }))}"><button type="button" class="mini-btn" id="btl-reply-go">${t('寄出')}</button>`
  }</div>`;
}

/** 回信框的按鈕、Enter 鍵 */
export function bindReplyBox(body, { k, name, net, hud }) {
  const rin = body.querySelector('#btl-reply-in');
  const rgo = body.querySelector('#btl-reply-go');
  if (!rin || !rgo) return;
  const send = async () => {
    const txt = rin.value.trim();
    if (!txt) return hud.toast(t('✉️ 先寫一句話'));
    rgo.disabled = rin.disabled = true;
    const r = await net.request('bottleReply', { k, text: txt });
    if (r?.ok) {
      rin.parentElement.innerHTML = `<div class="dex-note">${t('✉️ 回信寄出了！{name} 會收到', { name: esc(name) })}</div>`;
      return hud.toast(t('✉️ 回信寄出了！{name} 會收到', { name }));
    }
    rgo.disabled = rin.disabled = r?.reason === 'done' || r?.reason === 'day' || r?.reason === 'muted';
    hud.toast(
      r?.reason === 'done' ? t('✉️ 已經回過信了') : r?.reason === 'day' ? t('✉️ 今天回信的次數用完了，明天再來') : r?.reason === 'muted' ? t('🔇 你暫時不能說話') : r?.reason === 'tooFast' ? t('慢一點，等幾秒再寄') : t('✉️ 沒寄出去，再試一次'),
    );
  };
  rgo.addEventListener('click', send);
  rin.addEventListener('keydown', (e) => {
    e.stopPropagation(); // 打字時不要觸發移動、甩竿的快捷鍵
    if (e.key === 'Enter' && !e.isComposing) send();
  });
}
