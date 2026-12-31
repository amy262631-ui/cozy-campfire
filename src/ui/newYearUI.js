import { t } from '../i18n/i18n.js';
import { createFireworks } from '../scene/fireworks.js';
import { createSparklers } from '../scene/sparklers.js';
import { NY_SHOW, nyForce } from '../game/newYear.js';
import { ShareCard } from './ShareCard.js';
import { drawNYFrame } from './shareFrameNY.js';

/**
 * 🎆 2027 跨年活動・前端（作者 12/6）。設定在 game/newYear.js，伺服器在 server/handlers/newYear.js
 *   - 煙火秀：nySoon（前 5 分鐘公告）→ nyCount（倒數 10 秒）→ nyShow（天空放 3 分鐘煙火）；nyShowAll（不在現場的人收到提醒）
 *   - 仙女棒：營火旁木箱按 E 拿／收（nySpark，大家都看得到）
 *   - 心願大樹領髮箍（getNy / claimHat 給 TreePanel 用）、拍照分享卡套 2027 相框
 * main.js 只要 init 一次、每幀呼叫 update(dt)（規範 14：新功能放新檔案）
 */
const CSS = `
.ny-count { position: fixed; left: 0; right: 0; top: 20vh; display: flex; justify-content: center; pointer-events: none; z-index: 60; } /* 作者 12/6：不要擋到角色 → 放在畫面上方，角色在中間 */
/* 12/28：display:flex 會蓋過 hidden → 「新年快樂」大字一直留在畫面上，要自己寫 */
.ny-count[hidden] { display: none; }
.ny-count b { font-size: min(18vw, 120px); line-height: 1; font-weight: 900; color: #fff2b0; text-shadow: 0 0 18px rgba(255, 200, 80, 0.9), 0 3px 0 #a8631a; animation: nyPop 0.9s ease-out; }
.ny-count b.ny-hny { font-size: min(8.5vw, 60px); text-align: center; line-height: 1.2; padding: 0 16px; }
@media (max-width: 600px) { .ny-count { top: 31vh; } .ny-count b { font-size: 16vw; } .ny-count b.ny-hny { font-size: 7vw; } } /* 手機：上方有新手任務卡，放在卡片和角色中間 */
@keyframes nyPop { from { transform: scale(1.6); opacity: 0; } 30% { opacity: 1; } to { transform: scale(1); opacity: 1; } }
.tree-ny { background: linear-gradient(180deg, #e8cf9a, #c99a3a) !important; color: #4a2a0a !important; }
.tree-ny:disabled { filter: grayscale(0.6); opacity: 0.7; }
`;

const SHOW_NAME = { jk: () => t('日韓場'), tw: () => t('台灣場'), cny: () => t('新春') };
const CENTERS = { forest_main: { x: 0, z: 0 }, lake_dock: { x: 0, z: -22 } };

