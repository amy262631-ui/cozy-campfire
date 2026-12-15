import { t } from '../i18n/i18n.js';
import { Band } from './band.js';

/**
 * 背景音樂：三首內建曲子即時合成（不需要音檔），各用不同樂器、都很柔和：
 *   營火小調   ── 拇指琴（卡林巴）
 *   星空搖籃曲 ── 音樂盒＋很淡的和聲墊底
 *   松林散步   ── 柔和的鋼琴
 *
 * 想要真正的吉他或其他錄音：把 mp3 放進 public/audio/，再在下面 FILE_SONGS 加一行，
 * 點唱機就會多出這首歌（循環播放）。
 */

/** 錄音檔歌曲，例如：{ name: '木吉他午後', desc: '真人錄音', url: 'audio/guitar.mp3' } */
export const FILE_SONGS = [];

export const SONGS = [
  {
    name: t('營火小調'),
    desc: t('拇指琴'),
    instrument: 'kalimba',
    bpm: 66,
    steps: 8, // 每小節 8 個八分音符
    // Cmaj7 → Am7 → Dm7 → G7
    chords: [
      [48, 55, 59, 64],
      [45, 52, 55, 60],
      [50, 57, 60, 65],
      [43, 50, 53, 59],
    ],
    pattern: [0, 2, 1, 3, 2, 1, 3, 2],
    melody: [
      [76, null, 74, 72, 74, null, null, null],
      [72, null, 71, 69, 72, null, null, null],
      [69, null, 72, 74, 77, null, 76, 74],
      [74, null, null, 71, 67, null, null, null],
    ],
  },
  {
    name: t('星空搖籃曲'),
    desc: t('音樂盒'),
    instrument: 'musicbox',
    bpm: 58,
    steps: 6, // 3/4 拍
    // Fmaj7 → Em7 → Dm7 → Cmaj7
    chords: [
      [53, 57, 60, 64],
      [52, 55, 59, 62],
      [50, 53, 57, 60],
      [48, 52, 55, 59],
    ],
    melody: [
      [84, null, 81, null, 84, 86],
      [88, null, null, null, 86, 84],
      [86, null, 84, null, 81, null],
      [79, null, null, null, null, null],
    ],
  },
  {
    name: t('松林散步'),
    desc: t('柔和鋼琴'),
    instrument: 'piano',
    bpm: 72,
    steps: 8,
    // Am7 → D9 → Gmaj7 → Cmaj7
    chords: [
      [57, 60, 64, 67],
      [54, 57, 60, 64],
      [55, 59, 62, 66],
      [52, 55, 59, 64],
    ],
    bass: [45, 50, 43, 48],
    melody: [
      [69, null, 72, null, 76, null, 74, null],
      [72, null, null, 74, 76, null, null, null],
      [74, null, 71, null, 67, null, 71, 74],
      [72, null, null, null, 71, null, 67, null],
    ],
  },
];

// 🎄 聖誕歌（作者 11/16：12/1～12/31 營地背景音樂要有聖誕風格）：都是 1900 年以前的公版曲子，加上雪橇鈴鐺
//   索引 3、4（錄音檔接在後面）。AudioEngine 在 12 月把 0 號換成 3 號、1 號換成 4 號（點唱機照點的播）
export const XMAS_SONG_OF = { 0: 3, 1: 4 };
SONGS.push(
  {
    name: t('鈴兒響叮噹'),
    xmas: true,
    desc: t('拇指琴＋雪橇鈴'),
    instrument: 'kalimba',
    jingle: true,
    bpm: 92,
    steps: 8,
    // C C C C F C D7 G7
    chords: [
      [48, 55, 60, 64],
      [48, 55, 60, 64],
      [48, 55, 60, 64],
      [48, 55, 60, 64],
      [53, 57, 60, 65],
      [48, 55, 60, 64],
      [50, 54, 57, 60],
      [43, 50, 53, 59],
    ],
    pattern: [0, 2, 1, 3, 2, 1, 3, 2],
    melody: [
      [76, null, 76, null, 76, null, null, null],
      [76, null, 76, null, 76, null, null, null],
      [76, null, 79, null, 72, null, null, 74],
      [76, null, null, null, null, null, null, null],
      [77, null, 77, null, 77, null, null, 77],
      [77, null, 76, null, 76, null, 76, 76],
      [76, null, 74, null, 74, null, 76, null],
      [74, null, null, null, 79, null, null, null],
    ],
  },
  {
    name: t('平安夜'),
    xmas: true,
    desc: t('音樂盒＋雪橇鈴'),
    instrument: 'musicbox',
    jingle: true,
    bpm: 56,
    steps: 6,
    // C C C C G7 G7 C C
    chords: [
      [48, 52, 55, 60],
      [48, 52, 55, 60],
      [48, 52, 55, 60],
      [48, 52, 55, 60],
      [43, 50, 53, 59],
      [43, 50, 53, 59],
      [48, 52, 55, 60],
      [48, 52, 55, 60],
    ],
    melody: [
      [79, null, null, 81, 79, null],
      [76, null, null, null, null, null],
      [79, null, null, 81, 79, null],
      [76, null, null, null, null, null],
      [86, null, null, null, 86, null],
      [83, null, null, null, null, null],
      [84, null, null, null, 84, null],
      [79, null, null, null, null, null],
    ],
  },
);

