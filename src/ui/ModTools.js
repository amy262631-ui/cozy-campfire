import { t } from '../i18n/i18n.js';

/**
 * 🛡️ 營地管理員（作者 12/20）：名單在後台設定，名單上的人在遊戲裡多出「🛡️」按鈕
 *   - 留言（告示牌、繪馬、作者帳篷留言本、漂流瓶）旁邊：🛡️ → 刪掉／禁言／停權／檢舉
 *   - 聊天紀錄點名字、聊天框旁的「🛡️」看同一區的人
 *   一般玩家看不到這些按鈕（伺服器也會再擋一次）
 */
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const MUTE_H = [1, 3, 6, 12, 24, 48, 72];
const BAN_H = [24, 48, 72];
const REASONS = ['罵人', '洗版', '色情', '詐騙', '其他'];
const hLabel = (h) => (h >= 24 ? t('{n} 天', { n: h / 24 }) : t('{n} 小時', { n: h }));

let on = false;
let deps = null;
const listeners = new Set();

export const isModOn = () => on;
export function setModOn(v) {
  const was = on;
  on = !!v;
  document.body.classList.toggle('is-mod', on);
  listeners.forEach((f) => f(on));
  if (on && !was) intro();
}
export const onModChange = (f) => listeners.add(f);

/** 留言旁邊的小按鈕（不是管理員回傳空字串）。kind: notes|wishes|home|bottle */
export function modBtn({ kind = '', key = '', hid = '', sid = '', name = '', text = '' } = {}) {
  if (!on) return '';
  return `<button type="button" class="mod-btn" title="${esc(t('🛡️ 管理'))}" data-mk="${esc(kind)}" data-mkey="${esc(key)}" data-mhid="${esc(hid)}" data-msid="${esc(sid)}" data-mname="${esc(name)}" data-mtext="${esc(String(text).slice(0, 200))}">🛡️</button>`;
}

/** 開機時呼叫一次：request(ev, data)、toast(msg)、people()＝同一區的人 [{ sid, name, d }] */
export function initModTools(d) {
  deps = d;
  document.addEventListener(
    'click',
    (e) => {
      const b = e.target.closest?.('.mod-btn');
      if (!b) return;
      e.preventDefault();
      e.stopPropagation();
      openModSheet({ kind: b.dataset.mk, key: b.dataset.mkey, hid: b.dataset.mhid, sid: b.dataset.msid, name: b.dataset.mname, text: b.dataset.mtext });
    },
    true,
  );
}

/** 第一次成為管理員：說明＋5 條守則（這台裝置只跳一次） */
function intro() {
  try {
    if (localStorage.getItem('cc_mod_intro')) return;
    localStorage.setItem('cc_mod_intro', '1');
  } catch {}
  const el = document.createElement('div');
  el.className = 'mod-sheet';
  el.innerHTML = `<div class="mod-card"><div class="mod-h">${t('🛡️ 你成為營地管理員了！')}</div>
    <div class="mod-tip">${t('謝謝你幫忙照顧營地。管理按鈕只有你看得到：')}<br>${t('・留言板、繪馬、漂流瓶、作者帳篷留言本旁邊的「🛡️」')}<br>${t('・聊天紀錄點對方的名字')}<br>${t('・聊天框旁邊的「🛡️」：同一區的人')}</div>
    <div class="mod-rules"><b>${t('📜 管理員守則')}</b><ol><li>${t('先刪留言、提醒，再考慮禁言')}</li><li>${t('不處理自己的朋友，交給作者')}</li><li>${t('有爭議、不確定，就「📮 檢舉給作者」')}</li><li>${t('停權最多 3 天，更嚴重的交給作者')}</li><li>${t('每個動作作者都看得到，也可以撤回')}</li></ol></div>
    <button type="button" class="mini-btn mod-ok">${t('我知道了')}</button></div>`;
  document.body.appendChild(el);
  el.querySelector('.mod-ok').addEventListener('click', () => el.remove());
}

/** 同一區的人（給「🛡️」按鈕用） */
export function openModPeople() {
  if (!on || !deps) return;
  const list = deps.people?.() ?? [];
  const el = document.createElement('div');
  el.className = 'mod-sheet';
  el.innerHTML = `<div class="mod-card"><div class="mod-h">${t('🛡️ 同一區的人（{n}）', { n: list.length })}<button type="button" class="mod-x">✕</button></div>
    <div class="mod-tip">${t('點名字可以禁言、停權、檢舉；近的排前面')}</div>
    <div class="mod-people">${list.map((p) => `<button type="button" class="mini-btn ghost" data-sid="${esc(p.sid)}" data-nm="${esc(p.name)}">${esc(p.name)}</button>`).join('') || `<small>${t('附近沒有其他人')}</small>`}</div></div>`;
  document.body.appendChild(el);
  const close = () => el.remove();
  el.querySelector('.mod-x').addEventListener('click', close);
  el.addEventListener('click', (e) => e.target === el && close());
  el.querySelectorAll('[data-sid]').forEach((b) =>
    b.addEventListener('click', () => {
      close();
      openModSheet({ sid: b.dataset.sid, name: b.dataset.nm });
    }),
  );
}

