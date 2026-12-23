import * as THREE from 'three';
import { buildFurniture } from './furniture.js';
import { CATALOG_BY_ID } from './furnitureCatalog.js';
import { ProceduralFox } from '../player/characters/ProceduralFox.js';

/** 🛁 浴室系列的商品圖（作者 12/23「商店的圖請那麼可愛」）：玩家自己的動物正在泡澡、沖澡、坐馬桶 */
export function bathPicture(snapshot, id, color, look, still = false) {
  return snapshot(`bath${still ? 1 : 0}:${id}|${color}|${look.species}:${look.fur}:${look.tail}:${look.ears}`, () => {
    const g = new THREE.Group();
    const f = CATALOG_BY_ID[id];
    const m = buildFurniture(id, { color });
    g.add(m);
    f.bathAt.forEach(([x, z, a], i) => {
      const ch = new ProceduralFox(i ? { fur: 1, species: look.species === 3 ? 0 : 3 } : look); // 第二位：朋友（兔子）
      ch.setPose(f.bathKind === 'shower' ? 'idle' : 'sit');
      for (let k = 0; k < 40; k++) ch.update(0.033, k * 0.033, 0);
      ch.root.position.set(x, f.bathY, z);
      ch.root.rotation.y = a;
      g.add(ch.root);
    });
    if (m.userData.busy) m.userData.busy.fill(true);
    if (still) for (let i = 0; i < 4; i++) m.userData.tick(0.1, i * 0.1);
    else g.userData.tick = (dt, t) => m.userData.tick(dt, t); // 點進去的大圖才會動（熱氣、水滴）
    return g;
  });
}
