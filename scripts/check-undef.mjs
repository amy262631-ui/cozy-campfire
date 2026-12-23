/**
 * 🔎 用到「沒有引用進來」的名字（12/23 抓到：小舖門口頁少 import taipeiDay，花燈開放那天整頁會打不開）
 *   做法：一個檔案裡所有宣告過的名字收成一份，用到的名字不在裡面、也不是瀏覽器／Node 本來就有的，就是漏引用
 */
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'acorn';

const OK = new Set([...Object.getOwnPropertyNames(globalThis), ...`window document navigator location localStorage sessionStorage history screen innerWidth innerHeight devicePixelRatio addEventListener removeEventListener dispatchEvent requestAnimationFrame cancelAnimationFrame matchMedia getComputedStyle getSelection visualViewport alert confirm prompt open close scrollTo
Image Audio AudioContext webkitAudioContext HTMLElement HTMLInputElement HTMLTextAreaElement HTMLCanvasElement HTMLImageElement Element Node MutationObserver IntersectionObserver ResizeObserver CustomEvent KeyboardEvent PointerEvent MouseEvent TouchEvent FileReader OffscreenCanvas createImageBitmap ImageData Path2D Notification caches indexedDB XMLHttpRequest DOMParser FontFace ClipboardItem MediaRecorder SpeechSynthesisUtterance speechSynthesis requestIdleCallback cancelIdleCallback CSS opener parent self top name event isSecureContext ServiceWorker process Buffer require module exports __dirname __filename arguments undefined NaN Infinity WebGLRenderingContext WebGL2RenderingContext OfflineAudioContext`.split(/\s+/)]);
const files = [];
const walk = (d) => { for (const f of readdirSync(d)) { const p = join(d, f); if (f === 'data' || f === 'node_modules') continue; if (statSync(p).isDirectory()) walk(p); else if (/\.m?js$/.test(f)) files.push(p); } };
walk('src'); walk('server');
const bad = [];
for (const file of files) {
  const src = readFileSync(file, 'utf8');
  const ast = parse(src, { ecmaVersion: 'latest', sourceType: 'module', locations: true, allowHashBang: true });
  const decl = new Set();
  const used = [];
  const pat = (n) => { // 宣告的樣子：{a, b: c}、[a]、...a、a = 1
    if (!n) return;
    if (n.type === 'Identifier') decl.add(n.name);
    else if (n.type === 'ObjectPattern') n.properties.forEach((p) => pat(p.value ?? p.argument));
    else if (n.type === 'ArrayPattern') n.elements.forEach(pat);
    else if (n.type === 'RestElement') pat(n.argument);
    else if (n.type === 'AssignmentPattern') pat(n.left);
  };
  const go = (n) => {
    if (!n || typeof n.type !== 'string') return;
    if (n.type === 'VariableDeclarator') pat(n.id);
    if (/Function/.test(n.type)) (n.id && decl.add(n.id.name)), n.params.forEach(pat);
    if (/^Class/.test(n.type) && n.id) decl.add(n.id.name);
    if (n.type === 'CatchClause') pat(n.param);
    if (/^Import.*Specifier$/.test(n.type)) return void decl.add(n.local.name);
    if (n.type === 'Identifier') return void used.push(n);
    if (n.type === 'LabeledStatement') return go(n.body);
    if (n.type === 'BreakStatement' || n.type === 'ContinueStatement' || n.type === 'ExportSpecifier' || n.type === 'MetaProperty') return;
    for (const k in n) {
      if (k === 'loc' || (!n.computed && ((n.type === 'MemberExpression' && k === 'property') || (/^(Property|MethodDefinition|PropertyDefinition)$/.test(n.type) && k === 'key')))) continue;
      const v = n[k];
      if (Array.isArray(v)) v.forEach(go);
      else if (v && typeof v === 'object') go(v);
    }
  };
  go(ast);
  const seen = new Set();
  for (const u of used) if (!decl.has(u.name) && !OK.has(u.name) && !seen.has(u.name)) seen.add(u.name), bad.push(`${file}:${u.loc.start.line}「${u.name}」`);
}
if (bad.length) console.log(`❌ 用到沒有引用的名字 ${bad.length} 個：\n   ${bad.join('\n   ')}`), process.exit(1);
console.log(`✅ ${files.length} 個檔案沒有漏引用`);
