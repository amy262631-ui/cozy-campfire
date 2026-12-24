import * as THREE from 'three';
import { buildLampBug } from '../rooms/lampBugModels.js';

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
/** 從頭中心往右上看，停在最外面那一層（頭髮、帽子、頭套）上 */
export function placeBugOn(fox) {
  const b = fox.bugObj;
  if (!b) return;
  const head = fox.head;
  b.obj.visible = false;
  head.updateWorldMatrix(true, true);
  const o = head.localToWorld(new THREE.Vector3());
  const far = head.localToWorld(DIR.clone().multiplyScalar(1.2));
  const rc = new THREE.Raycaster(far, o.clone().sub(far).normalize());
  const hit = rc.intersectObject(head, true).find((h) => h.object.isMesh && h.object.visible && !h.object.material?.transparent);
  const p = hit ? head.worldToLocal(hit.point.clone()) : DIR.clone().multiplyScalar(0.42);
  b.obj.position.copy(p).addScaledVector(DIR, 0.012);
  b.obj.quaternion.setFromUnitVectors(Z, DIR);
  b.obj.visible = true;
  b.home = b.obj.position.clone();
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
    b.obj.position.copy(b.home).addScaledVector(DIR, e * 0.9);
    b.obj.position.y += e * 0.8;
  } else if (!b.wings.length) b.obj.position.copy(b.home).addScaledVector(DIR, Math.max(0, Math.sin(t * 2.2)) * 0.006);
}
