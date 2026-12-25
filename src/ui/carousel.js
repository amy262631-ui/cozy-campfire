/**
 * 🎠 櫻花旋轉木馬：上發條、音樂（模型 game/furnitureCarousel.js，座位 rooms/homeRoom.js 的 rideAt）
 *   同屋的人用 homeFx 'carousel' 一起開始轉；後來進門的人看 home.car（已經轉了幾毫秒）
 */
import { t } from '../i18n/i18n.js';
import { carStart, carLeft, CAR_SEC } from '../game/furnitureCarousel.js';

/** 🎵 日本古謠〈櫻花〉（沒有版權），音樂盒聲：[音高, 幾拍] */
const SONG = [[81, 1], [81, 1], [83, 2], [81, 1], [81, 1], [83, 2], [81, 1], [83, 1], [84, 1], [83, 1], [81, 1], [83, 0.5], [81, 0.5], [77, 2], [76, 1], [72, 1], [76, 1], [77, 1], [76, 1], [76, 0.5], [72, 0.5], [71, 2], [81, 1], [83, 1], [84, 1], [83, 1], [81, 1], [83, 0.5], [81, 0.5], [77, 2], [76, 1], [72, 1], [76, 1], [77, 1], [76, 1], [76, 0.5], [72, 0.5], [71, 2], [81, 1], [81, 1], [83, 2], [81, 1], [81, 1], [83, 2], [76, 1], [77, 1], [83, 0.5], [81, 0.5], [77, 1], [76, 3]];
const LOW = [57, 64, 60, 64];
const BEAT = (CAR_SEC - 2.5) / SONG.reduce((a, [, b]) => a + b, 0);
const NOTES = [];
{
  let at = 0;
  for (const [m, b] of SONG) NOTES.push([at * BEAT, m, 0.1]), (at += b);
  for (let i = 0; i < at; i += 2) NOTES.push([i * BEAT, LOW[(i / 2) % 4], 0.045]);
  NOTES.sort((a, b) => a[0] - b[0]);
}
export function setupCarousel({ net, hud, audio, popEmoji, inHome }) {
  let timer = 0;
  /** 一次只排接下來 1 秒的音，離開帳篷就停 */
  const play = (i) => {
    clearTimeout(timer);
    const s = CAR_SEC - carLeft();
    if (!inHome() || carLeft() <= 0) return;
    while (NOTES[i] && NOTES[i][0] < s - 0.05) i++; // 中途進門：從現在這一段開始
    while (NOTES[i] && NOTES[i][0] < s + 1) audio.boxNote(NOTES[i][1], NOTES[i][0] - s, NOTES[i][2]), i++;
    timer = setTimeout(() => play(i), 500);
  };
  const turn = (ago = 0) => (carStart(ago), play(0));
  return {
    turn,
    /** 進門時：人家已經在轉了就接著轉 */
    sync: (ago) => (ago > 0 && ago < CAR_SEC * 1000 ? carLeft() <= 0 && turn(ago) : carLeft() > 0 && carStart(1e9)),
    /** 按 E；g.seated＝剛坐上去（沒在轉就自己轉） */
    wind(g) {
      if (carLeft() > 1) return g?.seated ? undefined : hud.toast(t('🎠 正在轉呢，等它慢慢停下來'), 2000);
      net.socket?.emit('homeFx', { g: 'carousel' });
      turn();
      popEmoji('🌸');
      hud.toast(t('🎠 喀啦喀啦…音樂盒轉起來了'), 2500);
    },
  };
}
