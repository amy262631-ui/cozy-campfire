import { t } from '../i18n/i18n.js';

/**
 * 🚐🚃 露營車、銀色拖車屋的互動（作者 12/29 10:49「互動功能優化」、10:53「模擬圖ok」；圖 212、213）
 *   露營車：打開小餐車 → 朋友走過來拿熱可可、吐司（不收錢、不送松果）
 *   拖車屋：露台亮燈＋一小段音樂；躺在露台上抬頭看星星
 *   誰都能打開，10 分鐘後自己收起來（server vanOpen）；同一區的人都看得到
 */
// [第幾秒, 音高, 大小]：慢慢的三拍小曲（自己編的）
const TUNE = [];
[[60, 64, 67, 72], [57, 60, 64, 69], [53, 57, 60, 65], [55, 59, 62, 67], [60, 64, 67, 76], [57, 60, 64, 72], [53, 57, 60, 69], [55, 59, 62, 67], [60, 64, 67, 72]].forEach(([b, m, h, top], i) => {
  const s = i * 1.65;
  TUNE.push([s, b, 0.05], [s + 0.55, m, 0.028], [s + 0.55, h, 0.028], [s + 1.1, m, 0.024], [s + 1.1, h, 0.024], [s, top, 0.06]);
  if (i < 8) TUNE.push([s + 0.83, top + (i % 2 ? 2 : 4), 0.036], [s + 1.38, top + (i % 2 ? 0 : 2), 0.03]);
});

export function createVans({ net, audio, hud, actions, camp, player, room, emoji }) {
  let tuneAt = 0;
  let snackAt = 0;
  const tune = () => {
    if (performance.now() < tuneAt) return; // 還在放
    tuneAt = performance.now() + 15500;
    let i = 0;
    const from = performance.now();
    // 一次只排一秒：走遠、換地方就停
    const iv = setInterval(() => {
      const s = (performance.now() - from) / 1000;
      if (i >= TUNE.length || room() !== camp || !near) return clearInterval(iv), (tuneAt = 0);
      while (TUNE[i] && TUNE[i][0] < s + 0.6) audio.boxNote(TUNE[i][1], TUNE[i][0] - s, TUNE[i][2]), i++;
    }, 250);
  };
  let near = null;
  const open = async (hid, on) => {
    const r = await net.request('vanOpen', { hid, on });
    if (!r?.ok) hud.toast(t('等一下再試'));
    return !!r?.ok;
  };
  const snack = (icon, color, line) => {
    if (performance.now() - snackAt < 3000) return;
    snackAt = performance.now();
    actions.eatDish(color);
    emoji(icon);
    audio.sfx('plop');
    hud.toast(line, 3000);
  };
  return {
    options(yard, hid, mine) {
      const on = !!yard.obj.userData.open;
      const close = (label) => (mine ? [{ label, fn: () => open(hid, false) }] : []);
      if (yard.id === 'camper')
        return on
          ? [
              { label: t('☕ 拿一杯熱可可'), fn: () => snack('☕', 0x7a4a30, t('☕ 熱呼呼的，還有棉花糖')) },
              { label: t('🍞 拿一片吐司'), fn: () => snack('🍞', 0xe0a860, t('🍞 剛烤好的，外酥內軟')) },
              ...close(t('🌙 把小餐車收起來')),
            ]
          : [{ label: t('☕ 打開小餐車'), fn: () => open(hid, true) }];
      return on ? [{ label: t('🎵 再放一次音樂'), fn: () => open(hid, true) }, ...close(t('🌙 關掉露台的燈'))] : [{ label: t('✨ 露台亮燈、放音樂'), fn: () => open(hid, true) }];
    },
    /** 有人打開、收起來了 */
    played(hid, on) {
      const r = camp.vanSet(hid, on, player.position);
      if (!r || room() !== camp || r.d > 11) return;
      if (on && r.id === 'airstream') (near = r), tune();
      else if (!on) near = null;
      audio.sfx(on ? 'bell' : 'tap');
    },
    /** 🌠 躺在露台：鏡頭抬頭看星星 */
    gaze() {
      if (actions.cameraRig) actions.cameraRig.lookUp = true;
      hud.toast(t('🌠 旁邊還有一張躺椅，找朋友一起看'), 4000);
    },
  };
}
