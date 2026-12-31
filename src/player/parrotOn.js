import * as THREE from 'three';
import { buildParrot, idleParrot } from './parrotModels.js';
import { OUTFIT_BY_ID, splitColor } from '../game/outfits.js';

/**
 * 🦜 鸚鵡站在身上（規則 game/parrots.js）：站頭頂（帽子、頭髮上面）或肩膀
 *   fox.parrot = { k 哪一種, at 'auto'|'head'|'shoulder', ...模型 }；換造型時重新找位置
 *   auto：沒戴帽子站頭頂；戴帽子、或頭頂綁包包頭（站不穩）→ 站肩膀
 */
const FOOT = [[0, 0], [0.045, 0.02], [-0.045, 0.02], [0, 0.05], [0, -0.04]];
/** 整個罩住頭的（紙箱）：肩膀那邊會被吃掉，一律站上面 */
const BIG_HEAD = new Set(['boxhead']);
/** 戴著帽子嗎（髮箍不算） */
const hat = (fox) => {
  if (fox.bugSuit) return 'big'; // 🐛 毛毛蟲裝、蛹、蝴蝶：肩膀被包住，一律站頭上
  const w = fox._wear?.head;
  const o = w && OUTFIT_BY_ID[splitColor(w)[0]];
  if (BIG_HEAD.has(o?.kind)) return 'big';
  return !!fox.prtHood || (!!w && !o?.band); // 🦜 戴著鸚鵡連帽：站肩膀，兩張臉才不會疊在一起
};
export function clearParrot(fox) {
  fox.parrot?.obj.removeFromParent(); // 形狀、材質共用，不用清
  fox.parrot = null;
}
export function setParrot(fox, pt) {
  const [k, at] = pt ?? [];
  if (!k) return clearParrot(fox);
  if (fox.parrot?.k !== k) {
    clearParrot(fox);
    const b = buildParrot(k);
    if (!b) return;
    fox.parrot = { ...b, k, ph: Math.random() * 5 };
  }
  fox.parrot.at = at ?? 'auto';
  placeParrot(fox);
}
export function placeParrot(fox) {
  const b = fox.parrot;
  if (!b) return;
  b.obj.removeFromParent();
  const head = fox.head;
  const cap = hat(fox);
  let where = cap === 'big' ? 'head' : b.at;
  let top = null;
  if (where !== 'shoulder') {
    // 從頭頂正上方往下量：腳踩的幾個點，最高的那一點
    head.updateWorldMatrix(true, true);
    const sc = head.getWorldScale(new THREE.Vector3()).x || 1;
    const rc = new THREE.Raycaster();
    const down = new THREE.Vector3(0, -1, 0).transformDirection(head.matrixWorld);
    const bug = fox.bugObj?.obj;
    const ys = FOOT.map(([x, z]) => {
      rc.set(head.localToWorld(new THREE.Vector3(x, 1.5, z)), down);
      rc.far = 1.7 * sc;
      const on = fox._pupa && fox.bugSuit?.pupa ? fox.bugSuit.pupa : head; // 結成蛹：站在蛹上面
      const h = rc.intersectObject(on, true).find((q) => {
        if (!q.object.isMesh || !q.object.visible || q.object.material?.transparent) return false;
        for (let o = q.object; o && o !== on; o = o.parent) if (!o.visible || o === bug) return false;
        return true;
      });
      return h ? 1.5 - h.distance / sc : -1;
    });
    top = Math.max(...ys);
    const flat = top - Math.min(...ys.map((y) => (y < 0 ? top - 1 : y))) < 0.1;
    if (where === 'auto') where = cap ? 'shoulder' : flat ? 'head' : 'shoulder';
    if (top < 0) where = 'shoulder';
  }
  if (where === 'head') {
    b.obj.position.set(0, top - 0.012, 0);
    b.obj.scale.setScalar(1.15);
    b.obj.rotation.set(0, -0.12, 0);
    head.add(b.obj);
  } else {
    // 肩膀：腳踩在身體側上方，身體往外斜一點才不會插進大頭裡
    const hair = !!fox._wear?.hair; // 有假髮：站前面一點，不要被頭髮蓋住臉
    b.obj.position.set(hair ? 0.27 : 0.31, 0.455, hair ? 0.21 : 0.12);
    b.obj.scale.setScalar(1.05);
    b.obj.rotation.set(0.12, 0.2, -0.42);
    fox.torso.add(b.obj);
  }
  b.where = where;
  b.lie = false;
  b.lt = 0;
}
/** 躺著、趴著（睡覺、泡湯）：鸚鵡跳到朝上的那一面站好，不會跟著橫過來 */
const UP = new THREE.Vector3(0, 1, 0);
const tmpQ = new THREE.Quaternion();
const up = new THREE.Vector3();
function lieCheck(fox, b) {
  up.copy(UP).applyQuaternion(fox.torso.getWorldQuaternion(tmpQ).invert()); // 世界的上面＝身體的哪一邊
  const lie = up.y < 0.6;
  if (lie) {
    if (!b.lie) b.obj.removeFromParent(), fox.torso.add(b.obj), b.obj.scale.setScalar(1.1);
    b.obj.position.set(up.x * 0.34, 0.36 + up.y * 0.29, up.z * 0.33);
    b.obj.quaternion.setFromUnitVectors(UP, up);
  } else if (b.lie) placeParrot(fox);
  b.lie = lie;
}
export function parrotTick(fox, dt, t, speed) {
  const b = fox.parrot;
  if (!b) return;
  if (b.bug !== (b.bug = fox.bugSuit?.ph)) placeParrot(fox); // 🐛 變成蛹、蝴蝶：重新站好
  if ((b.lt = (b.lt ?? 0) - dt) <= 0) (b.lt = 0.25), lieCheck(fox, b);
  b.talk = Math.max(0, (b.talk ?? 0) - dt);
  b.fly = (b.fly ?? 0) + ((speed > 3.4 ? 1 : 0) - (b.fly ?? 0)) * Math.min(1, dt * 5);
  idleParrot(b, t, b.ph, { talk: b.talk > 0, fly: b.fly });
}
