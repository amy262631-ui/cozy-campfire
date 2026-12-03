/**
 * 🦉 半夜的貓頭鷹（作者 12/3，隱藏彩蛋，不寫進說明）
 *   台北時間 1:00～3:00，營火旁偶爾飛來一隻貓頭鷹，停在告示牌的屋簷上看你；
 *   有時候會「滴」一坨鳥屎在營火旁一個醒著的玩家頭上（掛機打瞌睡、睡覺的不會被挑到），頭上頂著臭臭的大便還會冒臭煙
 * 前後端共用（只放數字）。
 */
export const OWL_HOURS = [1, 3]; // 1:00～2:59
export const OWL_STAY_MS = 4 * 60 * 1000; // 停多久
export const OWL_EVERY_MS = 30 * 60 * 1000; // 作者 12/3：每 30 分鐘一輪；這輪有人醒著就一定來，整輪沒人就不來
export const OWL_POOP_MS = 60 * 1000; // 頭上的大便留多久
export const OWL_NEAR = 9; // 離營火多近才可能被挑到
/** 停的地方：營火告示牌的屋簷一端（作者 12/3：不要多一棵枯樹，比較不突兀）；跟 forestRoom 的 BOARD_ANGLE／BOARD_R 一樣 */
export const OWL_PERCH = { angle: 2.1, r: 4.4, side: 0.56, y: 1.66 };
