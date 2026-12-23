import { t } from '../i18n/i18n.js';
import { CT_THEME_BY_ID, CT_COST, CT_VOTES, CT_POSES, CT_FIRST, ctPhase, ctToday } from '../game/contest.js';

/**
 * 👗 營地穿搭比賽・畫面（作者 12/23 看過模擬圖）。規則 game/contest.js、伺服器 server/handlers/contest.js、舞台 rooms/contestStage.js
 *   走到營火廣場的舞台按 E → 看現在到哪一段，打開對應的畫面
 *   照片都是自己手機現場畫的（伺服器只給「穿了什麼＋姿勢」），手指左右滑可以看背面
 */
const CSS = `
.ct { text-align: center; }
.ct-h { font-size: 19px; font-weight: 700; line-height: 1.5; }
.ct-card { display: flex; align-items: center; gap: 14px; width: 100%; margin-top: 10px; padding: 14px 16px; border: 2px solid rgba(255,220,170,.18); border-radius: 16px; background: rgba(255,245,230,.08); color: inherit; font: inherit; text-align: left; cursor: pointer; }
.ct-card i { font-style: normal; font-size: 34px; }
.ct-card b { display: block; font-size: 17px; }
.ct-card small { opacity: .8; font-size: 14px; }
.ct-card.on { border-color: #f0a050; background: rgba(240,160,80,.2); }
.ct-pic { display: block; width: 100%; max-width: 260px; margin: 10px auto 0; aspect-ratio: 4 / 5; border-radius: 18px; background: linear-gradient(#f6e6d3 62%, #ecd0ac); touch-action: pan-y; cursor: grab; }
.ct-two { display: grid; grid-template-columns: 1fr 1fr; gap: 12px; margin-top: 10px; }
.ct-two .ct-pic { margin: 0; border-radius: 18px 18px 0 0; }
.ct-btn { display: block; width: 100%; margin-top: 12px; padding: 14px; border: 0; border-radius: 16px; background: #e8934f; color: #fff; font: inherit; font-size: 17px; font-weight: 700; cursor: pointer; }
.ct-btn:disabled { opacity: .5; }
.ct-two .ct-btn { margin: 0; border-radius: 0 0 18px 18px; }
.ct-btn.alt { background: rgba(255,245,230,.14); color: inherit; }
.ct-pose { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
.ct-pose button { padding: 11px 4px; border: 2px solid transparent; border-radius: 13px; background: rgba(255,245,230,.12); color: inherit; font: inherit; font-size: 15px; cursor: pointer; }
.ct-pose .on { border-color: #f0a050; background: rgba(240,160,80,.22); }
.ct-top { display: grid; grid-template-columns: repeat(3, 1fr); gap: 8px; margin-top: 12px; }
.ct-top .ct-pic { border-radius: 14px; margin: 0; }
.ct-top b { display: block; margin-top: 6px; font-size: 14px; overflow-wrap: anywhere; }
.ct-top small { font-size: 22px; line-height: 1.3; }
.ct-bdg { display: inline-block; margin: 6px 4px 0; padding: 4px 10px; border-radius: 12px; background: rgba(255,245,230,.12); font-size: 14px; }
.ct-flash { animation: ctflash .5s ease-out; }
@keyframes ctflash { from { filter: brightness(3); } to { filter: none; } }
`;
const MEDAL = ['🥇', '🥈', '🥉'];
const md = (d) => (d ? `${Number(d.slice(5, 7))}/${Number(d.slice(8, 10))}` : '');
const mon = (ym) => Number(String(ym).slice(5));

