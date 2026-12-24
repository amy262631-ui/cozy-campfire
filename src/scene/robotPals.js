/**
 * 🤖 紙箱機器人站在一起（3 公尺內兩台以上）→ 燈一起閃、嗶嗶兩聲（作者 12/24 13:55 說可）
 *   自己跳舞、拜拜也會嗶嗶。每 0.6 秒看一次就好，沒有人穿就什麼都不做
 */
const NEAR = 3;
const isBot = (f) => f?.wearNow && (String(f.wearNow.head ?? '').startsWith('box_head') || String(f.wearNow.coat ?? '').startsWith('box_body'));
export function initRobotPals({ me, others, beep }) {
  let wait = 0;
  let beepAt = -99;
  let clock = 0;
  let was = false;
  return (dt) => {
    clock += dt;
    if ((wait -= dt) > 0) return;
    wait = 0.6;
    const m = me();
    const bots = [m, ...others()].filter((p) => isBot(p.fox) && p.at);
    for (const p of bots) p.fox.robotPal = bots.some((q) => q !== p && Math.hypot(q.at.x - p.at.x, q.at.z - p.at.z) < NEAR);
    const on = isBot(m.fox) && !!(m.fox.robotPal || m.fox.pose === 'dance' || m.fox.pose === 'pray');
    if (on && !was && clock - beepAt > 4) (beepAt = clock), beep();
    was = on;
  };
}
