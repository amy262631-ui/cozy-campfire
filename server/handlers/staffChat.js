/**
 * 💬 後台跟線上玩家說話（作者 12/9：「後台網頁可以選線上玩家密頻，或是公開聊天；我人物沒上線也能對話」）
 *   規範 14：新功能放這裡；index.js 只接線
 *
 *   頁面：GET /admin/chat（後台「💬 跟玩家說話」）：線上玩家清單（在哪裡）、最近的公開聊天、私訊對話
 *   API：POST /api/staffChat
 *     { op: 'list' }                         線上玩家＋最近聊天＋私訊紀錄（頁面每 4 秒問一次）
 *     { op: 'say', where, text }             公開說話：where＝socket.io 房間（例 '1:forest_main'）或 'all'
 *     { op: 'dm', hid, text }                私訊一位線上玩家（玩家那邊跳視窗，可以直接回）
 *   玩家那邊（作者 12/9「營地作者私訊就跟遊戲中收到密頻一樣即可」）：好友清單最上面多一位「🪄 營地作者」，
 *     點進去就是一般的密頻畫面；收到用 'dm' { hid: 'staff' }、紅點算進好友按鈕；玩家在密頻回覆＝dmSend { hid: 'staff' }
 *   名字一律顯示「🪄 營地作者」；公開說話也記進聊天紀錄（後台「聊天紀錄」查得到）
 *   私訊紀錄存 staffchat.json（每人最近 40 則）
 *
 *   🪄 12/12 作者：「後台跟玩家對話要跟本尊角色同一個」→ 有設定作者帳號（campMeta.author）時：
 *     後台私訊直接寫進「作者角色 ↔ 玩家」那一條一般密頻（dms），玩家那邊就是跟作者角色的對話（同一個名字、同一串）；
 *     玩家回覆、作者在遊戲裡傳的，後台都看得到。舊的 staffchat.json 開機時併進去（只做一次）。
 *     沒設定作者帳號才用舊的「🪄 營地作者」那一串（hid 'staff'）。
 *
 *   🌐 12/23 作者：「後台私聊跟日本人有沒有輔助翻譯」：對方寫的外文下面自動附中文；自己打中文可以先翻成對方的語言、
 *     看「翻回中文」對不對、改一改再送。{ op: 'tr', text, to } 用伺服器翻，額度用完改用作者自己的瀏覽器翻
 */
import { translate } from '../translate.js';
import { detectLang } from '../../src/game/chatPhrases.js';

export const STAFF_NAME = '🪄 營地作者'; // 找不到作者帳號時才用這個；平常用作者遊戲裡的名字（12/9 作者：「就用我遊戲角色名 T」）
const SAY_MAX = 80;
const DM_MAX = 300; // 自己打的
const DM_TR_MAX = 600; // 翻成俄文、英文會變長
const LANG_OF_CC = { JP: 'ja', KR: 'ko', RU: 'ru', TW: 'zh-TW', HK: 'zh-TW', MO: 'zh-TW', CN: 'zh-TW' };

