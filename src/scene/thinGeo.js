import * as THREE from 'three';
import { mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

/**
 * ⚡ 12/23 作者「全部都要優化，不要卡頓、不要增加記憶體」
 *   營地裡看帳篷外觀時，小零件（小花、圓環、小球）不用做那麼圓 → 換成面比較少的同一個形狀，遠看分不出來
 *   只換「照原樣做出來、沒有被改過形狀」的（拿外框比對，不一樣就不動）；人走進去看的屋裡不換
 */
/** 兩個形狀一模一樣（點的位置、花紋的位置都沒被改過） */
const same = (a, b) => ['position', 'uv'].every((k) => {
  const x = a.attributes[k]?.array;
  const y = b.attributes[k]?.array;
  return x?.length === y?.length && !x?.some((v, i) => Math.abs(v - y[i]) > 1e-4);
});
/** 照大小決定幾邊形（r＝半徑，原尺寸公尺） */
const round = (r) => (r < 0.08 ? 5 : r < 0.12 ? 6 : r < 0.25 ? 8 : r < 0.6 ? 12 : r < 1.5 ? 20 : 28);
const ball = (r) => (r >= 0.25 && r < 0.6 ? 9 : round(r));
/** 照原本的參數再做一個；less＝用省一點的 */
function make(geo, less) {
  const p = geo.parameters;
  const cap = (n, m) => (less ? Math.min(n, m) : n);
  switch (geo.type) {
    case 'SphereGeometry':
      return new THREE.SphereGeometry(p.radius, cap(p.widthSegments, ball(p.radius)), cap(p.heightSegments, Math.max(3, Math.round(ball(p.radius) * 0.6))), p.phiStart, p.phiLength, p.thetaStart, p.thetaLength);
    case 'TorusGeometry':
      return new THREE.TorusGeometry(p.radius, p.tube, cap(p.radialSegments, p.tube < 0.12 ? 5 : 7), cap(p.tubularSegments, Math.max(6, Math.ceil((round(p.radius) + 4) * (p.arc / (Math.PI * 2)) + 1))), p.arc);
    case 'ConeGeometry':
      return new THREE.ConeGeometry(p.radius, p.height, cap(p.radialSegments, round(p.radius)), p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength);
    case 'CylinderGeometry':
      return new THREE.CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, cap(p.radialSegments, round(Math.max(p.radiusTop, p.radiusBottom))), p.heightSegments, p.openEnded, p.thetaStart, p.thetaLength);
    case 'TubeGeometry':
      return new THREE.TubeGeometry(p.path, cap(p.tubularSegments, 16), p.radius, cap(p.radialSegments, p.radius < 0.12 ? 5 : 9), p.closed);
    case 'LatheGeometry':
      return new THREE.LatheGeometry(less && p.points.length > 22 ? p.points.filter((_, i, a) => i % 2 === 0 || i === a.length - 1) : p.points, cap(p.segments, 28), p.phiStart, p.phiLength);
    case 'ExtrudeGeometry':
      return p.options?.extrudePath ? null : new THREE.ExtrudeGeometry(p.shapes, less ? { ...p.options, bevelSegments: 1, curveSegments: Math.min(p.options.curveSegments ?? 12, 8) } : p.options);
    default:
      return null;
  }
}
export function thinGeo(geo) {
  if (!geo.parameters) return geo;
  const g = make(geo, true);
  if (!g) return geo;
  const keep = () => (g.dispose(), geo);
  if (g.attributes.position.count >= geo.attributes.position.count) return keep();
  // 做好以後又被拉長、轉過、挖過的不能換
  const o = make(geo, false);
  const ok = same(geo, o);
  o.dispose();
  return ok ? g : keep();
}

/** 重複的點合在一起，記憶體少一大半（畫面完全一樣） */
export function packGeo(geo) {
  if (geo.index) return geo;
  const g = mergeVertices(geo, 1e-4);
  geo.dispose();
  return g;
}

/** 同一種東西擺很多份：形狀只留第一份，其他的都借用（key 要能分出不一樣的東西） */
const pool = new Map();
export function shareGeo(key, root) {
  let i = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const k = `${key}#${i++}`;
    const had = pool.get(k);
    if (had) {
      if (had !== o.geometry) o.geometry.dispose();
      o.geometry = had;
    } else pool.set(k, (o.geometry = packGeo(o.geometry)));
    o.userData.keepGeo = true;
  });
  return root;
}
