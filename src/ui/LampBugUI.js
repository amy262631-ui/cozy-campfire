/**
 * 🔦 迷霧森林晚上照蟲：前端接線（規則 game/lampBugs.js；2/22 開）
 *   main.js 只呼叫一次 setupLampBugs(...)，回傳 refresh（進森林時拿一次清單、下一隻快來的時候再拿）
 */
import { t } from '../i18n/i18n.js';
import { GATHER_BY_ID, gatherDexItems } from '../game/gathering.js';
import { lampOpen, lampOn, bugStar } from '../game/lampBugs.js';

/** 📏 抓到一隻：多大、有沒有破紀錄（接在「抓到了」後面） */
export function bugSizeLine(m) {
  if (!m) return '';
  return `　${m.sh ? `${t('✨ 異色！')} ` : ''}${t('📏 {n} 公分', { n: m.cm })}${m.top ? `・${t('🏆 全營地最大！')}` : m.best ? `・${t('自己的新紀錄！')}` : ''}`;
}

export function setupLampBugs({ net, hud, audio, actions, player, input, remotes, room, found, setCoins, addBug, noNet, hasNet, inRoom, tipOnce }) {
  const layer = room.lampBugs;
  if (!lampOpen() || !layer) return { refresh: () => {} };
  layer.remoteOf = (id) => {
    const r = remotes.get(id);
    return r?.group?.parent ? r : null; // 離開森林的人就不算
  };
  layer.running = false;
  room.lampRunning = () => input.isRunning && input.hasMoveInput;
  net.on('lampTorch', ({ id, on }) => inRoom() && layer.setTorch(id, on));
  let timer = 0;
  let busy = false;
  const apply = (v) => {
    layer.setList(v);
    clearTimeout(timer);
    if (v?.next) timer = setTimeout(() => inRoom() && refresh(true), v.next);
  };
  const torch = (on) => {
    const v = layer.toggleTorch(on);
    player.character.setProp('torch', v);
    net.socket?.emit('lampTorch', { on: v });
    return v;
  };
  actions.onLampTorch = () => {
    const v = torch();
    audio.sfx('tap');
    hud.toast(v ? t('🔦 打開手電筒') : t('🔦 關掉手電筒'), 1200);
    if (v) tipOnce('lamp_on', t('👀 樹幹上有兩點反光？照過去就看得到是什麼蟲。慢慢走，用跑的會把牠嚇跑'));
  };
  layer.onFlee = (o, ran) => {
    net.socket?.emit('lampFlee', { k: o.k });
    clearTimeout(timer);
    timer = setTimeout(() => inRoom() && refresh(true), 36000);
    audio.sfx('escape');
    const it = GATHER_BY_ID[o.id];
    hud.toast(ran ? t('💨 {name}被腳步聲嚇跑了，慢慢走過去看看', { name: t(it.zh) }) : t('💨 {name}被照太久，躲到別棵樹去了', { name: t(it.zh) }), 2600);
  };
  actions.onLampCatch = async (o) => {
    if (busy) return;
    if (!hasNet()) return noNet();
    const face = Math.atan2(o.x - player.position.x, o.z - player.position.z);
    if (!actions.perform('catch', 1.0, face)) return;
    busy = true;
    o.wait = -5; // 正在抓：不會剛好飛走
    const r = await net.request('lampCatch', { k: o.k });
    await new Promise((f) => setTimeout(f, 450)); // 網子揮下去才收起來
    busy = false;
    if (!r?.ok) {
      if (r?.reason === 'day') return refresh();
      return hud.toast(r?.reason === 'gone' ? t('哎呀，牠躲起來了') : t('再靠近一點'), 1800), refresh(true);
    }
    layer.take(o);
    apply(r.lamp);
    addBug(r);
    const it = GATHER_BY_ID[r.id];
    audio.sfx(r.first ? 'bell' : 'catch');
    if (r.first) {
      const all = gatherDexItems();
      hud.toast(t('📖 圖鑑新收錄：{icon} {name}！+{n} 🌰（{c}／{t}）', { icon: it.icon, name: t(it.zh), n: r.gain, c: all.filter((x) => found(x.id)).length, t: all.length }) + bugSizeLine(r.m), 5000);
      if (r.bonus) setTimeout(() => hud.toast(t('🏆 採集圖鑑全部收集完成！再送你 {n} 顆松果', { n: r.bonus }), 6000), 2500);
    } else hud.toast(t('🔦 抓到{icon} {name}（採集籃裡有 {n} 個）', { icon: it.icon, name: t(it.zh), n: r.count }) + bugSizeLine(r.m), r.m?.top || r.m?.sh ? 4500 : 2800);
    if (!r.lamp?.left) setTimeout(() => hud.toast(t('🌙 今晚抓了好多，剩下的蟲都回家睡了，明天晚上再來'), 4500), 2600);
  };
  async function refresh(keep = false) {
    if (!keep) torch(false);
    if (!net.online) return layer.clear();
    const v = await net.request('lampInfo');
    if (!inRoom() || !v?.ok) return;
    apply(v);
    layer.setTorches(v.torches);
    if (!v.on) return;
    const st = GATHER_BY_ID[bugStar()];
    if (!keep) setTimeout(() => inRoom() && hud.toast(t('🌙 今晚的主角：{icon} {name}，特別多！', { icon: st.icon, name: t(st.zh) }), 4500), 1200);
    tipOnce('lamp', t('🔦 晚上的森林：按「開燈」照照樹幹，有蟲躲在上面'));
  }
  /** 離開森林：燈收起來、蟲清掉 */
  room.onLeaveLamp = () => {
    clearTimeout(timer);
    player.character.setProp('torch', false);
    layer.clear();
  };
  // 天黑、天亮了：重新拿清單（待在森林裡的人不用走出去再進來）
  setInterval(() => inRoom() && net.online && lampOn() !== layer.canTorch && refresh(true), 20000);
  return { refresh };
}
