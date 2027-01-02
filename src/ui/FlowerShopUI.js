import { t } from '../i18n/i18n.js';
import { GATHER_BY_ID } from '../game/gathering.js';
import { POT_FLOWERS } from '../game/potHat.js';

/**
 * 💐 5 月花店：門口復古花車、🌷 鬱金香小屋的大花燈、🐝 蜂巢小屋的蜂蜜桶（前端接線；規則 server/handlers/flowerCart.js）
 */
export function setupFlowerShop({ net, hud, audio, actions, player, camp, remotes, popEmoji, took, gaze, inCamp, home, look }) {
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
    if (id === 'flocan') {
      if (!g?.mesh?.userData.pop?.()) return true;
      net.socket?.emit('homeFx', { g: id });
      watered(g);
      return true;
    }
    return false;
  }
  /** 🚿 花店澆水壺：倒水，旁邊的花晃一晃、開出小花 */
  function watered(g, quiet) {
    audio.sfx('splash');
    setTimeout(() => {
      const n = home().waterNear(g);
      if (quiet) return;
      popEmoji(n ? '🌸' : '💧');
      hud.toast(n ? pick([t('🌸 喝飽水，旁邊開出小花了'), t('🌼 花搖搖頭：好涼喔'), t('🌷 咕嚕咕嚕，花都站直了')]) : t('🚿 旁邊放花束桶、花瓶或花店木架，澆水會開小花'), 3500);
    }, 900);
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
    if (g === 'flocan') return gd?.mesh?.userData.pop?.() && watered(gd, true), true;
    if (g !== 'honeytap') return false;
    if (!gd?.mesh?.userData.pop?.()) return true;
    audio.sfx('tap');
    const name = remotes.get(id)?.name || t('旅人');
    setTimeout(() => (actions.state === 'free' || actions.state === 'sit' ? drink(t('🍯 {name} 請你喝一杯蜂蜜水', { name })) : hud.toast(t('🍯 {name} 請你喝一杯蜂蜜水', { name }), 3500)), 2100);
    return true;
  }
  /** 🐝 小蜂箱花圃：小蜜蜂排成一圈轉給你看 */
  function bees(yard) {
    if (!yard.obj?.userData.buzz?.()) return;
    audio.sfx('tap');
    popEmoji('🐝');
    hud.toast(pick([t('🐝 嗡嗡～小蜜蜂跳圓圈舞給你看'), t('🍯 小蜜蜂說：今天的花很香'), t('🐝 嗡嗡嗡，牠們在說你好')]), 3500);
  }
  // 🪴 盆栽帽長大了
  net.on('potGrow', ({ c, wearC } = {}) => {
    look.wearC(wearC);
    popEmoji(c < 4 ? '🌱' : ['💗', '🌻', '🌷'][c - 4]);
    audio.sfx(c < 4 ? 'tap' : 'bell');
    hud.toast(c < 4 ? [null, t('🌱 帽子上的種子發芽了'), t('🌿 盆栽帽長出葉子了'), t('🌷 盆栽帽有花苞了，快開花了')][c] : t('🎉 盆栽帽開花了！是{f}', { f: t(POT_FLOWERS[c - 4]) }), 4000);
  });
  return { bees, cartOptions, cartFx, gadget, other };
}
