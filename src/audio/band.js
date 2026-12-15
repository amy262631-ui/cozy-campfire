/**
 * 🎸 12/15 作者：「音樂太想睡覺」→ 輕快的新歌用的樂器（一樣即時合成、不吃流量）
 *   烏克麗麗、口哨／笛子、尼龍吉他、三味線撥弦、電吉他（破音）、貝斯，
 *   鼓組：大鼓、小鼓、拍手、腳踏鈸、沙鈴、銅鈸、太鼓、鉦（祭典的小鐘）
 * 由 music.js 的 MusicPlayer 呼叫：band.step(song, ...)，每個八分音符一次
 */
const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);
const hit = (pat, step) => pat && pat[step % pat.length] === 'x';
const soft = (pat, step) => pat && pat[step % pat.length] === 'o';

export class Band {
  constructor(ctx, out) {
    this.ctx = ctx;
    this.out = out;
    const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 1.2), ctx.sampleRate);
    const d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    this.noise = b;
    // 電吉他破音：WaveShaper（只做一個，全部電吉他共用）
    const ws = ctx.createWaveShaper();
    const n = 1024;
    const curve = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const x = (i / (n - 1)) * 2 - 1;
      curve[i] = Math.tanh(x * 6) * 0.8;
    }
    ws.curve = curve;
    ws.oversample = '2x';
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 3200;
    const g = ctx.createGain();
    g.gain.value = 0.32;
    ws.connect(lp);
    lp.connect(g);
    g.connect(out);
    this.dist = ws;
  }

  // ---------- 小工具 ----------
  #env(time, vel, attack, decay, dest = this.out) {
    const g = this.ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vel, time + attack);
    g.gain.exponentialRampToValueAtTime(0.0001, time + attack + decay);
    g.connect(dest);
    return g;
  }
  #osc(type, freq, time, len, dest) {
    const o = this.ctx.createOscillator();
    o.type = type;
    o.frequency.value = freq;
    o.connect(dest);
    o.start(time);
    o.stop(time + len + 0.05);
    return o;
  }
  #noise(time, len, type, freq, q, vel, decay, dest = this.out) {
    const src = this.ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    const g = this.#env(time, vel, 0.002, decay, dest);
    src.connect(f);
    f.connect(g);
    src.start(time, Math.random() * 0.5);
    src.stop(time + len);
  }

  // ---------- 旋律樂器 ----------
  /** 🎵 木琴（營地早晨的主旋律）：圓圓短短的「咚」 */
  marimba(m, time, vel) {
    const f = midiToFreq(m);
    this.#osc('sine', f, time, 0.7, this.#env(time, vel, 0.004, 0.6));
    this.#osc('sine', f * 4, time, 0.1, this.#env(time, vel * 0.18, 0.002, 0.06));
  }
  /** 🎶 口哨／笛子：有一點顫音、氣音（len＝拍長） */
  whistle(m, time, vel, len, bright = 1) {
    const ctx = this.ctx;
    const f = midiToFreq(m);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vel, time + 0.03);
    g.gain.setValueAtTime(vel, time + len * 0.75);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len + 0.12);
    g.connect(this.out);
    const o = this.#osc('sine', f, time, len + 0.15, g);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 5.5;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, time);
    lg.gain.linearRampToValueAtTime(f * 0.006, time + 0.15);
    lfo.connect(lg);
    lg.connect(o.frequency);
    lfo.start(time);
    lfo.stop(time + len + 0.2);
    if (bright > 0.5) this.#osc('sine', f * 2, time, len + 0.15, this.#env(time, vel * 0.08 * bright, 0.03, len));
    this.#noise(time, 0.12, 'bandpass', f * 1.5, 2, vel * 0.08, 0.08);
  }
  /** 🪕 撥弦（烏克麗麗、三味線）：三角波＋快速收掉的高頻 */
  pluck(m, time, vel, decay = 0.5, twang = 0) {
    const ctx = this.ctx;
    const f = midiToFreq(m);
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.setValueAtTime(f * (twang ? 9 : 6), time);
    lp.frequency.exponentialRampToValueAtTime(f * 1.5, time + decay);
    lp.connect(this.#env(time, vel, 0.003, decay));
    const o = this.#osc(twang ? 'sawtooth' : 'triangle', f, time, decay, lp);
    if (twang) o.frequency.setValueAtTime(f * 1.02, time), o.frequency.exponentialRampToValueAtTime(f, time + 0.05); // 三味線「噹」一下的滑音
  }
  /** 🎸 尼龍吉他（湖畔微風）：比烏克麗麗低、尾音長一點 */
  nylon(m, time, vel) {
    this.pluck(m, time, vel, 0.9);
    this.#osc('sine', midiToFreq(m), time, 1, this.#env(time, vel * 0.5, 0.005, 0.9));
  }
  /** 🎸 電吉他：鋸齒波進破音（mute＝悶音短短的） */
  eguitar(notes, time, vel, len) {
    const g = this.#env(time, vel, 0.004, len, this.dist);
    for (const m of notes) for (const dt of [1, 1.004]) this.#osc('sawtooth', midiToFreq(m) * dt, time, len, g);
  }
  /** 🎸 貝斯 */
  bass(m, time, vel, len = 0.35) {
    const f = midiToFreq(m);
    const lp = this.ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 600;
    lp.connect(this.#env(time, vel, 0.006, len));
    this.#osc('triangle', f, time, len, lp);
    this.#osc('sine', f, time, len, lp);
  }

  // ---------- 鼓 ----------
  kick(time, vel) {
    const g = this.#env(time, vel, 0.002, 0.22);
    const o = this.#osc('sine', 120, time, 0.25, g);
    o.frequency.setValueAtTime(130, time);
    o.frequency.exponentialRampToValueAtTime(42, time + 0.14);
  }
  snare(time, vel) {
    this.#noise(time, 0.2, 'bandpass', 1900, 0.8, vel, 0.14);
    this.#osc('triangle', 190, time, 0.1, this.#env(time, vel * 0.5, 0.002, 0.07));
  }
  clap(time, vel) {
    for (const dt of [0, 0.011, 0.023]) this.#noise(time + dt, 0.08, 'bandpass', 1300, 1.2, vel * (dt ? 0.7 : 1), 0.06);
  }
  hat(time, vel, open = false) {
    this.#noise(time, open ? 0.3 : 0.06, 'highpass', 8000, 0.7, vel, open ? 0.22 : 0.035);
  }
  shaker(time, vel) {
    this.#noise(time, 0.07, 'highpass', 5500, 0.6, vel, 0.05);
  }
  crash(time, vel) {
    this.#noise(time, 1.3, 'highpass', 5000, 0.4, vel, 1.1);
  }
  /** 🥁 太鼓：低低的「咚」＋鼓皮聲 */
  taiko(time, vel) {
    const g = this.#env(time, vel, 0.003, 0.55);
    const o = this.#osc('sine', 95, time, 0.6, g);
    o.frequency.setValueAtTime(105, time);
    o.frequency.exponentialRampToValueAtTime(55, time + 0.3);
    this.#noise(time, 0.1, 'lowpass', 700, 0.7, vel * 0.5, 0.06);
  }
  /** 🎺 嗩吶（新春）：亮亮的簧片聲＋顫音 */
  suona(m, time, vel, len) {
    const ctx = this.ctx;
    const f = midiToFreq(m);
    const bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.frequency.value = f * 3;
    bp.Q.value = 0.8;
    const g = ctx.createGain();
    g.gain.setValueAtTime(0.0001, time);
    g.gain.linearRampToValueAtTime(vel, time + 0.02);
    g.gain.setValueAtTime(vel * 0.9, time + len * 0.8);
    g.gain.exponentialRampToValueAtTime(0.0001, time + len + 0.08);
    bp.connect(g);
    g.connect(this.out);
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 6.2;
    const lg = ctx.createGain();
    lg.gain.setValueAtTime(0, time);
    lg.gain.linearRampToValueAtTime(f * 0.01, time + 0.12);
    lfo.connect(lg);
    lfo.start(time);
    lfo.stop(time + len + 0.15);
    for (const type of ['sawtooth', 'square']) {
      const o = this.#osc(type, f, time, len + 0.1, bp);
      lg.connect(o.frequency);
      o.frequency.setValueAtTime(f * 0.97, time);
      o.frequency.linearRampToValueAtTime(f, time + 0.04); // 吹進去那一下的小滑音
    }
  }
  /** 🥁 鑼：低低長長的「哐～」 */
  gong(time, vel) {
    for (const [f, a] of [[180, 1], [267, 0.6], [361, 0.4], [455, 0.25]]) this.#osc('sine', f, time, 2.2, this.#env(time, vel * a, 0.01, 2));
    this.#noise(time, 0.3, 'bandpass', 1200, 0.6, vel * 0.3, 0.25);
  }
  /** 🥁 鈸：短短的「鏘」 */
  bo(time, vel) {
    this.#noise(time, 0.35, 'highpass', 3800, 0.5, vel, 0.28);
  }
  /** 🪵 木魚、梆子：「叩」 */
  wood(time, vel) {
    this.#osc('sine', 920, time, 0.08, this.#env(time, vel, 0.001, 0.06));
    this.#osc('sine', 1840, time, 0.05, this.#env(time, vel * 0.3, 0.001, 0.03));
  }
  /** 🧨 鞭炮：一串劈哩啪啦（小小聲） */
  firecracker(time, vel) {
    for (let i = 0; i < 14; i++) {
      const dt = i * 0.045 + Math.random() * 0.02;
      this.#noise(time + dt, 0.05, 'bandpass', 1500 + Math.random() * 2500, 1.5, vel * (0.6 + Math.random() * 0.4), 0.03);
    }
  }
  /** 🔔 鉦（祭典的小金屬鐘）：「鏘」 */
  kane(time, vel) {
    for (const [f, a] of [[1720, 1], [2630, 0.6], [4100, 0.3]]) this.#osc('sine', f, time, 0.3, this.#env(time, vel * a, 0.001, 0.22));
  }

  /**
   * 每個八分音符呼叫一次
   * @param song 歌曲資料（band 欄位見 music.js）
   */
  step(song, step, bar, chord, barIdx, t, eighth, vary) {
    // 副歌（barIdx ≥ song.chorusAt）：換一組比較熱鬧的鼓、旋律加一層低八度的笛子
    const chorus = song.chorusAt != null && barIdx >= song.chorusAt;
    const d = (chorus && song.drumsB) || song.drums || {};
    const mel = song.melody[barIdx]?.[step];
    if (song.firecracker && barIdx === 0 && step === 0) this.firecracker(t, 0.05 * (song.drumVol ?? 1));
    const lead = song.lead;
    const V = song.vol ?? 1;
    // 旋律
    if (mel) {
      let len = eighth;
      for (let k = step + 1; k < song.steps && song.melody[barIdx][k] == null; k++) len += eighth; // 後面空格＝拉長
      if (lead === 'marimba') this.marimba(mel, t, 0.16 * V * vary());
      else if (lead === 'whistle') this.whistle(mel, t, 0.075 * V * vary(), Math.min(len, 0.9), 1);
      else if (lead === 'flute') this.whistle(mel, t, 0.065 * V * vary(), Math.min(len, 1.2), 0.3);
      else if (lead === 'fue') this.whistle(mel, t, 0.06 * V * vary(), Math.min(len, 0.8), 1.6);
      else if (lead === 'elead') this.eguitar([mel], t, 0.09 * V, Math.min(len, 0.7) + 0.1);
      else if (lead === 'suona') this.suona(mel, t, 0.05 * V * vary(), Math.min(len, 0.8));
      if (chorus && song.double) this.whistle(mel - 12, t, 0.04 * V, Math.min(len, 0.8), 0.4); // 副歌加厚
    }
    // 伴奏
    const c = song.comp;
    if (c && (hit(c.rhythm, step) || soft(c.rhythm, step))) {
      const v = (soft(c.rhythm, step) ? 0.55 : 1) * c.vel * V * vary();
      const up = step % 2 === 1; // 往上刷：從高音刷到低音
      const notes = up ? [...chord].reverse() : chord;
      if (c.inst === 'uke') notes.forEach((m, i) => this.pluck(m, t + i * 0.012, v, 0.45));
      else if (c.inst === 'chop') notes.forEach((m, i) => this.pluck(m, t + i * 0.006, v, 0.12));
      else if (c.inst === 'nylon') notes.forEach((m, i) => this.nylon(m, t + i * 0.02, v));
      else if (c.inst === 'shami') this.pluck(chord[(step >> 1) % chord.length], t, v, 0.35, 1);
      else if (c.inst === 'power') this.eguitar(chord, t, v, hit(c.rhythm, step) && step === 0 ? 0.5 : 0.16);
    }
    // 貝斯
    const b = song.bassLine;
    if (b && (hit(b.rhythm, step) || soft(b.rhythm, step))) {
      const root = song.bass[barIdx];
      const m = b.fifth && step >= song.steps / 2 ? root + 7 : root;
      this.bass(m, t, b.vel * V * (soft(b.rhythm, step) ? 0.6 : 1), b.len ?? 0.32);
    }
    // 鼓
    const dv = song.drumVol ?? 1;
    if (hit(d.kick, step)) this.kick(t, 0.5 * dv);
    if (hit(d.snare, step)) this.snare(t, 0.16 * dv);
    if (soft(d.snare, step)) this.snare(t, 0.06 * dv);
    if (hit(d.clap, step)) this.clap(t, 0.13 * dv);
    if (hit(d.hat, step) || soft(d.hat, step)) this.hat(t, (soft(d.hat, step) ? 0.025 : 0.045) * dv);
    if (hit(d.shaker, step) || soft(d.shaker, step)) this.shaker(t, (soft(d.shaker, step) ? 0.02 : 0.04) * dv);
    if (hit(d.taiko, step)) this.taiko(t, 0.42 * dv);
    if (soft(d.taiko, step)) this.taiko(t, 0.2 * dv);
    if (hit(d.kane, step)) this.kane(t, 0.035 * dv);
    if (hit(d.bo, step)) this.bo(t, 0.05 * dv);
    if (soft(d.bo, step)) this.bo(t, 0.022 * dv);
    if (hit(d.wood, step)) this.wood(t, 0.06 * dv);
    if (song.gongEvery && step === 0 && bar % song.gongEvery === 0) this.gong(t, 0.09 * dv);
    if (song.crashEvery && step === 0 && bar % song.crashEvery === 0) this.crash(t, 0.05 * dv);
  }
}
