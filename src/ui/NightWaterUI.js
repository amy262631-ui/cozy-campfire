/**
 * 🔦 夜間照水的前端接線（12/11；12/25 開，規則在 game/aquatic.js）
 *   main.js 只呼叫一次 setupNightWater(...)：
 *     - 伺服器廣播 'nightWater' → 湖畔的 nightWaterLayer 更新
 *     - 進湖畔時拿一次清單（refresh）
 *     - actions.onNightCatch(o)：彎腰撈 → 'nightCatch' → 放進採集籃、圖鑑、第一次送松果
 */
import { t } from '../i18n/i18n.js';
import { AQUA_BY_ID, nightDayOpen } from '../game/aquatic.js';
import { aquaToast } from './AquaDex.js';

export function setupNightWater({ net, hud, audio, actions, player, layer, remotes, lake, found, setCoins, get, set }) {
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
  actions.onNightCatch = async (o) => {
    if (busy) return;
    const face = Math.atan2(o.obj.position.x - player.position.x, o.obj.position.z - player.position.z);
    if (actions.state !== 'ride' && !actions.perform('pick', 1.1, face)) return;
    busy = true;
    const r = await net.request('nightCatch', { k: o.k });
    busy = false;
    if (!r?.ok) return hud.toast(r?.reason === 'gone' ? (o.type === 'crab' ? t('哎呀，螃蟹被別人抓走了') : t('哎呀，水母被別人撈走了')) : r?.reason === 'day' ? t('天亮了，螃蟹和水母都躲起來了') : t('再靠近一點'));
    const it = AQUA_BY_ID[r.id];
    set({ basket: { ...get().basket, [r.id]: r.count }, gdex: r.gdex });
    audio.sfx(r.first ? 'bell' : 'splash');
    if (r.first && r.pc != null) setCoins(r.pc, r.gain);
    if (r.first) return aquaToast(hud, it, { first: true, gain: r.gain, found });
    hud.toast(t('🔦 撈到{icon} {name}（採集籃裡有 {n} 個）', { icon: it.icon, name: t(it.zh), n: r.count }), 2400);
  };
  return {
    async refresh() {
      layer().toggleTorch(false); // 剛進湖畔：手電筒先關著（伺服器換地方時也關了）
      if (!net.online) return layer().clear();
      const v = await net.request('nightWaterInfo');
      if (v?.ok) layer().setList(v);
    },
  };
}
