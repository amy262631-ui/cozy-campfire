import { t } from '../i18n/i18n.js';
import { SALTS } from '../game/furnitureBath.js';
import { FURNITURE_BY_ID } from '../game/furniture.js';

/** 🧴 泡澡時按 E：選一瓶入浴劑倒進去（用掉一瓶、10 分鐘）；檜木浴池多一顆小燈籠開關 */
export function openSalts(seat, { modal, net, hud, audio, room, getHome, setMyHome, popEmoji, goCraft, pour }) {
  const have = (id) => {
    const h = getHome();
    return Math.max(0, (h?.inv?.[id] ?? 0) - (h?.items ?? []).filter((x) => x.i === id).length); // 擺出來當裝飾的不算
  };
  const now = room.saltAt(seat.cell);
  const none = !Object.keys(SALTS).some((id) => have(id));
  const rows = Object.entries(SALTS).map(([id, s]) => `<div class="craft-row"><i class="dex-emoji">${s.icon}</i><div class="craft-info"><b>${FURNITURE_BY_ID[id].name}</b><small>${now === id ? t('現在就是這個香味') : t('有 {n} 瓶', { n: have(id) })}</small></div><button type="button" class="mini-btn" data-salt="${id}" ${have(id) && now !== id ? '' : 'disabled'}>${t('倒進去')}</button></div>`).join('');
  modal.open(t('🧴 入浴劑'), `<div class="dex-note">${t('倒進去水會變色 10 分鐘，大家都看得到')}</div>${rows}${none ? `<button type="button" class="mini-btn" id="salt-craft">${t('🔨 去做入浴劑')}</button>` : ''}${seat.item === 'pass_hinoki' ? `<button type="button" class="mini-btn ghost" id="bath-lamp">${t('🏮 開關小燈籠')}</button>` : ''}`);
  const root = document;
  root.getElementById('salt-craft')?.addEventListener('click', () => (modal.close(), goCraft()));
  root.getElementById('bath-lamp')?.addEventListener('click', () => (room.bathLamp(seat.cell), audio.sfx('tap')));
  for (const b of root.querySelectorAll('[data-salt]')) {
    b.addEventListener('click', async () => {
      b.disabled = true;
      const r = await (pour ? pour(b.dataset.salt) : net.request('bathSalt', { x: seat.cell.x, z: seat.cell.z, k: b.dataset.salt })); // pour：♨️ 溫泉谷的大池子
      if (!r?.ok) return hud.toast(r?.reason === 'none' ? t('這瓶用完了，再做一瓶吧') : t('現在不能倒，等一下再試'));
      setMyHome(r.home);
      modal.close();
      audio.sfx('plop');
      popEmoji(SALTS[b.dataset.salt].icon);
    });
  }
}
