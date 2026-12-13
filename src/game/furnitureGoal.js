/**
 * 🏁 終點地墊（12/13 作者：做迷宮用，大家都能買）——規範 14：新家具放新檔
 *   一格大小的薄地墊：黑白棋盤格（4×4）＋外圍細金邊；一角插一根細木竿，掛黑白格小旗子（高約 0.6，踩得過去）
 *   踩上去會慶祝（main.js 的 goalCheck）；不能換色
 */
export function buildGoal(id, g, h) {
  if (id !== 'goal_mat') return false;
  const { box, cyl, mat } = h;
  const gold = mat(0xe8b84a, { metalness: 0.4, roughness: 0.45 });
  const black = mat(0x22201e);
  const white = mat(0xf4f0e6);
  box(0.76, 0.014, 0.76, gold, 0, 0.007, 0); // 金邊（底下那一片大一圈）
  const n = 4;
  const s = 0.68 / n;
  for (let a = 0; a < n; a++)
    for (let b = 0; b < n; b++) box(s, 0.02, s, (a + b) % 2 ? black : white, -0.34 + s / 2 + a * s, 0.012, -0.34 + s / 2 + b * s);
  // 角落的小旗子：木竿＋金色圓頭＋2×3 黑白格旗面
  const px = 0.32;
  const pz = -0.32;
  cyl(0.012, 0.014, 0.6, mat(0x8a6038), px, 0.3, pz, 6);
  cyl(0.022, 0.022, 0.022, gold, px, 0.61, pz, 8);
  const fw = 0.07;
  const fh = 0.06;
  for (let a = 0; a < 3; a++) for (let b = 0; b < 2; b++) box(fw, fh, 0.006, (a + b) % 2 ? black : white, px - 0.045 - a * fw, 0.56 - b * fh, pz);
  return true;
}
