import { CHANNELS } from '../audio/AudioEngine.js';
import { SONGS } from '../audio/music.js';
import { isCnyDecor } from '../game/season.js';

/** 🎵 12/15 作者：新歌上架後「聲音」按鈕亮燈教一次怎麼換歌，換過一次就不再顯示 */
const TIP_KEY = 'cozy-music-tip-done';
const tipDone = () => {
  try {
    return !!localStorage.getItem(TIP_KEY);
  } catch {
    return true;
  }
};
import { t } from '../i18n/i18n.js';

/**
 * 右上角的抽屜式混音面板：四條音軌各自調整，一鍵靜音。
 */
export class MixerPanel {
  constructor(audio, root = document.getElementById('ui')) {
    this.audio = audio;
    root.insertAdjacentHTML(
      'beforeend',
      `
      <div class="mixer" id="mixer">
        <button class="mixer-toggle" id="mixer-toggle" type="button" title="${t('聲音設定')}">
          <span id="mixer-icon">🎧</span><span class="mixer-label">${t('聲音')}</span>
        </button>
        <div class="mixer-panel">
          <div class="mixer-note" id="mixer-note"></div>
          ${CHANNELS.map(
            (c) => `
            <label class="mixer-row">
              <span class="mixer-label">${c.icon} ${c.label}</span>
              <input type="range" min="0" max="100" step="1" data-key="${c.key}" />
            </label>`,
          ).join('')}
          <label class="mixer-row">
            <span class="mixer-label">🎣 ${t('遊戲音效')}</span>
            <input type="range" min="0" max="100" step="1" data-key="sfx" />
          </label>
          <div class="mixer-song" id="mixer-song"></div>
          <label class="mixer-pick" id="mixer-pick">
            <span>${t('🎵 選歌')}</span>
            <select id="mixer-mode">
              <option value="place">${t('📍 跟著地點')}</option>
              <option value="shuffle">${t('🔀 隨機輪播')}</option>
              ${SONGS.map((s, i) => (s.xmas || s.instrument === 'file' || (s.cny && !isCnyDecor()) ? '' : `<option value="${i}">🎶 ${s.name}（${s.desc ?? ''}）</option>`)).join('')}
            </select>
          </label>
          <label class="mixer-own" id="mixer-own-row"><input type="checkbox" id="mixer-own" /> ${t('在樹屋、帳篷也聽我自己選的')}</label>
          <div class="mixer-tip" id="mixer-tip2" hidden>${t('👆 從這裡換成你喜歡的歌')}</div>
          <button class="mixer-mute" id="mixer-mute" type="button"></button>
          <button class="mixer-test" id="mixer-test" type="button">${t('🔔 測試聲音')}</button>
          ${/iP(hone|ad|od)/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1) ? `<div class="mixer-status">${t('📱 iPhone 側邊靜音鍵打開時，遊戲不會有聲音')}</div>` : ''}
          <div class="mixer-status" id="mixer-status"></div>
        </div>
      </div>
      `,
    );
    this.el = root.querySelector('#mixer');
    this.sliders = [...this.el.querySelectorAll('input[type="range"]')];
    this.muteBtn = this.el.querySelector('#mixer-mute');
    this.note = this.el.querySelector('#mixer-note');
    this.songEl = this.el.querySelector('#mixer-song');
    this.icon = this.el.querySelector('#mixer-icon');
    this.statusEl = this.el.querySelector('#mixer-status');
    this.el.querySelector('#mixer-test').addEventListener('click', () => {
      audio.testTone();
      this.refresh();
    });

    this.el.querySelector('#mixer-toggle').addEventListener('click', () => {
      audio.start(); // 點按也算是使用者操作，順便解鎖音訊
      this.el.classList.toggle('open');
    });
    for (const s of this.sliders) {
      s.addEventListener('input', () => {
        audio.start();
        if (audio.muted) audio.setMuted(false);
        audio.setVolume(s.dataset.key, Number(s.value) / 100);
      });
      s.addEventListener('change', () => s.blur()); // 放開後把鍵盤還給遊戲
    }
    // 🎵 選歌
    this.modeSel = this.el.querySelector('#mixer-mode');
    this.ownBox = this.el.querySelector('#mixer-own');
    const applyMode = () => {
      audio.start();
      const v = this.modeSel.value;
      const mode = v === 'place' || v === 'shuffle' ? v : Number(v);
      if (mode !== 'place' && audio.prefs.music === 0) audio.setVolume('music', 0.45); // 選了歌＝想聽：背景音樂原本關著就打開
      audio.setSongMode(mode, this.ownBox.checked);
      this.#tipDone();
      this.modeSel.blur();
    };
    this.modeSel.addEventListener('change', applyMode);
    this.ownBox.addEventListener('change', applyMode);
    // 💡 新歌教學：還沒換過歌 → 🎧 按鈕亮燈＋小泡泡（換過一次就不再出現）
    this.toggleBtn = this.el.querySelector('#mixer-toggle');
    this.tip2 = this.el.querySelector('#mixer-tip2');
    // 作者 12/15：新手小任務做完才亮（main.js 定時呼叫 allowTip）
    this.tipShown = false;
    this.muteBtn.addEventListener('click', () => {
      audio.start();
      audio.setMuted(!audio.muted);
    });
    // 面板內的按鍵不要觸發遊戲動作
    this.el.addEventListener('keydown', (e) => e.stopPropagation());
    this.el.addEventListener('pointerdown', (e) => e.stopPropagation());

    audio.onChange(() => this.refresh());
    this.refresh();
  }

