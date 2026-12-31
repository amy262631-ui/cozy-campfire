import { createRequire } from 'module';
const { io } = createRequire('/home/claude/cc-shop/')('socket.io-client');
const LEAD = process.argv[2], N = 19, B = [], W = (t) => new Promise((r) => setTimeout(r, t)), log = (...a) => console.log(...a), carry = [], hist = [], TM = [];
for (let i = 0; i < N; i++) {
  const s = io('http://localhost:3999', { transports: ['websocket'], extraHeaders: { 'x-forwarded-for': `9.9.${i}.9` } });
  const b = { s, i, x: -5 + (i % 5) * 0.8, z: 9.5 + Math.floor(i / 5) * 0.8, ry: 0 }; B.push(b);
  await new Promise((r) => s.on('connect', r));
  const res = await new Promise((r) => s.emit('join', { name: `小隊員${i + 1}`, vid: `botvidbot${10 + i}xx`, room: 'forest_main', zone: 0, species: i % 4, fur: i % 5 }, r));
  if (!res?.ok) log('進不來', i, JSON.stringify(res).slice(0, 200));
  b.id = s.id; s.on('handAsk', (d) => s.emit('handAns', { from: d.from, ok: true }, (r) => (b.ans = r)));
  s.on('handTeam', (d) => (b.k = d.m.indexOf(s.id))); s.on('handCarry', (d) => carry.push(i)); await W(120);
}
B[0].s.on('states', (L) => { const e = L[LEAD]; if (e) { hist.push({ x: e[0], z: e[1] }); if (hist.length > 400) hist.shift(); } });
B[0].s.on('handTeam', (d) => TM.push([d.m.length, d.open]));
setInterval(() => B.forEach((b) => { // 假人走得很爛：慢半拍、有兩個人整路站著不動
  const f = hist[Math.max(0, hist.length - 1 - (b.k || 0) * 5)]; if (f && b.k > 0 && !b.stop) { const d = Math.hypot(f.x - b.x, f.z - b.z); if (d > 0.3) { b.x += (f.x - b.x) * 0.3; b.z += (f.z - b.z) * 0.3; } }
  b.s.emit('state', [b.x, b.z, b.ry, 'walk', 0, 0]); }), 100);
const Q = (b, e, d) => new Promise((r) => { b.s.emit(e, d, r); setTimeout(() => r({ to: 1 }), 4000); });
log('IDS', B.map((b) => b.id).join(','));
process.stdin.on('data', async (d) => {
  const [c, a, z] = String(d).trim().split(' ');
  if (c === 'join') { const o = []; for (let i = +a; i < +z; i++) o.push(Q(B[i], 'handJoin', { to: B[0].id })); log('JOIN', JSON.stringify((await Promise.all(o)).map((r) => (r.ok ? (r.on ? 2 : 1) : r.reason)))); }
  if (c === 'stop') { for (const i of [3, 8]) B[i].stop = 1; log('STOP'); }
  if (c === 'off') { B[+a].s.emit('handOff', {}); await W(500); log('OFF', JSON.stringify(TM.at(-1)), B.map((b) => b.k).join(',')); }
  if (c === 'info') log('INFO', JSON.stringify(TM.at(-1)), 'carry', carry.length);
});
