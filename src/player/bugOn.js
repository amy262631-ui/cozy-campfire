import * as THREE from 'three';
import { buildLampBug } from '../rooms/lampBugModels.js';
import { isSpider } from '../game/spiders.js';

/**
 * 🦋 蟲停在身上（2/22；作者 12/24）：停在頭的右上方，帽子、頭髮外面；翅膀慢慢開合，時間到飛走
 *   fox.bugOn = { id, sh, until }；換造型時重新找位置
 */
const DIR = new THREE.Vector3(0.62, 0.62, 0.48).normalize();
const Z = new THREE.Vector3(0, 0, 1);

export function clearBugOn(fox) {
  const b = fox.bugObj;
  if (!b) return;
  b.obj.parent?.remove(b.obj);
  for (const m of b.mats) m.dispose(); // 形狀、貼圖共用不清
  fox.bugObj = null;
}
export function setBugOn(fox, bg) {
  clearBugOn(fox);
  fox.bugOn = bg?.[2] > Date.now() ? { id: bg[0], sh: bg[1], until: bg[2] } : null;
  if (!fox.bugOn) return;
  const b = buildLampBug(fox.bugOn.id, fox.bugOn.sh);
  if (!b) return;
  fox.bugObj = b;
  b.obj.scale.setScalar(b.wings.length ? 0.42 : 0.56);
  fox.head.add(b.obj);
  placeBugOn(fox);
}
/** 找停的地方：從幾個方向看頭（含頭髮、帽子、耳朵），量整隻蟲底下最高的那一點，停在那上面 → 翅膀不會穿過帽子（作者 12/24）
 *   先試右上方；帽簷太寬、要浮太高的話換成比較靠頭頂的方向 */
const TRY = [[0.62, 0.62, 0.48], [0.42, 0.8, 0.42], [0.2, 0.88, 0.42], [-0.3, 0.85, 0.42], [0, 0.98, 0.2], [0.3, 0.45, 0.84]].map((a) => new THREE.Vector3(...a).normalize());
const FOOT = [[0, 0], [0.5, 0], [-0.5, 0], [1, 0.45], [-1, 0.45], [0.55, 0.55], [-0.55, 0.55], [0.55, -0.6], [-0.55, -0.6], [0.9, 0.05], [-0.9, 0.05], [0, 0.5], [0, -0.5]];
export function placeBugOn(fox) {
  const b = fox.bugObj;
  if (!b) return;
  const head = fox.head;
  b.obj.removeFromParent(); // 量的時候蟲自己不能在頭上，不然每換一次帽子就往外飄一點
  const prt = fox.parrot?.obj; // 🦜 找位置時先當作鸚鵡不在，才不會停到鸚鵡頭上
  const prtIn = prt?.parent;
  prt?.removeFromParent();
  head.updateWorldMatrix(true, true);
  const rc = new THREE.Raycaster();
  const sc = head.getWorldScale(new THREE.Vector3()).x || 1;
  const [hw, hh] = b.wings.length ? [0.52, 0.36] : [0.24, 0.28]; // 半寬、半高（還沒縮小）
  const k = b.obj.scale.x;
  let best = null;
  for (const dir of TRY) {
    const q = new THREE.Quaternion().setFromUnitVectors(Z, dir);
    const inw = dir.clone().negate().transformDirection(head.matrixWorld);
    const from = dir.clone().multiplyScalar(1.4);
    const at = (u, v) => {
      const o = new THREE.Vector3(u * hw * k, v * hh * k, 0).applyQuaternion(q).add(from);
      rc.set(head.localToWorld(o), inw);
      rc.far = 1.6 * sc;
      const h = rc.intersectObject(head, true).find((x) => x.object.isMesh && x.object.visible && !x.object.material?.transparent);
      return h ? 1.4 - h.distance / sc : -9;
    };
    const c = at(0, 0);
    if (c < 0) continue;
    const top = Math.max(...FOOT.map(([u, v]) => at(u, v)));
    const gap = top - c; // 要浮多高才不會碰到
    if (!best || gap < best.gap - 0.02) best = { dir, q, top, gap };
    if (gap < 0.045) break;
  }
  best ??= { dir: DIR, q: new THREE.Quaternion().setFromUnitVectors(Z, DIR), top: 0.42 };
  b.dir = best.dir;
  b.obj.position.copy(best.dir).multiplyScalar(best.top + 0.008);
  b.obj.quaternion.copy(best.q);
  if (isSpider(fox.bugOn?.id)) {
    // 🕷️ 蜘蛛是坐著的：腳踩在頭上、臉朝前（其他蟲是背朝外趴著）
    const up = best.dir.clone().add(new THREE.Vector3(0, 0.5, 0)).normalize();
    const z = new THREE.Vector3(0.12, 0, 1).addScaledVector(up, -up.z).normalize();
    b.obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3().crossVectors(up, z), up, z));
    b.obj.position.addScaledVector(up, 0.07 * k).addScaledVector(z, -0.17 * k);
  }
  head.add(b.obj);
  b.home = b.obj.position.clone();
  prtIn?.add(prt);
}
export function bugOnTick(fox, dt, t) {
  const b = fox.bugObj;
  if (!b) return;
  const gone = fox.bugOn.until - Date.now();
  if (gone < -1500) return (fox.bugOn = null), clearBugOn(fox);
  const fly = gone < 0;
  for (const w of b.wings) w.w.rotation.y = -w.x * (fly ? 0.5 + Math.sin(t * 34) * 0.8 : 0.2 + Math.max(0, Math.sin(t * 1.3)) * 0.75);
  if (fly) {
    const e = -gone / 1500;
    b.obj.position.copy(b.home).addScaledVector(b.dir, e * 0.9);
    b.obj.position.y += e * 0.8;
  } else if (!b.wings.length) b.obj.position.copy(b.home).addScaledVector(b.dir, Math.max(0, Math.sin(t * 2.2)) * 0.006);
}
