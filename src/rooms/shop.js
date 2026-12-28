import * as THREE from 'three';
import { makeSign } from './shared.js';
import { shopModel } from './campStalls.js';
import { t } from '../i18n/i18n.js';

const polar = (angle, r) => ({ x: Math.sin(angle) * r, z: Math.cos(angle) * r });
const ANGLE = 1.62;
const POS = polar(ANGLE, 6.4);
/** 站在這裡買東西（攤子前面，朝向營火那一側） */
export const SHOP_FRONT = polar(ANGLE, 5.1);
export const SHOP_CLEARING = { ...POS, r: 2.4 };

/** 營地小舖：木頭攤子、條紋遮雨棚、掛著的小燈 */
export function buildShop(world) {
  const g = new THREE.Group();
  g.position.set(POS.x, 0, POS.z);
  g.rotation.y = ANGLE + Math.PI; // 正面朝向營火
  g.add(shopModel()); // 🏪 12/28 作者「商店小舖模型優化」：新外型在 campStalls.js（大小、位置不變）
  // 櫃台前一盞暖光
  const light = new THREE.PointLight(0xffc27a, 1.8, 5, 1.6);
  light.position.set(0, 1.75, 0.95);
  g.add(light);

  const sign = makeSign(t('🏪 營地小舖'), { height: 0.26 });
  sign.position.set(POS.x, 2.85, POS.z);

  world.colliders.push({ x: POS.x, z: POS.z, r: 1.1 });
  // 旁邊的小黑板、松果木箱
  for (const [lx, lz, r] of [[1.32, 0.5, 0.26], [-1.33, 0.6, 0.2]]) world.colliders.push({ x: POS.x + Math.cos(g.rotation.y) * lx + Math.sin(g.rotation.y) * lz, z: POS.z - Math.sin(g.rotation.y) * lx + Math.cos(g.rotation.y) * lz, r });
  return { group: g, sign };
}

export const nearShop = (pos) => Math.hypot(pos.x - SHOP_FRONT.x, pos.z - SHOP_FRONT.z) < 1.7;
