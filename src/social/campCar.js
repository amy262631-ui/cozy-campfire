import * as THREE from 'three';
import { buildDriveCar } from '../rooms/yardBig.js';
import { t } from '../i18n/i18n.js';
import { YARD_USES } from '../game/yardCatalog.js';
import { createCarBump } from './carBump.js';

/**
 * 🚙 開自己的越野車在營區繞（作者 12/28 21:21「可以開車在營區繞 跟腳踏車一樣」、21:23「無法四人嗎」；藍圖 21:26 同意）
 *   車主在車旁按「開車」→ 狀態 drive；朋友走近按 E 上車 → 狀態 carpool，連駕駛最多 4 人
 *   誰坐哪台車、第幾個位子：伺服器轉一則 carOn 給同一區的人（不存檔）；每 5 秒再說一次，後來才進來的人也知道
 *   開走時門口那台先藏起來（不擋路）；下車、換地方＝自動出現在家門口
 */
const S = 0.8; // 開出來的車和車裡的人（作者 12/29 08:23「可」選 8 成，圖 203）
const PARK = 0.7; // 停在門口的車
const VAN = 0.56; // 🚐 躺在露營車裡（12/29 作者 11:09「頭會跑出來」→ 縮小才整個躺在床上）
const GROW = 0.5; // 上下車大小慢慢變，全程半秒
const ease = (from, to, dt) => (Math.abs(to - from) <= (0.3 / GROW) * dt ? to : from + Math.sign(to - from) * (0.3 / GROW) * dt);
const SEATS = YARD_USES.jeep.seats;
const NEAR = 1.9;
export const HORN_SEC = 3;