/** foxOf(f, ot, oc, 姿勢)：做一隻角色；paint(角色, canvas, 角度)：畫到畫布上；drop(角色)：丟掉 */
export function initContest({ net, hud, audio, modal, stage, foxOf, meFox, paint, drop, basket, setBasket, canMake, tipOnce, afterKid, goStage }) {
  const css = document.createElement('style');
  css.textContent = CSS;
  document.head.appendChild(css);
  const nameOf = (id) => t(CT_THEME_BY_ID[id]?.zh ?? '');
  const themeTxt = (id) => `${CT_THEME_BY_ID[id]?.icon ?? '👗'} ${nameOf(id)}`;

  // ---------- 🖼️ 照片：手指左右滑轉角度；換畫面就把角色丟掉，不留在記憶體 ----------
  let live = [];
  let seq = 0; // 換了畫面，還沒畫完的就不要畫
  const clearPics = () => {
    seq++;
    for (const x of live) drop(x.fox);
    live = [];
  };
  function bindPic(cv, make, yaw = 0.35) {
    cv.width = 320;
    cv.height = 400;
    const S = { fox: make(), yaw };
    live.push(S);
    const draw = () => live.includes(S) && paint(S.fox, cv, S.yaw);
    let px = null;
    let raf = 0;
    cv.addEventListener('pointerdown', (e) => ((px = e.clientX), cv.setPointerCapture?.(e.pointerId)));
    cv.addEventListener('pointermove', (e) => {
      if (px == null) return;
      S.yaw -= (e.clientX - px) * 0.018;
      px = e.clientX;
      if (!raf) raf = requestAnimationFrame(() => ((raf = 0), draw()));
    });
    for (const ev of ['pointerup', 'pointercancel']) cv.addEventListener(ev, () => (px = null));
    draw();
    return {
      set(mk) {
        drop(S.fox);
        S.fox = mk();
        draw();
      },
    };
  }
  /** 打開一頁；關掉視窗或換到別頁時，角色一起丟掉 */
  function page(title, html, bind) {
    clearPics();
    modal.open(title, `<div class="ct">${html}</div>`, (box) => {
      bind?.(box);
      const my = seq;
      const iv = setInterval(() => {
        if (my !== seq) return clearInterval(iv);
        if (box.isConnected && modal.isOpen) return;
        clearInterval(iv);
        clearPics();
      }, 800);
    });
  }
  const note = (s) => `<div class="dex-note">${s}</div>`;
  const badges = (r) => (r.badges?.length ? `${note(t('🎀 我參加過的'))}${r.badges.map(([ym, th]) => `<span class="ct-bdg">${CT_THEME_BY_ID[th]?.icon ?? '👗'} ${ym.replace('-', '/')}</span>`).join('')}` : '');
  const TITLE = () => t('👗 營地穿搭比賽');
  const fail = (r) => hud.toast(r?.reason === 'later' ? t('這一段剛好結束了，再打開一次看看') : t('沒有成功，再試一次'));

  // ---------- 🗳️ 票選主題 ----------
  function themePage(r) {
    page(
      TITLE(),
      `<div class="ct-h">${t('{m} 月要比什麼主題？', { m: mon(r.ym) })}</div>${note(t('每人一票，投到 {d}；結束前都可以改', { d: md(r.until) }))}
      ${r.opts.map((id, k) => `<button type="button" class="ct-card ${r.my === k ? 'on' : ''}" data-k="${k}"><i>${CT_THEME_BY_ID[id].icon}</i><span><b>${nameOf(id)}</b><small>${t(CT_THEME_BY_ID[id].hint)}</small></span></button>`).join('')}
      <div class="dex-note" style="margin-top:12px">${r.my == null ? t('點一個你喜歡的') : t('✅ 投好了！{d} 開始用這個主題報名', { d: `${mon(r.ym)}/1` })}</div>${badges(r)}`,
      (box) => {
        for (const b of box.querySelectorAll('[data-k]'))
          b.addEventListener('click', async () => {
            const k = Number(b.dataset.k);
            if (k === r.my) return;
            const a = await net.request('ctTheme', { k });
            if (!a?.ok) return fail(a);
            audio.sfx('ding');
            if (box.isConnected && modal.isOpen) themePage({ ...r, my: k });
          });
      },
    );
  }

  // ---------- 📷 拍照報名 ----------
  function joinPage(r, again = false) {
    const need = CT_COST[0].n;
    const head = `<div class="ct-h">${t('主題：{x}', { x: themeTxt(r.th) })}</div>`;
    if (r.me && !again) {
      page(
        TITLE(),
        `${head}<canvas class="ct-pic"></canvas>${note(t('✅ 報名好了！現在換衣服也不會影響這張照片'))}${note(t('{d} 開始投票，目前 {n} 人參加', { d: `${mon(r.ym)}/8`, n: r.n }))}
        <button type="button" class="ct-btn alt">${t('📷 換一套重拍（野花 {n} 朵）', { n: need })}</button>${badges(r)}`,
        (box) => {
          bindPic(box.querySelector('canvas'), () => foxOf(r.me.f, r.me.ot, r.me.oc, CT_POSES[r.me.p][0]));
          box.querySelector('.ct-btn').addEventListener('click', () => joinPage(r, true));
        },
      );
      return;
    }
    let p = r.me?.p ?? 0;
    const ok = canMake(basket(), CT_COST);
    page(
      TITLE(),
      `${head}${note(t('照你現在的穿搭拍，報名到 {d}・目前 {n} 人參加', { d: md(r.until), n: r.n }))}<canvas class="ct-pic"></canvas>
      <div class="ct-pose">${CT_POSES.map(([, ic, zh], k) => `<button type="button" data-p="${k}" class="${k === p ? 'on' : ''}">${ic} ${t(zh)}</button>`).join('')}</div>
      <button type="button" class="ct-btn" ${ok ? '' : 'disabled'}>${t('📷 拍照報名（野花 {n} 朵）', { n: need })}</button>
      ${ok ? '' : note(t('野花不夠，到迷霧森林摘幾朵再來'))}${note(t('想換衣服：到「🎒 背包 → 👕 衣櫃」搭好再回來'))}${badges(r)}`,
      (box) => {
        const pic = bindPic(box.querySelector('canvas'), () => meFox(CT_POSES[p][0]));
        for (const b of box.querySelectorAll('[data-p]'))
          b.addEventListener('click', () => {
            p = Number(b.dataset.p);
            for (const x of box.querySelectorAll('[data-p]')) x.classList.toggle('on', x === b);
            pic.set(() => meFox(CT_POSES[p][0]));
          });
        const go = box.querySelector('.ct-btn');
        go.addEventListener('click', async () => {
          go.disabled = true;
          const a = await net.request('ctJoin', { p });
          if (!a?.ok) {
            go.disabled = false;
            return a?.reason === 'bare' ? hud.toast(t('先穿一件造型再來拍，到「🎒 背包 → 👕 衣櫃」搭配')) : a?.reason === 'need' ? hud.toast(t('野花不夠，到迷霧森林摘幾朵再來')) : fail(a);
          }
          setBasket(a.basket);
          audio.sfx('bell');
          if (!box.isConnected || !modal.isOpen) return hud.toast(t('📷 拍好了，報名成功！'));
          const b = `${r.ym}|${r.th}`;
          joinPage({ ...r, me: a.me, n: a.n, badges: r.badges.some((x) => x.join('|') === b) ? r.badges : [...r.badges, [r.ym, r.th]] });
          document.querySelector('.ct canvas')?.classList.add('ct-flash');
        });
      },
    );
  }

  // ---------- 🗳️ 投票 ----------
  async function votePage(r, a = null) {
    a ??= await net.request('ctPair', {});
    if (!a?.ok) return fail(a);
    const head = `<div class="ct-h">${t('哪一套更像「{x}」？', { x: nameOf(r.th) })}</div>`;
    const end = t('{d} 公布前 3 名，會站上舞台', { d: `${mon(r.ym)}/12` });
    if (!a.pair)
      return page(TITLE(), `${head}${note(a.none ? (r.n < 2 ? t('這次參加的人還不夠，沒有可以比的') : t('每一組你都看過了，謝謝你！')) : t('今天的 {n} 次投完了，明天再來', { n: CT_VOTES }))}${note(end)}${r.me ? '<canvas class="ct-pic"></canvas>' + note(t('這是你參加的那一套')) : ''}${badges(r)}`, (box) => {
        const cv = box.querySelector('canvas');
        if (cv) bindPic(cv, () => foxOf(r.me.f, r.me.ot, r.me.oc, CT_POSES[r.me.p][0]));
      });
    page(
      TITLE(),
      `${head}${note(t('今天還能投 {n} 次・名字投完才公布', { n: a.left }))}
      <div class="ct-two">${[0, 1].map((k) => `<div><canvas class="ct-pic"></canvas><button type="button" class="ct-btn" data-k="${k}">${k ? t('選右邊') : t('選左邊')}</button></div>`).join('')}</div>
      <button type="button" class="ct-btn alt" data-skip>${t('兩套都喜歡，換一組')}</button>${note(t('左右滑照片，可以看背面'))}`,
      (box) => {
        box.querySelectorAll('canvas').forEach((cv, i) => bindPic(cv, () => foxOf(a.pair[i].f, a.pair[i].ot, a.pair[i].oc, CT_POSES[a.pair[i].p][0]), i ? -0.25 : 0.35));
        const bs = [...box.querySelectorAll('button')];
        const go = async (ev, d) => {
          for (const b of bs) b.disabled = true;
          const x = await net.request(ev, d);
          if (!box.isConnected || !modal.isOpen) return;
          if (!x?.ok) return fail(x), bs.forEach((b) => (b.disabled = false));
          votePage(r, x);
        };
        for (const b of box.querySelectorAll('[data-k]')) b.addEventListener('click', () => (audio.sfx('ding'), go('ctVote', { k: Number(b.dataset.k) })));
        box.querySelector('[data-skip]').addEventListener('click', () => go('ctPair', { skip: 1 }));
      },
    );
  }

  // ---------- 🏆 前 3 名 ----------
  function showPage(r) {
    const nx = ctPhase(ctToday()).ph === 'rest' ? t('{d} 開始票選下一場的主題', { d: md(r.next) }) : t('前 3 名在舞台上展示到 {d}', { d: md(r.until) });
    if (!r.top?.length) return page(TITLE(), `${note(t('這一場沒有人參加，下一場一起來玩'))}${note(nx)}${badges(r)}`);
    page(
      TITLE(),
      `<div class="ct-h">${t('「{x}」前 3 名', { x: nameOf(r.th) })}</div>${note(t('這一場有 {n} 人參加', { n: r.n }))}
      <div class="ct-top">${r.top.map((x, i) => `<div><small>${MEDAL[i]}</small><canvas class="ct-pic"></canvas><b data-n="${i}"></b></div>`).join('')}</div>${note(nx)}${badges(r)}`,
      (box) => {
        r.top.forEach((x, i) => (box.querySelector(`[data-n="${i}"]`).textContent = x.n));
        box.querySelectorAll('canvas').forEach((cv, i) => bindPic(cv, () => foxOf(r.top[i].f, r.top[i].ot, r.top[i].oc, CT_POSES[r.top[i].p][0])));
      },
    );
  }

  const PAGE = { theme: themePage, join: joinPage, vote: votePage, show: showPage, rest: showPage };
  let tip = null; // 「帶我去」那則小提示：已經走到舞台就收掉，不要蓋在畫面上
  async function open() {
    tip?.remove();
    tip = null;
    const r = await net.request('ctInfo', {});
    if (!r?.ok) return hud.toast(t('沒有成功，再試一次'));
    dress(r);
    if (r.ph === 'off') return hud.toast(t('👗 {m} 月開始比穿搭，再等一下', { m: mon(CT_FIRST) }));
    PAGE[r.ph]?.(r);
  }

  // ---------- 🎭 舞台：牌子、前 3 名站上台、換段的時候說一聲 ----------
  const SIGN = {
    theme: (r) => t('👗 票選下一場主題・到 {d}', { d: md(r.until) }),
    join: (r) => t('👗 主題：{x}・報名到 {d}', { x: nameOf(r.th), d: md(r.until) }),
    vote: (r) => t('🗳️ {x}・投票到 {d}', { x: nameOf(r.th), d: md(r.until) }),
    show: (r) => t('🏆 {x}・前 3 名', { x: nameOf(r.th) }),
  };
  function dress(r) {
    const s = stage();
    if (!s) return;
    s.setSign(SIGN[r.ph]?.(r) ?? t('👗 穿搭舞台'));
    const top = r.ph === 'show' ? (r.top ?? []) : [];
    s.setShow(top.length ? `${r.ym}|${top.length}` : '', top.map((x, i) => ({ make: () => foxOf(x.f, x.ot, x.oc, CT_POSES[x.p][0]), label: `${MEDAL[i]} ${x.n}` })));
  }
  const SAY = {
    theme: () => t('👗 下個月的穿搭比賽要比什麼？到營火廣場的舞台投一票'),
    join: (r) => t('👗 穿搭比賽開始報名！主題「{x}」，穿好到營火廣場的舞台拍照', { x: nameOf(r.th) }),
    vote: () => t('🗳️ 穿搭比賽開始投票，到營火廣場的舞台選你喜歡的'),
    show: () => t('🏆 穿搭比賽前 3 名出爐，站在營火廣場的舞台上'),
  };
  let last = '';
  async function sync() {
    const P = ctPhase(ctToday());
    const k = `${P.ph}|${P.ym}`;
    if (P.ph === 'off' || !net.online || k === last) return;
    const r = await net.request('ctInfo', {});
    if (!r?.ok || r.ph === 'off') return;
    last = `${r.ph}|${r.ym}`;
    dress(r);
    if (r.won) return void afterKid(8, () => hud.toast(t('🏆 恭喜！你的穿搭拿到第 {n} 名，專屬稱號放進稱號櫃了', { n: r.won }), 8000)?.classList?.add('wrap'));
    if (!SAY[r.ph] || (r.ph === 'show' && !r.top?.length)) return;
    // 每一段只說一次，附「帶我去」
    afterKid(40, () => {
      try {
        const key = `cc_ct_${last}`;
        if (localStorage.getItem(key)) return;
        localStorage.setItem(key, '1');
      } catch {
        return;
      }
      const el = hud.toast(SAY[r.ph](r), 9000);
      if (!el) return;
      tip = el;
      el.classList.add('wrap');
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'toast-btn';
      b.textContent = t('👉 帶我去');
      b.addEventListener('click', () => (el.remove(), goStage()));
      el.append(b);
    });
  }
  net.on('joined', () => setTimeout(sync, 6000));
  setInterval(sync, 30000);
  return { open, sync };
}