  /** 💡 可以亮燈教學了（新手小任務做完）→ 還沒換過歌就亮 */
  allowTip(ok) {
    if (!ok || this.tipShown || tipDone()) return;
    this.tipShown = true;
    this.toggleBtn.classList.add('tip-glow');
    this.toggleBtn.insertAdjacentHTML('beforeend', `<span class="mixer-bubble">${t('🎵 有新歌！點這裡換音樂')}</span>`);
    this.tip2.hidden = false;
  }

  #tipDone() {
    try {
      localStorage.setItem(TIP_KEY, '1');
    } catch {
      /* 無痕模式存不了就算了 */
    }
    this.toggleBtn.classList.remove('tip-glow');
    this.toggleBtn.querySelector('.mixer-bubble')?.remove();
    this.tip2.hidden = true;
  }

  setNote(text, focus = false) {
    this.note.textContent = text ?? '';
    this.note.style.display = text ? '' : 'none';
    // 🔊 12/19 專注帳篷：「進專注帳篷自動靜音」開關（預設關＝有聲音）
    if (focus) {
      const lab = document.createElement('label');
      lab.className = 'mixer-focus';
      lab.innerHTML = `<input type="checkbox" ${this.audio.prefs.focusMute ? 'checked' : ''}> ${t('進專注帳篷自動靜音')}`;
      lab.querySelector('input').addEventListener('change', (e) => (this.audio.setFocusMute(e.target.checked, true), this.refresh()));
      this.note.appendChild(document.createElement('br'));
      this.note.appendChild(lab);
    }
  }

  refresh() {
    const a = this.audio;
    for (const s of this.sliders) s.value = Math.round((a.prefs[s.dataset.key] ?? 0) * 100);
    this.muteBtn.textContent = a.muted ? t('🔈 取消靜音') : t('🔇 一鍵靜音');
    this.icon.textContent = a.muted ? '🔇' : '🎧';
    this.el.classList.toggle('muted', a.muted);
    this.songEl.textContent = !a.music
      ? ''
      : a.prefs.music > 0
        ? t('正在播放：{song}', { song: a.songName })
        : t('背景音樂已關閉（往右拉就會播放）');
    this.statusEl.textContent = a.statusText;
    const mode = a.songMode;
    if (document.activeElement !== this.modeSel) this.modeSel.value = String(mode);
    this.ownBox.checked = !!a.prefs.songOwn;
    this.el.querySelector('#mixer-own-row').style.display = mode === 'place' ? 'none' : '';
  }
}
