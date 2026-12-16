import { t } from '../i18n/i18n.js';
import { RP, RP_TITLE_BY_K, rpTitle, rpNextTitle } from '../game/redpack.js';
import { open1211 } from '../game/dailySpecial.js';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
/** 🧧 12/7 稱號：「👑 營地財神 JC」 */
const titled = (m) => (RP_TITLE_BY_K[m.tt] ? `${t(RP_TITLE_BY_K[m.tt].zh)} ` : '') + esc(m.name);

/**
 * 🧧 撒松果的畫面（作者 12/1）
 *   openDialog(info)  心願大樹「🧧 在大樹下撒松果」→ 輸入要撒幾顆
 *   onStart(msg)      有人撒了：上方「🧧 ○○ 要撒 100 顆！3、2、1」→ 下方大按鈕「🌰 搶！」狂按 8 秒
 *   onEnd(msg)        搶完：排行卡（自己搶到幾顆）
 * 參考手遊搶紅包：倒數＋一顆大按鈕，按的時候按鈕會彈一下、數字跳動
 */
export class RedPackUI {
  constructor({ modal, onSend, onTap, myId, onGo, inPlace, toast, onThank }) {
    this.modal = modal;
    this.onThank = onThank; // 💌 12/7 搶到的人謝謝金主
    this.toast = toast;
    this.onGo = onGo;
    this.inPlace = inPlace;
    this.onSend = onSend;
    this.onTap = onTap;
    this.myId = myId;
    document.getElementById('ui').insertAdjacentHTML(
      'beforeend',
      `<div class="rp-call" id="rp-call" hidden></div>
       <div class="rp-banner" id="rp-banner" hidden></div>
       <div class="rp-grab" id="rp-grab" hidden>
         <div class="rp-time"><i></i></div>
         <button type="button" class="rp-btn" id="rp-btn">${t('🌰 搶！')}<small id="rp-count">0</small></button>
         <div class="rp-note" id="rp-note"></div>
       </div>
       <div class="rp-result" id="rp-result" hidden></div>`,
    );
    this.banner = document.getElementById('rp-banner');
    this.call = document.getElementById('rp-call');
    this.call.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.call.addEventListener('click', (e) => {
      if (e.target.closest('[data-rpgo]')) this.onGo?.();
      if (e.target.closest('[data-rpx]')) this.call.hidden = true;
    });
    this.grab = document.getElementById('rp-grab');
    this.btn = document.getElementById('rp-btn');
    this.countEl = document.getElementById('rp-count');
    this.noteEl = document.getElementById('rp-note');
    this.result = document.getElementById('rp-result');
    this.result.addEventListener('pointerdown', (e) => e.stopPropagation());
    this.result.addEventListener('click', async (e) => {
      const b = e.target.closest('[data-rpthx]');
      if (!b || b.disabled) return;
      b.disabled = true;
      const r = await this.onThank?.(b.dataset.rpthx);
      b.textContent = r?.ok ? t('💌 已經謝謝了') : t('太晚了，下次早點按');
      clearTimeout(this._rh);
      this._rh = setTimeout(() => (this.result.hidden = true), 2500);
    });
    this.pack = null;
    this.pending = 0;
    this.taps = 0;
    const tap = (e) => {
      e?.preventDefault?.();
      e?.stopPropagation?.();
      if (!this.pack) return;
      if (!this.canTap) {
        // 12/5 施工區 2：按了沒反應時一定要說原因
        const now = Date.now();
        if (now - (this._tipAt ?? 0) > 1500) {
          this._tipAt = now;
          const why = this.whyNot === 'self' ? t('這包是你撒的，看大家搶吧 🎉') : this.whyNot === 'far' ? t('要在營火旁才能搶，快過去！') : this.whyNot === 'new' ? t('連線中，等一下就能搶') : this.whyNot === 'done' ? t('時間到了，正在算大家搶到幾顆') : t('還沒開始，等倒數結束再按');
          this.toast?.(why);
        }
        return;
      }
      this.taps += 1;
      this.pending += 1;
      this.countEl.textContent = String(this.taps);
      this.btn.animate?.([{ transform: 'scale(0.9)' }, { transform: 'scale(1)' }], { duration: 120 }); // ⚡ 按一下彈一下（不讓整頁重算版面）
    };
    // 12/5 施工區 2：#ui 整層 pointer-events: none 會「繼承」到按鈕 → 手機、平板、滑鼠點了都沒反應（只有 F 有效）
    //   CSS 已把 .rp-grab／.rp-btn 設成 pointer-events: auto；這裡用 pointerdown 立刻算、擋掉往下傳（不會動到搖桿、鏡頭）
    this.btn.addEventListener('pointerdown', tap);
    for (const ev of ['pointerup', 'pointermove', 'touchstart', 'touchmove', 'click']) this.grab.addEventListener(ev, (e) => e.stopPropagation(), { passive: true });
    // 電腦：F 或空白鍵也能搶
    // 12/6 作者：站在營火旁按 F 一直在烤棉花糖（F 也是烤棉花糖、空白鍵是跳）→ 搶的時候用「最先收到」的方式攔下來，
    //   F／空白鍵只算搶松果，不會再傳給角色（按住不放的重複鍵也攔，不然會開始烤）；放開鍵也一起攔
    //   從公告、倒數就先攔（大家會提早按），搶完才放開
    const ours = (e) => (this.canTap || this.keyLock) && (e.code === 'KeyF' || e.code === 'Space') && !['INPUT', 'TEXTAREA'].includes(e.target?.tagName);
    window.addEventListener(
      'keydown',
      (e) => {
        if (!ours(e)) return;
        e.stopImmediatePropagation();
        if (e.repeat || !this.canTap) return e.preventDefault(); // 倒數 3、2、1 時先按的：不算、也不會去烤棉花糖
        tap(e);
      },
      true,
    );
    window.addEventListener('keyup', (e) => ours(e) && e.stopImmediatePropagation(), true);
    this.timer = setInterval(() => {
      if (this.pending && this.pack) {
        this.onTap?.(this.pack.id, this.pending);
        this.pending = 0;
      }
    }, 400);
  }

