/**
 * 🏷️ 幫自己的帳篷取名／改名（作者 12/8：第一次免費，之後每次 30 松果；拿掉名字不用錢）
 *   小舖「🚙 門口擺設」那頁的輸入框按下去 → 這裡跳確認、問伺服器（'tentName'）、更新自己的帳篷和營地名牌
 *   規則在 src/game/tentName.js；伺服器在 server/handlers/campHome.js
 */
import { t } from '../i18n/i18n.js';
import { TENT_NAME_MAX, tentNamePrice } from '../game/tentName.js';
import { cleanNameText } from '../game/nameRules.js';

/** 試玩版的示範帳篷（從 main.js 搬來；規範 14：main.js 只減不增） */
export const demoTents = () =>
  [
    ['circus', 'stripe'],
    ['mushroom', 'redspot'],
    ['yurt', 'classic'],
    ['dome', 'night'],
    ['aframe', 'forest'],
    ['bell', 'sakura'],
  ].map(([shape, style], i) => ({ hid: `demo${i}`, demo: true, name: t('示範帳篷'), shape, style, open: true, likes: 0, n: 0 }));

/** raw：輸入框的字（空字串＝拿掉名字）；回傳有沒有改成功 */
export async function askTentName(raw, { net, confirmBuy, hud, getHome, setMyHome, refreshCamp }) {
  if (!net.online) return hud.toast(t('連上伺服器才能取名')), false;
  const home = getHome();
  if (!home?.tent) return hud.toast(t('先買帳篷，才能幫帳篷取名')), false;
  const name = cleanNameText(String(raw ?? '')).trim().slice(0, TENT_NAME_MAX);
  if (String(raw ?? '').trim() && !name) return hud.toast(t('名字裡只能有文字和數字喔')), false;
  if (name === (home.tn ?? '')) return hud.toast(name ? t('名字一樣喔') : t('帳篷還沒有名字')), false;
  const cost = name ? tentNamePrice(home) : 0;
  const ok = await confirmBuy.ask({
    icon: '🏷️',
    title: name ? t('🏷️ 幫帳篷取名') : t('🏷️ 拿掉帳篷名字'),
    name: name ? t('帳篷名字：「{n}」', { n: name }) : t('名牌改回「{name} 的帳篷」', { name: home.name || t('旅人') }),
    price: cost,
    desc: name ? t('名牌上面寫帳篷名，下面一樣寫「主人：你」') + (cost ? '' : `・${t('第一次免費')}`) : t('拿掉不用松果'),
    yes: cost ? '' : t('確定'), // 要付松果：不給 yes，視窗才會顯示「🌰 30」和「確定購買」
  });
  if (!ok) return false;
  const res = await net.request('tentName', { name });
  if (!res?.ok) {
    hud.toast(({ poor: t('松果不夠喔 🌰'), tooFast: t('慢慢來 🙂'), noTent: t('先買帳篷，才能幫帳篷取名') })[res?.reason] ?? t('沒有成功，再試一次'), 3500);
    return false;
  }
  if (res.home) setMyHome({ ...res.home });
  refreshCamp?.();
  hud.toast(name ? t('🏷️ 帳篷取好名字了：「{n}」', { n: name }) : t('🏷️ 帳篷名字拿掉了'), 3500);
  return true;
}
