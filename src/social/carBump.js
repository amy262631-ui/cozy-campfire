/**
 * 🚙💥 車子碰到人、碰到別台車（作者 12/29 07:51「車子撞人物會穿過」「物理特性準確點」）
 *   車＝照車身的長方形（圓角），人＝圓形。車重人輕：人被推著走，離開車子後靠地面摩擦慢慢停；兩台車一樣重，各退一點
 *   每個人只搬「自己」：走路的人自己讓開，開車的人自己停下；別人的位置在開車的人畫面上先推，等對方的位置傳來再接上（不會看到穿過去）
 *   坐著、躺著休息的人：只擠開一點點，車子慢下來、自己往旁邊滑開繞過去
 */
export const CAR_L = 0.97; // 車身半長（已經乘 0.7）
export const CAR_W = 0.7; // 半寬
const ROUND = 0.2; // 車角的圓角
const BODY = 0.28; // 人的半徑
const FRICTION = 9; // 滑行每秒慢多少（公尺／秒）
const MAX_SLIDE = 2.6; // 12/29 08:03 作者：「人物能夠些微被推走」
const LAG = 1.6; // 開車的人畫面上最多先把別人推多遠；對方一直沒動（網路斷了、手機關螢幕）就當成推不動
const LIGHT = new Set(['idle', 'walk', 'run', 'free', 'ride']); // 站著、走路、騎車＝推得動
const REST = new Set(['blanket', 'stargaze']); // 坐在、躺在地上休息：只會被擠開一點點，車子自己繞過去（坐在椅子上的不動）

const clamp = (v, m) => Math.max(-m, Math.min(m, v));

/** 車（中心 c.x c.z、方向 c.ry）和一個圓：碰到就回 { n 車→人的方向, pen 疊進去多少, side 在車頭車尾偏哪邊 } */
export function hitCircle(c, x, z, r) {
  const [s, k] = [Math.sin(c.ry), Math.cos(c.ry)];
  const [dx, dz] = [x - c.x, z - c.z];
  const f = dx * s + dz * k;
  const w = dx * k - dz * s;
  const [L, W] = [CAR_L - ROUND, CAR_W - ROUND];
  let ef = f - clamp(f, L);
  let ew = w - clamp(w, W);
  let pen;
  const d = Math.hypot(ef, ew);
  if (d > 1e-6) (pen = ROUND + r - d), (ef /= d), (ew /= d);
  else if (L - Math.abs(f) < W - Math.abs(w)) (pen = L - Math.abs(f) + ROUND + r), (ef = Math.sign(f) || 1), (ew = 0);
  else (pen = W - Math.abs(w) + ROUND + r), (ef = 0), (ew = Math.sign(w) || 1);
  if (pen <= 0) return null;
  const side = Math.abs(ef) > 0.7 ? Math.sign(w) || 1 : 0;
  return { nx: ef * s + ew * k, nz: ef * k - ew * s, pen, sx: side * k, sz: -side * s };
}

/** 兩台車：碰到就回 a→b 的方向和疊進去多少 */
export function hitCar(a, b) {
  const [dx, dz] = [b.x - a.x, b.z - a.z];
  if (dx * dx + dz * dz > 6) return null;
  const ax = [a, b].flatMap((c) => [[Math.sin(c.ry), Math.cos(c.ry)], [Math.cos(c.ry), -Math.sin(c.ry)]]);
  const reach = (i, n) => CAR_L * Math.abs(ax[i][0] * n[0] + ax[i][1] * n[1]) + CAR_W * Math.abs(ax[i + 1][0] * n[0] + ax[i + 1][1] * n[1]);
  let best = null;
  for (const n of ax) {
    const d = dx * n[0] + dz * n[1];
    const pen = reach(0, n) + reach(2, n) - Math.abs(d);
    if (pen <= 0) return null;
    const q = d < 0 ? -1 : 1;
    if (!best || pen < best.pen) best = { nx: n[0] * q, nz: n[1] * q, pen };
  }
  return best;
}