  get busy() {
    return !!this.pack;
  }

  /** 輸入要撒幾顆 */
  openDialog(info) {
    const tot = info.tot ?? 0;
    const why = info.open === false
      ? t('🗓️ 12/4 才開放喔')
      : !info.room
      ? t('要在營火廣場的心願大樹下才能撒')
      : !info.acc
        ? t('要先建立存檔帳號（「👤 存檔」）才能撒')
        : info.age < RP.ageMin
          ? t('來營地滿 {n} 天就能撒囉', { n: RP.ageMin })
          : info.used
            ? t('今天已經撒滿 {n} 顆了，明天再來', { n: RP.dayMax })
            : info.busy
              ? t('這裡正在搶別人的松果，等一下再撒')
              : info.others < RP.needOthers
                ? t('這裡現在沒有別人，等有人來再撒')
                : info.pc < RP.min
                  ? t('松果不夠喔 🌰')
                  : '';
    const max = Math.min(RP.max, info.pc ?? 0, info.left ?? RP.dayMax); // 🧧 12/16 每天最多撒 900 顆
    const start = Math.max(RP.min, Math.min(100, max));
    this.modal.open(
      t('🧧 撒松果'),
      `<div class="rp-dlg">
        <div class="rp-lead">${t('在心願大樹下撒松果，營火旁的大家狂按來搶！')}</div>
        <div class="rp-here">👥 ${t('現在營火旁有 {n} 個人', { n: info.others ?? 0 })}・${t('營地裡 {n} 人', { n: info.chan ?? 0 })}　🌰 ${t('你有 {n} 顆', { n: info.pc ?? 0 })}</div>
        ${
          why
            ? `<div class="rp-why">${why}</div>`
            : `<div class="rp-num"><button type="button" data-d="-10">−</button><input id="rp-n" type="number" inputmode="numeric" min="${RP.min}" max="${max}" value="${start}"><button type="button" data-d="10">＋</button></div>
               <div class="rp-quick">${[50, 100, 200, 300].map((v) => `<button type="button" data-v="${v}" ${v > max ? 'disabled' : ''}>${v}</button>`).join('')}</div>
               <button type="button" class="rp-go" id="rp-go">${t('🧧 撒出去')}</button>`
        }
        <ul class="rp-rules">
          <li>${t('按下去會先公告全營地：請大家 1 分鐘內到營火旁，時間到才開始撒')}</li>
          <li>${t('一次 {a}～{b} 顆，不限次數，每天最多撒 {n} 顆；照大家按的次數全部分完，沒有人搶才會退回給你', { a: RP.min, b: RP.max, n: RP.dayMax })}${info.left > 0 && info.left < RP.dayMax ? `・${t('今天還能撒 {n} 顆', { n: info.left })}` : ''}</li>
          <li>${t('撒完戴 1 小時「👑 金冠」，今天名字前面有 🧧')}</li>
          <li>${t('累積撒滿 {n} 顆，送永久的金冠（你已經撒了 {m} 顆）', { n: RP.permAt, m: tot })}</li>
        </ul>
        <div class="rp-bar"><i style="width:${Math.min(100, (tot / RP.permAt) * 100)}%"></i></div>
        ${open1211() ? this.#titleHtml(tot, info.ty ?? 0) : ''}
        ${info.wk?.length ? `<div class="rp-week">${t('🧧 這週大方的人：{names}', { names: info.wk.map(esc).join('、') })}</div>` : ''}
      </div>`,
      (body) => {
        const inp = body.querySelector('#rp-n');
        if (!inp) return;
        const clamp = (v) => Math.max(RP.min, Math.min(max, Math.floor(Number(v) || 0)));
        for (const b of body.querySelectorAll('[data-d]')) b.addEventListener('click', () => (inp.value = clamp(Number(inp.value) + Number(b.dataset.d))));
        for (const b of body.querySelectorAll('[data-v]')) b.addEventListener('click', () => (inp.value = clamp(b.dataset.v)));
        body.querySelector('#rp-go').addEventListener('click', () => {
          const n = clamp(inp.value);
          inp.value = n;
          this.onSend?.(n);
        });
      },
    );
  }

