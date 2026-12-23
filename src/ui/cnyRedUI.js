import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { HB_NAMES, BAI, HB_SHOW, LOTS } from '../game/cnyRed.js';
import { BUFFS } from '../game/cooking.js';

/**
 * 🧧 2027 新春紅包・畫面（作者 12/23 看過示意圖「做」）。設定 game/cnyRed.js、伺服器 server/handlers/cnyRed.js
 *   - 壓歲錢：進來自己跳出紅包，按一下打開；先關掉的話右上有一顆「🧧 領紅包」
 *   - 拜年：好友的密頻頁多一顆「🧧 拜年」（baiBtn／bindBai，main.js 的 openDm 用）
 *   - 財神籤：初五熊老闆的視窗最上面（godHtml／bindGod）
 *   - 除夕煙火：天上飄紅包（只是好看，撿的是地上的）
 */
const CSS = `
.hb-env { display: block; width: 150px; height: 200px; margin: 10px auto 12px; padding: 0; border: 0; border-radius: 14px; position: relative; cursor: pointer; background: linear-gradient(#a8221c 0 30%, #d0372e 30%); box-shadow: 0 6px 16px rgba(0,0,0,.35); animation: hbShake 1.6s ease-in-out infinite; }
.hb-env i { position: absolute; left: 50%; top: 60px; width: 58px; height: 58px; transform: translate(-50%, -50%); border-radius: 50%; background: #f0c04a; color: #a8221c; font: 800 30px/58px serif; text-align: center; }
.hb-env.open { animation: none; cursor: default; height: 120px; }
@keyframes hbShake { 0%, 60%, 100% { transform: rotate(0); } 70% { transform: rotate(-4deg); } 80% { transform: rotate(4deg); } 90% { transform: rotate(-2deg); } }
.hb-gain { font-size: 40px; font-weight: 800; color: #ffd98a; text-align: center; margin: 4px 0; }
.hb-days { display: flex; gap: 4px; justify-content: center; margin: 12px 0; }
.hb-days span { flex: 1; max-width: 46px; border-radius: 8px; background: rgba(255,245,230,.1); font-size: 12px; line-height: 1.4; padding: 5px 0; text-align: center; }
.hb-days .on { background: #c8302a; color: #fff; }
.hb-c { text-align: center; }
.hb-c .mini-btn { padding: 10px 18px; font-size: 15px; }
.hb-god { border: 1px solid #f0c04a; border-radius: 14px; padding: 12px; margin-bottom: 10px; text-align: center; background: rgba(200,48,42,.18); }
.hb-god b { display: block; font-size: 17px; margin-bottom: 4px; }
`;
export function initCnyRed({ scene, camera, net, hud, audio, modal, afterKid, roomOf, setBuff, openFriends, lowFx }) {
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.appendChild(css);
  const say = (m, ms) => hud.toast(m, ms)?.classList?.add('wrap'); // 句子長：手機上換行，不要被切掉
  let v = null; // 伺服器給的：{ on, i, got, left, who, god, lot }
  let chip = null;
  let popped = '';
  const today = () => (v?.on ? v.got[v.i] : null);
  const setChip = () => {
    const on = !!v?.on && today() == null;
    if (!on) return chip && (chip.remove(), (chip = null));
    if (chip) return;
    chip = document.createElement('button');
    chip.type = 'button';
    chip.className = 'xev-chip tip-glow';
    chip.textContent = t('🧧 領紅包');
    chip.addEventListener('click', popup);
    document.getElementById('ui').append(chip);
  };
  const daysHtml = () => `<div class="hb-days">${HB_NAMES.map((n, i) => `<span class="${i === v.i ? 'on' : ''}">${t(n)}<br>${v.got[i] ?? (i < v.i ? '－' : '？')}</span>`).join('')}</div>`;
  function popup() {
    if (!v?.on) return;
    const name = t(HB_NAMES[v.i]);
    if (today() != null) return;
    modal.open(t('🧧 {day}快樂！', { day: name }), `<div class="hb-c"><div class="dex-note">${t('你有一包壓歲錢，按一下打開')}</div><button type="button" class="hb-env" id="hb-env" aria-label="${t('打開紅包')}"><i>福</i></button>${daysHtml()}</div>`, (body) => {
      body.querySelector('#hb-env').addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        const r = await net.request('cnyOpen');
        if (r?.on != null) v = { ...v, ...r };
        setChip();
        if (!r?.ok) return modal.close(), hud.toast(r?.reason === 'have' ? t('今天的壓歲錢已經領過了') : t('沒領到，再試一次吧'));
        audio.sfx('bell');
        body.innerHTML = `<div class="hb-c"><div class="hb-env open"><i>福</i></div><div class="hb-gain">+${r.gain} 🌰</div><div class="dex-note">${v.i < 6 ? t('明天再來，還有一包') : t('祝你一整年都順順利利')}</div>${daysHtml()}<button type="button" class="mini-btn" id="hb-bai">${t('🙇 去跟好友拜年，各得 {n} 🌰', { n: BAI.gain })}</button></div>`;
        body.querySelector('#hb-bai').addEventListener('click', openFriends);
      });
    });
  }
  /** 每日簽到、其他視窗先看完，再跳紅包 */
  const popWhenFree = (left = 200) => {
    if (!v?.on || today() != null || left <= 0) return;
    if (document.getElementById('login-card') || modal.isOpen) return void setTimeout(popWhenFree, 1500, left - 1);
    popup();
  };
  let askDay = '';
  const dayNow = () => new Date(Date.now() + 8 * 3600e3).toISOString().slice(0, 10); // 台北日期
  const refresh = async () => {
    const r = await net.request('cnyInfo');
    if (!r?.ok) return;
    askDay = dayNow();
    v = r;
    setChip();
    if (v.on && today() == null && popped !== askDay) (popped = askDay), setTimeout(() => afterKid(60, popWhenFree), 4000);
    if (v.god && !v.lot) say(t('🧧 今天初五，熊老闆扮成財神在營火廣場！去找他抽一支好運籤'), 7000);
  };
  // 連上線問一次；開著過半夜，換日再問一次（除夕 0 點先放煙火，晚 5 分鐘再跳紅包）
  setInterval(() => {
    if (!net.online) return;
    if (askDay === dayNow()) return;
    if (askDay && new Date(Date.now() - 5 * 60e3 + 8 * 3600e3).toISOString().slice(0, 10) !== dayNow()) return;
    refresh();
  }, 5000);
  net.on('cnyBai', ({ name, gain }) => {
    audio.sfx('bell');
    say(t('🧧 {name} 跟你拜年，你們各得 {n} 🌰！', { name, n: gain }), 5000);
    if (v?.on) (v.left = Math.max(0, v.left - 1)), net.request('cnyInfo').then((r) => r?.ok && (v = r));
  });

  // ---------- 🧧 煙火時天上飄下來的紅包（一次畫完） ----------
  const N = lowFx ? 24 : 48;
  const rain = new THREE.InstancedMesh(new THREE.BoxGeometry(0.2, 0.29, 0.02), new THREE.MeshStandardMaterial({ color: 0xe0382c, roughness: 0.6, emissive: 0x6a120c }), N);
  rain.frustumCulled = false;
  rain.visible = false;
  scene.add(rain);
  const seeds = Array.from({ length: N }, (_, i) => ({ a: i * 2.4, r: 2.5 + ((i * 7) % 10), p: (i * 0.618) % 1, s: 0.8 + ((i * 3) % 5) * 0.12 }));
  const M = new THREE.Object3D();
  let until = 0;
  net.on('nyShow', ({ id, ms }) => id === HB_SHOW.id && (until = performance.now() + Math.min(ms, 180000)));

  return {
    get v() {
      return v;
    },
    refresh,
    /** 好友密頻頁：拜年按鈕 */
    baiBtn: (hid) => (!v?.on ? '' : `<button type="button" class="mini-btn" id="dm-bai" ${v.who.includes(hid) ? 'disabled' : ''}>${v.who.includes(hid) ? t('🧧 拜過年了') : t('🧧 拜年')}</button>`),
    bindBai(body, hid, name, done) {
      body.querySelector('#dm-bai')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        const r = await net.request('cnyBai', { hid });
        if (!r?.ok) {
          const why = { again: t('你們今年已經拜過年了'), full: t('今天跟 {n} 位好友拜過年了，明天再來', { n: BAI.day }), full2: t('{name} 今天拜年拜滿了，明天再找他', { name }), net: t('你們在同一個網路，不能互相拜年領松果') };
          return say(why[r?.reason] ?? t('沒有成功，再試一次'), 4000);
        }
        v = { ...v, ...r };
        audio.sfx('bell');
        say(t('🧧 跟 {name} 互相拜年，各得 {n} 🌰！今天還能跟 {left} 位拜年', { name, n: r.gain, left: r.left }), 5000);
        done();
      });
    },
    friendNote: () => (v?.on ? `<div class="dex-note">${t('🧧 點好友可以拜年，各得 {n} 🌰（今天還能跟 {left} 位）', { n: BAI.gain, left: v.left })}</div>` : ''),
    /** 初五：熊老闆視窗最上面的好運籤 */
    get god() {
      return !!v?.god;
    },
    godHtml() {
      if (!v?.god) return '';
      const x = v.lot && LOTS.find((q) => q.k === v.lot.k);
      return `<div class="hb-god">${x ? `<b>${v.lot.lv === 2 ? t('🎋 今年好運籤：大吉') : t('🎋 今年好運籤：吉')}</b>${t(x.zh)}<br><small>${BUFFS[x.k].icon} ${t('1 小時：{fx}', { fx: t(BUFFS[x.k].desc) })}</small>` : `<b>${t('🧧 財神熊老闆：「恭喜發財！」')}</b><button type="button" class="mini-btn" id="hb-lot">${t('🎋 抽今年好運籤')}</button>`}</div>`;
    },
    bindGod(body, redraw) {
      body.querySelector('#hb-lot')?.addEventListener('click', async (e) => {
        e.currentTarget.disabled = true;
        const r = await net.request('cnyLot');
        if (!r?.ok) return hud.toast(r?.reason === 'far' ? t('再靠近一點') : t('沒有成功，再試一次'));
        v = { ...v, ...r };
        setBuff(r.buff);
        audio.sfx('bell');
        redraw();
      });
    },
    update(time) {
      const on = until > performance.now() && roomOf() === 'forest_main';
      rain.visible = on;
      if (!on) return;
      seeds.forEach((s, i) => {
        const p = (time * 0.11 * s.s + s.p) % 1;
        M.position.set(Math.sin(s.a) * s.r + Math.sin(time + i) * 0.4, 9 - p * 9, Math.cos(s.a) * s.r + Math.cos(time * 0.8 + i) * 0.4);
        M.rotation.set(Math.sin(time * 1.3 + i) * 0.6, time * 0.9 + i, Math.cos(time * 1.1 + i) * 0.5);
        const near = M.position.distanceTo(camera.position); // 太靠近鏡頭的不畫，才不會一大片擋住
        M.scale.setScalar(near < 3.5 ? 0 : Math.min(1, p * 8, (1 - p) * 8));
        M.updateMatrix();
        rain.setMatrixAt(i, M.matrix);
      });
      rain.instanceMatrix.needsUpdate = true;
    },
  };
}
