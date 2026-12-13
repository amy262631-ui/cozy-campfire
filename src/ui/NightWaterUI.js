/**
 * 🔦 夜間照水的前端接線（12/11；12/25 開，規則在 game/aquatic.js）
 *   main.js 只呼叫一次 setupNightWater(...)：
 *     - 伺服器廣播 'nightWater' → 湖畔的 nightWaterLayer 更新
 *     - 進湖畔時拿一次清單（refresh）
 *     - actions.onNightCatch(o)：彎腰撈 → 'nightCatch' → 放進採集籃、圖鑑、第一次送松果
 *     - 🪼 12/13 水母：'jellyStart' 留住 → 撈網小遊戲（ui/JellyNet.js）→ 'nightCatch' { ok }；沒撈中就散掉
 *     - 🪼 'rareJelly'：有人撈到極光水母，全營地公告
 */
import { t } from '../i18n/i18n.js';
import { AQUA_BY_ID, nightDayOpen } from '../game/aquatic.js';
import { aquaToast } from './AquaDex.js';
import { createJellyNet } from './JellyNet.js';

export function setupNightWater({ net, hud, audio, actions, player, layer, remotes, lake, found, setCoins, get, set, social }) {
  lake.remotes = remotes; // 🌊 淺灘：別人在水裡走也有水花
  if (!nightDayOpen()) return { refresh: () => {} };
  net.on('nightWater', (v) => layer().setList(v));
  // 🔦 別人的手電筒（作者 12/12：旁邊的人看得到彼此的光）
  layer().remoteOf = (id) => remotes.get(id);
  net.on('nightTorch', ({ id, on }) => layer().setTorch(id, on));
  let busy = false;
  let torchTips = 0;
  // 🔦 手電筒開關：喀一聲＋第一次開的時候說明一下
  actions.onTorch = (on) => {
    net.request('torch', { on });
    audio.sfx('tap');
    if (on && torchTips++ === 0) hud.toast(t('🔦 手電筒打開了！照到的螃蟹、水母會亮起來，走近按 E 撈（沒照到撈不到）'), 4000);
    else hud.toast(on ? t('🔦 打開手電筒') : t('🔦 關掉手電筒'), 1200);
  };
  const jn = createJellyNet({ audio, actions, lake, player });
  const failMsg = (o, why) =>
    why === 'gone' ? (o.type === 'crab' ? t('哎呀，螃蟹被別人抓走了') : t('哎呀，水母被別人撈走了')) : why === 'busy' ? t('🪼 有人正在撈這隻水母，換一隻吧') : why === 'day' ? t('天亮了，螃蟹和水母都躲起來了') : t('再靠近一點');
  const JELLY_LOST = {
    spam: '💫 撈太急了！水母散成一片光點不見了',
    miss: '🪼 三次都沒撈到，水母沉進湖底不見了',
    time: '🪼 水母慢慢沉下去，游走了',
  };
  // 🪼 撈水母：先留住，再玩撈網
  const catchJelly = async (o) => {
    if (o.held) return hud.toast(t('🪼 有人正在撈這隻水母，換一隻吧'), 2200);
    busy = true;
    const s = await net.request('jellyStart', { k: o.k });
    if (!s?.ok) return (busy = false), hud.toast(failMsg(o, s?.reason));
    const res = await jn.play(o, s);
    if (res === 'quit') {
      // 🪼 12/13 作者：撈到一半放棄 → 水母留在原地，旁邊的人可以接手
      net.socket?.emit('jellyLet', { k: o.k });
      busy = false;
      return hud.toast(t('🪼 你放開了網子，水母還在這裡'), 2400);
    }
    const r = await net.request('nightCatch', { k: o.k, ok: res === 'ok' });
    busy = false;
    if (res !== 'ok') return audio.sfx('escape'), hud.toast(t(JELLY_LOST[res]), 2800);
    return r;
  };
  actions.onNightCatch = async (o) => {
    if (busy || jn.on) return;
    let r;
    if (o.type === 'jelly') {
      r = await catchJelly(o);
      if (!r) return;
    } else {
      const face = Math.atan2(o.obj.position.x - player.position.x, o.obj.position.z - player.position.z);
      if (actions.state !== 'ride' && !actions.perform('pick', 1.1, face)) return;
      busy = true;
      r = await net.request('nightCatch', { k: o.k });
      busy = false;
    }
    if (!r?.ok) return hud.toast(failMsg(o, r?.reason));
    const it = AQUA_BY_ID[r.id];
    set({ basket: { ...get().basket, [r.id]: r.count }, gdex: r.gdex });
    audio.sfx(r.first ? 'bell' : 'splash');
    if (r.first && r.pc != null) setCoins(r.pc, r.gain);
    if (r.first) return aquaToast(hud, it, { first: true, gain: r.gain, found });
    hud.toast(t('🔦 撈到{icon} {name}（採集籃裡有 {n} 個）', { icon: it.icon, name: t(it.zh), n: r.count }), 2400);
  };
  // 🪼 有人撈到極光水母：全營地公告（聊天紀錄也記一筆）
  net.on('rareJelly', ({ name, id }) => {
    const it = AQUA_BY_ID[id];
    if (!it) return;
    const line = t('{name} 在湖畔撈到了{icon} {jelly}！', { name, icon: it.icon, jelly: t(it.zh) });
    social?.addLog('', `📣 ${line}`, { system: true, feed: true, big: true });
    const el = document.createElement('div');
    el.className = 'big-catch jn-rare';
    el.innerHTML = `<b>${t('🌌 極光水母現身！')}</b><span></span>`;
    el.querySelector('span').textContent = line;
    document.getElementById('ui').appendChild(el);
    setTimeout(() => el.classList.add('out'), 6500);
    setTimeout(() => el.remove(), 7500);
  });
  return {
    async refresh() {
      layer().toggleTorch(false); // 剛進湖畔：手電筒先關著（伺服器換地方時也關了）
      if (!net.online) return layer().clear();
      const v = await net.request('nightWaterInfo');
      if (v?.ok) layer().setList(v);
    },
  };
}
