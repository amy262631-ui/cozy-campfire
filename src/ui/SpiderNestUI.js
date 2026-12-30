import { t } from '../i18n/i18n.js';
import { GATHER_ITEMS, GATHER_BY_ID } from '../game/gathering.js';
import { SPIDERS, NEST_MAX, NEST_NAME, WEB_BIG, WEB_PAT, isSpiderFood, webLevel } from '../game/spiders.js';
import { taipeiDay } from '../game/dailySpecial.js';

const escapeHtml = (x) => String(x).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

/**
 * 🕸️ 蜘蛛小窩的小視窗（2/22；規則 game/spiders.js、伺服器 handlers/spiders.js）
 *   主人：放一隻、每天餵一次、取名字、拿出來；朋友：看牠叫什麼、牠會盪下來打招呼
 */
export function setupSpiderNest({ net, hud, audio, modal, home, basket, setBasket, bugBook, popEmoji }) {
  const pic = (id, sh) => `<img class="dex-pic" src="/pics/b/${id}${sh ? '~s' : ''}.webp" alt="">`;
  const PATS = { heart: '💗', star: '⭐', moon: '🌙', flower: '🌸', fish: '🐟' };
  /** 牠盪下來揮揮手；同一頂帳篷的人都看得到 */
  const wave = (g) => {
    if (!g?.mesh?.userData.pop?.()) return false;
    net.socket?.emit('homeFx', { g: 'spidernest' });
    audio.sfx('tap');
    return true;
  };
  return function open(mine, g) {
    const i = g?.nth ?? 0;
    const nest = () => home()?.spN?.[i] ?? null;
    const nmOf = (n) => n.nm || t(GATHER_BY_ID[n.id].zh);
    const act = async (d) => {
      const r = await net.request('spiderNest', { i, ...d });
      if (!r?.ok) return hud.toast(r?.reason === 'full' ? t('牠今天吃飽了，明天再來餵') : t('現在打不開，等一下再試')), null;
      setBasket(r.basket);
      if (home()) home().spN = r.spN;
      audio.sfx(d.a === 'put' || d.a === 'feed' ? 'bell' : 'tap');
      return r;
    };
    const naming = (old = '') => prompt(t('幫蜘蛛取個名字（最多 {n} 個字）', { n: NEST_NAME }), old);
    /** 選哪一隻搬進來 */
    const pick = () => {
      const own = SPIDERS.filter((id) => basket()[id] > 0);
      modal.open(
        t('🕸️ 誰要搬進來？'),
        own.length
          ? `<div class="mount-slots bug-pick">${own.flatMap((id) => [0, ...(bugBook()?.sh?.[id] ? [1] : [])].map((sh) => `<button type="button" class="mount-slot" data-sp="${id}|${sh}">${pic(id, sh)}<b>${sh ? '✨ ' : ''}${t(GATHER_BY_ID[id].zh)}</b><small>×${basket()[id]}</small></button>`)).join('')}</div>`
          : `<div class="dex-note">${t('採集籃裡還沒有蜘蛛。晚上 6 點後到迷霧森林，拿手電筒照照樹幹，找會反光的網')}</div>`,
        (body) => {
          for (const b of body.querySelectorAll('[data-sp]'))
            b.addEventListener('click', async () => {
              const [id, sh] = b.dataset.sp.split('|');
              const nm = naming();
              if (nm === null) return;
              if (await act({ a: 'put', id, sh: sh === '1', nm })) hud.toast(t('🕸️ 牠搬進來了，開始織小小的網'), 3500), show();
            });
        },
      );
    };
    /** 選哪一種蟲餵牠 */
    const feed = () => {
      const food = GATHER_ITEMS.filter((x) => isSpiderFood(x) && basket()[x.id] > 0);
      if (!food.length) return hud.toast(t('採集籃裡沒有 ★1～★2 的蟲，去森林抓一隻吧'), 3500);
      modal.open(
        t('🍽️ 餵哪一隻蟲？'),
        `<div class="mount-slots bug-pick">${food.map((x) => `<button type="button" class="mount-slot" data-fd="${x.id}">${pic(x.id)}<b>${t(x.zh)}</b><small>×${basket()[x.id]}</small></button>`).join('')}</div>`,
        (body) => {
          for (const b of body.querySelectorAll('[data-fd]'))
            b.addEventListener('click', async () => {
              const r = await act({ a: 'feed', id: b.dataset.fd });
              if (!r) return;
              popEmoji('🍽️');
              hud.toast(r.grew ? (webLevel(r.nest.n) === 2 ? t('🕸️ 哇！網織出圖案了：{p}', { p: PATS[r.nest.p] }) : t('🕸️ 網變大了！')) : t('😋 牠吃得好開心，謝謝你'), 4000);
              show();
            });
        },
      );
    };
    function show() {
      const n = nest();
      if (i >= NEST_MAX) return modal.open(t('🕸️ 蜘蛛小窩'), `<div class="dex-note">${t('蜘蛛最多住 {n} 個小窩，這個擺著好看就好', { n: NEST_MAX })}</div>`);
      if (!n) {
        if (mine) return pick();
        return modal.open(t('🕸️ 蜘蛛小窩'), `<div class="dex-note">${t('還沒有蜘蛛住進來')}</div>`);
      }
      const fed = n.d === taipeiDay().key;
      const lv = webLevel(n.n);
      const next = lv === 0 ? t('再餵 {n} 天，網會變大', { n: WEB_BIG - n.n }) : lv === 1 ? t('再餵 {n} 天，網會織出圖案', { n: WEB_PAT - n.n }) : t('網上的圖案：{p}', { p: PATS[n.p] ?? '' });
      modal.open(
        `🕸️ ${escapeHtml(nmOf(n))}`,
        `<div class="nest-card">${pic(n.id, n.sh)}<b>${n.sh ? '✨ ' : ''}${t(GATHER_BY_ID[n.id].zh)}</b><small>${t('一起生活，餵過 {n} 天', { n: n.n })}</small><small>${next}</small></div>
         ${mine ? `<div class="nest-btns"><button type="button" class="help-manual-btn" data-a="feed" ${fed ? 'disabled' : ''}>${fed ? t('😋 今天吃飽了') : t('🍽️ 餵一隻蟲')}</button><button type="button" class="help-manual-btn" data-a="name">${t('✏️ 改名字')}</button><button type="button" class="help-manual-btn" data-a="swap">${t('🔄 換一隻')}</button><button type="button" class="help-manual-btn" data-a="out">${t('🧺 放回採集籃')}</button></div>
         <div class="dex-note">${t('忘了餵沒關係，牠會等你，只是網先不長。換一隻或放回去，網要重新織')}</div>` : ''}`,
        (body) => {
          for (const b of body.querySelectorAll('[data-a]'))
            b.addEventListener('click', async () => {
              const a = b.dataset.a;
              if (a === 'feed') return feed();
              if (a === 'swap') return pick();
              if (a === 'name') {
                const nm = naming(n.nm ?? '');
                return nm !== null && (await act({ a, nm })) && show();
              }
              if (n.n >= WEB_BIG && !b.dataset.sure) return (b.dataset.sure = '1'), (b.textContent = t('網會不見，再按一次'));
              if (await act({ a })) modal.close?.();
            });
        },
      );
    }
    // 先看牠盪下來打招呼，再開視窗（視窗會擋住）
    if (!nest() || !wave(g)) return show();
    setTimeout(show, 1100);
  };
}