export function createCampCar({ scene, net, actions, player, remotes, hud, audio, room, camp, tipOnce }) {
  const cars = new Map(); // 開車的人的 id → 車
  const me = { of: null, seat: 0, hid: null, name: '', lost: 0, carry: 0, said: 0 };
  const inCamp = () => room() === camp;
  const driving = (id) => (id === net.id ? actions.state === 'drive' : remotes.get(id)?.state === 'drive');
  /** 某台車現在在哪（中心、方向） */
  const at = (id) => {
    if (id === net.id) return actions.state === 'drive' ? { x: player.position.x, z: player.position.z, ry: player.rotationY } : null;
    const r = remotes.get(id);
    return r?.state === 'drive' ? { x: r.pos.x, z: r.pos.z, ry: r.ry } : null;
  };
  const say = () => {
    me.said = performance.now();
    net.socket?.emit('carOn', { of: me.of, seat: me.seat });
  };
  const taken = (of) => new Set([0, ...[...remotes.players.values()].filter((p) => p.state === 'carpool' && p.carOf === of).map((p) => p.carSeat)]);
  const freeSeat = (of) => [1, 2, 3].find((i) => !taken(of).has(i)) ?? 0;
  const carNear = () => {
    if (!inCamp()) return null;
    for (const r of remotes.players.values()) if (!r.npc && r.state === 'drive' && Math.hypot(r.pos.x - player.position.x, r.pos.z - player.position.z) < NEAR && freeSeat(r.id)) return r;
    return null;
  };
  const getOn = (id, seat, name) => {
    Object.assign(me, { of: id, seat, name, lost: 0 });
    actions.carpool();
    say();
    audio.sfx('tap');
    hud.toast(t('🚙 坐上 {name} 的車！按 E 下車', { name }), 3500);
  };
  const horn = (x, z, id) => {
    const c = cars.get(id);
    if (c) c.hop = 0.35;
    if (Math.hypot(player.position.x - x, player.position.z - z) < 14) audio.sfx('horn');
  };
  let hornAt = 0;
  const bump = createCarBump({ player, actions, remotes, net, at, jolt: (id) => { const c = cars.get(id); if (c && !c.hop) c.hop = 0.35; } }); // 💥 12/29 車子不會穿過人和別台車

  net.on('carOn', ({ id, of, seat, hid } = {}) => {
    const p = remotes.get(id);
    if (!p) return;
    Object.assign(p, { carOf: of, carSeat: seat, carHid: hid });
    // 我本來就坐在這台停著的車上：車主一開，直接一起出發
    const st = actions.seat;
    if (of === id && hid && actions.state === 'sofa' && st?.item === 'jeep' && st.hid === hid) getOn(id, st.i && !taken(id).has(st.i) ? st.i : freeSeat(id), p.name);
  });
  net.on('carHorn', ({ id } = {}) => {
    const c = at(id);
    if (c && inCamp()) horn(c.x, c.z, id);
  });
  net.on('playerJoined', () => (me.said = Math.min(me.said, performance.now() - 4000))); // 有人進來：一秒後再說一次坐哪台車
  net.on('playerLeft', ({ id, to }) => {
    if (actions.state === 'carpool' && id === me.of && to && to !== 'campground') me.lost = -1;
  });

  const v = new THREE.Vector3();
  /** 把人放到車裡第 i 個位子（只改畫面上的位置） */
  const seatIn = (obj, c, i) => {
    const s = SEATS[i];
    const k = cars.get(c.id)?.s ?? S;
    const [f, side] = [s.x * k, s.z * k];
    obj.position.set(c.x + Math.sin(c.ry) * f - Math.cos(c.ry) * side, s.y * k + (cars.get(c.id)?.bob ?? 0), c.z + Math.cos(c.ry) * f + Math.sin(c.ry) * side);
    obj.rotation.y = c.ry;
  };
  let small = false;
  let size = 1; // 自己現在的大小

  return {
    near: () => (actions.state === 'free' ? carNear() : null),
    /** 車主：開門口那台車 */
    start(yard, hid) {
      const o = yard.obj;
      o.updateMatrixWorld(true);
      v.set(1, 0, 0).transformDirection(o.matrixWorld);
      Object.assign(me, { of: net.id, seat: 0, hid, lost: 0 });
      actions.drive();
      player.position.set(yard.col.x, 0, yard.col.z);
      player.rotationY = Math.atan2(v.x, v.z);
      player.velocity?.set?.(0, 0, 0);
      say();
      audio.sfx('tap');
      hud.toast(t('🚙 出發！朋友走近按 E 可以上車（最多 4 人），按 E 下車'), 5000);
      tipOnce('carHorn', t('💡 按 F（手機按「叭叭」）可以按喇叭'));
    },
    tryOn() {
      const r = carNear();
      if (!r) return false;
      getOn(r.id, freeSeat(r.id), r.name);
      return true;
    },
    honk() {
      if (performance.now() - hornAt < HORN_SEC * 1000) return;
      hornAt = performance.now();
      net.socket?.emit('carHorn');
      horn(player.position.x, player.position.z, net.id);
    },
    /** 換區：把車上的朋友一起帶過去 */
    carry(zone, how) {
      if (actions.state !== 'drive') return;
      for (const p of remotes.players.values()) if (p.state === 'carpool' && p.carOf === net.id) net.socket?.emit('pillionCarry', { to: p.id, zone, how });
    },
    rides: (from) => actions.state === 'carpool' && me.of === from,
    carrying: () => (me.carry = performance.now() + 6000),
    say,
    /** 別人畫面裡：坐車的人黏在哪台車 */
    carOf: (p) => (p.carOf ? at(p.carOf) : null),
    /** 每一幀，玩家和其他人都更新完之後呼叫 */
    tick(dt) {
      const now = performance.now();
      const st = actions.state;
      if ((st === 'drive' || st === 'carpool') && now - me.said > 5000) say();
      if (st === 'carpool') {
        let c = at(me.of);
        if (!c && me.name) {
          const back = [...remotes.players.values()].find((o) => !o.npc && o.name === me.name && o.state === 'drive' && Math.hypot(o.pos.x - player.position.x, o.pos.z - player.position.z) < 6); // 開車的人斷線重連：用名字認回來
          if (back) (me.of = back.id), (c = at(back.id)), say();
        }
        if (c) {
          me.lost = 0;
          // 兩個人同時坐到同一個位子：編號小的留著，另一個往旁邊挪
          for (const p of remotes.players.values())
            if (p.state === 'carpool' && p.carOf === me.of && p.carSeat === me.seat && p.id < net.id) {
              me.seat = freeSeat(me.of);
              if (!me.seat) {
                actions.stop();
                hud.toast(t('🚙 車子坐滿了'));
              } else say();
              break;
            }
          if (me.seat) (player.position.x = c.x), (player.position.z = c.z), (player.rotationY = c.ry), player.velocity?.set?.(0, 0, 0);
        } else if (now > me.carry) {
          if (!me.lost) (me.lost = now), say(); // 看不到車主：問伺服器他是不是到別區了
          if (me.lost < 0 || now - me.lost > (remotes.get(me.of) ? 600 : 5000)) {
            me.lost = 0;
            actions.stop();
            hud.toast(t('🚙 到站了，下車囉'));
          }
        }
      }
      if (st !== 'carpool') bump.tick(dt, inCamp() ? camp : null);
      // 車子：誰在開就畫誰的
      const out = new Set();
      const ids = inCamp() ? [...(st === 'drive' ? [net.id] : []), ...[...remotes.players.values()].filter((p) => p.state === 'drive').map((p) => p.id)] : [];
      for (const id of ids) {
        const c = at(id);
        let car = cars.get(id);
        if (!car) {
          car = { ...buildDriveCar(), x: c.x, z: c.z, roll: 0, hop: 0, bob: 0, v: 0, s: PARK };
          cars.set(id, car);
          scene.add(car.group);
        }
        const d = Math.min(1, Math.hypot(c.x - car.x, c.z - car.z));
        car.x = c.x;
        car.z = c.z;
        if (car.s !== S || !car.set) car.group.scale.setScalar((car.s = car.set ? ease(car.s, S, dt * 0.35) : car.s)), (car.set = true);
        car.roll += d / (0.36 * car.s);
        car.v += ((dt > 0 ? d / dt : 0) - car.v) * Math.min(1, dt * 8);
        car.hop = Math.max(0, car.hop - dt);
        car.bob = Math.sin(now / 55) * 0.006 * Math.min(1, car.v / 3) + Math.sin((car.hop / 0.35) * Math.PI) * 0.05;
        car.group.position.set(c.x, car.bob, c.z);
        car.group.rotation.y = c.ry - Math.PI / 2;
        car.wheels.forEach((w) => (w.rotation.z = -car.roll));
        const hid = id === net.id ? me.hid : remotes.get(id)?.carHid;
        if (hid) out.add(hid);
      }
      for (const [id, car] of cars)
        if (!ids.includes(id)) {
          scene.remove(car.group); // 形狀大家共用，不丟
          cars.delete(id);
        }
      if (inCamp()) camp.carsOut(out);
      // 車裡的人（坐在停著的車上也要縮小，頭才不會穿出車頂）
      const inVan = st === 'sleep' && !!actions.seat?.inside;
      const parked = inVan || (st === 'sofa' && actions.seat?.item === 'jeep');
      const mine = st === 'drive' ? { ...at(net.id), id: net.id } : st === 'carpool' && at(me.of) ? { ...at(me.of), id: me.of } : null;
      if (mine) seatIn(player.mesh, mine, me.seat);
      if (mine || parked || small || size !== 1) player.mesh.scale.setScalar((size = ease(size, mine ? S : inVan ? VAN : parked ? PARK : 1, dt)));
      small = !!mine || parked;
      for (const p of remotes.players.values()) {
        const of = p.state === 'drive' ? p.id : p.state === 'carpool' ? p.carOf : null;
        const c = of && inCamp() ? at(of) : null;
        const sit = !c && inCamp() && p.state === 'sofa' && camp.inJeep(p.pos.x, p.pos.z);
        const van = inCamp() && p.state === 'sleep' && camp.inVan(p.pos.x, p.pos.z);
        const i = p.state === 'drive' ? 0 : p.carSeat || 1;
        if (c) seatIn(p.group, { ...c, id: of }, i);
        if (c || sit || van || p.inCar || (p.carSize ?? 1) !== 1) p.group.scale.setScalar((p.carSize = ease(p.carSize ?? 1, c ? S : van ? VAN : sit ? PARK : 1, dt)));
        p.inCar = !!c || sit || van;
        p.tagUp = p.inCar ? (c ? 0.92 + i * 0.17 : 0.8) : 0; // 名字放到車頂上面，4 個人錯開
      }
    },
    driving,
    get selfTagUp() {
      return small ? 0.87 : 0;
    },
  };
}
