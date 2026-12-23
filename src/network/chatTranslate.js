import { lang } from '../i18n/i18n.js';
import { withPhrases } from '../game/chatPhrases.js'; // 💬 12/23 招呼小字典

/**
 * 聊天自動翻譯：別人用其他語言打字時，翻成你現在的介面語言。
 * 用 MyMemory 免費翻譯：先請伺服器翻（大家共用快取），不行才在自己的瀏覽器裡呼叫（每個網路一天約 5000 字）。
 */
const TARGET = { 'zh-Hant': 'zh-TW', 'zh-Hans': 'zh-TW', en: 'en', ja: 'ja', ko: 'ko', ru: 'ru' }[lang] ?? 'en';
const KEY = 'cozy-translate';
const cache = new Map();

export function translateEnabled() {
  try {
    return localStorage.getItem(KEY) !== '0';
  } catch {
    return true;
  }
}
export function setTranslateEnabled(on) {
  try {
    localStorage.setItem(KEY, on ? '1' : '0');
  } catch {
    /* 無痕模式 */
  }
}

/** 從文字猜語言：有假名＝日文、有韓文字＝韓文、有漢字＝中文、有英文字母＝英文 */
export function detectLang(text) {
  // 🇯🇵 作者 12/3「日本人反應沒有翻譯」：台灣人常在中文裡寫「の」（例：我の魚），以前一看到假名就當日文 → 日本玩家那邊就不翻了
  //   → 假名只有「の」或很少（漢字比假名多很多）就當中文
  const kana = (text.match(/[぀-ヿ]/g) ?? []).filter((c) => c !== 'の');
  const han = (text.match(/[一-鿿]/g) ?? []).length;
  if (kana.length && (kana.length >= 2 || han <= 2) && kana.length * 6 >= han) return 'ja';
  if (/[가-힯ᄀ-ᇿ]/.test(text)) return 'ko';
  if (/[\u0400-\u04FF]{2,}/.test(text)) return 'ru'; // 俄文（西里爾字母）
  if (/[一-鿿]/.test(text)) return 'zh-TW';
  if (/[a-zA-Z]{2,}/.test(text)) return 'en';
  return null; // 只有表情、數字之類，不用翻
}

// 🌐 作者 11/28：先請伺服器翻（同一句大家共用，只翻一次）；伺服器額度用完、連不上才用自己的瀏覽器翻（以前的做法）
let askServer = null;
/** main.js 連上伺服器後設定：(text, src, to) => Promise<{ out } | { fail } | null> */
export function setTranslateServer(fn) {
  askServer = fn;
}

async function viaBrowser(text, src) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), 6000);
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=${src}|${TARGET}`;
    const res = await fetch(url, { signal: ctrl.signal });
    const data = await res.json();
    let out = data?.responseData?.translatedText;
    if (Number(data?.responseStatus) !== 200 || !out || /MYMEMORY WARNING|QUERY LENGTH LIMIT/i.test(out)) return { fail: 'err' };
    out = out.replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&amp;/g, '&').trim();
    return { out: out.toLowerCase() === text.toLowerCase() ? '' : out };
  } catch {
    return { fail: 'err' }; // 沒網路、額度用完
  } finally {
    clearTimeout(timer);
  }
}

/**
 * 翻成自己的語言（詳細版）：
 * null＝不用翻（同一種語言、只有表情、🌐 關著）；{ out }＝翻好了；{ fail: true }＝翻不了（可以讓玩家按 🌐 再試）
 */
export async function translateChatEx(text, force = false) {
  if (!force && !translateEnabled()) return null;
  text = String(text ?? '').trim();
  const src = detectLang(text);
  if (!src || src === TARGET) return null;
  const k = `${src}|${TARGET}|${text}`;
  if (cache.has(k)) return cache.get(k) ? { out: cache.get(k) } : null;
  const r = await withPhrases(text, src, TARGET, async (x) => {
    const s = askServer ? await askServer(x, src, TARGET).catch(() => null) : null;
    return s && 'out' in s ? { ...s } : viaBrowser(x, src);
  });
  if (!('out' in r)) return { fail: true };
  cache.set(k, r.out);
  return r.out ? { out: r.out } : null;
}

/** 翻成自己的語言；不用翻或翻不了回傳 null */
export async function translateChat(text, force = false) {
  return (await translateChatEx(text, force))?.out ?? null;
}

// ---------- 留言板、繪馬：點 🌐 才翻譯那一則（不自動翻，免得一次送出太多請求） ----------
const attr = (x) => String(x).replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;');

/** 這則留言不是你的語言 → 回傳一顆 🌐 按鈕的 HTML；是你的語言就回傳空字串 */
export function trButton(text) {
  const src = detectLang(text);
  if (!src || src === TARGET) return '';
  return `<button type="button" class="tr-btn" title="翻譯" data-tr="${attr(text)}">🌐</button>`;
}

/** 在列表容器上掛一次：點 🌐 就翻譯，譯文顯示在那一則下面 */
export function bindTranslate(root) {
  if (!root || root.dataset.trBound) return;
  root.dataset.trBound = '1';
  root.addEventListener('click', async (e) => {
    const btn = e.target.closest?.('.tr-btn');
    if (!btn || btn.disabled) return;
    btn.disabled = true;
    btn.textContent = '⋯';
    const out = await translateChat(btn.dataset.tr, true);
    const box = btn.closest('.notice-note, .ema-item') ?? btn.parentElement;
    const line = document.createElement('div');
    line.className = 'tr-out';
    line.textContent = out ?? '翻譯失敗，稍後再試';
    box.appendChild(line);
    btn.remove();
  });
}

/** 自己要翻成哪一種語言（漂流瓶判斷要不要顯示「翻譯中」用） */
export const myTrLang = () => TARGET;
