import { buildChick } from './chickModel.js';
import { ckLook, CK_GROW } from '../game/chick.js';

/**
 * 🐣 帳篷裡的小雞：在一樓走來走去、啄啄地板、打瞌睡（每個人的畫面自己走，跟小精靈散步一樣）
 *   room 給：group、randFree()、groundFree(x, z, r)
 */
export const ckSize = (ck) => (ck?.w || (ck?.n ?? 0) >= CK_GROW ? 0.72 : 0.58);
const SPEED = 0.42;

export function createHomeChick({ group, randFree, groundFree }) {
  let o = null;
  let sig = '';
  let held = false;
  const w = { x: 0, z: 0, tx: 0, tz: 0, mode: 'idle', t: 1, cheer: 0, ry: 0 };
  const rest = () => {
    const r = Math.random();
    w.mode = r < 0.42 ? 'peck' : r < 0.55 ? 'nap' : 'idle';
    w.t = w.mode === 'nap' ? 7 + Math.random() * 6 : 2 + Math.random() * 3;
  };
  return {
    get on() {
      return !!o && !held;
    },
    get pos() {
      return w;
    },
    /** 換家、家具重畫：重新站好 */
    set(ck) {
      const look = ck ? ckLook(ck) : null;
      const s = ck ? `${look}|${ckSize(ck)}` : '';
      if (s !== sig) {
        const had = !!o;
        o?.removeFromParent();
        o = null;
        sig = s;
        if (!ck) return;
        o = buildChick(look);
        o.scale.setScalar(ckSize(ck));
        o.userData.homeSpirit = true; // 家具合併、清除時跳過
        if (!had) {
          const at = randFree();
          if (at) (w.x = at.x), (w.z = at.z);
        }
      }
      if (!o) return;
      if (o.parent !== group) group.add(o);
      if (!groundFree(w.x, w.z, 0.2)) {
        const at = randFree();
        if (at) (w.x = at.x), (w.z = at.z);
      }
      w.mode = 'idle';
      w.t = 1;
    },
    hold(on) {
      held = on;
    },
    /** 放在某個地方（抱著走一走再放下） */
    put(x, z) {
      if (groundFree(x, z, 0.15)) (w.x = x), (w.z = z);
      w.mode = 'idle';
      w.t = 2;
    },
    cheer(s = 2.2) {
      w.cheer = s;
      w.mode = 'idle';
      w.t = s + 1;
    },
    /** me：玩家在旁邊就看著他 */
    update(dt, time, me) {
      if (!o) return;
      o.visible = !held;
      if (held) return;
      w.cheer = Math.max(0, w.cheer - dt);
      w.t -= dt;
      const { head, wings } = o.userData;
      let y = 0;
      let nod = Math.sin(time * 1.6) * 0.05;
      let look = Math.sin(time * 0.7) * 0.35;
      let flap = 0;
      if (w.cheer > 0) {
        y = Math.abs(Math.sin(time * 9)) * 0.09;
        flap = Math.abs(Math.sin(time * 16)) * 0.9;
        look = 0;
        if (me) w.ry = Math.atan2(me.x - w.x, me.z - w.z);
      } else if (w.mode === 'walk') {
        const dx = w.tx - w.x;
        const dz = w.tz - w.z;
        const d = Math.hypot(dx, dz);
        const s = Math.min(d, SPEED * dt);
        const nx = w.x + (dx / (d || 1)) * s;
        const nz = w.z + (dz / (d || 1)) * s;
        if (d < 0.05 || !groundFree(nx, nz, 0.15)) rest();
        else (w.x = nx), (w.z = nz), (w.ry = Math.atan2(dx, dz));
        y = Math.abs(Math.sin(time * 10)) * 0.025;
        o.rotation.z = Math.sin(time * 10) * 0.07;
        nod = Math.sin(time * 20) * 0.06;
        look = 0;
      } else if (w.mode === 'peck') {
        const k = Math.max(0, Math.sin(time * 5)) ** 2;
        nod = 0.25 + k * 0.75;
        look = Math.sin(time * 0.8) * 0.15;
      } else if (w.mode === 'nap') {
        y = -0.035;
        nod = 0.42 + Math.sin(time * 1.4) * 0.04;
        look = 0.1;
      }
      if (w.mode !== 'walk') o.rotation.z *= 1 - Math.min(1, dt * 8);
      if (w.t <= 0 && w.mode !== 'walk') {
        const at = randFree();
        if (at) (w.tx = at.x), (w.tz = at.z), (w.mode = 'walk');
        else rest();
      }
      // 有人蹲在旁邊：停下來看他
      if (me && w.mode === 'idle' && Math.hypot(me.x - w.x, me.z - w.z) < 1.3) w.ry = Math.atan2(me.x - w.x, me.z - w.z);
      const a = w.ry - o.rotation.y;
      o.rotation.y += Math.atan2(Math.sin(a), Math.cos(a)) * Math.min(1, dt * 6);
      o.position.set(w.x, y, w.z);
      const k = Math.min(1, dt * 10);
      head.rotation.x += (nod - head.rotation.x) * k;
      head.rotation.y += (look - head.rotation.y) * k;
      wings[0].rotation.z = -flap;
      wings[1].rotation.z = flap;
    },
  };
}