/**
 * 🎸 12/15 作者：「音樂太想睡覺」→ 5 首輕快的（索引 5～9，接在聖誕歌後面；索引不能改，存檔／樹屋點歌用位置）
 *   instrument 'band'：樂器在 band.js。lead＝旋律樂器；comp＝伴奏（rhythm 8 格：x 重、o 輕、. 不彈）；
 *   bassLine＝貝斯（fifth：後半小節彈五度）；drums＝各種鼓的 8 格節奏；crashEvery＝幾小節敲一次銅鈸；swing＝搖擺感
 */
SONGS.push(
  {
    name: t('營地早晨'),
    desc: t('烏克麗麗＋拍手'),
    instrument: 'band',
    bpm: 108,
    steps: 8,
    swing: 0.08,
    lead: 'marimba',
    comp: { inst: 'uke', rhythm: 'x.xo.xox', vel: 0.05 },
    bassLine: { rhythm: 'x...x...', vel: 0.16, fifth: true },
    drums: { kick: 'x...x...', clap: '..x...x.', shaker: 'oxoxoxox' },
    // C → G → Am → F → C → G → F → C
    chords: [
      [60, 64, 67, 72],
      [62, 67, 71, 74],
      [60, 64, 69, 72],
      [60, 65, 69, 72],
      [60, 64, 67, 72],
      [62, 67, 71, 74],
      [60, 65, 69, 72],
      [60, 64, 67, 72],
    ],
    bass: [48, 43, 45, 41, 48, 43, 41, 48],
    melody: [
      [72, null, 76, 79, 76, null, 74, 72],
      [74, null, 71, 74, 79, null, null, null],
      [76, null, 72, 76, 81, null, 79, 76],
      [77, null, 76, 74, 72, null, null, null],
      [72, 74, 76, null, 79, null, 81, 79],
      [79, null, 76, 74, 74, null, 71, null],
      [72, null, 74, 76, 77, null, 76, 74],
      [72, null, null, null, 67, null, 72, null],
    ],
  },
  {
    name: t('釣魚小跳步'),
    desc: t('口哨＋小鼓'),
    instrument: 'band',
    bpm: 116,
    steps: 8,
    swing: 0.2,
    lead: 'whistle',
    comp: { inst: 'chop', rhythm: '.x.x.x.x', vel: 0.05 },
    bassLine: { rhythm: 'x...x...', vel: 0.17, fifth: true, len: 0.22 },
    drums: { kick: 'x...x...', snare: '..x...xo', hat: 'xoxoxoxo' },
    // G → Em → C → D → G → Em → Am → D
    chords: [
      [62, 67, 71, 74],
      [64, 67, 71, 76],
      [64, 67, 72, 76],
      [62, 66, 69, 74],
      [62, 67, 71, 74],
      [64, 67, 71, 76],
      [64, 69, 72, 76],
      [62, 66, 69, 74],
    ],
    bass: [43, 40, 48, 50, 43, 40, 45, 50],
    melody: [
      [79, null, 83, null, 86, 83, 81, 79],
      [76, null, 79, null, 83, null, null, null],
      [76, 79, 84, null, 83, 81, 79, 76],
      [78, null, 81, null, 74, null, null, null],
      [79, null, 83, 86, 88, null, 86, 83],
      [83, null, 79, null, 76, null, 79, null],
      [81, null, 84, 83, 81, null, 79, 78],
      [81, null, 78, null, 74, null, null, null],
    ],
  },
  {
    name: t('湖畔微風'),
    desc: t('尼龍吉他＋沙鈴'),
    instrument: 'band',
    bpm: 96,
    steps: 8,
    swing: 0,
    lead: 'flute',
    comp: { inst: 'nylon', rhythm: 'x..x..x.', vel: 0.045 },
    bassLine: { rhythm: 'x..o.x..', vel: 0.15, fifth: true, len: 0.5 },
    drums: { shaker: 'xoxoxoxo', kick: 'x.......' },
    drumVol: 0.8,
    // Dmaj7 → Bm7 → Em7 → A7 → Gmaj7 → F#m7 → Em7 → A7（巴薩諾瓦）
    chords: [
      [54, 57, 61, 62],
      [54, 57, 59, 62],
      [52, 55, 59, 62],
      [52, 55, 57, 61],
      [54, 55, 59, 62],
      [52, 54, 57, 61],
      [52, 55, 59, 62],
      [52, 55, 57, 61],
    ],
    bass: [38, 35, 40, 33, 43, 42, 40, 33],
    melody: [
      [78, null, null, 81, null, 78, 76, null],
      [74, null, null, null, 71, null, 74, 76],
      [79, null, null, 78, 76, null, 74, null],
      [73, null, 76, null, 81, null, null, null],
      [83, null, null, 81, 79, null, 78, null],
      [81, null, 78, null, 76, null, 73, null],
      [74, null, 76, 78, 79, null, 76, null],
      [76, null, null, null, 73, null, 69, null],
    ],
  },
  {
    name: t('營地祭典'),
    desc: t('笛子＋三味線＋太鼓'),
    instrument: 'band',
    bpm: 104,
    steps: 8,
    swing: 0.06,
    lead: 'fue',
    comp: { inst: 'shami', rhythm: 'x.x.x.x.', vel: 0.06 },
    drums: { taiko: 'x..x.xo.', kane: '..x...x.' },
    // D → D → G → A → D → G → A → D（五聲音階的祭典調）
    chords: [
      [62, 69, 74],
      [62, 69, 74],
      [62, 67, 74],
      [64, 69, 76],
      [62, 69, 74],
      [62, 67, 74],
      [64, 69, 76],
      [62, 69, 74],
    ],
    melody: [
      [86, null, 88, 86, 83, null, 81, null],
      [83, 86, 88, null, 90, null, 88, null],
      [86, null, 83, null, 81, 83, 86, null],
      [88, null, null, null, 81, null, null, null],
      [90, null, 88, 90, 93, null, 90, 88],
      [86, null, 88, 86, 83, null, 81, null],
      [81, 83, 86, null, 88, null, 86, 83],
      [86, null, null, null, null, null, null, null],
    ],
  },
  {
    name: t('營火搖滾'),
    desc: t('電吉他＋爵士鼓'),
    instrument: 'band',
    bpm: 132,
    steps: 8,
    swing: 0,
    vol: 0.8,
    lead: 'elead',
    comp: { inst: 'power', rhythm: 'xoxoxoxo', vel: 0.05 },
    bassLine: { rhythm: 'xxxxxxxx', vel: 0.14, len: 0.16 },
    drums: { kick: 'x...x.x.', snare: '..x...x.', hat: 'xxxxxxxx' },
    drumVol: 0.9,
    crashEvery: 4,
    // E → B → C#m → A（強力和弦）
    chords: [
      [40, 47, 52],
      [47, 54, 59],
      [49, 56, 61],
      [45, 52, 57],
      [40, 47, 52],
      [47, 54, 59],
      [49, 56, 61],
      [45, 52, 57],
    ],
    bass: [40, 35, 37, 45, 40, 35, 37, 45],
    melody: [
      [76, null, 76, 78, 80, null, 78, 76],
      [78, null, null, null, 83, null, 80, null],
      [80, null, 83, null, 85, null, 83, 80],
      [81, null, 80, null, 78, null, null, null],
      [88, null, 85, 83, 85, null, 83, 80],
      [83, null, 80, null, 78, null, 76, 78],
      [80, null, 80, 83, 85, null, 88, null],
      [85, null, 83, null, 80, null, 78, null],
    ],
  },
);

