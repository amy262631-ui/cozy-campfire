/**
 * ✏️ 作者自己做稱號（12/8 作者：「頒發獎項能編輯打字、放圖示」；10:19「只給一人、可以給很多人都要」「要翻譯」）
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   資料：totals.ct = [{ id: 'cu_…', icon, zh, how, multi, retired, tr: { en: { zh, how }, ja, ko, ru }, at }]
 *   頁面：GET /admin/titles（後台「🏅 自訂稱號」）；API：POST /api/titleDef { op: 'save' | 'retire' | 'del', … }
 *   玩家：連線時、每次改動送 'customTitles'（src/game/titles.js setCustomTitles 接在一般稱號後面）
 *   頒發、收回：照舊在 /admin「🎁 發補償 → 🏅 稱號（作者頒發）」，自己做的也會列在下拉選單裡
 *   12/9 作者「能發給 1 人，也可以發給多人」：這一頁每個稱號多一顆「🎁 頒發」，一次打好幾個玩家（名字、營位代碼或帳號，一行一個或用逗號分開）
 *     op 'give' { id, who } → 每個人的結果；op 'take' { id, hid } 收回一個人（名單上的 ✖）
 *
 *   只給一人（multi: false）：已經頒給一個人，就不能再頒給別人（handlers/titles.js grant 擋）
 *   停用（retired）：不能再頒，拿到的人留著；刪除：連拿到的人一起收回
 *   翻譯：存檔時用 translate.js（跟留言一樣）翻成 en／ja／ko／ru；翻不了就顯示中文原文
 */
import { setCustomTitles } from '../../src/game/titles.js';

export const CT_NAME_MAX = 8;
export const CT_HOW_MAX = 40;
const LANGS = ['en', 'ja', 'ko', 'ru'];

/** 圖示只留第一個表情（或第一個字） */
const firstGlyph = (s) => {
  const str = String(s ?? '').trim();
  if (!str) return '🏅';
  try {
    const seg = new Intl.Segmenter('zh', { granularity: 'grapheme' });
    return [...seg.segment(str)][0]?.segment ?? '🏅';
  } catch {
    return [...str][0];
  }
};
const clean = (s, n) => String(s ?? '').replace(/[<>]/g, '').replace(/\s+/g, ' ').trim().slice(0, n);

