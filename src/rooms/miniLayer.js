import * as THREE from 'three';
import { GlowLight } from '../scene/GlowLight.js'; // 裝飾小燈用光暈代替真的光源（效能）
import { makeSign } from './shared.js';
import { RACE_LANTERNS, TOUCH_R } from '../game/miniSpots.js';

/**
 * 整點小活動在森林裡的道具：
 *   🏃 燈籠賽跑：1～5 號燈籠（作者 11/24：位置每場隨機，伺服器給），下一個要跑的那盞會亮起光柱
 *   ✨ 找金松果：發光的金松果，被撿走就消失
 */
export function buildMiniLayer() {
  const group = new THREE.Group();
  group.name = 'mini-events';

  // ---- 燈籠 ----
  const paperOff = new THREE.MeshStandardMaterial({ color: 0xc9a27a, roughness: 0.9 });
  const paperOn = new THREE.MeshBasicMaterial({ color: 0xffc46b });
  const wood = new THREE.MeshStandardMaterial({ color: 0x5a3c26, roughness: 1, flatShading: true });
  const beamMat = new THREE.MeshBasicMaterial({ color: 0xffd38a, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
  const lanterns = RACE_LANTERNS.map((p, i) => {
    const g = new THREE.Group();
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 1.7, 6), wood);
    post.position.y = 0.85;
    g.add(post);
    const arm = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.05, 0.05), wood);
    arm.position.set(0.2, 1.68, 0);
    g.add(arm);
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 10), paperOff);
    lamp.position.set(0.38, 1.42, 0);
    g.add(lamp);
    const sign = makeSign(`${i + 1}`, { height: 0.42 });
    sign.position.y = 2.25;
    g.add(sign);
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(TOUCH_R * 0.6, TOUCH_R * 0.8, 6, 18, 1, true), beamMat);
    beam.position.y = 3;
    beam.visible = false;
    g.add(beam);
    group.add(g);
    return { g, lamp, beam };
  });
  // 只用一盞光、而且永遠留在場景裡（亮度 0 代表關燈）：
  // 光源數量一變，手機就要重新編譯整個場景的著色器，會卡一下
  const raceLight = new GlowLight(0xffb45a, 0, 6);
  group.add(raceLight);

  // ---- 金松果 ----
  const goldMat = new THREE.MeshStandardMaterial({ color: 0xffc83d, emissive: 0xc77a00, emissiveIntensity: 0.9, roughness: 0.35, metalness: 0.4, flatShading: true });
  const sparkMat = new THREE.MeshBasicMaterial({ color: 0xfff1b0, transparent: true, opacity: 0.18, depthWrite: false, side: THREE.DoubleSide });
  const coneGeo = new THREE.ConeGeometry(0.22, 0.5, 7);
  const sparkGeo = new THREE.CylinderGeometry(0.35, 0.6, 4, 12, 1, true);
  // 金松果的光暈用貼圖，不用點光源（撿走時才不會卡頓）
  const gc = document.createElement('canvas');
  gc.width = gc.height = 64;
  const gg = gc.getContext('2d');
  const grad = gg.createRadialGradient(32, 32, 0, 32, 32, 32);
  grad.addColorStop(0, 'rgba(255,220,120,0.9)');
  grad.addColorStop(0.4, 'rgba(255,190,70,0.35)');
  grad.addColorStop(1, 'rgba(255,170,40,0)');
  gg.fillStyle = grad;
  gg.fillRect(0, 0, 64, 64);
  const haloMat = new THREE.SpriteMaterial({ map: new THREE.CanvasTexture(gc), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  let cones = [];

  let raceOn = false;
  let next = 0;
  let route = null; // 這一場 5 盞燈籠的位置（伺服器給）
  setRace(false);

  let restartAt = 0; // 在 1 號燈籠旁邊站了多久（跑到一半想重來）
  function setRace(on, nextIndex = 0, r = null) {
    raceOn = on;
    next = nextIndex;
    if (r) route = r.map((p) => ({ x: p.x, z: p.z }));
    if (!on) route = null;
    lanterns.forEach((l, i) => {
      const show = on && !!route;
      l.g.visible = show;
      if (show) l.g.position.set(route[i].x, 0, route[i].z);
      const lit = show && i === next;
      l.lamp.material = lit ? paperOn : paperOff;
      l.beam.visible = lit;
    });
    const p = route?.[next];
    if (p) raceLight.position.set(p.x + 0.38, 1.42, p.z);
    raceLight.intensity = on && p ? 6 : 0;
  }

  /** room：這一層在哪個地方（營火森林／🍄 迷霧森林）；別的地方的金松果先不放（號碼照伺服器的順序，撿的時候才對得上） */
  function setHunt(spots = [], room = 'forest_main') {
    for (const c of cones) group.remove(c.g);
    cones = spots.map((p) => {
      // 還沒冒出來的（h）、在別的地方的：先不放，也不能撿
      if (p.h || (p.room ?? 'forest_main') !== room) return { g: new THREE.Group(), cone: null, taken: true, hidden: true, x: 9999, z: 9999 };
      const g = new THREE.Group();
      g.position.set(p.x, 0, p.z);
      const cone = new THREE.Mesh(coneGeo, goldMat);
      cone.rotation.x = Math.PI;
      cone.position.y = 0.5;
      g.add(cone);
      const spark = new THREE.Mesh(sparkGeo, sparkMat);
      spark.position.y = 2;
      g.add(spark);
      const halo = new THREE.Sprite(haloMat);
      halo.scale.set(1.6, 1.6, 1);
      halo.position.y = 0.55;
      g.add(halo);
      g.visible = !p.by;
      group.add(g);
      return { g, cone, taken: !!p.by, x: p.x, z: p.z };
    });
  }

  function take(i) {
    const c = cones[i];
    if (!c) return;
    c.taken = true;
    c.g.visible = false;
  }

  return {
    group,
    setRace,
    setHunt,
    take,
    get raceOn() {
      return raceOn;
    },
    get next() {
      return next;
    },
    /** 離自己最近、還沒被撿走的金松果（碰得到才回傳） */
    huntAt(pos) {
      return cones.findIndex((c) => !c.taken && Math.hypot(pos.x - c.x, pos.z - c.z) < TOUCH_R);
    },
    /** 有沒有碰到下一盞燈籠 */
    touchingLantern(pos) {
      if (!raceOn || !route) return -1;
      const p = route[next];
      if (Math.hypot(pos.x - p.x, pos.z - p.z) < TOUCH_R) return next;
      // 隨時可以回到 1 號重新開始；作者 11/29：跑到一半「經過」1 號就被重來 → 要在 1 號旁邊站 2 秒才重新開始
      const s = route[0];
      if (next !== 0 && next !== 1 && Math.hypot(pos.x - s.x, pos.z - s.z) < TOUCH_R) {
        restartAt ||= performance.now();
        if (performance.now() - restartAt >= 2000) return (restartAt = 0), 0;
      } else restartAt = 0;
      return -1;
    },
    /** 這一場的燈籠位置拿到了沒 */
    get hasRoute() {
      return !!route;
    },
    get huntLeft() {
      return cones.filter((c) => !c.taken || c.hidden).length;
    },
    update(dt, t) {
      for (const c of cones) {
        if (c.taken) continue;
        c.cone.rotation.y = t * 1.6;
        c.cone.position.y = 0.5 + Math.sin(t * 2.2 + c.x) * 0.08;
      }
      if (raceOn) for (const l of lanterns) if (l.beam.visible) l.beam.rotation.y = t * 0.5;
    },
  };
}