/** 🧧 12/15 作者：過年限定的喜慶歌（索引 10）。新年造景期間（season.js CNY_FROM～CNY_TO）地點的歌換成這首 */
SONGS.push({
  name: t('營地新春'),
  desc: t('嗩吶＋鑼鼓'),
  cny: true,
  instrument: 'band',
  bpm: 126,
  steps: 8,
  swing: 0,
  lead: 'suona',
  // 12/15 作者：「更好聽更抓耳」→ 16 小節：主歌（重複的短句，好記）＋副歌（拉高、鼓加倍、笛子加厚），每輪開頭放一串鞭炮
  chorusAt: 8,
  double: true,
  firecracker: true,
  comp: { inst: 'shami', rhythm: 'x.x.x.x.', vel: 0.05 },
  bassLine: { rhythm: 'x...x.o.', vel: 0.14, fifth: true },
  drums: { taiko: 'x...x...', bo: '..x...x.', wood: '.x.x.x.x' },
  drumsB: { taiko: 'x.xxx.x.', bo: 'o.x.o.xx', wood: 'xxxxxxxx' },
  gongEvery: 8,
  // 主歌：C C F G C C Am G｜副歌：F C Am G F C G C
  chords: [
    [60, 64, 67],
    [60, 64, 67],
    [60, 65, 69],
    [62, 67, 71],
    [60, 64, 67],
    [60, 64, 67],
    [60, 64, 69],
    [62, 67, 71],
    [60, 65, 69],
    [60, 64, 67],
    [60, 64, 69],
    [62, 67, 71],
    [60, 65, 69],
    [60, 64, 67],
    [62, 67, 71],
    [60, 64, 67],
  ],
  bass: [48, 48, 41, 43, 48, 48, 45, 43, 41, 48, 45, 43, 41, 48, 43, 48],
  melody: [
    // 主歌：短句「索索拉索 咪－索」重複，好記
    [79, 79, 81, 79, 76, null, 79, null],
    [72, null, 74, 76, 79, null, null, null],
    [81, 81, 84, 81, 79, null, 76, null],
    [74, 76, 74, 72, 74, null, null, null],
    [79, 79, 81, 79, 76, null, 79, null],
    [72, null, 74, 76, 79, null, null, null],
    [84, null, 81, 79, 76, null, 79, 81],
    [79, null, 76, 74, 72, null, null, null],
    // 副歌：拉高、一問一答
    [84, null, 84, null, 81, 84, 86, null],
    [84, null, 79, null, 76, 79, 81, null],
    [81, 84, 81, 79, 76, 79, 76, 74],
    [74, null, 76, null, 79, null, null, null],
    [84, null, 84, null, 81, 84, 86, null],
    [88, null, 86, 84, 81, null, 84, null],
    [86, 84, 81, 79, 81, null, 79, 76],
    [72, null, null, null, 72, null, 72, null],
  ],
});
export const CNY_SONG = SONGS.length - 1;

