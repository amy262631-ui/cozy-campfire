import { t } from '../i18n/i18n.js';
import { GATHER_BY_ID } from '../game/gathering.js';

/**
 * 💐 5 月花店：門口復古花車、🌷 鬱金香小屋的大花燈、🐝 蜂巢小屋的蜂蜜桶（前端接線；規則 server/handlers/flowerCart.js）
 */
export function setupFlowerShop({ net, hud, audio, actions, player, camp, remotes, popEmoji, took, gaze, inCamp }) {
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  let busy = false;

  /** 花車被按：回傳選單要放的按鈕（只有一個就直接做） */
  async function cartOptions(hid, mine, yard) {
    const i = await net.request('cartInfo', { hid });
    if (!i?.ok) return [{ label: t('現在打不開，等一下再試'), off: true }];
    if (mine) return [{ label: i.n ? t('💐 今天有 {n} 位朋友拿走了花', { n: i.n }) : t('💐 朋友路過，每天可以拿一朵野花'), off: true }];
    if (i.took) return [{ label: t('🌼 今天拿過這台花車的花了，明天再來'), off: true }];
    if (!i.left) return [{ label: t('🌼 今天已經從花車拿了 5 朵，明天再來'), off: true }];
    return [
      {
        label: t('🌼 拿一朵野花'),
        fn: async () => {
          if (busy) return;
          busy = true;
          actions.perform?.('shake', 0.7, Math.atan2(yard.col.x - player.position.x, yard.col.z - player.position.z));
          const r = await net.request('cartTake', { hid });
          busy = false;
          if (!r?.ok) return hud.toast(r?.reason === 'took' ? t('🌼 今天拿過這台花車的花了，明天再來') : t('現在打不開，等一下再試'));
          took(r);
          camp.cartPick(hid);
          const f = GATHER_BY_ID[r.items[0].id];
          audio.sfx(r.items[0].first ? 'bell' : 'catch');
          popEmoji(f.icon);
          const list = `${f.icon} ${t(f.zh)}`;
          hud.toast(r.items[0].first ? t('📖 圖鑑新收錄！{list}，+{n} 🌰', { list, n: r.gain }) : t('💐 拿到一朵{list}，放進採集籃了', { list }), 3800);
        },
      },
    ];
  }
  /** 有人拿了花：花車的小籃子跳一下 */
  const cartFx = (hid) => inCamp() && camp.cartPick(hid);
  net.on('cartTaken', ({ name } = {}) => hud.toast(t('💐 {name} 從你的花車拿走一朵花', { name }), 4000));

  /** 屋裡的小互動；不是這兩種就回傳 false */
  function gadget(id, g) {
    if (id === 'tuliplamp') {
      const r = g?.mesh?.userData.pop?.();
      if (!r) return true;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('bell');
      if (r === 'open') gaze(5200);
      hud.toast(r === 'open' ? pick([t('🌷 花開了！抬頭看看天空'), t('🌷 花瓣伸了一個大懶腰'), t('🌷 風吹進來，香香的')]) : pick([t('🌷 花瓣合起來，變成小被被'), t('🌷 晚安，鬱金香')]), 3500);
      return true;
    }
    if (id === 'honeytap') {
      if (!g?.mesh?.userData.pop?.()) return hud.toast(t('🍯 蜂蜜還在流，等一下下～')), true;
      net.socket?.emit('homeFx', { g: id });
      audio.sfx('tap');
      setTimeout(() => drink(t('🍯 大家乾杯！甜甜的蜂蜜水')), 2100);
      return true;
    }
    return false;
  }
  function drink(text) {
    actions.eatDish?.(0xf7b84a);
    popEmoji('🍯');
    audio.sfx('splash');
    hud.toast(text, 3500);
  }
  /** 同一間屋子的別人按的；回傳 true＝處理好了 */
  function other(id, g, gd) {
    if (g === 'tuliplamp') return gd?.mesh?.userData.pop?.() && audio.sfx('bell'), true;
    if (g !== 'honeytap') return false;
    if (!gd?.mesh?.userData.pop?.()) return true;
    audio.sfx('tap');
    const name = remotes.get(id)?.name || t('旅人');
    setTimeout(() => (actions.state === 'free' || actions.state === 'sit' ? drink(t('🍯 {name} 請你喝一杯蜂蜜水', { name })) : hud.toast(t('🍯 {name} 請你喝一杯蜂蜜水', { name }), 3500)), 2100);
    return true;
  }
  return { cartOptions, cartFx, gadget, other };
}