export function createCustomTitles({ io, players, totals, saveJson, translate, keyOk, escH, staffNav, socketsOf, titles, findVid, findByName, homeId, nameOfVid, logGrant }) {
  const list = () => (totals.ct ??= []);
  const pub = () => list().map(({ id, icon, zh, how, multi, retired, tr }) => ({ id, icon, zh, how, multi, retired, tr }));
  setCustomTitles(pub());

  const holders = (id) => Object.entries(players).filter(([, w]) => (w?.tg ?? []).includes(id));
  const holderNames = (id) => holders(id).map(([vid]) => ({ hid: homeId(vid), name: nameOfVid(vid) }));
  function publish() {
    setCustomTitles(pub());
    saveJson('totals.json', totals);
    io.emit('customTitles', pub());
  }
  async function trOf(zh, how) {
    const out = {};
    await Promise.all(
      LANGS.map(async (to) => {
        const [a, b] = await Promise.all([translate(zh, 'zh-TW', to), how ? translate(how, 'zh-TW', to) : { out: '' }]);
        if (a?.out || b?.out) out[to] = { zh: a?.out || '', how: b?.out || '' };
      }),
    );
    return out;
  }

  async function api(req, res) {
    if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
    const d = req.body ?? {};
    const op = String(d.op ?? '');
    const id = String(d.id ?? '');
    const cur = list().find((x) => x.id === id);
    if (op === 'save') {
      const zh = clean(d.zh, CT_NAME_MAX);
      const how = clean(d.how, CT_HOW_MAX);
      if (!zh) return res.json({ ok: false, reason: '稱號名稱不能空白' });
      const icon = firstGlyph(d.icon);
      const multi = !!d.multi;
      if (cur && !multi && cur.multi && holders(id).length > 1) return res.json({ ok: false, reason: '已經頒給好幾個人了，不能改成「只給一人」' });
      const tr = !cur || cur.zh !== zh || cur.how !== how ? await trOf(zh, how) : cur.tr;
      if (cur) Object.assign(cur, { icon, zh, how, multi, tr, at: Date.now() });
      else list().push({ id: `cu_${Date.now().toString(36)}`, icon, zh, how, multi, retired: false, tr, at: Date.now() });
      console.log(`[自訂稱號] ${cur ? '改' : '新增'}「${icon} ${zh}」${multi ? '（可以給很多人）' : '（只給一人）'}`);
      publish();
      return res.json({ ok: true, list: pub(), trN: Object.keys(tr ?? {}).length });
    }
    if (!cur) return res.json({ ok: false, reason: '找不到這個稱號' });
    if (op === 'give') {
      // 🎁 一次頒給 1 人或很多人：名字（要剛好一個人叫這名字）、營位代碼、帳號都可以
      const qs = [...new Set(String(d.who ?? '').split(/[\n,，、;；]+/).map((q) => q.trim()).filter(Boolean))].slice(0, 50);
      if (!qs.length) return res.json({ ok: false, reason: '請打要頒給誰（名字、營位代碼或帳號）' });
      if (!cur.multi && qs.length > 1) return res.json({ ok: false, reason: '這個稱號「只給一個人」，一次只能打一個人' });
      const out = [];
      const done = new Set();
      for (const q of qs) {
        let vid = findVid(q);
        if (!vid) {
          const hit = findByName(q).filter((h) => h.name.toLowerCase() === q.toLowerCase());
          if (hit.length > 1) {
            out.push({ q, ok: false, reason: `有 ${hit.length} 個人叫這個名字，請改打營位代碼：${hit.slice(0, 5).map((h) => h.hid).join('、')}` });
            continue;
          }
          vid = hit[0] ? findVid(hit[0].hid) : null;
        }
        if (!vid) {
          out.push({ q, ok: false, reason: '找不到這位玩家' });
          continue;
        }
        if (done.has(vid)) continue;
        done.add(vid);
        const err = titles.grant(vid, id);
        const who = `${nameOfVid(vid)}（${homeId(vid)}）`;
        if (err) out.push({ q, who, ok: false, reason: err });
        else {
          out.push({ q, who, ok: true });
          logGrant?.(vid, `🏅 ${cur.icon} ${cur.zh}`, '自訂稱號頁一次頒發');
        }
      }
      console.log(`[自訂稱號] 頒「${cur.icon} ${cur.zh}」：${out.filter((x) => x.ok).length}/${out.length} 人`);
      return res.json({ ok: true, out, holders: holderNames(id) });
    }
    if (op === 'holders') return res.json({ ok: true, holders: holderNames(id) });
    if (op === 'take') {
      const vid = findVid(String(d.hid ?? ''));
      const wore = !!vid && players[vid]?.tw === id;
      const err = vid ? titles.take(vid, id) : '找不到這位玩家';
      if (err) return res.json({ ok: false, reason: err });
      if (wore) for (const s of socketsOf(vid)) s.emit('titleOn', { id: s.id, ti: '', me: true }); // 戴著的拿下來
      logGrant?.(vid, `➖ 收回稱號 ${cur.icon} ${cur.zh}`, '自訂稱號頁');
      return res.json({ ok: true, holders: holderNames(id) });
    }
    if (op === 'retire') {
      cur.retired = !cur.retired;
      publish();
      return res.json({ ok: true, list: pub() });
    }
    if (op === 'del') {
      // 刪掉：拿到的人一起收回（戴著的拿下來）
      let n = 0;
      for (const [vid, w] of holders(id)) {
        w.tg = w.tg.filter((x) => x !== id);
        if (w.tw === id) {
          w.tw = '';
          for (const s of socketsOf(vid)) s.emit('titleOn', { id: s.id, ti: '', me: true });
        }
        w.tSeen = (w.tSeen ?? []).filter((x) => x !== id);
        n++;
      }
      totals.ct = list().filter((x) => x.id !== id);
      if (n) saveJson('players.json', players);
      console.log(`[自訂稱號] 刪掉「${cur.icon} ${cur.zh}」，收回 ${n} 人`);
      publish();
      return res.json({ ok: true, list: pub(), took: n });
    }
    res.json({ ok: false, reason: '不知道要做什麼' });
  }

  function page(req, res) {
    if (!keyOk(req)) return res.status(403).send('密碼不對');
    const rows = list()
      .map((x) => {
        const n = holders(x.id).length;
        const tr = LANGS.map((l) => (x.tr?.[l]?.zh ? `${l}：${escH(x.tr[l].zh)}` : '')).filter(Boolean).join('　');
        return `<tr${x.retired ? ' class="off"' : ''}><td style="font-size:22px">${escH(x.icon)}</td><td style="text-align:left"><b>${escH(x.zh)}</b><br><small>${escH(x.how)}</small>${tr ? `<br><small class="tr">🌐 ${tr}</small>` : ''}</td><td>${x.multi ? '👥 很多人' : '👤 只給一人'}</td><td>${n ? `<a href="#" data-who="${escH(x.id)}">${n} 人</a>` : '0 人'}${x.retired ? '<br><small>⏸️ 停用中</small>' : ''}</td><td>${x.retired ? '' : `<button data-give="${escH(x.id)}">🎁 頒發</button> `}<button data-edit="${escH(x.id)}">✏️ 改</button> <button class="ghost" data-retire="${escH(x.id)}">${x.retired ? '▶️ 恢復' : '⏸️ 停用'}</button> <button class="ghost" data-del="${escH(x.id)}" data-n="${n}">🗑️ 刪掉</button></td></tr>`;
      })
      .join('');
    res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>自訂稱號</title>
<style>body{font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;padding:16px;max-width:900px;margin:auto}.box{background:#2c231e;border:1px solid #4a3a30;border-radius:12px;padding:14px;margin:12px 0}input,textarea{font:inherit;font-size:16px;padding:8px 10px;border-radius:8px;border:1px solid #5a4a3e;background:#1d1714;color:#f5e6d3}button{font:inherit;font-size:14px;padding:7px 12px;border-radius:999px;border:none;background:#ff9a4a;color:#2a1a10;font-weight:700;cursor:pointer;min-height:36px}button.ghost{background:transparent;border:1px solid #6a5a4e;color:#f5e6d3}table{width:100%;border-collapse:collapse}td,th{border-bottom:1px solid #3a2e26;padding:8px;text-align:center;vertical-align:middle}tr.off{opacity:.5}.hint{color:#c8b49e;font-size:13px}.tr{color:#9fc8a8}.emo{display:flex;flex-wrap:wrap;gap:4px;margin:6px 0}.emo button{background:#1d1714;border:1px solid #4a3a30;font-size:20px;padding:4px 8px;min-height:40px}label{display:inline-flex;align-items:center;gap:6px;margin-right:14px}.row{margin:8px 0}#msg{margin-left:8px}a{color:#ffb46b}input{max-width:100%;box-sizing:border-box}.chip{display:inline-flex;align-items:center;gap:4px;background:#1d1714;border:1px solid #4a3a30;border-radius:999px;padding:2px 4px 2px 10px;margin:3px}.chip button{min-height:28px;padding:2px 8px}#gout div{margin:2px 0}</style></head>
<body>${staffNav(req, 'titles')}<h2>🏅 自訂稱號</h2>
<p class="hint">自己做一個稱號（圖示＋名稱＋頒發理由），做好之後按那一列的「🎁 頒發」，可以給 1 個人、也可以一次打很多人（也可以照舊到「🛠️ 營地管理 → 查玩家 → 🎁 發補償」一個一個頒）。存檔時會自動翻成英日韓俄（跟留言翻譯一樣，翻不了的外國玩家看中文原文）。</p>
<div class="box"><b id="ftitle">✨ 做一個新稱號</b><input type="hidden" id="fid">
<div class="row">圖示 <input id="ficon" size="3" maxlength="8" value="🏆" style="font-size:22px;text-align:center"> <span class="hint">點下面挑一個，或用手機鍵盤打一個表情</span></div>
<div class="emo">${['🏆', '🥇', '🥈', '🥉', '🌟', '✨', '🎨', '📸', '🎵', '🎤', '🐱', '🐶', '🦊', '🐻', '🌸', '🍀', '🍰', '🎂', '🎁', '🎄', '❄️', '🔥', '💖', '👑', '🔍', '🛠️', '🎣', '⛺', '🌙', '🦉'].map((e) => `<button type="button" data-emo="${e}">${e}</button>`).join('')}</div>
<div class="row">名稱 <input id="fzh" maxlength="${CT_NAME_MAX}" placeholder="例：佈置比賽冠軍" size="18"> <span class="hint">最多 ${CT_NAME_MAX} 個字（頭上緞帶顯示這個）</span></div>
<div class="row">頒發理由 <input id="fhow" maxlength="${CT_HOW_MAX}" placeholder="例：12 月帳篷佈置比賽第一名" size="34"> <span class="hint">玩家收到時、稱號櫃裡看得到</span></div>
<div class="row"><label><input type="radio" name="fm" value="0" checked> 👤 只給一個人</label><label><input type="radio" name="fm" value="1"> 👥 可以頒給很多人</label></div>
<div class="row"><button id="fsave">💾 存起來</button> <button class="ghost" id="fnew" hidden>取消修改</button><span id="msg"></span></div></div>
<div class="box" id="gbox" hidden><b id="gtitle">🎁 頒發</b>
<p class="hint" id="ghint"></p>
<textarea id="gwho" rows="4" style="width:100%;box-sizing:border-box" placeholder="例：\n小花\nA-12\nbear2026"></textarea>
<div class="row"><button id="ggo">🎁 頒發</button> <button class="ghost" id="gx">關掉</button></div>
<div id="gout"></div>
<div id="ghold"></div></div>
<div class="box"><b>📋 做好的稱號（${list().length}）</b><p class="hint">✏️ 改：拿到的人一起更新。⏸️ 停用：不能再頒，拿到的人留著。🗑️ 刪掉：拿到的人一起收回。</p>
<table><tr><th>圖示</th><th>名稱／理由</th><th>給誰</th><th>拿到</th><th></th></tr>${rows || '<tr><td colspan="5">還沒有，從上面做一個吧</td></tr>'}</table></div>
<script>
(function () {
  var K = location.search, DATA = ${JSON.stringify(list()).replace(/</g, '\\u003c')};
  var $ = function (id) { return document.getElementById(id); };
  var post = function (b) { return fetch('/api/titleDef' + K, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(b) }).then(function (r) { return r.json(); }); };
  var say = function (t) { $('msg').textContent = t; };
  document.querySelectorAll('[data-emo]').forEach(function (b) { b.onclick = function () { $('ficon').value = b.dataset.emo; }; });
  var reset = function () { $('fid').value = ''; $('fzh').value = ''; $('fhow').value = ''; $('ftitle').textContent = '✨ 做一個新稱號'; $('fnew').hidden = true; document.querySelector('[name=fm][value="0"]').checked = true; };
  $('fnew').onclick = reset;
  $('fsave').onclick = function () {
    if (!$('fzh').value.trim()) return say('名稱不能空白');
    $('fsave').disabled = true; say('存檔、翻譯中⋯');
    post({ op: 'save', id: $('fid').value, icon: $('ficon').value, zh: $('fzh').value, how: $('fhow').value, multi: document.querySelector('[name=fm]:checked').value === '1' }).then(function (r) {
      $('fsave').disabled = false;
      if (!r.ok) return say('❌ ' + r.reason);
      say('✅ 存好了' + (r.trN ? '（翻好 ' + r.trN + ' 種語言）' : '（翻譯暫時沒成功，外國玩家先看中文）'));
      setTimeout(function () { location.reload(); }, 900);
    });
  };
  document.querySelectorAll('[data-edit]').forEach(function (b) { b.onclick = function () {
    var x = DATA.find(function (d) { return d.id === b.dataset.edit; }); if (!x) return;
    $('fid').value = x.id; $('ficon').value = x.icon; $('fzh').value = x.zh; $('fhow').value = x.how || '';
    document.querySelector('[name=fm][value="' + (x.multi ? 1 : 0) + '"]').checked = true;
    $('ftitle').textContent = '✏️ 修改「' + x.icon + ' ' + x.zh + '」（拿到的人會一起更新）'; $('fnew').hidden = false; window.scrollTo(0, 0);
  }; });
  // 🎁 12/9 一次頒給 1 人或很多人
  var GID = '';
  var holdHtml = function (hs) {
    if (!hs || !hs.length) return '<p class="hint">還沒有人拿到</p>';
    return '<p><b>已經拿到（' + hs.length + '）</b></p>' + hs.map(function (h) { return '<span class="chip">' + h.name.replace(/[<>&]/g, '') + ' <small>' + h.hid + '</small> <button class="ghost" data-take="' + h.hid + '" title="收回">✖</button></span>'; }).join(' ');
  };
  var bindTake = function () {
    document.querySelectorAll('[data-take]').forEach(function (b) { b.onclick = function () {
      if (!confirm('收回這個人的稱號？（戴著的會拿下來）')) return;
      post({ op: 'take', id: GID, hid: b.dataset.take }).then(function (r) { if (!r.ok) return alert(r.reason); $('ghold').innerHTML = holdHtml(r.holders); bindTake(); });
    }; });
  };
  var openGive = function (id) {
    var x = DATA.find(function (d) { return d.id === id; }); if (!x) return;
    GID = id; $('gbox').hidden = false; $('gout').innerHTML = ''; $('gwho').value = '';
    $('gtitle').textContent = '🎁 頒發「' + x.icon + ' ' + x.zh + '」';
    $('ghint').textContent = x.multi ? '👥 可以給很多人：一行打一個人（名字、營位代碼像 A-12、或帳號），也可以用逗號分開，一次最多 50 人。' : '👤 只給一個人：打一個人就好（名字、營位代碼像 A-12、或帳號）。';
    $('gwho').rows = x.multi ? 5 : 1;
    $('ghold').innerHTML = '';
    fetchHold(id);
    window.scrollTo(0, $('gbox').offsetTop - 10);
  };
  var fetchHold = function (id) { post({ op: 'holders', id: id }).then(function (r) { if (r.ok) { $('ghold').innerHTML = holdHtml(r.holders); bindTake(); } }); };
  document.querySelectorAll('[data-give]').forEach(function (b) { b.onclick = function () { openGive(b.dataset.give); }; });
  document.querySelectorAll('[data-who]').forEach(function (b) { b.onclick = function (e) { e.preventDefault(); openGive(b.dataset.who); }; });
  $('gx').onclick = function () { $('gbox').hidden = true; };
  $('ggo').onclick = function () {
    if (!$('gwho').value.trim()) return;
    $('ggo').disabled = true; $('gout').textContent = '頒發中⋯';
    post({ op: 'give', id: GID, who: $('gwho').value }).then(function (r) {
      $('ggo').disabled = false;
      if (!r.ok) return ($('gout').textContent = '❌ ' + r.reason);
      var okN = r.out.filter(function (o) { return o.ok; }).length;
      $('gout').innerHTML = '<p><b>' + (okN ? '✅' : '❌') + ' 頒好 ' + okN + ' 人' + (okN < r.out.length ? '，' + (r.out.length - okN) + ' 人沒成功' : '') + '</b></p>' + r.out.map(function (o) { return '<div>' + (o.ok ? '✅ ' : '❌ ') + (o.who || o.q).replace(/[<>&]/g, '') + (o.ok ? '' : '：' + o.reason) + '</div>'; }).join('');
      $('gwho').value = r.out.filter(function (o) { return !o.ok; }).map(function (o) { return o.q; }).join('\\n');
      $('ghold').innerHTML = holdHtml(r.holders); bindTake();
    });
  };
  document.querySelectorAll('[data-retire]').forEach(function (b) { b.onclick = function () { post({ op: 'retire', id: b.dataset.retire }).then(function (r) { r.ok ? location.reload() : alert(r.reason); }); }; });
  document.querySelectorAll('[data-del]').forEach(function (b) { b.onclick = function () {
    var n = +b.dataset.n;
    if (!confirm(n ? '刪掉之後，已經拿到的 ' + n + ' 個人也會一起收回（戴著的會拿下來）。\\n只想不再頒、讓他們留著，請按「⏸️ 停用」。\\n確定要刪掉嗎？' : '確定要刪掉這個稱號嗎？')) return;
    post({ op: 'del', id: b.dataset.del }).then(function (r) { r.ok ? location.reload() : alert(r.reason); });
  }; });
})();
</script></body></html>`);
  }

  /** 新連線：先把自訂稱號送過去（頭上緞帶、稱號櫃才認得） */
  const onConnect = (socket) => socket.emit('customTitles', pub());

  return { api, page, onConnect };
}