// 錄音檔歌曲接在內建曲子後面（索引 11 起）
for (const f of FILE_SONGS) SONGS.push({ ...f, instrument: 'file' });

const midiToFreq = (m) => 440 * Math.pow(2, (m - 69) / 12);

/** 背景音樂播放器（內建三種樂器；錄音檔由 AudioEngine 另外播放） */
export class MusicPlayer {
  constructor(ctx, destination) {
    this.ctx = ctx;
    this.cache = new Map();
    this.song = 0;
    this.pendingSong = null;
    this.step = 0;
    this.bar = 0;
    this.nextTime = 0;
    this.active = false;

    // 柔和的音色：整體再加一道低通
    this.bus = ctx.createGain();
    this.bus.gain.value = 0.7;
    const lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 2200;
    lp.Q.value = 0.2;
    this.bus.connect(lp);
    lp.connect(destination);
    // 🎸 12/15 輕快的新歌：亮一點（低通開到 7000），音量另外調
    this.brightBus = ctx.createGain();
    this.brightBus.gain.value = 0.5; // 跟原本 3 首差不多大聲（實測平均音量對齊）
    const lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 7000;
    this.brightBus.connect(lp2);
    lp2.connect(destination);
    this.band = new Band(ctx, this.brightBus);
  }

  /** 舊介面保留：合成樂器不需要預先準備 */
  warmUp() {}

