import { t } from '../i18n/i18n.js';
import { FISH } from '../fishing/fishData.js';
import { open1211 } from '../game/dailySpecial.js';

/**
 * 💡 彩蛋小提示（作者 12/7）：剛好在做某個動作、剛好在對的地方，就輕輕提示一句；每一種最多 3 次，之後不再提示（不然很煩）
 *
 *   ① 多人表情彩蛋：營火旁一個人 💃 跳舞／🙏 拜拜（不到 3 個人）→ 3.5 秒後還在營火旁、人還不夠 →「再邀 N 位朋友一起⋯會發生什麼？」
 *      已經看過彩虹營火／魔法陣的人就不再提示
 *   ② 營火時間的魚王：營火時間開始，釣過 15 種魚以上、還沒釣到流星劍魚王／螢光幽靈魚王 → 提示牠們出現在哪裡（一場最多 1 句）
 *      魚王的機率不改（作者 12/7：要保留很難追的魚）
 *
 *   次數記在這台裝置（localStorage）；同一次上線同一種只提示 1 次
 */
const KEY = 'cozy-egg-hints';
const MAX = 3;
const NEARS = { dance: 7, pray: 9 }; // 跟伺服器的彩虹營火、魔法陣判定一樣（12/24 拜拜放寬到 9 公尺）
const NEED = 3;

/** 營火旁要 3 個人一起做的表情 → 提示 */
const GROUP = {
  dance: (n) => t('🔥 營火好像跟著你的舞步晃了一下⋯如果再邀 {n} 位朋友一起在營火旁跳舞，會發生什麼意外的事呢？', { n }),
  pray: (n) => t('✨ 地上好像閃過一圈微微的光⋯如果再邀 {n} 位朋友一起在營火旁拜拜，會發生什麼呢？', { n }),
};

/** 營火時間才出現的魚王：where 湖畔（lake）／營火河畔（pond） */
const LEGEND_TEXT = {
  lake: () => t('🌠 一道流星劃進了湖裡⋯聽說流星劍魚王只在營火時間追著流星衝進湖畔碼頭'),
  pond: () => t('✨ 營火河畔的水面好像有綠光一閃一閃⋯聽說螢光幽靈魚王只在營火時間出現'),
};
const EVENT_LEGENDS = FISH.map((f, i) => ({ f, i })).filter(({ f }) => f.legend && f.when === 'event' && LEGEND_TEXT[f.where]);

export function createEggHints({ room, pos, othersDoing, caught, dexCount, toast, log }) {
  let seen = {};
  try {
    seen = JSON.parse(localStorage.getItem(KEY) || '{}') || {};
  } catch {
    seen = {};
  }
  const shownNow = new Set();
  const save = () => {
    try {
      localStorage.setItem(KEY, JSON.stringify(seen));
    } catch {
      /* 存不了就只算這次上線 */
    }
  };
  const can = (k) => (seen[k] ?? 0) < MAX && !shownNow.has(k);
  const show = (k, text, ms = 7000) => {
    seen[k] = (seen[k] ?? 0) + 1;
    shownNow.add(k);
    save();
    toast(text, ms);
    log?.(text);
  };
  const nearFire = (id) => {
    const p = pos();
    return room() === 'forest_main' && p && Math.hypot(p.x, p.z) < NEARS[id];
  };

  let timer = 0;
  /** 自己按了表情 */
  function onEmote(id) {
    if (!open1211() || !GROUP[id] || !can(id) || !nearFire(id)) return; // 🗓️ 12/11 開
    clearTimeout(timer);
    timer = setTimeout(() => {
      if (!can(id) || !nearFire(id)) return;
      const others = othersDoing(id, NEARS[id]);
      if (others + 1 >= NEED) return; // 人已經夠了，等著看就好
      show(id, GROUP[id](NEED - 1 - others));
    }, 3500);
  }

  /** 彩虹營火／魔法陣出現了（看過了就不用再提示） */
  function fired(id) {
    if (!GROUP[id]) return;
    seen[id] = MAX;
    save();
  }

  /** 營火時間開始（主公告後幾秒再說，不要擠在一起） */
  function onEventStart() {
    if (!open1211() || dexCount() < 15) return; // 還沒在認真釣魚的人不提示；🗓️ 12/11 開
    const next = EVENT_LEGENDS.find(({ f, i }) => !caught(i) && can(`lg_${f.where}`));
    if (!next) return;
    setTimeout(() => show(`lg_${next.f.where}`, LEGEND_TEXT[next.f.where](), 8000), 9000);
  }

  return { onEmote, fired, onEventStart };
}
