import { SONGS } from '../audio/music.js';
import { t } from '../i18n/i18n.js';
import { addCloseX } from './CloseX.js';
import { DISC_COLORS, DISC_FREE, discOf } from '../game/furnitureCatalog.js';

/**
 * 樹屋點唱機的選歌面板。onPick(index) 由主程式決定要送給伺服器或直接播放。
 */
export class JukeboxPanel {
  constructor({ onPick, onDisc, root = document.getElementById('ui') }) {
    this.onPick = onPick;
    this.onDisc = onDisc;
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="jukebox" id="jukebox">
        <div class="jukebox-card">
          <div class="jukebox-title">${t('🎵 森林點唱機')}</div>
          <div class="jukebox-sub">${t('選一首歌，這裡的大家都會聽到')}</div>
          <div class="jukebox-disc" hidden><b>${t('📀 唱盤顏色')}</b><div>${DISC_COLORS.map(
            (d, i) => `<button type="button" class="deco-sw jukebox-sw" data-d="${i}" title="${t(d.zh)}" aria-label="${t(d.zh)}" style="--c:#${d.c[0].toString(16).padStart(6, '0')};--m:#${d.c[2].toString(16)}"></button>`,
          ).join('')}</div>
            <div class="jd-free"><i class="jd-now"></i><div class="jd-bars"><label>${t('🌈 顏色')}<input type="range" class="jd-hue" min="0" max="359" step="1"></label><label>${t('🌗 深淺')}<input type="range" class="jd-lit" min="12" max="90" step="1"></label></div></div></div>
          <div class="jukebox-list">
            ${SONGS.map(
              (s, i) => `
              <button type="button" class="jukebox-song" data-i="${i}">
                <span class="jukebox-play">▶</span>
                <span class="jukebox-name">${s.name}</span>
                <small>${s.desc ?? ''}</small>
              </button>`,
            ).join('')}
            <button type="button" class="jukebox-song jukebox-stop" data-i="-1">
              <span class="jukebox-play">■</span>
              <span class="jukebox-name">${t('停止音樂')}</span>
              <small>${t('只聽大自然')}</small>
            </button>
          </div>
          <button type="button" class="jukebox-close" id="jukebox-close">${t('關閉')}</button>
        </div>
      </div>
      `,
    );
    this.el = root.querySelector('#jukebox');
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.el.querySelectorAll('.jukebox-song').forEach((b) =>
      b.addEventListener('click', () => {
        this.onPick?.(Number(b.dataset.i));
        this.close();
      }),
    );
    this.el.querySelectorAll('.jukebox-sw').forEach((b) =>
      b.addEventListener('click', async () => {
        if (await this.onDisc?.(Number(b.dataset.d))) this.#disc(Number(b.dataset.d)); // 換好才亮，畫面不關，可以多試幾個
      }),
    );
    // 🎨 自己調：滑的時候小唱盤先變色，放手才換（才不會一直送、一直重做模型）
    this.hue = this.el.querySelector('.jd-hue');
    this.lit = this.el.querySelector('.jd-lit');
    for (const e of [this.hue, this.lit]) {
      e.addEventListener('input', () => {
        if (e === this.hue && this.now === 0 && Number(this.lit.value) < 20) this.lit.value = 50; // 從黑色開始滑：先變亮，才看得出顏色
        this.#look(this.#mix());
      });
      e.addEventListener('change', async () => {
        const n = this.#mix();
        if (await this.onDisc?.(n)) this.#disc(n, true);
        else this.#disc(this.now);
      });
    }
    this.el.querySelector('#jukebox-close').addEventListener('click', () => this.close());
    addCloseX(this.el.querySelector('#jukebox-close'), '.jukebox-card'); // 右上角 ✕
    window.addEventListener('keydown', (e) => {
      if (this.isOpen && e.code === 'Escape') this.close();
    });
  }

  get isOpen() {
    return this.el.classList.contains('show');
  }

  /** 兩條色條 → 顏色 */
  #mix() {
    const [h, l] = [Number(this.hue.value), Number(this.lit.value) / 100];
    const a = 0.72 * Math.min(l, 1 - l);
    const f = (k) => { const q = (k + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(q - 3, 9 - q, 1)))); };
    return DISC_FREE + ((f(0) << 16) | (f(8) << 8) | f(4));
  }

  /** 小唱盤、色條的樣子 */
  #look(n) {
    const css = (x) => `#${x.toString(16).padStart(6, '0')}`;
    const [c, , m] = discOf(n);
    const now = this.el.querySelector('.jd-now');
    now.style.setProperty('--c', css(c));
    now.style.setProperty('--m', css(m));
    this.lit.style.setProperty('--h', this.hue.value);
  }

  /** stay：剛剛就是用色條調的，不要再動色條 */
  #disc(n, stay = false) {
    this.now = n;
    if (!stay) {
      const c = discOf(n)[0];
      const [r, g, b] = [c >> 16, (c >> 8) & 255, c & 255].map((v) => v / 255);
      const [mx, mn] = [Math.max(r, g, b), Math.min(r, g, b)];
      const d = mx - mn;
      this.hue.value = d ? Math.round(60 * (mx === r ? ((g - b) / d + 6) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4)) % 360 : 0;
      this.lit.value = Math.round(((mx + mn) / 2) * 100);
    }
    this.#look(n);
    this.el.querySelectorAll('.jukebox-sw').forEach((b) => b.classList.toggle('on', Number(b.dataset.d) === n));
  }

  /** disc：唱片機的主人才給（目前第幾個顏色）→ 多一排唱盤顏色 */
  open(current, disc = null) {
    this.el.querySelector('.jukebox-disc').hidden = disc == null;
    if (disc != null) this.#disc(disc);
    this.el.querySelectorAll('.jukebox-song').forEach((b) =>
      b.classList.toggle('current', Number(b.dataset.i) === current),
    );
    this.el.classList.add('show');
  }

  close() {
    this.el.classList.remove('show');
    // 把鍵盤還給遊戲（不然游標還留在剛剛的輸入框，按 E 會沒反應）
    if (this.el.contains(document.activeElement)) document.activeElement.blur();
  }
}
