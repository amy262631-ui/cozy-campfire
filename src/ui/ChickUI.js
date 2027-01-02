/**
 * 🐣 帳篷裡的小雞：前端接線（規則 game/chick.js、伺服器 handlers/chick.js、畫面 rooms/homeChick.js）
 *   main.js 只呼叫一次 setupChick(...)
 */
import { t } from '../i18n/i18n.js';
import { CK_GROW, CK_NAME, CK_WEAR, ckFood, ckLook } from '../game/chick.js';
import { ckSize } from '../rooms/homeChick.js';
import { petOn, petOff } from '../player/holdPet.js';

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function setupChick({ net, hud, audio, actions, player, remotes, modal, popEmoji, home, inHome, getBasket, setBasket, myHome, pic }) {
  let busy = false;
  let holder = ''; // 誰抱著：''＝沒有、'me'、別人的連線編號
  let beat = 0;
  const ck = () => (inHome() ? home().home?.ck : null);
  const mine = () => !!home().mine;
  const name = (c) => c.nm || t('小雞');

  // ---------- 抱起來、放下 ----------
  const chip = document.createElement('button');
  chip.type = 'button';
  chip.className = 'xev-chip';
  chip.hidden = true;
  chip.textContent = t('🐣 放下小雞');
  (document.getElementById('ui') ?? document.body).append(chip);
  chip.addEventListener('click', () => down());
  const foxOf = (id) => (id === 'me' ? player.character : remotes.get(id)?.character);
  function hold(id) {
    const c = ck();
    if (!c) return;
    drop();
    const fox = foxOf(id);
    if (!fox) return;
    holder = id;
    petOn(fox, ckLook(c), ckSize(c));
    home().chick.hold(true);
    chip.hidden = id !== 'me';
  }
  function drop() {
    if (!holder) return;
    petOff(foxOf(holder));
    holder = '';
    chip.hidden = true;
    home().chick.hold(false);
  }
  function down() {
    if (holder !== 'me') return;
    const p = player.position;
    const a = player.character?.root?.rotation?.y ?? 0;
    drop();
    home().chick.put(p.x + Math.sin(a) * 0.7, p.z + Math.cos(a) * 0.7);
    net.socket?.emit('chickHold', { on: 0 });
    audio.sfx('tap');
  }
  net.on('chickHold', ({ id, on } = {}) => {
    if (!inHome()) return;
    if (on) return void (holder !== id && hold(id));
    if (holder !== id) return;
    const p = remotes.get(id)?.group?.position;
    drop();
    if (p) home().chick.put(p.x + 0.5, p.z + 0.5);
  });
  net.on('chickGot', ({ home: h } = {}) => {
    if (h) myHome(h);
    audio.sfx('daikichi');
    popEmoji('🐣');
    hud.toast(h?.tent ? t('🐣 你也分到一隻小雞！牠已經在你的帳篷裡等你了') : t('🐣 你也分到一隻小雞！買了帳篷，牠就會住進去'), 7000);
  });

  // ---------- 摸、餵、取名字 ----------
  function pet() {
    home().chick.cheer();
    popEmoji('💛');
    audio.sfx('bell');
    hud.toast(pick([t('🐣 啾啾！牠瞇起眼睛蹭蹭你'), t('🐣 好蓬好軟'), t('🐣 啾～牠跳了好幾下')]), 2500);
  }
  async function feed() {
    if (busy) return;
    if (!ckFood(getBasket())) return hud.toast(t('🥕 身上沒有菜。門口的小菜園種的菜都可以餵牠'), 3500);
    busy = true;
    const r = await net.request('chickFeed').catch(() => null);
    busy = false;
    if (!r?.ok) return hud.toast(r?.reason === 'fed' ? t('🐣 牠今天吃飽了') : t('沒有成功，再試一次'), 2500);
    setBasket(r.basket);
    myHome(r.home);
    home().chick.cheer(3);
    popEmoji('🥕');
    audio.sfx('catch');
    const n = r.home.ck.n;
    if (n === CK_GROW) return setTimeout(grow, 1600), hud.toast(t('🎉 小雞長大了！'), 4000);
    hud.toast(n < CK_GROW ? t('🐣 吃得好香！再餵 {n} 天就長大了', { n: CK_GROW - n }) : t('🐣 吃得好香！牠拍拍翅膀謝謝你'), 3500);
  }
  /** 長大：選一樣戴的東西（選了不能換，所以要再按一次確定） */
  function grow() {
    let sel = '';
    const draw = (el) => {
      el.innerHTML = `<div class="ck-ui"><p>${t('牠長大了！幫牠選一樣戴的東西，選了就不能換')}</p><div class="ck-wear">${CK_WEAR.map((x) => `<button type="button" data-w="${x.id}" class="${sel === x.id ? 'on' : ''}"><img src="${pic(x.id)}" alt=""><span>${t(x.zh)}</span></button>`).join('')}</div>
        <button type="button" class="mini-btn eg-go" data-ok ${sel ? '' : 'disabled'}>${sel ? t('就選{x}', { x: t(CK_WEAR.find((x) => x.id === sel).zh) }) : t('先點一個')}</button></div>`;
      el.querySelectorAll('[data-w]').forEach((b) => b.addEventListener('click', () => ((sel = b.dataset.w), audio.sfx('tap'), draw(el))));
      el.querySelector('[data-ok]').addEventListener('click', async () => {
        if (busy || !sel) return;
        busy = true;
        const r = await net.request('chickWear', { w: sel }).catch(() => null);
        busy = false;
        if (!r?.ok) return hud.toast(t('沒有成功，再試一次'), 2500);
        myHome(r.home);
        modal.close();
        audio.sfx('daikichi');
        home().chick.cheer(3);
        hud.toast(t('🐣 好適合牠！'), 3000);
      });
    };
    modal.open(t('🎉 小雞長大了'), '<div data-ck></div>', (el) => draw(el.querySelector('[data-ck]')));
  }
  function open() {
    const c = ck();
    if (!c) return;
    if (!mine()) return pet();
    if (c.n >= CK_GROW && !c.w) return grow();
    const f = ckFood(getBasket());
    audio.sfx('tap');
    const note = c.fed ? t('🐣 牠今天吃飽了') : f ? t('餵 1 份{icon}{name}（你有 {n} 份）', { icon: f.icon, name: t(f.zh), n: getBasket()[f.id] }) : t('🥕 身上沒有菜。門口的小菜園種的菜都可以餵牠');
    modal.open(
      `🐣 ${esc(name(c))}`,
      `<div class="ck-ui"><img class="ck-pic" src="${pic(ckLook(c))}" alt="">
        ${c.w ? '' : `<div class="sq-camp"><span style="width:${Math.min(100, (c.n / CK_GROW) * 100)}%"></span><em>${t('餵了 {n}／{m} 天，滿了就長大', { n: c.n, m: CK_GROW })}</em></div>`}
        <div class="hen-name"><input type="text" maxlength="${CK_NAME}" value="${esc(c.nm)}" placeholder="${t('幫牠取個名字')}"><button type="button" class="mini-btn" data-nm>${t('💾 好')}</button></div>
        <div class="ck-btns"><button type="button" class="mini-btn" data-pet>${t('🤲 摸摸')}</button><button type="button" class="mini-btn" data-feed ${c.fed || !f ? 'disabled' : ''}>${t('🥕 餵牠')}</button><button type="button" class="mini-btn" data-hold>${t('🫶 抱起來')}</button></div>
        <small>${note}</small></div>`,
      (el) => {
        el.querySelector('[data-pet]').addEventListener('click', () => (modal.close(), pet()));
        el.querySelector('[data-feed]').addEventListener('click', () => (modal.close(), feed()));
        el.querySelector('[data-hold]').addEventListener('click', () => {
          modal.close();
          hold('me');
          net.socket?.emit('chickHold', { on: 1 });
          audio.sfx('bell');
          hud.toast(t('🫶 抱起來了！可以走一走、坐著、拍照，離開帳篷牠會留在家裡'), 4500);
        });
        el.querySelector('[data-nm]').addEventListener('click', async () => {
          const r = await net.request('chickName', { nm: el.querySelector('.hen-name input').value }).catch(() => null);
          if (!r?.ok) return hud.toast(t('沒有成功，再試一次'), 2500);
          myHome(r.home);
          modal.close();
          hud.toast(r.home.ck.nm ? t('🐣 以後牠就叫「{n}」', { n: r.home.ck.nm }) : t('🐣 名字拿掉了'), 3000);
        });
      },
    );
  }
  const near = () => {
    if (busy || holder || actions.state !== 'free') return false;
    const c = ck();
    const q = c && home().chick.on ? home().chick.pos : null;
    return !!q && Math.hypot(player.position.x - q.x, player.position.z - q.z) < 1.05;
  };
  return {
    prompt: () => (near() ? t('<kbd>E</kbd> 🐣 {n}', { n: esc(name(ck())) }) : null),
    hint: () => (near() ? ['🐣', t('小雞')] : null),
    interact: () => near() && (open(), true),
    update(dt) {
      if (!holder) return;
      // 離開帳篷、抱著的人走了、睡了：小雞留在家裡
      if (!inHome() || !ck() || !foxOf(holder)) return drop();
      if (holder === 'me' && (beat += dt) > 8) (beat = 0), net.socket?.emit('chickHold', { on: 1 }); // 後來進門的人也看得到
    },
  };
}
