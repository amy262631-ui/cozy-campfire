/**
 * 🚲 「再騎上腳踏車」浮動按鈕（作者 12/9：營區騎腳踏車下車後，要拜訪別家還得跑回入口牽車）
 *   這次上線在帳篷營地騎過公用腳踏車 → 下車後在營地哪裡都看得到這顆，點一下就騎上去
 *   電腦也可以按 E（旁邊沒有別的東西可以按的時候）
 *   show(on)：每一格畫面叫一次（只有變了才動畫面）
 */
import { t } from '../i18n/i18n.js';

export class RideAgainBtn {
  constructor(onRide, root = document.getElementById('ui')) {
    this.el = document.createElement('button');
    this.el.type = 'button';
    this.el.className = 'bait-btn ride-again'; // 作者 12/9：放在跟釣魚「🍾 寫信」同一個位置（右邊圓鈕）
    this.el.hidden = true;
    this.el.innerHTML = `🚲<small>${t('騎車')}</small>`;
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.addEventListener('click', (e) => {
      e.stopPropagation();
      onRide();
    });
    root.appendChild(this.el);
    this.on = false;
  }

  show(on) {
    on = !!on;
    if (on === this.on) return;
    this.on = on;
    this.el.hidden = !on;
  }
}
