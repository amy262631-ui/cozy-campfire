import * as THREE from 'three';
import { mergeStatic } from '../scene/mergeStatic.js';
import { buildLampBug } from '../rooms/lampBugModels.js';
import { buildWeb } from '../rooms/spiderModels.js';
import { webLevel } from './spiders.js';

/**
 * 🕸️ 蜘蛛小窩（作者 12/30 看過模擬圖；2/22 開）：木底座＋青苔＋Y 字小樹枝＋圓玻璃罩；住一隻蜘蛛，網會慢慢長大
 *   buildSpiderNest(g, nest, markShared)：nest = { id, sh, nm, n, p } | null（規則 game/spiders.js）
 *   userData.pop()：牠拉著絲盪下來揮揮手（按 E、朋友按也看得到）→ 正在盪就回傳 false
 */
const WEB = [{ r: 0.09, rings: 3, spokes: 9 }, { r: 0.185, rings: 6, spokes: 14 }, { r: 0.2, rings: 7, spokes: 16 }];
const SC = 0.567;
export function buildSpiderNest(g, nest = null, markShared = () => {}) {
  const fix = new THREE.Group();
  const M = (color, o = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.8, ...o });
  const add = (geo, m, x = 0, y = 0, z = 0, s = null, r = null) => {
    const e = new THREE.Mesh(geo, m);
    e.position.set(x, y, z);
    if (s) e.scale.set(...s);
    if (r) e.rotation.set(...r);
    fix.add(e);
    return e;
  };
  const tube = (pts, r, m) => add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p))), 14, r, 6), m);
  const ball = new THREE.SphereGeometry(1, 12, 8);
  const wood = M(0xa06f45);
  const dark = M(0x7d5232);
  const moss = M(0x7fa650);
  const moss2 = M(0x9cc466);
  const branch = M(0x86603e);
  const leaf = M(0x8cc860);
  add(new THREE.CylinderGeometry(0.3, 0.32, 0.07, 32), wood, 0, 0.035, 0);
  add(new THREE.TorusGeometry(0.298, 0.014, 8, 36), dark, 0, 0.07, 0, null, [Math.PI / 2, 0, 0]);
  add(ball, wood, 0, 0.725, 0, [0.03, 0.034, 0.03]);
  add(ball, moss, 0, 0.078, 0, [0.24, 0.035, 0.216]);
  for (const [x, z, r] of [[-0.14, 0.08, 0.12], [0.13, 0.1, 0.11], [0.05, -0.13, 0.13]]) add(ball, moss2, x, 0.078, z, [r, 0.035, r * 0.9]);
  tube([[0, 0.08, -0.05], [-0.03, 0.17, -0.05], [-0.17, 0.32, -0.05], [-0.2, 0.52, -0.04]], 0.018, branch);
  tube([[-0.03, 0.17, -0.05], [0.12, 0.27, -0.05], [0.2, 0.42, -0.05], [0.17, 0.56, -0.04]], 0.015, branch);
  for (const [x, y, r] of [[-0.21, 0.54, 0.5], [-0.2, 0.4, 1.2], [0.175, 0.58, -0.4], [0.215, 0.45, -1.1]]) add(ball, leaf, x, y, -0.035, [0.035, 0.018, 0.008], [0.2, 0, r]);
  for (const [x, z, s] of [[0.19, 0.12, 1], [0.235, 0.06, 0.7]]) {
    add(new THREE.CylinderGeometry(0.01 * s, 0.013 * s, 0.05 * s, 7), M(0xfff4e0), x, 0.115 * (0.7 + 0.3 * s), z);
    add(new THREE.SphereGeometry(0.032 * s, 12, 6, 0, 7, 0, 1.6), M(0xe8605a), x, 0.13 * (0.7 + 0.3 * s), z);
  }
  g.add(mergeStatic(fix));
  // 玻璃罩
  const pts = [new THREE.Vector2(0.285, 0.075)];
  for (let i = 0; i <= 12; i++) pts.push(new THREE.Vector2(Math.cos((i / 12) * (Math.PI / 2)) * 0.285, 0.42 + Math.sin((i / 12) * (Math.PI / 2)) * 0.285));
  const glass = new THREE.Mesh(new THREE.LatheGeometry(pts, 32), new THREE.MeshStandardMaterial({ color: 0xe8f6ff, transparent: true, opacity: 0.13, roughness: 0.05, depthWrite: false, side: THREE.DoubleSide }));
  glass.castShadow = false;
  glass.renderOrder = 2;
  g.add(glass);
  if (!nest?.id) return;

  // 網：照餵過幾天
  const lv = webLevel(nest.n);
  const web = buildWeb({ ...WEB[lv], th: 0.0019, pat: lv === 2 ? nest.p : null, dew: nest.id === 'spi_dew' && lv ? 0.005 : 0 });
  markShared(web.mesh.geometry);
  web.mesh.position.set(0, 0.42, -0.02);
  g.add(web.mesh);
  // 名牌
  if (nest.nm) {
    const cv = document.createElement('canvas');
    cv.width = 256;
    cv.height = 64;
    const x = cv.getContext('2d');
    x.fillStyle = '#f8ead0';
    x.fillRect(0, 0, 256, 64);
    x.fillStyle = '#6a4326';
    x.textAlign = 'center';
    x.textBaseline = 'middle';
    let px = 42;
    do x.font = `700 ${px}px system-ui, "Noto Sans TC", sans-serif`;
    while (x.measureText(nest.nm).width > 240 && (px -= 3) > 14);
    x.fillText(nest.nm, 128, 34);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const plate = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.0475), new THREE.MeshStandardMaterial({ map: tex, roughness: 0.9 }));
    plate.position.set(0, 0.036, 0.323);
    plate.rotation.x = -0.28;
    g.add(plate);
  }
  // 蜘蛛
  const b = buildLampBug(nest.id, nest.sh);
  if (!b) return;
  b.obj.traverse((o) => o.isMesh && markShared(o.geometry));
  b.obj.scale.setScalar(SC);
  const spot = lv === 1 ? [0, 0.4, -0.012] : lv === 2 ? [0.05, 0.155, 0.0] : [0.02, 0.155, 0.0]; // 有圖案的時候坐在前面，不要擋住
  const sp = new THREE.Group();
  sp.position.set(...spot);
  sp.add(b.obj);
  g.add(sp);
  const silk = new THREE.Mesh(new THREE.CylinderGeometry(0.0016, 0.0016, 1, 3).translate(0, 0.5, 0), new THREE.MeshBasicMaterial({ color: 0xffffff }));
  silk.visible = silk.castShadow = false;
  g.add(silk);
  let popT = 0;
  g.userData.pop = () => (popT > 0 ? false : ((popT = 3.2), true));
  g.userData.tick = (dt, t) => {
    if (popT > 0) {
      // 拉絲盪下來：從罩子頂端垂下來，左右盪、歪頭看你
      popT = Math.max(0, popT - dt);
      const u = 1 - popT / 3.2;
      const inOut = Math.min(1, u / 0.15) * Math.min(1, (1 - u) / 0.15);
      const y = 0.5 - Math.min(1, Math.max(0, (u - 0.12) / 0.3)) * 0.17;
      const a = Math.sin(u * 15) * 0.3 * (1 - u * 0.6) * inOut;
      const e = inOut * inOut * (3 - 2 * inOut);
      sp.position.set(spot[0] * (1 - e) + Math.sin(a) * 0.22 * e, spot[1] * (1 - e) + y * e, spot[2] * (1 - e) + 0.03 * e);
      sp.rotation.set(0, 0, a * 0.9 + Math.sin(u * 22) * 0.16 * e);
      silk.visible = e > 0.9;
      silk.position.set(sp.position.x, sp.position.y + 0.09, sp.position.z + 0.06);
      silk.scale.y = Math.max(0.01, 0.69 - silk.position.y);
      silk.rotation.z = Math.atan2(sp.position.x, silk.scale.y);
      return;
    }
    silk.visible = false;
    // 平常：歪頭、上下動一動
    sp.position.set(spot[0], spot[1] + Math.sin(t * 1.7) * 0.004, spot[2]);
    sp.rotation.set(0, Math.sin(t * 0.5) * 0.18, Math.sin(t * 0.8) * 0.09);
  };
}