export function createCarBump({ player, actions, remotes, net, at, jolt }) {
  const seen = new Map(); // 車主 id → 上一幀的位置、車速
  const slide = { x: 0, z: 0 }; // 自己被撞之後的滑行
  const tmp = player.position.clone();

  const track = (dt) => {
    for (const p of remotes.players.values()) {
      const c = p.state === 'drive' ? at(p.id) : null;
      if (!c) {
        seen.delete(p.id);
        continue;
      }
      let o = seen.get(p.id);
      if (!o) seen.set(p.id, (o = { ...c, vx: 0, vz: 0 }));
      let [vx, vz] = [(c.x - o.x) / dt, (c.z - o.z) / dt];
      if (Math.hypot(vx, vz) > 14) vx = vz = 0; // 換地方瞬間移動
      const k = Math.min(1, dt * 15);
      Object.assign(o, c, { vx: o.vx + (vx - o.vx) * k, vz: o.vz + (vz - o.vz) * k });
    }
    for (const id of seen.keys()) if (!remotes.get(id)) seen.delete(id);
  };
  const kick = (x, z) => {
    slide.x += x;
    slide.z += z;
    const v = Math.hypot(slide.x, slide.z);
    if (v > MAX_SLIDE) (slide.x *= MAX_SLIDE / v), (slide.z *= MAX_SLIDE / v);
  };

  /** 我在走路：被車推開 */
  const walk = (dt, room, rest) => {
    for (const c of seen.values()) {
      const h = hitCircle(c, player.position.x, player.position.z, BODY + 0.05);
      if (!h) continue;
      const vn = c.vx * h.nx + c.vz * h.nz;
      const gap = vn - (slide.x * h.nx + slide.z * h.nz);
      const g = gap * (rest ? 0.3 : 0.8);
      if (vn > 0.3 && gap > 0) kick(h.nx * g + h.sx * g * 1.3, h.nz * g + h.sz * g * 1.3); // 車頭撞到：往偏的那一邊滑出去，不會一直被頂著
      const m = Math.min(h.pen, (rest ? 0.8 : Math.hypot(c.vx, c.vz) + 2.5) * dt);
      player.moveBy(h.nx * m, h.nz * m, room);
    }
  };

  /** 我在開車：碰到人、碰到別台車 */
  const drive = (dt, room) => {
    const v = player.velocity;
    const me = () => at(net.id);
    const speed = Math.hypot(v.x, v.z);
    const back = (h, m) => player.moveBy(-h.nx * m, -h.nz * m, room);
    const stop = (h, keep) => {
      const vn = v.x * h.nx + v.z * h.nz;
      if (vn > 0) (v.x -= h.nx * vn * (1 - keep)), (v.z -= h.nz * vn * (1 - keep));
      return vn;
    };
    for (const p of remotes.players.values()) {
      if (p.state === 'drive' || p.state === 'carpool' || p.state === 'pillion') continue;
      if (Math.abs(p.pos.x - player.position.x) > 2 || Math.abs(p.pos.z - player.position.z) > 2) continue;
      const h = hitCircle(me(), p.pos.x, p.pos.z, BODY);
      if (!h) continue;
      const now = performance.now();
      if (!p.npc && LIGHT.has(p.state) && !(p.bumpStuck > now)) {
        const go = h.pen + 0.002;
        const s = Math.min(speed, 4) * 1.1 * dt;
        tmp.set(p.pos.x + h.nx * go + h.sx * s, 0, p.pos.z + h.nz * go + h.sz * s);
        room.resolveCollision(tmp, BODY); // 後面是牆就推不動
        if (Math.hypot(tmp.x - p.target.x, tmp.z - p.target.z) < LAG) {
          p.pos.x = p.group.position.x = tmp.x;
          p.pos.z = p.group.position.z = tmp.z;
          if (stop(h, Math.exp(-5 * dt)) > 2) jolt(net.id);
          const rest = hitCircle(me(), p.pos.x, p.pos.z, BODY);
          if (rest && rest.pen > 0.01) stop(rest, 0), back(rest, rest.pen);
          continue;
        }
        p.bumpStuck = now + 1500;
      } else if (p.bumpStuck > now) p.bumpStuck = now + 1500;
      if (speed < 0.2 && p.npc) continue; // 車停著、居民自己走過來：不要把車推走
      if (stop(h, 0) > 2) jolt(net.id);
      back(h, Math.min(h.pen, (speed + 2.5) * dt));
      if (speed > 0.2) player.moveBy(-h.sx * 1.6 * dt, -h.sz * 1.6 * dt, room); // 一直往前開：車子自己往旁邊滑，繞過去
    }
    for (const o of seen.values()) {
      const h = hitCar(me(), o);
      if (!h) continue;
      const close = (v.x + slide.x - o.vx) * h.nx + (v.z + slide.z - o.vz) * h.nz;
      stop(h, 0);
      if (close > 0.4) {
        kick(-h.nx * close * 0.55, -h.nz * close * 0.55); // 一樣重：速度一人一半，再彈開一點點
        if (close > 1.5) jolt(net.id);
      }
      back(h, Math.min(h.pen, (speed + Math.hypot(o.vx, o.vz) + 2.5) * dt));
    }
  };

  return {
    slide,
    tick(dt, room) {
      if (!room || dt <= 0) {
        seen.clear();
        slide.x = slide.z = 0;
        return;
      }
      track(dt);
      const st = actions.state;
      if (st === 'drive') drive(dt, room);
      else if (!actions.seat && !actions.boat && (LIGHT.has(player.actionState) || REST.has(player.actionState))) walk(dt, room, REST.has(player.actionState));
      else slide.x = slide.z = 0;
      const s = Math.hypot(slide.x, slide.z);
      if (s > 0.01) {
        player.moveBy(slide.x * dt, slide.z * dt, room);
        const k = Math.max(0, s - FRICTION * dt) / s;
        slide.x *= k;
        slide.z *= k;
      }
      player.mesh.position.x = player.position.x;
      player.mesh.position.z = player.position.z;
    },
  };
}
