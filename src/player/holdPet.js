import * as THREE from 'three';
import { buildChick } from '../rooms/chickModel.js';

/** 🫶 把小雞抱在胸前（只在帳篷裡；拍照可以抱著拍）。躺下、做別的事時先藏起來 */
const OK = new Set(['idle', 'walk', 'run', 'sit', 'bow', 'wave', 'dance']);
const HAND = [new THREE.Vector3(-0.17, 0.3, 0.5), new THREE.Vector3(0.17, 0.3, 0.5)];
export function petOn(fox, wear, size) {
  petOff(fox);
  const g = buildChick(wear);
  g.scale.setScalar(size * 0.9);
  g.position.set(0, 0.17, 0.4); // 貼著肚子，帽子不擋嘴巴
  fox.torso.add(g);
  fox.pet = { g, out: true };
}
export function petOff(fox) {
  fox?.pet?.g.removeFromParent();
  if (fox) fox.pet = null;
}
export function petTick(fox, P, t) {
  const p = fox.pet;
  p.out = OK.has(P) && !fox.heldFish.visible && !fox.log.visible;
  p.g.visible = p.out;
  const { head, wings } = p.g.userData;
  head.rotation.y = Math.sin(t * 0.9) * 0.35;
  head.rotation.z = Math.sin(t * 1.4) * 0.08;
  const f = Math.max(0, Math.sin(t * 1.1)) ** 10 * 0.7;
  wings[0].rotation.z = -f;
  wings[1].rotation.z = f;
}
export const petHand = (i) => HAND[i];