  setSong(index) {
    if (index == null || index === this.song) return;
    // 和錄音檔之間切換：立刻換（錄音檔不走排程）
    if (SONGS[this.song]?.instrument === 'file' || SONGS[index]?.instrument === 'file') {
      this.song = index;
      this.pendingSong = null;
      this.switchNow = false;
      this.step = 0;
      this.bar = 0;
      return;
    }
    this.pendingSong = index;
    this.switchNow = true; // 下一拍就換
  }

  get songName() {
    if (!this.active) return t('（音樂已停止）');
    return SONGS[this.pendingSong ?? this.song].name;
  }

  // ---------- 三種樂器 ----------

  /** 拇指琴（卡林巴）：圓潤的「咚～」，帶一點金屬片的泛音 */
  #kalimba(midi, time, velocity) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(velocity, time + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 1.8);
    g.connect(this.bus);
    const o = ctx.createOscillator();
    o.type = 'sine';
    o.frequency.value = f;
    o.connect(g);
    o.start(time);
    o.stop(time + 1.85);
    // 一開始短短的泛音（金屬片的「叮」）
    const h = ctx.createOscillator();
    h.type = 'sine';
    h.frequency.value = f * 5.95;
    const hg = ctx.createGain();
    hg.gain.setValueAtTime(velocity * 0.12, time);
    hg.gain.exponentialRampToValueAtTime(0.0001, time + 0.12);
    h.connect(hg);
    hg.connect(this.bus);
    h.start(time);
    h.stop(time + 0.15);
  }

  /** 音樂盒：清脆的高音，叮～ */
  #musicBox(midi, time, velocity) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(velocity, time + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 2.2);
    g.connect(this.bus);
    for (const [mult, amp] of [[1, 1], [3.01, 0.18], [5.4, 0.05]]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * mult;
      const og = ctx.createGain();
      og.gain.value = amp;
      o.connect(og);
      og.connect(g);
      o.start(time);
      o.stop(time + 2.3);
    }
  }

  /** 柔和鋼琴：圓潤的正弦＋一點點三角波，慢慢消失 */
  #piano(midi, time, velocity, length = 2.6) {
    const ctx = this.ctx;
    const f = midiToFreq(midi);
    const g = ctx.createGain();
    g.gain.setValueAtTime(0, time);
    g.gain.linearRampToValueAtTime(velocity, time + 0.012);
    g.gain.exponentialRampToValueAtTime(velocity * 0.35, time + 0.4);
    g.gain.exponentialRampToValueAtTime(0.0001, time + length);
    g.connect(this.bus);
    for (const [type, mult, amp] of [['sine', 1, 1], ['triangle', 1.002, 0.22], ['sine', 2, 0.12]]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = f * mult;
      const og = ctx.createGain();
      og.gain.value = amp;
      o.connect(og);
      og.connect(g);
      o.start(time);
      o.stop(time + length + 0.05);
    }
  }

  /** 🔔 雪橇鈴：一小撮很高的沙沙聲（聖誕歌用） */
  #jingle(time, velocity) {
    const ctx = this.ctx;
    if (!this.noise) {
      const b = ctx.createBuffer(1, Math.floor(ctx.sampleRate * 0.25), ctx.sampleRate);
      const d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length);
      this.noise = b;
    }
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const hp = ctx.createBiquadFilter();
    hp.type = 'bandpass';
    hp.frequency.value = 7500;
    hp.Q.value = 1.2;
    const g = ctx.createGain();
    g.gain.setValueAtTime(velocity, time);
    g.gain.exponentialRampToValueAtTime(0.0001, time + 0.18);
    src.connect(hp);
    hp.connect(g);
    g.connect(this.bus);
    src.start(time);
    src.stop(time + 0.2);
    // 小鈴鐺的「叮」
    for (const f of [2637, 3520]) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = f * (0.99 + Math.random() * 0.02);
      const og = ctx.createGain();
      og.gain.setValueAtTime(velocity * 0.12, time);
      og.gain.exponentialRampToValueAtTime(0.0001, time + 0.25);
      o.connect(og);
      og.connect(this.bus);
      o.start(time);
      o.stop(time + 0.27);
    }
  }

  /** 很淡的和聲墊底（音樂盒那首用） */
  #pad(chord, time, length) {
    const ctx = this.ctx;
    for (const m of chord) {
      const o = ctx.createOscillator();
      o.type = 'sine';
      o.frequency.value = midiToFreq(m);
      const g = ctx.createGain();
      g.gain.setValueAtTime(0, time);
      g.gain.linearRampToValueAtTime(0.022, time + length * 0.35);
      g.gain.linearRampToValueAtTime(0, time + length);
      o.connect(g);
      g.connect(this.bus);
      o.start(time);
      o.stop(time + length + 0.05);
    }
  }

  /** 由 AudioEngine 的排程器呼叫；排好 [now, until] 之間的音 */
  schedule(now, until, audible) {
    if (!this.active || !audible || SONGS[this.song]?.instrument === 'file') {
      this.nextTime = Math.max(this.nextTime, now + 0.05);
      return;
    }
    if (this.nextTime < now) this.nextTime = now + 0.05;

    while (this.nextTime < until) {
      const song = SONGS[this.song];
      const eighth = 60 / song.bpm / 2;
      const barIdx = this.bar % song.chords.length;
      const chord = song.chords[barIdx];
      const swing = this.step % 2 === 1 ? eighth * (song.swing ?? 0.12) : 0;
      const t = this.nextTime + swing;
      const mel = song.melody[barIdx]?.[this.step];
      const vary = () => 0.85 + Math.random() * 0.25;

      // 🔔 聖誕歌：每一拍輕輕搖一下雪橇鈴（音樂盒那首比較慢、比較輕）
      if (song.jingle && this.step % 2 === 0) this.#jingle(t, (song.instrument === 'musicbox' ? 0.05 : 0.08) * (this.step % 4 === 0 ? 1 : 0.6) * vary());
      if (song.instrument === 'file') {
        // 錄音檔由 AudioEngine 播放，這裡不排音
      } else if (song.instrument === 'band') {
        this.band.step(song, this.step, this.bar, chord, barIdx, t, eighth, vary); // 🎸 12/15 band.js
      } else if (song.instrument === 'kalimba') {
        this.#kalimba(chord[song.pattern[this.step % song.pattern.length]] + 12, t, 0.07 * vary());
        if (this.step === 0) this.#kalimba(chord[0], t, 0.1);
        if (mel) this.#kalimba(mel, t, 0.13 * vary());
      } else if (song.instrument === 'musicbox') {
        if (this.step === 0) this.#pad(chord, t, eighth * song.steps + 0.3);
        if (mel) this.#musicBox(mel, t, 0.11 * vary());
        else if (this.step % 2 === 0) this.#musicBox(chord[(this.step / 2) % chord.length] + 24, t, 0.035 * vary());
      } else {
        // 鋼琴：每小節一開始輕輕按一個和弦，上面一條旋律
        if (this.step === 0) {
          this.#piano(song.bass[barIdx], t, 0.13, 3.2);
          chord.forEach((m, i) => this.#piano(m, t + i * 0.025, 0.05, 3));
        }
        if (this.step === 4) chord.slice(1).forEach((m, i) => this.#piano(m, t + i * 0.02, 0.03, 2));
        if (mel) this.#piano(mel + 12, t, 0.09 * vary());
      }

      this.nextTime += eighth;
      this.step++;
      if (this.switchNow && this.pendingSong != null) {
        this.song = this.pendingSong;
        this.pendingSong = null;
        this.switchNow = false;
        this.step = 0;
        this.bar = 0;
        continue;
      }
      if (this.step >= song.steps) {
        this.step = 0;
        this.bar++;
      }
    }
  }
}