  /** 🧧 12/7 稱號：現在是什麼、下一個還差多少；收到幾次謝謝 */
  #titleHtml(tot, ty) {
    const now = rpTitle(tot);
    const next = rpNextTitle(tot);
    const a = now ? t('你的稱號：{t}', { t: t(now.zh) }) : '';
    const b = next ? t('再撒 {n} 顆變成「{t}」', { n: next.at - tot, t: t(next.zh) }) : '';
    const c = ty ? t('💌 已經收到 {n} 次謝謝', { n: ty }) : '';
    const line = [a, b].filter(Boolean).join('・');
    return line || c ? `<div class="rp-title-line">${line}${line && c ? '<br>' : ''}${c}</div>` : '';
  }

  /** 📢 有人要撒：全營地公告「○○ 要在營火區撒 N 顆松果，請 1 分鐘內抵達」＋倒數（作者 12/1） */
  onCall(m) {
    const mine = m.by === this.myId();
    const endAt = Date.now() + m.endsIn;
    this.callId = m.id;
    this.call.hidden = false;
    const draw = () => {
      const left = Math.max(0, Math.ceil((endAt - Date.now()) / 1000));
      const here = this.inPlace?.();
      this.call.innerHTML = `<div class="rp-c-txt"><b>${mine ? t('🧧 你要在營火區撒 {n} 顆松果！', { n: m.n }) : t('🧧 {name} 要在營火區撒 {n} 顆松果！', { name: titled(m), n: m.n })}</b>
        <span>${mine ? t('大家正在趕過來，時間到就開始') : here ? t('你已經在營火旁了，等一下就開搶') : t('請 1 分鐘內到營火旁')}</span></div>
        <div class="rp-c-time">${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}</div>
        ${here || mine ? '' : `<button type="button" class="rp-c-go" data-rpgo>${t('👉 去營火')}</button>`}
        <button type="button" class="rp-c-x" data-rpx aria-label="close">✕</button>`;
      if (left <= 0) clearInterval(this._ct);
    };
    draw();
    clearInterval(this._ct);
    this._ct = setInterval(draw, 1000);
  }

  /** 公告收起來（開始了、或自己不在營火旁） */
  endCall(id) {
    if (id && id !== this.callId) return;
    clearInterval(this._ct);
    this.call.hidden = true;
  }

  /** 有人撒了 */
  onStart(m) {
    this.endCall();
    this.result.hidden = true;
    this.pack = { id: m.id, by: m.by };
    this.taps = 0;
    this.pending = 0;
    this.countEl.textContent = '0';
    this.canTap = false;
    const mine = m.by === this.myId();
    this.keyLock = !mine; // 從公告到搶完：F／空白鍵都留給搶松果（自己撒的不用）
    const head = mine ? t('🧧 你撒了 {n} 顆松果！', { n: m.n }) : t('🧧 {name} 要撒 {n} 顆松果！', { name: esc(m.name), n: m.n });
    const tt = RP_TITLE_BY_K[m.tt] ? `<small class="rp-tt">${t(RP_TITLE_BY_K[m.tt].zh)}</small>` : ''; // 🧧 12/7 稱號放在上面一小行（橫幅不會太長）
    // 1. 先看特效：上面一條小橫幅，不擋畫面（作者 12/1）
    this.banner.hidden = false;
    this.banner.classList.add('show');
    const hd = `${tt}<b>${head}</b>`; // 倒數、搶的時候也一直顯示稱號
    this.banner.innerHTML = `${hd}<span class="rp-sub">${mine ? t('大家都在看你撒松果 ✨') : t('準備好，等一下開搶！')}</span>`;
    clearInterval(this._cd);
    clearTimeout(this._sh);
    this._sh = setTimeout(() => {
      // 2. 倒數 3、2、1
      this.banner.classList.remove('show');
      let left = Math.ceil(m.inMs / 1000);
      const tick = () => {
        this.banner.innerHTML = `${hd}<span class="rp-cd">${left}</span>`;
        left -= 1;
      };
      tick();
      this._cd = setInterval(() => {
        if (left <= 0) {
          clearInterval(this._cd);
          this.#grabPhase(m, mine, hd);
          return;
        }
        tick();
      }, 1000);
    }, m.showMs ?? 0);
  }

  #grabPhase(m, mine, hd) {
    this.banner.innerHTML = `${hd}<span class="rp-cd go">${mine ? t('大家在搶！') : t('搶！')}</span>`;
    const far = !mine && this.inPlace && !this.inPlace();
    const can = mine ? 'self' : far ? 'far' : m.can;
    this.canTap = can === 'ok';
    this.whyNot = can;
    this.grab.hidden = false;
    document.body.classList.add('rp-on'); // 搶的 8 秒：下面的聊天、背包、好友先收起來，不會跟大按鈕疊在一起
    this.grab.classList.toggle('off', !this.canTap);
    this.noteEl.textContent =
      can === 'self'
        ? t('大家正在搶你撒的松果 🎉')
        : can === 'far'
          ? t('要在營火旁才能搶，快過去！')
          : can === 'new'
          ? t('連線中，等一下就能搶')
          : t('一直按！按越多搶越多');
    const bar = this.grab.querySelector('.rp-time i');
    bar.style.transition = 'none';
    bar.style.width = '100%';
    void bar.offsetWidth;
    bar.style.transition = `width ${m.grabMs}ms linear`;
    bar.style.width = '0%';
    clearTimeout(this._end);
    this._end = setTimeout(() => {
      this.canTap = false;
      // 時間到大家手還在狂按：再多攔 1.5 秒，不然一放就變成烤棉花糖、甩竿、躺下看星星
      clearTimeout(this._unlock);
      this._unlock = setTimeout(() => (this.keyLock = false), 1500);
      this.whyNot = 'done';
      this.noteEl.textContent = t('時間到！算一下大家搶到幾顆⋯');
    }, m.grabMs);
  }

  /** 🎉 搶的時候：有幾個人在搶（金主看到「N 人正在搶你的松果！」） */
  onGrabbers(n, mine) {
    if (!this.pack) return;
    if (mine) this.noteEl.textContent = t('🎉 {n} 人正在搶你的松果！', { n });
    else if (this.canTap) this.noteEl.textContent = t('一直按！現在 {n} 人在搶', { n });
  }

  /** 搶完 */
  onEnd(m) {
    if (this.pending && this.pack) this.onTap?.(this.pack.id, this.pending);
    this.pending = 0;
    this.pack = null;
    this.canTap = false;
    this.keyLock = false;
    clearInterval(this._cd);
    clearTimeout(this._sh);
    this.banner.hidden = true;
    this.grab.hidden = true;
    document.body.classList.remove('rp-on');
    const me = this.myId();
    const myGot = m.mine?.[me] ?? 0;
    const medal = ['🥇', '🥈', '🥉'];
    const rows = (m.list ?? [])
      .filter((x) => x.got > 0)
      .map((x, i) => `<li class="${x.me === me ? 'me' : ''}"><span>${medal[i] ?? '・'} ${esc(x.name)}</span><b>${x.got} 🌰</b></li>`)
      .join('');
    const lost = m.refund ? 0 : Math.max(0, m.n - (m.given ?? 0));
    const canThank = m.by !== me && myGot > 0 && this.onThank && open1211();
    this.result.innerHTML = `<div class="rp-r-title">${t('🧧 {name} 撒的 {n} 顆松果', { name: titled(m), n: m.n })}</div>
      ${m.by === me ? '' : `<div class="rp-r-me">${myGot ? t('你搶到 {n} 顆！', { n: myGot }) : t('這次沒搶到，下次手要快一點 💨')}</div>`}
      <ul>${rows || `<li>${t('沒有人搶到⋯')}</li>`}</ul>
      ${lost ? `<div class="rp-r-lost">${t('還有 {n} 顆飛走了', { n: lost })}</div>` : ''}${m.refund && m.by === me ? `<div class="rp-r-lost">${t('沒有人搶，{n} 顆都退回給你了', { n: m.refund })}</div>` : ''}
      ${canThank ? `<button type="button" class="rp-thx" data-rpthx="${esc(m.id)}">${t('💌 謝謝 {name}', { name: esc(m.name) })}</button>` : ''}`;
    this.result.hidden = false;
    clearTimeout(this._rh);
    this._rh = setTimeout(() => (this.result.hidden = true), canThank ? 12000 : 7000); // 有謝謝按鈕：多留一下
  }
}
