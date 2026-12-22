/**
 * 🤝 12/22 推版時新舊機器交棒（規範 14：獨立檔案，index.js 只接線）
 *
 *   為什麼：Render 換版時新機器先開好、接手新連線，舊機器 60 秒後才收到關機通知。以前新機器一開機就讀存檔，
 *           玩家這段時間在舊機器上買的東西、賺的松果，換到新機器就不見（本機模擬確認過）。
 *   做法：新機器讀存檔「之前」，透過公開網址（這時還是連到舊機器）說「換我了」→ 舊機器：
 *           ① 請大家重新連線、不再收新連線 ② 全部存好 ③ 之後一個字都不寫（免得蓋掉新機器的）→ 回 OK → 新機器才讀存檔
 *   保險：
 *     - 舊機器沒有這個功能（第一次推）、當機重開、連不到 → 照以前的方式開機
 *     - 新機器開失敗：舊機器 3 分鐘後看 Upstash 的 cozy:_owner，不是新機器的名字就自己恢復營業；
 *       新機器有開好、但 17 分鐘後舊機器還沒被關（Render 取消這次部署）→ 也恢復
 *   開關：Render 環境變數 HANDOVER=0 整個關掉。本機測試用 HANDOVER_URL 指定舊機器的網址
 */
import crypto from 'node:crypto';

export const MY_ID = crypto.randomUUID();
const OFF = process.env.HANDOVER === '0';
const BASE = (process.env.HANDOVER_URL || process.env.RENDER_EXTERNAL_URL || '').replace(/\/+$/, '');
const secret = () => crypto.createHash('sha256').update(`handover:${process.env.UPSTASH_REDIS_REST_TOKEN ?? ''}`).digest('hex');
const REVIVE_MS = Number(process.env.HANDOVER_REVIVE_MS) || 3 * 60e3;
const GIVE_UP_MS = 17 * 60e3;

/** 新機器：讀存檔之前呼叫。回傳有沒有交棒成功（失敗也照樣開機） */
export async function takeOver(remote) {
  if (OFF || !remote || !BASE) return false;
  const headers = { 'x-handover': secret(), 'content-type': 'application/json' };
  try {
    // 先問有沒有舊機器在（很快）：沒有的話不用等
    const hi = await fetch(`${BASE}/api/handover`, { headers, signal: AbortSignal.timeout(5000) });
    const j = await hi.json().catch(() => null);
    if (!j?.handover || j.id === MY_ID) return console.log('[交棒] 舊機器還沒有這個功能（或沒有舊機器）→ 照一般方式開機'), false;
    const t0 = Date.now();
    const r = await fetch(`${BASE}/api/handover`, { method: 'POST', headers, body: JSON.stringify({ id: MY_ID }), signal: AbortSignal.timeout(40000) });
    const d = await r.json().catch(() => null);
    console.log(d?.ok ? `[交棒] ✅ 舊機器存好了（${Date.now() - t0}ms，${d.players} 人重新連線）→ 開始讀存檔` : `[交棒] ⚠️ 舊機器沒有存好：${d?.reason ?? r.status}`);
    return !!d?.ok;
  } catch (err) {
    console.log(`[交棒] 找不到舊機器（${err.name === 'TimeoutError' ? '等太久' : err.message}）→ 照一般方式開機`);
    return false;
  }
}

/**
 * 舊機器這一邊
 * @param api { io, app 之前要掛的東西由 index 接, storage, saveAll(): Promise, onRevive() }
 */
export function createHandover(api) {
  let closed = false; // 已經交棒：不收連線、不寫存檔
  let running = null;
  const ok = (req) => {
    const got = Buffer.from(String(req.headers['x-handover'] ?? ''));
    const want = Buffer.from(secret());
    return !OFF && api.storage.remote && got.length === want.length && crypto.timingSafeEqual(got, want);
  };

  async function close(newId) {
    closed = true;
    const n = api.io.sockets.sockets.size;
    console.log(`[交棒] 新機器來了：請 ${n} 人重新連線，存檔中⋯`);
    api.announce();
    await new Promise((r) => setTimeout(r, 400));
    for (const s of [...api.io.sockets.sockets.values()]) s.conn.close(); // 用「連線斷掉」的方式，玩家畫面會自己重連（disconnect() 不會）
    await new Promise((r) => setTimeout(r, 300)); // 等每個人離開的收尾做完
    try {
      if (!(await api.saveAll())) throw new Error('寫入 Upstash 沒成功');
    } catch (err) {
      closed = false;
      console.error('[交棒] ❌ 存檔失敗，舊機器繼續營業：', err.message);
      return { ok: false, reason: 'save' };
    }
    api.storage.freeze(true);
    console.log('[交棒] ✅ 存好了，之後由新機器接手');
    watch(newId, Date.now());
    return { ok: true, players: n };
  }

  /** 新機器沒開成功 → 舊機器恢復營業 */
  function watch(newId, t0) {
    const again = () => setTimeout(async () => {
      const owner = await api.storage.getOwner().catch(() => undefined);
      const past = Date.now() - t0;
      if (owner === undefined && past < GIVE_UP_MS) return again(); // 問不到就再等
      if (owner === newId && past < GIVE_UP_MS) return again();
      api.storage.freeze(false);
      closed = false;
      running = null;
      api.onRevive();
      console.log('[交棒] ⚠️ 新機器沒有開成功 → 舊機器恢復營業');
    }, Math.min(REVIVE_MS, 180e3)).unref();
    again();
  }

  return {
    get closed() {
      return closed;
    },
    /** express：放在最前面。交棒後 API 一律 503（綠界付款通知會自己重送到新機器） */
    middleware(req, res, next) {
      if (req.path === '/api/handover') {
        if (!ok(req)) return res.status(404).json({ ok: false });
        if (req.method !== 'POST') return res.json({ handover: 1, id: MY_ID });
        let body = '';
        req.on('data', (d) => (body += d).length > 500 && req.destroy());
        req.on('end', async () => {
          let id = '';
          try {
            id = String(JSON.parse(body).id ?? '');
          } catch {}
          if (!id || id === MY_ID) return res.json({ ok: false, reason: 'self' });
          res.json(await (running ??= close(id).then((r) => (r.ok || (running = null), r))));
        });
        return;
      }
      if (closed && req.path.startsWith('/api/') && req.path !== '/api/health') return res.status(503).json({ ok: false, reason: 'handover' });
      next();
    },
  };
}
