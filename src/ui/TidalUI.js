/**
 * 🦪 12/25 潮間帶的前端接線（規則在 game/tidal.js、畫面在 rooms/tidalLayer.js）
 *   main.js 呼叫一次 setupTidal(...)：
 *     - 進湖畔時拿一次這次退水的狀態（refresh）
 *     - 伺服器廣播 'tide'：快退水、開始退水、快漲回來 → 跳一行提示（在湖畔的人才說「快漲回來」）
 *     - actions.onTide(s)：撬牡蠣／挖貝／翻石頭（彎腰的動作）→ 'tideDo' → 放進採集籃、圖鑑；沒工具 → 問要不要買
 *     - 🧰 工具攤：打開工具清單買蚵刀、耙子（1/1 起有不鏽鋼蚵刀、黃金耙）
 */
import { t } from '../i18n/i18n.js';
import { TIDE_TOOLS, TIDE_CAP, tideNow, tideOpen, tool2Open } from '../game/tidal.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { aquaToast } from './AquaDex.js';
import { shuckGame, rakeGame, saltGame } from './TideGames.js';

export function setupTidal({ net, hud, audio, actions, player, lake, modal, confirmBuy, coins, found, markFound, setBasket, inLake, tears, tipOnce }) {
  const layer = lake.tidal;
  let busy = false;
  let askedAt = -1e9;
  const apply = (r) => {
    if (r?.ok) layer.setInfo(r);
  };
  const toolName = (id) => {
    const x = TIDE_TOOLS.find((y) => y.id === id);
    return x ? `${x.icon} ${t(x.zh)}` : '';
  };
  const usesText = (tl, x) => (x.uses < 0 ? (tl[x.id] === -1 ? t('已經有了（永久）') : t('永久不會壞')) : t('有 {n} 次', { n: tl[x.id] ?? 0 }));

  /** 🧰 工具清單 */
  function openShop(info) {
    const tl = info?.tl ?? {};
    const list = TIDE_TOOLS.filter((x) => x.from <= '2026-12-25' || tool2Open());
    const row = (x) =>
      `<div class="craft-row"><div class="craft-info"><b>${x.icon} ${t(x.zh)}</b><small>${x.uses < 0 ? t('永久不會壞，黃金文蛤比較好挖到') : t('可以用 {n} 次', { n: x.uses })}${x.luck && x.uses > 0 ? t('，大顆牡蠣比較好撬到') : ''}・${usesText(tl, x)}</small></div><button type="button" class="mini-btn" data-tool="${x.id}" ${x.uses < 0 && tl[x.id] === -1 ? 'disabled' : ''}>🌰 ${x.price}</button></div>`;
    modal.open(
      t('🧰 潮間帶工具'),
      `<div class="dex-note">${t('退水時（每天 6、11、16、19、21 點，每次 40 分鐘）：🔪 蚵刀撬左邊木樁上的牡蠣、⛏️ 耙子挖濕沙上冒泡的小洞；右邊的石頭用手翻就好。工具用一次少一次，用完再來買。')}</div>${list.map(row).join('')}${tool2Open() ? '' : `<div class="dex-note">${t('🔜 1/1 起還有不鏽鋼蚵刀、黃金耙')}</div>`}`,
      (body) => {
        for (const b of body.querySelectorAll('[data-tool]')) {
          b.addEventListener('click', async () => {
            const x = TIDE_TOOLS.find((y) => y.id === b.dataset.tool);
            if (!(await confirmBuy().ask({ icon: x.icon, name: t(x.zh), price: x.price, coins: coins() }))) return;
            const r = await net.request('tideBuy', { id: x.id });
            if (r?.ok) {
              apply(r);
              audio.sfx('bell');
              hud.toast(t('🧰 買好了：{name}', { name: toolName(x.id) }), 3000);
              openShop(r);
            } else hud.toast(r?.reason === 'poor' ? t('松果不夠喔') : r?.reason === 'have' ? t('已經有了') : t('現在不能買'));
          });
        }
      },
    );
  }

  const failMsg = (r) =>
    r?.reason === 'high'
      ? t('🌊 水漲回來了，下次退水再來（每天 6、11、16、19、21 點）')
      : r?.reason === 'cap'
        ? t('這次退水撿夠多了，下次再來吧')
        : r?.reason === 'razor'
          ? t('🧂 先把剛剛那支竹蟶拉出來')
        : r?.reason === 'done'
          ? t('這裡這次做過了，換一個')
          : r?.reason === 'far'
            ? t('再靠近一點')
            : t('沒成功，再試一次');

  actions.onTide = async (s) => {
    if (busy) return;
    if (s.k === 'shop') {
      const info = await net.request('tideInfo');
      return openShop(info);
    }
    const face = Math.atan2(s.x - player.position.x, s.z - player.position.z);
    // 🔪⛏️ 12/18 作者「要有真實感、讓人投入」「別人看到動作很有趣」：撬牡蠣、挖貝是小遊戲；玩的時候角色一直在撬／扒（別人也看得到）
    const tl = layer.info?.tl ?? {};
    const hasTool = s.k === 'rock' || (s.k === 'oyster' ? (tl.knife2 ?? 0) + (tl.knife ?? 0) > 0 : (tl.rake2 ?? 0) !== 0 || (tl.rake ?? 0) > 0) || !layer.info?.gifted;
    if (!hasTool) {
      hud.toast(s.k === 'oyster' ? t('🔪 要有蚵刀才能撬牡蠣，到岸上的「🧰 潮間帶工具」買一把') : t('⛏️ 要有耙子才能挖貝，到岸上的「🧰 潮間帶工具」買一把'), 4500);
      return;
    }
    // 🐛 12/22 這次退水已經撿滿：先說，不要玩完小遊戲才說（換一次退水就重新算）
    const me = layer.info?.tide?.id === tideNow().id ? layer.info?.mine : null;
    if (me && ((s.k === 'oyster' && me.o >= TIDE_CAP.oyster) || (s.k === 'dig' && me.d >= TIDE_CAP.dig))) return hud.toast(failMsg({ reason: 'cap' }), 3000);
    let q = 'ok';
    busy = true;
    if (s.k === 'rock') {
      if (!actions.perform('pick', 1.2, face)) return void (busy = false);
      audio.sfx('stone');
    } else {
      if (!actions.perform(s.k === 'oyster' ? 'shuck' : 'rake', 60, face)) return void (busy = false);
      q = await (s.k === 'oyster' ? shuckGame({ audio }) : rakeGame({ audio }));
      actions.endPerform?.();
      if (q === 'empty') net.socket?.emit?.('tideMiss'); // 🫧 點錯洞：找泡泡連續次數歸零
      if (q === 'quit' || q === 'fail' || q === 'empty') {
        busy = false;
        if (q === 'fail') {
          // 😭 12/18 作者：失敗就哭，用「哭 50 次」的噴淚特效（自己、旁邊的人都看得到）
          setTimeout(() => {
            actions.emote?.('cry');
            tears?.();
            net.socket?.emit?.('tideFx', { k: 'cry' });
          }, 80);
        }
        return;
      }
      setTimeout(() => actions.perform('pick', 1.0, face), 60); // 🙌 舉起來給大家看
    }
    const r = await net.request('tideDo', s.k === 'dig' ? { k: s.k, i: s.i, q, b: 1, salt: 1 } : { k: s.k, i: s.i, q });
    if (r?.razor || r?.reason === 'razor') {
      // 12/23 上一支竹蟶還沒拉完（重新整理、斷線回來）→ 直接接著拉，不用乾等 90 秒
      // 🧂 12/18 挖到竹蟶：撒鹽小遊戲，拉的結果再跟伺服器說
      apply(r); // 沒成功的回覆會自己略過
      if (r.gift) hud.toast(t('🎁 熊老闆送你一把基本蚵刀和耙子！退水時拿來撬牡蠣、挖貝'), 5000);
      actions.perform('rake', 60, face);
      const sq = await saltGame({ audio });
      actions.endPerform?.();
      const r2 = await net.request('tideSalt', { q: sq === 'big' || sq === 'fail' ? sq : 'ok' });
      busy = false;
      if (!r2?.ok) return;
      if (r2.basket) setBasket(r2.basket);
      if (r2.q === 'fail') {
        setTimeout(() => {
          actions.emote?.('cry');
          tears?.();
          net.socket?.emit?.('tideFx', { k: 'cry' });
        }, 80);
        return;
      }
      setTimeout(() => actions.perform('pick', 1.0, face), 60);
      audio.sfx(r2.q === 'big' ? 'bell' : 'splash');
      for (const g of r2.got) markFound(g.id);
      const big = GATHER_BY_ID.tl_razor_big;
      const raz = GATHER_BY_ID.tl_razor;
      hud.toast(`${t('⛏️ 挖到')}${raz.icon} ${t(raz.zh)}${r2.got[0]?.n > 1 ? ` ×${r2.got[0].n}` : ''}` + (r2.q === 'big' ? `・${t('🎉 還有一支')}${big.icon} ${t(big.zh)}！` : '') + (r2.gain ? ` +${r2.gain} 🌰` : ''), 3500);
      if (r.broke) setTimeout(() => hud.toast(t('{name}用壞了，到岸上的「🧰 潮間帶工具」再買一把', { name: toolName(r.broke) }), 4500), 3600);
      return;
    }
    busy = false;
    if (r?.reason === 'noTool') {
      apply(await net.request('tideInfo'));
      hud.toast(r.need === 'knife' ? t('🔪 要有蚵刀才能撬牡蠣，到岸上的「🧰 潮間帶工具」買一把') : t('⛏️ 要有耙子才能挖貝，到岸上的「🧰 潮間帶工具」買一把'), 4500);
      return;
    }
    if (!r?.ok) return hud.toast(failMsg(r));
    apply(r);
    if (r.basket) setBasket(r.basket);
    const it = GATHER_BY_ID[r.got.id];
    if (r.gift) hud.toast(t('🎁 熊老闆送你一把基本蚵刀和耙子！退水時拿來撬牡蠣、挖貝'), 5000);
    audio.sfx(r.first || it?.rarity >= 3 ? 'bell' : 'splash');
    const wait = r.gift ? 5200 : 0;
    setTimeout(() => {
      if (r.first) {
        markFound(r.got.id);
        aquaToast(hud, it, { first: true, gain: r.gain, found });
      } else {
        const verb = s.k === 'oyster' ? t('🔪 撬到') : s.k === 'dig' ? t('⛏️ 挖到') : t('🪨 石頭底下有');
        hud.toast((r.crack ? t('💥 殼碎了，只剩') : '') + `${verb}${it.icon} ${t(it.zh)}${r.got.n > 1 ? ` ×${r.got.n}` : ''}` + (s.k === 'rock' ? t('・看一看放回去，+1 🌰') : '') + (r.together >= 2 ? `・${t('👥 {n} 個人一起，稀有的比較好遇到', { n: r.together })}` : ''), 2800);
      }
      if (r.broke) setTimeout(() => hud.toast(t('{name}用壞了，到岸上的「🧰 潮間帶工具」再買一把', { name: toolName(r.broke) }), 4500), 3000);
      else if (r.left != null && r.left > 0 && r.left <= 3) setTimeout(() => hud.toast(t('{name}還能用 {n} 次', { name: toolName(r.tool), n: r.left }), 3000), 3000);
      // 🫧 作者 12/29：第一次撬到珍珠，告訴他可以賣、手作、換項鍊（不想戴項鍊的人也有用）（等前面的提示看完）
      if (r.got.id === 'tl_pearl') setTimeout(() => tipOnce('pearl', t('💡 珍珠有三種用法：① 賣給熊老闆（高價收）② 手作月光珍珠燈：圖鑑 → 🔨 手作 ③ 換項鍊：小舖 → 👒 穿搭 → 🧣 圍巾（3 顆或 10 顆）')), r.broke ? 7000 : 4000);
    }, wait);
  };

  // 📣 退水提醒
  net.on('tide', (m) => {
    if (m.st === 'soon') hud.toast(t('🌊 {n} 分鐘後湖畔退水，潮間帶可以撬牡蠣、挖貝！', { n: m.min }), 5000);
    else if (m.st === 'low') {
      hud.toast(t('🌊 湖畔退水了！潮間帶露出來囉（{n} 分鐘）', { n: m.min }), 5500);
      if (inLake()) refresh();
    } else if (m.st === 'ending' && inLake()) hud.toast(t('🌊 再 {n} 分鐘水就漲回來了', { n: m.min }), 4000);
    else if (m.st === 'high' && inLake()) hud.toast(t('🌊 水漲回來了，下次退水再來'), 3500);
  });

  async function refresh() {
    if (!net.online || !tideOpen()) return;
    if (performance.now() - askedAt < 10000) return; // 手機時間不準的人不會一直問
    askedAt = performance.now();
    const r = await net.request('tideInfo');
    apply(r);
    if (r?.ok && r.basket) setBasket(r.basket);
  }
  return { refresh };
}