/** 管理的小視窗：先選要做什麼 → 選原因（＋時間）→ 確認 */
export async function openModSheet(target = {}) {
  if (!on || !deps) return;
  const who = await deps.request('mod', { act: 'who', ...target }).catch(() => null);
  if (who?.reason === 'notMod') return setModOn(false);
  const name = who?.name || target.name || t('這位旅人');
  const prot = !!who?.prot;
  const el = document.createElement('div');
  el.className = 'mod-sheet';
  let act = target.kind ? 'del' : 'mute';
  let hours = act === 'ban' ? 24 : 1;
  let reason = '';
  const acts = [...(target.kind ? [['del', t('🗑️ 刪掉')]] : []), ['mute', t('🔇 禁言')], ['ban', t('⛔ 停權')], ['report', t('📮 檢舉給作者')]];
  const draw = () => {
    const hs = act === 'mute' ? MUTE_H : act === 'ban' ? BAN_H : [];
    el.innerHTML = `<div class="mod-card"><div class="mod-h">${t('🛡️ 管理：{name}', { name: esc(name) })}<button type="button" class="mod-x">✕</button></div>
      ${target.text ? `<div class="mod-quote">「${esc(target.text)}」</div>` : ''}
      ${prot ? `<div class="mod-tip">${t('這位是作者或管理員，只能刪掉留言')}</div>` : who?.muted ? `<div class="mod-tip">${t('🔇 他現在已經被禁言了')}</div>` : ''}
      <div class="mod-row">${acts.map(([k, l]) => `<button type="button" class="mini-btn ${act === k ? '' : 'ghost'}" data-act="${k}" ${prot && k !== 'del' ? 'disabled' : ''}>${l}</button>`).join('')}</div>
      ${hs.length ? `<div class="mod-sub">${t('多久？')}</div><div class="mod-row">${hs.map((h) => `<button type="button" class="mini-btn ${hours === h ? '' : 'ghost'}" data-h="${h}">${hLabel(h)}</button>`).join('')}</div>` : ''}
      <div class="mod-sub">${t('原因（一定要選）')}</div><div class="mod-row">${REASONS.map((r) => `<button type="button" class="mini-btn ${reason === r ? '' : 'ghost'}" data-r="${r}">${t(r)}</button>`).join('')}</div>
      <input class="join-input mod-note" maxlength="120" placeholder="${esc(act === 'report' ? t('跟作者說發生什麼事（必填）') : t('補充說明（可以不寫）'))}" />
      <button type="button" class="mini-btn mod-go" ${reason ? '' : 'disabled'}>${act === 'del' ? t('🗑️ 刪掉這則') : act === 'mute' ? t('🔇 禁言 {h}', { h: hLabel(hours) }) : act === 'ban' ? t('⛔ 停權 {h}', { h: hLabel(hours) }) : t('📮 送給作者')}</button></div>`;
    const note = el.querySelector('.mod-note');
    note.value = el.dataset.note ?? '';
    note.addEventListener('input', () => (el.dataset.note = note.value));
    el.querySelector('.mod-x').addEventListener('click', () => el.remove());
    el.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', () => ((act = b.dataset.act), (hours = act === 'ban' ? 24 : 1), draw())));
    el.querySelectorAll('[data-h]').forEach((b) => b.addEventListener('click', () => ((hours = Number(b.dataset.h)), draw())));
    el.querySelectorAll('[data-r]').forEach((b) => b.addEventListener('click', () => ((reason = b.dataset.r), draw())));
    el.querySelector('.mod-go').addEventListener('click', go);
  };
  const go = async () => {
    const note = (el.dataset.note ?? '').trim();
    if (act === 'report' && !note) return deps.toast(t('寫一句發生什麼事，作者比較好判斷'));
    const what = act === 'del' ? t('刪掉這則留言') : act === 'mute' ? t('禁言 {name} {h}', { name, h: hLabel(hours) }) : act === 'ban' ? t('停權 {name} {h}', { name, h: hLabel(hours) }) : t('檢舉 {name} 給作者', { name });
    if (!confirm(t('確定要{what}嗎？作者看得到這筆紀錄', { what }))) return;
    const r = await deps.request('mod', { ...target, act, hours, reason, note, text: target.text }).catch(() => null);
    if (!r?.ok) {
      const M = { gone: t('找不到了（可能已經被刪掉）'), prot: t('不能管作者、其他管理員或自己'), limit: t('今天的禁言、停權次數用完了，請檢舉給作者'), already: t('他已經被處理了（時間更長）'), who: t('找不到這個人（可能已經離開了）'), notMod: t('你已經不是管理員了') };
      if (r?.reason === 'notMod') setModOn(false);
      return deps.toast(M[r?.reason] ?? t('沒成功，再試一次'));
    }
    el.remove();
    deps.toast(act === 'del' ? t('🗑️ 刪掉了') : act === 'report' ? t('📮 已經送給作者了，謝謝你') : t('✅ 好了（今天還可以 {n} 次）', { n: r.left }));
    deps.onDone?.(act, target);
  };
  document.body.appendChild(el);
  el.addEventListener('click', (e) => e.target === el && el.remove());
  draw();
}
