/**
 * 資料存放：留言、繪馬、石塔、釣魚排行、統計。
 *
 * Render 免費版每次重新部署都會清空硬碟，所以：
 *   - 有設定 Upstash（環境變數 UPSTASH_REDIS_REST_URL、UPSTASH_REDIS_REST_TOKEN）→ 存在 Upstash，永久保存
 *   - 沒設定 → 存在 server/data/*.json（本機開發用；Render 上重新部署會不見）
 *
 * 第一次接上 Upstash 時，如果 Upstash 裡還沒有資料，會用 server/data/ 裡的檔案當初始資料（用來還原備份）。
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

const URL_ = process.env.UPSTASH_REDIS_REST_URL;
const TOKEN = process.env.UPSTASH_REDIS_REST_TOKEN;
export const remote = !!(URL_ && TOKEN);
export const recentWrites = [];
const PREFIX = 'cozy:';

let dataDir = '';
/** 給 /api/health 看的狀態 */
export const status = { mode: remote ? 'upstash' : 'local', ok: !remote, lastError: null, lastSave: null };

/** 啟動時：確認 Upstash 真的能寫入、讀回（不只是有設定） */
export async function init(dir) {
  dataDir = dir;
  if (!remote) {
    console.log('[存檔] 使用本機檔案（Render 重新部署會清空；建議設定 Upstash）');
    return;
  }
  if (/^["'\s]|["'\s]$/.test(URL_) || /^["'\s]|["'\s]$/.test(TOKEN)) {
    console.warn('[存檔] ⚠️ UPSTASH 網址或 token 前後有引號或空格，請到 Render 的 Environment 刪掉');
  }
  // 11/11：部署卡在「Deploying...」什麼字都沒有 → 先印一行，連不上就每 5 秒重試並寫出原因。
  // 一直連不上（約 2 分鐘）就停止啟動：Render 會判定部署失敗、繼續用舊版，不會用空的資料蓋掉存檔。
  console.log('[存檔] 連線 Upstash 中⋯');
  for (let i = 1; ; i++) {
    try {
      const stamp = String(Date.now());
      await redis(['SET', PREFIX + '_check', stamp]);
      const back = await redis(['GET', PREFIX + '_check']);
      if (back !== stamp) throw new Error('寫入後讀回的值不一樣');
      status.ok = true;
      console.log('[存檔] Upstash 連線測試：可以寫入、讀取 ✅ 重新部署也不會遺失資料');
      return;
    } catch (err) {
      status.ok = false;
      status.lastError = err.message;
      console.error(`[存檔] ❌ Upstash 連線測試失敗（第 ${i} 次）：${err.message}`);
      if (i >= 24) {
        console.error('[存檔] ❌ 請檢查 Render 的 UPSTASH_REDIS_REST_URL／TOKEN（不要用「只讀令牌」、不要有引號或空格），或 Upstash 的用量是不是滿了');
        throw new Error('Upstash 連不上，停止啟動（舊版會繼續運作）');
      }
      await new Promise((r) => setTimeout(r, 5000));
    }
  }
}

/**
 * 省流量（11/07）：存進 Upstash 前先 gzip 壓縮，再轉成文字（開頭加 gz:）。
 * 讀的時候兩種都認得：舊的純 JSON、新的 gz: 壓縮版，所以不用搬資料。
 */
// 壓縮放到背景執行緒（gzip 非同步），免費主機 CPU 很小，不要讓存檔卡住遊戲
const gzip = (buf) => new Promise((ok, no) => zlib.gzip(buf, (err, out) => (err ? no(err) : ok(out))));
const pack = async (data) => 'gz:' + (await gzip(JSON.stringify(data))).toString('base64');
const unpack = (raw) => (typeof raw === 'string' && raw.startsWith('gz:') ? JSON.parse(zlib.gunzipSync(Buffer.from(raw.slice(3), 'base64')).toString('utf8')) : JSON.parse(raw));

// 🤝 12/22 交棒後（handlers/handover.js）：這台不能再寫任何東西，免得蓋掉新機器的存檔
let frozen = false;
export const freeze = (on) => (frozen = !!on);
const READS = new Set(['GET', 'MGET', 'SCAN']);
/** 現在是哪一台在管存檔（新機器讀完存檔後寫上自己的名字） */
export const getOwner = () => redis(['GET', PREFIX + '_owner']);
export const setOwner = (id) => (remote ? redis(['SET', PREFIX + '_owner', id]).catch((err) => console.warn('[交棒] 記名字失敗：', err.message)) : null);

async function redis(args, ms = 15000) {
  if (frozen && !READS.has(args[0])) return 'OK';
  const res = await fetch(URL_.trim().replace(/^["']|["']$/g, ''), {
    signal: AbortSignal.timeout(ms), // 等太久就報錯（不要卡住不動）
    method: 'POST',
    headers: { Authorization: `Bearer ${TOKEN.trim().replace(/^["']|["']$/g, '')}` },
    body: JSON.stringify(args),
  });
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Upstash 回應不是 JSON（HTTP ${res.status}）：${text.slice(0, 80)}`);
  }
  if (json.error) throw new Error(json.error);
  return json.result;
}

function readLocal(file) {
  try {
    return JSON.parse(fs.readFileSync(path.join(dataDir, file), 'utf8'));
  } catch {
    return undefined;
  }
}

function writeLocal(file, data) {
  fs.mkdir(dataDir, { recursive: true }, () =>
    fs.writeFile(path.join(dataDir, file), JSON.stringify(data), (err) => err && console.warn(`[存檔] ${file} 寫入失敗：`, err.message)),
  );
}

/**
 * 讀一份資料（啟動時呼叫）。Upstash 沒有的話，用本機檔案（並順便存進 Upstash）。
 * @returns {Promise<any>}
 */
export async function load(file) {
  const local = readLocal(file);
  if (!remote) return local;
  // 11/11：讀不到不能改用本機檔案（Render 上本機是空的，之後一存檔就會把 Upstash 的真資料蓋掉）→ 重試，還是不行就停止啟動
  for (let i = 1; ; i++) {
    try {
      const raw = await redis(['GET', PREFIX + file], 30000);
      if (raw != null) return unpack(raw);
      if (local !== undefined) {
        await redis(['SET', PREFIX + file, await pack(local)]);
        console.log(`[存檔] 已把 ${file} 匯入 Upstash`);
      }
      return local;
    } catch (err) {
      console.error(`[存檔] ❌ 讀取 Upstash 的 ${file} 失敗（第 ${i} 次）：`, err.message);
      if (i >= 5) throw new Error(`讀不到 ${file}，停止啟動（舊版會繼續運作）`);
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

const timers = {};
const sizeLogAt = {};
/** 還沒寫出去的資料（伺服器要關機時要先寫完） */
const pending = new Map();

async function write(file) {
  let data = pending.get(file);
  pending.delete(file);
  clearTimeout(timers[file]);
  delete timers[file];
  if (typeof data === 'function') data = data(); // 💰 11/30：要寫的時候才算內容（玩家資料瘦身：只寫最近有來的人）
  if (data === undefined) return;
  // 12/15 記憶體：接了 Upstash 就不寫本機檔（Render 的硬碟重新部署就清空，寫了也沒用，還多轉一次整包文字）
  if (!remote) return writeLocal(file, data);
  try {
    const t0 = Date.now();
    const body = await pack(data);
    await redis(['SET', PREFIX + file, body]);
    recentWrites.push({ t: Date.now(), file, kb: Math.round(body.length / 1024), ms: Date.now() - t0 }); // 🔎 12/16 記憶體突增時看最近存了什麼
    if (recentWrites.length > 20) recentWrites.shift();
    // 📏 大檔每 10 分鐘記一次：存了多大、花多久（抓記憶體一直長的原因）
    if (body.length > 200e3 && Date.now() - (sizeLogAt[file] ?? 0) > 600e3) {
      sizeLogAt[file] = Date.now();
      console.log(`[存檔大小] ${file} ${(body.length / 1e6).toFixed(2)}MB（壓縮後）${Date.now() - t0}ms`);
    }
    status.ok = true;
    status.lastSave = new Date().toISOString();
  } catch (err) {
    status.ok = false;
    status.lastError = err.message;
    console.error(`[存檔] ❌ 寫入 Upstash 的 ${file} 失敗：`, err.message);
  }
}

/**
 * 存一份資料。連續修改時延遲合併成一次（省 Upstash 的使用量）。
 * @param {number} delay 毫秒
 */
export function save(file, data, delay = 2000, maxWait = MAX_WAIT) {
  pending.set(file, data);
  clearTimeout(timers[file]);
  // 一直有人在改（例如很多人在玩）時，最多等 MAX_WAIT 就一定寫一次，不會一直往後延
  firstAt[file] ??= Date.now();
  const wait = Math.max(0, Math.min(delay, firstAt[file] + maxWait - Date.now()));
  timers[file] = setTimeout(() => {
    delete firstAt[file];
    write(file);
  }, wait);
}
const firstAt = {};
const MAX_WAIT = 120000;

/** 馬上寫一份並等它寫完；回傳有沒有成功寫進 Upstash（沒接 Upstash 時寫本機檔就算成功） */
export async function saveNow(file, data) {
  pending.set(file, data);
  await write(file);
  return !remote || status.ok;
}

/** 立刻把所有還沒寫出去的資料寫完（重新部署、關機前呼叫） */
export async function flush(except = []) {
  // 12/18：緊急存檔時可以跳過大檔（players.json 備份），免得快滿時又借一大塊記憶體
  await Promise.all([...pending.keys()].filter((f) => !except.includes(f)).map((f) => write(f)));
}

// ---------- 👤 12/18 存檔改「每個玩家一份」（作者勾 H，原排 1/16～1/25 提前做） ----------
//   Upstash 裡每人一個 key：cozy:p:<vid>；只寫「這次有改的人」，用 MSET 一次寫一批（一批算 1 個指令，不會多吃免費額度）
//   本機（沒接 Upstash）：server/data/p/<vid>.json
//   小資料（錢包很空的新玩家）直接存文字；大一點才 gzip（太小的壓了反而變大）
const PKEY = PREFIX + 'p:';
const pDir = () => path.join(dataDir, 'p');
const pFile = (vid) => path.join(pDir(), encodeURIComponent(vid) + '.json');
const packOne = async (json) => (json.length > 300 ? 'gz:' + (await gzip(json)).toString('base64') : json);

/** 開機讀全部玩家（每人一份）；一個都沒有（還沒搬過）回傳 null */
export async function loadPlayersSplit() {
  if (!remote) {
    let names = [];
    try {
      names = fs.readdirSync(pDir()).filter((f) => f.endsWith('.json'));
    } catch {
      return null;
    }
    if (!names.length) return null;
    const out = {};
    for (const f of names) {
      try {
        out[decodeURIComponent(f.slice(0, -5))] = JSON.parse(fs.readFileSync(path.join(pDir(), f), 'utf8'));
      } catch {}
    }
    return out;
  }
  for (let i = 1; ; i++) {
    try {
      const keys = [];
      let cur = '0';
      do {
        const [next, got] = await redis(['SCAN', cur, 'MATCH', PKEY + '*', 'COUNT', 1000], 30000);
        cur = String(next);
        keys.push(...got);
      } while (cur !== '0');
      if (!keys.length) return null;
      const out = {};
      for (let j = 0; j < keys.length; j += 200) {
        const part = keys.slice(j, j + 200);
        const vals = await redis(['MGET', ...part], 30000);
        part.forEach((k, n) => {
          if (vals[n] == null) return;
          try {
            out[k.slice(PKEY.length)] = unpack(vals[n]);
          } catch (err) {
            console.error(`[存檔每人一份] ${k} 讀不懂，略過：`, err.message);
          }
        });
      }
      return out;
    } catch (err) {
      console.error(`[存檔每人一份] ❌ 讀取失敗（第 ${i} 次）：`, err.message);
      if (i >= 5) throw new Error('讀不到每人一份的玩家存檔，停止啟動（舊版會繼續運作）');
      await new Promise((r) => setTimeout(r, 3000));
    }
  }
}

/**
 * 寫一批玩家：rows＝[[vid, JSON 文字]]、dels＝要刪掉的 vid（錢包滿 3 萬筆被擠掉的）
 * @returns {Promise<boolean>} 有沒有寫成功（失敗的話下次會再寫）
 */
export async function savePlayersSplit(rows, dels = []) {
  if (!rows.length && !dels.length) return true;
  const t0 = Date.now();
  if (!remote) {
    fs.mkdirSync(pDir(), { recursive: true });
    for (const [vid, json] of rows) fs.writeFileSync(pFile(vid), json);
    for (const vid of dels) fs.rmSync(pFile(vid), { force: true });
    return true;
  }
  try {
    let bytes = 0;
    // 一個請求最多 10MB → 每 2MB 切一批
    let args = ['MSET'];
    let size = 0;
    const send = async () => {
      if (args.length > 1) await redis(args, 30000);
      args = ['MSET'];
      size = 0;
    };
    for (const [vid, json] of rows) {
      const v = await packOne(json);
      args.push(PKEY + vid, v);
      size += v.length;
      bytes += v.length;
      if (size > 2e6) await send();
    }
    await send();
    if (dels.length) await redis(['DEL', ...dels.map((v) => PKEY + v)]);
    recentWrites.push({ t: Date.now(), file: `每人一份×${rows.length}`, kb: Math.round(bytes / 1024), ms: Date.now() - t0 });
    if (recentWrites.length > 20) recentWrites.shift();
    status.ok = true;
    status.lastSave = new Date().toISOString();
    return true;
  } catch (err) {
    status.ok = false;
    status.lastError = err.message;
    console.error('[存檔每人一份] ❌ 寫入失敗（下次再寫）：', err.message);
    return false;
  }
}