export function createStaffChat({ io, players, keyOk, escH, staffNav, socketsOf, homeId, nameOfVid, findVid, ROOM_DEFS, chatLog, logChat, saveJson, threads, pushBadge, staffName = () => STAFF_NAME, dms, pairKey, authorVid = () => null }) {
  const DM_KEEP = 60; // 跟一般密頻一樣每串留 60 則
  /** 🪄 作者角色跟這位玩家的那一串一般密頻（{ f, t, at }） */
  const pairOf = (vid) => {
    const a = authorVid();
    return a && dms ? (dms[pairKey(a, vid)] ??= []) : null;
  };
  /** 後台看的對話：from 's'＝作者（不管是後台還是遊戲裡傳的）、'p'＝玩家；seen＝作者看過了沒 */
  const threadOf = (vid) => {
    const a = authorVid();
    if (!a || !dms) return threads[vid] ?? [];
    const read = players[a]?.dmr?.[vid] ?? 0;
    return (dms[pairKey(a, vid)] ?? []).map((m) => ({ from: m.f === a ? 's' : 'p', t: m.t, at: m.at, seen: m.f === a || m.at <= read }));
  };
  /** 舊的「🪄 營地作者」對話併進作者角色的密頻（開機時做一次；併完 staffchat.json 清空） */
  (function mergeOld() {
    const a = authorVid();
    if (!a || !dms || !Object.keys(threads).length) return;
    let n = 0;
    for (const [vid, list] of Object.entries(threads)) {
      if (!players[vid] || vid === a || !list?.length) continue;
      const pair = pairOf(vid);
      pair.push(...list.map((m) => ({ f: m.from === 's' ? a : vid, t: m.t, at: m.at })));
      pair.sort((x, y) => x.at - y.at);
      if (pair.length > DM_KEEP) pair.splice(0, pair.length - DM_KEEP);
      n++;
    }
    for (const k of Object.keys(threads)) delete threads[k];
    saveJson('dms.json', dms);
    saveJson('staffchat.json', threads);
    console.log(`[作者私訊] 舊的「營地作者」對話 ${n} 串併進作者角色的密頻`);
  })();
  const placeOf = (rk) => {
    if (!rk) return '？';
    if (rk.startsWith('home:')) return `🏠 ${nameOfVid(rk.slice(5))} 的帳篷`;
    const [ch, rid] = [rk.slice(0, rk.indexOf(':')), rk.slice(rk.indexOf(':') + 1)];
    const base = rid.split('@')[0];
    const zone = rid.includes('@') ? ` ${String.fromCharCode(65 + Number(rid.split('@')[1]))} 區` : base === 'campground' ? ' A 區' : '';
    return `${ROOM_DEFS[base]?.label ?? base}${zone}・分流 ${ch}`;
  };
  /** 線上的人（同一個人開兩個視窗只算一次） */
  function online() {
    const seen = new Map();
    for (const s of io.sockets.sockets.values()) {
      const vid = s.data?.vid;
      if (!vid || !players[vid] || seen.has(vid)) continue;
      const rk = [...s.rooms].find((r) => r !== s.id) ?? null;
      seen.set(vid, { hid: homeId(vid), name: nameOfVid(vid), rk, place: placeOf(rk), unread: threadOf(vid).filter((m) => m.from === 'p' && !m.seen).length });
    }
    return [...seen.values()].sort((a, b) => b.unread - a.unread || a.place.localeCompare(b.place));
  }
  /** 這位玩家用什麼語言：先看他寫過的話（最近的），再看遊戲設定的語言、國家；猜不到＝中文 */
  const langOf = (vid) => {
    const said = threadOf(vid).filter((m) => m.from === 'p').map((m) => detectLang(m.t)).filter(Boolean).at(-1);
    const cc = socketsOf(vid)[0]?.data.cc;
    const ul = players[vid]?.ul;
    return said ?? (ul ? (ul.startsWith('zh') ? 'zh-TW' : ul) : null) ?? LANG_OF_CC[cc] ?? (cc ? 'en' : 'zh-TW');
  };
  const pushThread = (vid, m) => {
    const list = (threads[vid] ??= []);
    list.push(m);
    if (list.length > 40) list.splice(0, list.length - 40);
    saveJson('staffchat.json', threads);
  };

  function api(req, res) {
    if (!keyOk(req)) return res.status(403).json({ ok: false, reason: '密碼不對' });
    const d = req.body ?? {};
    const op = String(d.op ?? '');
    if (op === 'list') {
      const on = online();
      const vid = d.hid ? findVid(String(d.hid)) : null;
      const a = authorVid();
      if (vid && a && dms) {
        (players[a].dmr ??= {})[vid] = Date.now(); // 🪄 後台打開＝作者看過了（遊戲裡的紅點也跟著消）
        saveJson('players.json', players);
        pushBadge?.(a);
      } else if (vid) for (const m of threads[vid] ?? []) m.seen = true;
      const partners = a && dms ? Object.keys(dms).map((k) => k.split('|')).filter((p) => p.includes(a)).map((p) => (p[0] === a ? p[1] : p[0])).filter((v) => players[v] && v !== a) : Object.keys(threads);
      const talk = partners
        .map((v) => [v, threadOf(v)])
        .map(([v, l]) => ({ hid: homeId(v), name: nameOfVid(v), last: l.at(-1), unread: l.filter((m) => m.from === 'p' && !m.seen).length }))
        .filter((x) => x.last)
        .sort((a, b) => b.last.at - a.last.at)
        .slice(0, 20);
      return res.json({ ok: true, online: on, rooms: [...new Set(on.map((p) => p.rk).filter(Boolean))].map((rk) => ({ rk, place: placeOf(rk), n: on.filter((p) => p.rk === rk).length })), chat: chatLog.slice(-40).map((c) => ({ ...c, l: detectLang(c.text ?? '') })), thread: vid ? threadOf(vid).map((m) => ({ ...m, l: detectLang(m.t) })) : null, lang: vid ? langOf(vid) : null, talk });
    }
    const text = String(d.text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim();
    if (op === 'tr') {
      const src = detectLang(text) ?? 'en';
      const to = String(d.to ?? 'zh-TW');
      if (src === to) return res.json({ ok: true, out: text });
      translate(text.slice(0, DM_MAX), src, to).then((r) => res.json('out' in r ? { ok: true, out: r.out || text } : { ok: false, src }), () => res.json({ ok: false, src }));
      return;
    }
    if (!text) return res.json({ ok: false, reason: '沒有打字' });
    if (op === 'say') {
      const t = text.slice(0, SAY_MAX);
      const where = String(d.where ?? 'all');
      const msg = { id: 'staff', name: staffName(), text: t, staff: 1 };
      if (where === 'all') io.emit('chat', msg);
      else io.to(where).emit('chat', msg);
      logChat({ at: Date.now(), name: staffName(), hid: '', where: where === 'all' ? '全部地方' : placeOf(where), ch: 0, text: t });
      console.log(`[作者說話] ${where === 'all' ? '全部地方' : placeOf(where)}：${t}`);
      return res.json({ ok: true });
    }
    if (op === 'dm') {
      const vid = findVid(String(d.hid ?? ''));
      if (!vid) return res.json({ ok: false, reason: '找不到這位玩家' });
      const t = text.slice(0, DM_TR_MAX);
      const ss = socketsOf(vid);
      const at = Date.now();
      const a = authorVid();
      if (a && dms && vid !== a) {
        // 🪄 12/12：寫進作者角色跟他的那一串密頻 → 玩家看到的就是作者角色傳來的
        const pair = pairOf(vid);
        pair.push({ f: a, t, at });
        if (pair.length > DM_KEEP) pair.splice(0, pair.length - DM_KEEP);
        (players[a].dmr ??= {})[vid] = at;
        saveJson('dms.json', dms);
        saveJson('players.json', players);
        for (const s of ss) s.emit('dm', { hid: homeId(a), name: nameOfVid(a), t, at });
      } else {
        pushThread(vid, { from: 's', t, at, seen: true });
        for (const s of ss) s.emit('dm', { hid: 'staff', name: staffName(), t, at }); // 跟一般密頻一樣
      }
      pushBadge?.(vid);
      console.log(`[作者私訊] → ${nameOfVid(vid)}：${t}${ss.length ? '' : '（不在線上，下次上線好友按鈕會有紅點）'}`);
      return res.json({ ok: true, online: ss.length > 0, thread: threadOf(vid) });
    }
    res.json({ ok: false, reason: '不知道要做什麼' });
  }

  /** 玩家在密頻回覆作者（dmSend { hid: 'staff' }） */
  const lastReply = new Map();
  function reply(vid, text) {
    if (!vid || !players[vid]) return { ok: false };
    const now = Date.now();
    if (now - (lastReply.get(vid) ?? 0) < 1500) return { ok: false, reason: 'tooFast' };
    const t = String(text ?? '').replace(/[\u0000-\u001f]/g, ' ').trim().slice(0, 200);
    if (!t) return { ok: false };
    lastReply.set(vid, now);
    const a = authorVid();
    if (a && dms && vid !== a) {
      // 舊版畫面還開著「🪄 營地作者」回覆 → 一樣寫進作者角色那一串
      const pair = pairOf(vid);
      pair.push({ f: vid, t, at: now });
      if (pair.length > DM_KEEP) pair.splice(0, pair.length - DM_KEEP);
      saveJson('dms.json', dms);
      pushBadge?.(a);
    } else pushThread(vid, { from: 'p', t, at: now, seen: false });
    console.log(`[回覆作者] ${nameOfVid(vid)}：${t}`);
    return { ok: true };
  }
  /** 玩家打開跟作者的密頻：對話（me＝玩家自己說的），順便記已讀 */
  function history(vid) {
    const w = players[vid];
    (w.dmr ??= {}).staff = Date.now();
    saveJson('players.json', players);
    return threadOf(vid).map((m) => ({ me: m.from === 'p', t: m.t, at: m.at }));
  }
  const unread = (vid) => (authorVid() && dms ? 0 : (threads[vid] ?? []).filter((m) => m.from === 's' && m.at > (players[vid]?.dmr?.staff ?? 0)).length); // 🪄 有作者帳號：算在一般密頻裡
  /** 好友清單最上面那一行（作者私訊過才有） */
  function friendRow(vid) {
    if (authorVid() && dms) return null; // 🪄 有作者帳號：作者角色那一行由一般好友清單出（index.js dmFriendsOf）
    const l = threads[vid];
    if (!l?.length) return null;
    const last = l.at(-1);
    return { hid: 'staff', name: staffName(), staff: true, online: true, mutual: true, plot: null, loc: null, away: null, unread: unread(vid), last: { t: last.t.slice(0, 40), at: last.at, me: last.from === 'p' } };
  }

  function page(req, res) {
    if (!keyOk(req)) return res.status(403).send('密碼不對');
    res.send(`<!DOCTYPE html><html lang="zh-Hant"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>跟玩家說話</title>
<style>body{font-family:system-ui,sans-serif;background:#1d1714;color:#f5e6d3;padding:16px;max-width:1000px;margin:auto}.box{background:#2c231e;border:1px solid #4a3a30;border-radius:12px;padding:14px;margin:12px 0}input,textarea,select{font:inherit;font-size:16px;padding:8px 10px;border-radius:8px;border:1px solid #5a4a3e;background:#1d1714;color:#f5e6d3;max-width:100%;box-sizing:border-box}button{font:inherit;font-size:14px;padding:7px 14px;border-radius:999px;border:none;background:#ff9a4a;color:#2a1a10;font-weight:700;cursor:pointer;min-height:36px}button{white-space:nowrap}button.ghost{background:transparent;border:1px solid #6a5a4e;color:#f5e6d3}.hint{color:#c8b49e;font-size:13px}.grid{display:grid;grid-template-columns:1fr 1fr;gap:12px}@media(max-width:760px){.grid{grid-template-columns:1fr}}.row{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin:8px 0}.pl{display:flex;justify-content:space-between;align-items:center;gap:8px;padding:8px;border-bottom:1px solid #3a2e26}.pl small{color:#c8b49e}.pl.on{background:#3a2a20;border-radius:8px}.new{background:#e8503c;color:#fff;border-radius:999px;padding:0 7px;font-size:12px;font-weight:700}.log{max-height:340px;overflow:auto;font-size:14px}.log div{padding:3px 0;border-bottom:1px dashed #3a2e26}.log small{color:#9a8a7a}.me{color:#ffb46b}.th{max-height:300px;overflow:auto;display:flex;flex-direction:column;gap:6px;padding:6px;background:#1d1714;border-radius:10px}.bb{max-width:80%;padding:7px 11px;border-radius:14px;background:#fff3e2;color:#3a2416;white-space:pre-wrap;word-break:break-word}.bb.s{align-self:flex-end;background:#f08a3c;color:#2a1608}.bb small{display:block;font-size:10px;opacity:.6}</style></head>
<body>${staffNav(req, 'chat')}<h2>💬 跟玩家說話</h2>
<p class="hint">你的人物不用上線。說的話名字都是「${staffName()}」（你遊戲裡的名字）。私訊跟你遊戲角色的密頻是同一串：這裡傳的、遊戲裡傳的、玩家回的，兩邊都看得到。公開說話：那個地方的人聊天框、聊天紀錄都看得到；私訊：跟遊戲裡的密頻一樣，玩家的好友清單最上面會出現「${staffName()}」和紅點，點進去就能回你，回覆會出現在右邊（這頁每 4 秒自動更新）。不在線上的人下次上線就看得到。</p>
<div class="box"><b>📢 公開說話</b>
<div class="row"><select id="where"><option value="all">🌍 全部地方（所有線上的人）</option></select><input id="say" maxlength="${SAY_MAX}" placeholder="例：大家好，今晚 9:30 營火見！" style="flex:1;min-width:200px"><button id="sayGo">說</button></div><div id="sayMsg" class="hint"></div></div>
<div class="grid">
<div class="box"><b>🟢 線上玩家（<span id="onN">0</span>）</b><p class="hint">點一位玩家，在右邊私訊他</p><div id="ppl"></div>
<div class="hint" style="margin-top:10px">不在線上的人：在右邊打玩家編號，下次他上線就看得到</div></div>
<div class="box"><b>💌 私訊</b> <span id="who" class="me"></span>
<div class="row"><input id="hid" placeholder="玩家編號（點左邊的人會自動填）" style="flex:1"></div>
<div class="th" id="th"><div class="hint">選一位玩家</div></div>
<div class="row"><textarea id="dm" rows="2" maxlength="${DM_MAX}" placeholder="想對他說的話（打中文就好）" style="flex:1"></textarea><button id="dmGo">送出</button></div>
<div class="row"><label class="hint">🌐 他用的語言 <select id="lang"><option value="zh-TW">中文（不用翻）</option><option value="ja">日文</option><option value="en">英文</option><option value="ko">韓文</option><option value="ru">俄文</option></select></label><button class="ghost" id="trGo" hidden></button></div>
<div id="trBox" hidden style="background:#1d1714;border-radius:10px;padding:10px"><div class="hint">翻好的（可以改）</div><textarea id="trOut" rows="2" maxlength="${DM_TR_MAX}" style="width:100%"></textarea><div class="hint">🔁 翻回中文看看意思對不對：<b id="trBack" style="color:#ffd9a8"></b></div><div class="row"><button id="trSend"></button><button class="ghost" id="trNo">不要了</button></div></div>
<div id="dmMsg" class="hint"></div>
<div style="margin-top:10px"><b>📮 最近私訊過的人</b><div id="talk"></div></div></div>
</div>
<div class="box"><b>💬 最近的公開聊天</b><div class="log" id="log"></div></div>
<script>
(function(){
  var K=location.search, $=function(i){return document.getElementById(i)}, esc=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
  var post=function(b){return fetch('/api/staffChat'+K,{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(b)}).then(function(r){return r.json()})};
  var cur='', tm=function(at){return new Date(at).toLocaleString('zh-TW',{hour12:false,month:'numeric',day:'numeric',hour:'2-digit',minute:'2-digit'})};
  // 🌐 翻譯：伺服器先翻（大家共用），額度用完改用這台瀏覽器翻
  var LN={ja:'日文',en:'英文',ko:'韓文',ru:'俄文'},mem={},last=null,langFor='',turn=0; // langFor＝自動選過哪個人的哪種語言（自己改過就不再蓋掉，除非他換語言）
  var tr=function(t,to){return post({op:'tr',text:t,to:to}).then(function(r){if(r.ok)return r.out;
    return fetch('https://api.mymemory.translated.net/get?q='+encodeURIComponent(t)+'&langpair='+r.src+'|'+to).then(function(x){return x.json()}).then(function(d){
      var o=d&&Number(d.responseStatus)===200&&d.responseData&&d.responseData.translatedText;if(!o||o.indexOf('MYMEMORY WARNING')>=0)throw 0;
      var e=document.createElement('textarea');e.innerHTML=o;return to==='zh-TW'?e.value.split('問候').join('你好'):e.value})})};
  var ask=function(t){if(mem[t]&&!mem[t].bad)return;mem[t]={wait:1};tr(t,'zh-TW').then(function(o){mem[t]={o:o}},function(){mem[t]={bad:1}}).then(function(){if(last)draw(last)})};
  /** 外文下面那一行；auto＝自動翻，不然給一顆按鈕 */
  var under=function(t,l,auto){if(!l||l==='zh-TW')return '';var m=mem[t];if(!m&&auto){ask(t);m=mem[t]}
    if(!m)return ' <button class="ghost" data-tr="'+esc(t)+'" style="min-height:26px;padding:1px 9px">🌐</button>';
    return m.wait?'<small>🌐 翻譯中⋯</small>':m.bad?'<small data-tr="'+esc(t)+'" style="cursor:pointer;text-decoration:underline">🌐 翻譯失敗，點我再試</small>':'<div style="border-top:1px dashed #0003;margin-top:4px;padding-top:3px;opacity:.85">🌐 '+esc(m.o)+'</div>'};
  document.addEventListener('click',function(e){var b=e.target.closest('[data-tr]');if(b){ask(b.dataset.tr);if(last)draw(last)}});
  var closeTr=function(){turn++;$('trBox').hidden=true};
  var setLang=function(){var l=$('lang').value,f=l!=='zh-TW';closeTr();$('trGo').hidden=!f;$('trGo').disabled=false;$('trGo').textContent='🌐 先翻成'+(LN[l]||'')+'看看';$('dmGo').textContent=f?'直接送中文':'送出'};
  $('lang').onchange=setLang;$('dm').oninput=closeTr;$('trNo').onclick=closeTr;
  $('trGo').onclick=function(){var t=$('dm').value.trim(),l=$('lang').value;if(!t)return($('dmMsg').textContent='先打想說的話');closeTr();var me=turn;$('trGo').disabled=true;$('dmMsg').textContent='🌐 翻譯中⋯';
    tr(t,l).then(function(o){if(me!==turn)return;$('dmMsg').textContent='';$('trOut').value=o;$('trBack').textContent='⋯';$('trSend').textContent='送出'+LN[l];$('trBox').hidden=false;back()},function(){if(me===turn)$('dmMsg').textContent='❌ 現在翻不了，可以直接送中文（他的遊戲會自動翻）'}).then(function(){$('trGo').disabled=false})};
  var back=function(){var o=$('trOut').value.trim(),me=turn;if(!o)return;$('trBack').textContent='⋯';tr(o,'zh-TW').then(function(z){if(me===turn&&o===$('trOut').value.trim())$('trBack').textContent=z},function(){$('trBack').textContent='（翻不回來）'})};
  $('trOut').onchange=back;
  var send=function(t,btn){var h=cur||$('hid').value.trim();if(!h)return($('dmMsg').textContent='先選一位玩家');if(!t)return;btn.disabled=true;
    post({op:'dm',hid:h,text:t}).then(function(r){$('dmMsg').textContent=r.ok?(r.online?'✅ 送出了（他的密頻收到了）':'📮 他不在線上，下次上線好友按鈕會有紅點'):'❌ '+r.reason;if(r.ok){$('dm').value='';closeTr();cur=h;load()}},function(){$('dmMsg').textContent='❌ 沒送出去，再按一次'}).then(function(){btn.disabled=false})};
  $('trSend').onclick=function(){send($('trOut').value.trim(),$('trSend'))};
  var pick=function(hid,name){if(hid!==cur){closeTr();$('dmMsg').textContent=''}cur=hid;$('hid').value=hid;$('who').textContent=name?('→ '+name):'';load();};
  function draw(r){
    last=r;
    if(r.thread&&r.lang&&langFor!==cur+r.lang&&$('trBox').hidden){langFor=cur+r.lang;$('lang').value=LN[r.lang]?r.lang:'zh-TW';setLang()}
    $('onN').textContent=r.online.length;
    $('ppl').innerHTML=r.online.map(function(p){return '<div class="pl'+(p.hid===cur?' on':'')+'"><div><b>'+esc(p.name)+'</b> '+(p.unread?'<span class="new">'+p.unread+'</span>':'')+'<br><small>'+esc(p.place)+'・'+esc(p.hid)+'</small></div><button class="ghost" data-p="'+esc(p.hid)+'" data-n="'+esc(p.name)+'">💌 私訊</button></div>'}).join('')||'<div class="hint">現在沒有人在線上</div>';
    document.querySelectorAll('[data-p]').forEach(function(b){b.onclick=function(){pick(b.dataset.p,b.dataset.n)}});
    var sel=$('where'),keep=sel.value;sel.innerHTML='<option value="all">🌍 全部地方（所有線上的人）</option>'+r.rooms.map(function(x){return '<option value="'+esc(x.rk)+'">'+esc(x.place)+'（'+x.n+' 人）</option>'}).join('');sel.value=keep;if(sel.value!==keep)sel.value='all';
    var lg=$('log'),atBottom=lg.scrollHeight-lg.scrollTop-lg.clientHeight<40;
    lg.innerHTML=r.chat.map(function(c){return '<div><small>'+tm(c.at)+'・'+esc(c.where||'')+'</small> <b class="'+(c.name==='${staffName()}'?'me':'')+'">'+esc(c.name)+'</b>：'+esc(c.text)+under(c.text,c.l)+'</div>'}).join('');
    if(atBottom)lg.scrollTop=lg.scrollHeight;
    if(r.thread){var th=$('th'),low=th.scrollHeight-th.scrollTop-th.clientHeight<40||th.dataset.h!==cur,top0=th.scrollTop;th.dataset.h=cur;th.innerHTML=r.thread.map(function(m){return '<div class="bb '+(m.from==='s'?'s':'')+'">'+esc(m.t)+under(m.t,m.l,true)+'<small>'+(m.from==='s'?'我':'玩家')+'・'+tm(m.at)+'</small></div>'}).join('')||'<div class="hint">還沒有對話，打一句話試試</div>';th.scrollTop=low?th.scrollHeight:top0;}
    $('talk').innerHTML=r.talk.map(function(x){return '<div class="pl"><div><b>'+esc(x.name)+'</b> '+(x.unread?'<span class="new">'+x.unread+'</span>':'')+'<br><small>'+(x.last.from==='s'?'我：':'')+esc(x.last.t).slice(0,40)+'</small></div><button class="ghost" data-p="'+esc(x.hid)+'" data-n="'+esc(x.name)+'">打開</button></div>'}).join('')||'<div class="hint">還沒有</div>';
    document.querySelectorAll('#talk [data-p]').forEach(function(b){b.onclick=function(){pick(b.dataset.p,b.dataset.n)}});
  }
  function load(){var h=cur||$('hid').value.trim();post({op:'list',hid:h}).then(function(r){if(r.ok&&h===(cur||$('hid').value.trim()))draw(r)})}
  $('hid').onchange=function(){closeTr();cur=$('hid').value.trim();$('who').textContent='';load()};
  $('sayGo').onclick=function(){var t=$('say').value.trim();if(!t)return;$('sayGo').disabled=true;post({op:'say',where:$('where').value,text:t}).then(function(r){$('sayGo').disabled=false;$('sayMsg').textContent=r.ok?'✅ 說出去了':'❌ '+r.reason;if(r.ok)$('say').value='';load()})};
  $('say').onkeydown=function(e){if(e.key==='Enter'&&!e.isComposing)$('sayGo').click()};
  $('dmGo').onclick=function(){send($('dm').value.trim(),$('dmGo'))};
  load();setInterval(load,4000);
})();
</script></body></html>`);
  }

  return { api, page, reply, history, unread, friendRow };
}