export function initNewYear({ scene, camera, net, hud, forest, roomOf, player, remotes, actions, lowFx, audio, wake }) {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.appendChild(style);
  const fw = createFireworks(scene, { lowFx, camera });
  const sp = createSparklers(scene, { lowFx });
  const state = { on: nyForce(), hatOn: nyForce(), hat: false, wish: false };
  let mine = false;
  let countEnd = 0;
  let countId = '';
  let shown = -1;
  let hnyUntil = 0;
  let wakeAt = 0;
  const box = document.createElement('div');
  box.className = 'ny-count';
  box.hidden = true;
  document.body.appendChild(box);

  ShareCard.decorate = (g, w, h) => state.on && drawNYFrame(g, w, h);

  /** 放煙火（還剩 ms 毫秒）：在別的地方也先記著，走到營火廣場、湖畔碼頭就看得到；營火也變彩虹 */
  const play = (ms) => {
    const left = Math.min(ms, NY_SHOW.ms);
    fw.show(left, () => CENTERS[roomOf()] ?? null);
    forest.campfire.rainbowUntil = Math.max(forest.campfire.rainbowUntil || 0, Date.now() + left);
  };

  // 問伺服器現在是不是活動期間（伺服器的時鐘才準）：還沒連上就 3 秒後再問，問到了之後每 5 分鐘問一次
  let timer = 0;
  const refresh = async () => {
    clearTimeout(timer);
    const r = net.online ? await net.request('nyInfo') : null;
    if (r?.ok) {
      state.on = !!r.on || nyForce();
      state.hatOn = !!r.hatOn || state.on; // 髮箍早一天（12/30）就可以領
      state.hat = !!r.hat;
      state.wish = !!r.wish; // 活動期間掛過繪馬了（禮物送過了）
      if (r.show && !fw.on) play(r.show.ms); // 煙火放到一半才上線：補看剩下的
    }
    timer = setTimeout(refresh, r?.ok ? 5 * 60 * 1000 : 3000);
  };
  timer = setTimeout(refresh, 3000);

  net.on('nySoon', ({ id, min }) => {
    if (id !== 'cny') state.on = state.hatOn = true; // 🧧 新春煙火：不要打開跨年的髮箍、仙女棒
    hud.toast(t('🎆 {name}煙火 {min} 分鐘後開始！到營火廣場或湖畔碼頭一起看', { name: SHOW_NAME[id]?.() ?? '', min }), 7000);
  });
  const startCount = ({ id, ms }) => {
    countEnd = performance.now() + ms;
    countId = id;
    shown = -1;
  };
  net.on('nyCount', startCount);
  net.on('nyShow', ({ ms }) => {
    play(ms);
    audio?.sfx?.('bell');
  });
  net.on('nyShowAll', ({ id, ms }) => {
    if (ms && !fw.on) play(ms);
    if (CENTERS[roomOf()]) return;
    hud.toast(t('🎆 {name}煙火開始了！到營火廣場或湖畔碼頭看', { name: SHOW_NAME[id]?.() ?? '' }), 6000);
  });
  net.on('nySpark', ({ id, on }) => {
    if (id === net.id) mine = !!on;
    else {
      const r = remotes.get(id);
      if (r) r.nys = on ? 1 : 0;
    }
  });

  // 營火旁木箱：拿一支／收起來
  actions.onNyBox = async () => {
    if (!net.online) return hud.toast(t('連上伺服器才能拿'));
    const want = !mine;
    const res = await net.request('nySpark', { on: want });
    if (!res?.ok) return hud.toast(res?.reason === 'far' ? t('再靠近一點') : res?.reason === 'later' ? t('跨年活動 12/31 才開始喔') : t('沒拿到，再試一次吧'));
    mine = !!res.on;
    audio?.sfx?.('ding');
    hud.toast(mine ? t('🎇 拿到仙女棒了！走一走、跳個舞看看') : t('把仙女棒放回木箱了'), 3000);
  };

  return {
    state,
    _fw: fw, // 測試用（?debug=1 的 __cozy.newYear）
    _sp: sp,
    _count: startCount,
    get ny() {
      return { on: state.on, hatOn: state.hatOn, hat: state.hat, wish: state.wish };
    },
    /** 剛掛了繪馬：問一下伺服器禮物送了沒（送了提醒就收起來） */
    wished: () => state.on && !state.wish && setTimeout(refresh, 1200),
    /** 心願大樹的按鈕 */
    async claimHat() {
      if (!net.online) {
        hud.toast(t('連上伺服器才能領'));
        return false;
      }
      const r = await net.request('nyHat');
      if (r?.ok || r?.reason === 'have') state.hat = true;
      if (!r?.ok) hud.toast(r?.reason === 'have' ? t('2027 髮箍已經領過了') : r?.reason === 'later' ? t('現在還不能領喔') : t('沒領到，再試一次吧'));
      return !!r?.ok || r?.reason === 'have';
    },
    update(dt) {
      const room = roomOf();
      forest.nyBox?.set(state.on);
      if (mine && room !== 'forest_main') mine = false; // 換房間：伺服器也會收掉
      actions.nySpark = mine;
      sp.set('me', () => player.character, mine);
      for (const [id, r] of remotes.players) {
        const key = 'r' + id;
        const want = !!r.nys && !!r.group.parent;
        if (want || sp.has(key)) sp.set(key, () => r.character, want);
      }
      sp.prune((k) => k === 'me' || remotes.players.has(k.slice(1)));
      // 倒數
      const now = performance.now();
      if (countEnd) {
        const left = Math.ceil((countEnd - now) / 1000);
        if (left <= 0) {
          countEnd = 0;
          if (!fw.on) play(NY_SHOW.ms); // 🎆 12/31 作者「很怕失敗」：倒數到 0 自己先放，不用等伺服器說開始（它最多晚 5 秒；沒收到也放得出來）
          hnyUntil = now + 4000;
          box.hidden = false;
          box.innerHTML = `<b class="ny-hny">${countId === 'cny' ? t('🧧 新年快樂！恭喜發財') : countId === 'jk' ? t('🎆 日本、韓國新年快樂！') : t('🎆 新年快樂！2027')}</b>`;
        } else if (left <= NY_SHOW.countSec && left !== shown) {
          shown = left;
          box.hidden = false;
          box.innerHTML = `<b>${left}</b>`;
        }
      } else if (hnyUntil && now > hnyUntil) {
        hnyUntil = 0;
        box.hidden = true;
      }
      // 12/28 倒數、放煙火的時候：站著等的人不算發呆（鏡頭不會跑去巡航、不會坐下來睡著）
      if ((countEnd || hnyUntil || fw.on) && CENTERS[room] && now > wakeAt) {
        wakeAt = now + 4000;
        wake?.();
      }
      fw.update(dt);
      sp.update(dt, camera.position);
    },
  };
}
