/**
 * ⛵ 湖上的船（作者 11/19，11/27 開）：畫船、算座位、自己划船時的碰撞
 *   伺服器 'boats' 給完整名單、'boatPos' 給船主送來的位置；自己是船主時船跟著自己走
 */
import * as THREE from 'three';
import { buildCanoe, buildRowboat, buildSwanBoat } from './boatModels.js';
import { BOATS, keepOnLake, seatAt, centerFromSeat, BOAT_COLORS, HULL_COLOR, MOOR_SLOTS } from '../game/boats.js';
import { mergeStatic } from '../scene/mergeStatic.js';

const BUILD = { canoe: buildCanoe, row: buildRowboat, swan: buildSwanBoat };

/** 🛥️ 自己的船（作者 11/29）：船身換成選的顏色 */
// 作者 12/4「船的顏色看不太出來」：從上面看大多是船裡的木板 → 船裡的地板也換成同一色系（深一點），一眼看得出來
const HULL_INNER = { row: 0x9a6238, canoe: 0x8a5a2a };
function tintHull(root, k, c) {
  const col = BOAT_COLORS.find((x) => x.id === c)?.c;
  const hull = HULL_COLOR[k];
  if (col == null || hull == null) return;
  const inner = new THREE.Color(col).multiplyScalar(0.72).getHex();
  const map = { [hull]: col, ...(HULL_INNER[k] != null ? { [HULL_INNER[k]]: inner } : {}) };
  const done = new Map();
  root.traverse((o) => {
    const to = o.isMesh && o.material?.color ? map[o.material.color.getHex()] : undefined;
    if (to == null) return;
    if (!done.has(o.material)) {
      const m = o.material.clone();
      m.color.setHex(to);
      done.set(o.material, m);
    }
    o.material = done.get(o.material);
  });
}
/** 🛥️ 預覽用：某種船＋某個顏色（買船、改顏色的視窗上面那張圖，作者 12/4） */
export function buildBoatPreview(k, c) {
  const g = (BUILD[k] ?? BUILD.row)();
  tintHull(g, k, c);
  return g;
}
/** 🛥️ 船名的小牌子（浮在船上面，大家都看得到） */
/** 船名牌的位置（船自己的大小裡）：作者 12/1「船名不要跟棚子干涉，放船頭附近，釣魚也不會擋到」
 *  天鵝船＝天鵝頭上面；小木船、獨木舟＝船頭上面 */
const TAG_AT = { swan: [1.95, 1.35], row: [1.0, 0.95], canoe: [0.95, 0.95] };
function nameTag(text, k) {
  const [y, z] = TAG_AT[k] ?? TAG_AT.row;
  // 12/5 施工區 4：原本畫布固定 256 寬，船名 8 個字＋🛥️ 超過就被切掉（平板看到第 3 個字後面被遮）→ 照字的長度決定畫布寬度
  const font = 'bold 34px sans-serif';
  const meas = document.createElement('canvas').getContext('2d');
  meas.font = font;
  const w = Math.ceil(meas.measureText(text).width + 40);
  const W = Math.max(256, Math.ceil(w / 64) * 64);
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = 64;
  const c = cv.getContext('2d');
  c.font = font;
  c.fillStyle = 'rgba(20, 40, 60, 0.82)';
  c.beginPath();
  c.roundRect((W - w) / 2, 6, w, 52, 26);
  c.fill();
  c.fillStyle = '#ffe2a0';
  c.textAlign = 'center';
  c.fillText(text, W / 2, 44);
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, depthWrite: false, transparent: true }));
  sp.scale.set(1.2 * (W / 256), 0.3, 1); // 畫布變寬，牌子跟著變寬（字的大小不變）
  sp.position.set(0, y, z);
  sp.renderOrder = 5;
  return sp;
}
/** 畫一艘船（自己的船：換色） */
function buildBoatMesh(k, c) {
  const raw = (BUILD[k] ?? buildRowboat)();
  if (c) tintHull(raw, k, c);
  return mergeStatic(raw, (o) => !!o.userData.canopyPart); // ⚡ 船的小零件合成幾塊（天鵝船原本 60 多塊）；頂棚另外一塊（會變透明）
}

/**
 * 🚩 自己的船上的旗子（作者 12/1）：fl＝{ m: 釣竿大師, p: 皇冠幾頂 }
 *   m：船尾一根高旗桿＋金色「🎣」大師旗；p：從旗桿頂拉一條線到船頭，掛 p 面彩色小三角旗（最多 8）
 *   零件很少（一條線＋幾面三角旗合成一塊），不加光源
 */
let flagTex = null;
let glowTex = null;
/** 大師旗隨風飄（每幀呼叫）：旗子尾巴上下波動 */
function waveFlags(root, t) {
  root.traverse((o) => {
    if (!o.userData.base) return;
    const pos = o.geometry.attributes.position;
    const b = o.userData.base;
    for (let i = 0; i < pos.count; i++) {
      const x = b[i * 3];
      pos.array[i * 3 + 2] = Math.sin(t * 4 + x * 9) * 0.06 * (-x / 0.72);
    }
    pos.needsUpdate = true;
  });
}
// 作者 12/1「旗幟高低要有差異、顏色不要太像」：小旗不用金／黃（那是大師旗的顏色），一高一低交錯、一大一小
const PENNANT_COLORS = [0xe63946, 0x3a86ff, 0x2a9d8f, 0x9b5de5, 0xffffff, 0xff70a6, 0x1d3557, 0x06d6a0];
function addFlags(mesh, fl, kId) {
  if (!fl || (!fl.m && !fl.p)) return;
  const g = new THREE.Group();
  const sw = kId === 'swan';
  // 🦢 作者 12/1「天鵝不要跟棚子干涉、旗子要在明顯處」：旗桿插在棚子後面的尾巴上、比棚頂高；小旗的線從棚頂上方拉到天鵝頭
  const sternZ = sw ? -1.4 : -0.85;
  const bowZ = sw ? 1.28 : 0.95;
  const top = sw ? 2.3 : 1.25;
  const wood = new THREE.MeshStandardMaterial({ color: 0x8a5a2a, roughness: 0.9 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.018, top, 6), wood);
  pole.position.set(0, top / 2, sternZ);
  g.add(pole);
  if (fl.m) {
    // 🏆 作者 12/1「大師旗跟皇冠小旗要有差異，最強的要更凸顯」：
    //   大師旗＝又大又高、金色會發光、會隨風飄、旗桿頂一顆金皇冠＋一圈光暈；皇冠小旗只是線上的小三角
    if (!flagTex) {
      const c = document.createElement('canvas');
      c.width = 256;
      c.height = 160;
      const x = c.getContext('2d');
      const gr = x.createLinearGradient(0, 0, 256, 160);
      gr.addColorStop(0, '#fff1b0');
      gr.addColorStop(0.5, '#ffd25a');
      gr.addColorStop(1, '#e89a2a');
      x.fillStyle = gr;
      x.fillRect(0, 0, 256, 160);
      x.strokeStyle = '#b06a10';
      x.lineWidth = 10;
      x.strokeRect(5, 5, 246, 150);
      x.fillStyle = '#8a4a08';
      x.font = 'bold 30px sans-serif';
      x.textAlign = 'center';
      x.fillText('MASTER', 128, 146);
      x.font = '84px sans-serif';
      x.textBaseline = 'middle';
      x.fillText('🎣', 128, 70);
      flagTex = new THREE.CanvasTexture(c);
      flagTex.colorSpace = THREE.SRGBColorSpace;
    }
    const W = 0.72;
    const H = 0.46;
    const geo = new THREE.PlaneGeometry(W, H, 8, 1).translate(-W / 2, 0, 0); // 靠旗桿那邊不動，尾巴飄
    const flag = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: flagTex, side: THREE.DoubleSide })); // 晚上也看得清楚（不受燈光影響）
    flag.position.set(0, top - 0.26, sternZ);
    flag.rotation.y = Math.PI / 2;
    flag.userData.flag = true;
    flag.userData.base = geo.attributes.position.array.slice();
    g.add(flag);
    // 旗桿頂：金色小皇冠
    const gold = new THREE.MeshBasicMaterial({ color: 0xffd25a });
    const band = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.04, 10, 1, true), gold);
    band.material.side = THREE.DoubleSide;
    band.position.set(0, top + 0.04, sternZ);
    g.add(band);
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2;
      const sp = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.06, 4), gold);
      sp.position.set(Math.sin(a) * 0.055, top + 0.09, sternZ + Math.cos(a) * 0.055);
      g.add(sp);
    }
    // 一圈柔柔的光暈（一直面向鏡頭）
    if (!glowTex) {
      const c = document.createElement('canvas');
      c.width = c.height = 64;
      const x = c.getContext('2d');
      const gr = x.createRadialGradient(32, 32, 0, 32, 32, 32);
      gr.addColorStop(0, 'rgba(255,230,150,0.9)');
      gr.addColorStop(0.4, 'rgba(255,200,90,0.35)');
      gr.addColorStop(1, 'rgba(255,180,60,0)');
      x.fillStyle = gr;
      x.fillRect(0, 0, 64, 64);
      glowTex = new THREE.CanvasTexture(c);
    }
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.6, depthWrite: false, blending: THREE.AdditiveBlending }));
    halo.scale.set(1.3, 1.0, 1);
    halo.position.set(0, top - 0.26, sternZ + 0.36); // 跟旗子同一個位置（旗子往船頭那邊飄）
    halo.userData.flag = true; // 不合
    g.add(halo);
  }
  const n = Math.min(8, fl.p ?? 0);
  if (n) {
    const a = new THREE.Vector3(0, fl.m ? top - 0.62 : top - 0.02, sternZ); // 有大師旗：小旗的線從旗子下面拉，不擋住大師旗
    const b = new THREE.Vector3(0, sw ? 1.62 : 0.62, bowZ);
    const line = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, a.distanceTo(b), 4), new THREE.MeshStandardMaterial({ color: 0xf2e6cf }));
    line.position.copy(a).add(b).multiplyScalar(0.5);
    line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
    g.add(line);
    for (let i = 0; i < n; i++) {
      const u = (i + 1) / (n + 1);
      const p = a.clone().lerp(b, u);
      p.y -= Math.sin(u * Math.PI) * 0.08; // 線微微垂下來
      const big = i % 2 === 0;
      const tri = new THREE.Mesh(new THREE.ConeGeometry(big ? 0.055 : 0.04, big ? 0.13 : 0.08, 3), new THREE.MeshBasicMaterial({ color: PENNANT_COLORS[i % PENNANT_COLORS.length], side: THREE.DoubleSide }));
      tri.scale.z = 0.15;
      tri.rotation.x = Math.PI;
      tri.rotation.y = Math.PI / 2;
      tri.position.set(p.x, p.y - (big ? 0.07 : 0.045), p.z);
      g.add(tri);
    }
  }
  mesh.add(mergeStatic(g, (o) => !!o.userData.flag));
  if (fl.m) mesh.userData.hasFlag = true;
}

export function createBoatLayer(group, waterY) {
  /** id → { d 伺服器資料, mesh, x, z, ry（畫面上平滑後的） } */
  const boats = new Map();
  let selfId = null;

  const add = (d) => {
    const k = BOATS[d.k] ?? BOATS.row;
    const mesh = buildBoatMesh(d.k, d.mine ? d.c : 0);
    mesh.scale.setScalar(k.scale);
    if (d.mine) addFlags(mesh, d.fl, d.k); // 🚩 釣竿大師旗、皇冠小三角旗
    if (d.mine && d.nm) mesh.add(nameTag(`🛥️ ${d.nm}`, d.k)); // 作者 12/5：自己開的時候也跟別人看到的一樣，船名在船頭
    mesh.traverse((o) => {
      if (o.isMesh) o.castShadow = true;
    });
    group.add(mesh);
    // 🦢 頂棚：每艘船自己一份材質，才能各自變透明
    const canopy = [];
    mesh.traverse((o) => {
      if (!o.userData.canopyPart) return;
      o.material = o.material.clone();
      o.material.opacity = 0.6;
      o.material.depthWrite = false;
      canopy.push(o);
    });
    mesh.rotation.order = 'YXZ'; // 先轉船頭方向，再前後、左右晃（碰撞搖晃用）
    // wob：碰撞搖晃（只有畫面，不動位置）；edge：上一張有沒有貼著湖邊／碼頭
    // 🚣 別人的比賽船：半透明（大家擠在一起出發時看得到自己的船）
    if (d.race && d.o !== selfId)
      mesh.traverse((o) => {
        if (!o.isMesh) return;
        o.material = o.material.clone();
        o.material.transparent = true;
        o.material.opacity = 0.5;
        o.material.depthWrite = false;
      });
    const b = { d, mesh, x: d.x, z: d.z, ry: d.ry, bob: Math.random() * 6, canopy, wob: null, edge: false, px: d.x, pz: d.z, spd: 0 };
    boats.set(d.id, b);
    return b;
  };
  const remove = (id) => {
    const b = boats.get(id);
    if (!b) return;
    group.remove(b.mesh);
    b.mesh.traverse((o) => {
      o.geometry?.dispose?.();
      if (o.isSprite) (o.material.map?.dispose(), o.material.dispose()); // 🧹 船名牌
    });
    boats.delete(id);
  };
  // 💥 作者 11/27「碰船能有點物理震動但不影響位移」：撞到別的船、湖邊、碼頭 → 船身晃一晃、往下沉一點點再浮起來
  //   每個人的畫面自己算（大家看到的都會晃），位置完全不變
  const WOB_T = 1.1; // 晃幾秒
  const wobY = (b) => {
    const w = b.wob;
    if (!w) return 0;
    return -0.05 * w.a * Math.exp(-4 * w.t) * Math.sin(Math.min(1, w.t * 6) * Math.PI);
  };
  const boatY = (b, t) => waterY - 0.12 + Math.sin(t * 1.6 + b.bob) * 0.025 + wobY(b);
  /** 撞到：nx, nz＝從撞的東西指向這艘船的方向（船往反方向晃） */
  const bump = (b, nx, nz, a) => {
    if (b.wob && b.wob.t < 0.35) return; // 剛撞過，不要一直重來
    const n = Math.hypot(nx, nz) || 1;
    nx /= n;
    nz /= n;
    // 撞的方向換成船自己的座標：前後（pitch）、左右（roll）
    const c = Math.cos(b.ry);
    const s = Math.sin(b.ry);
    const fwd = nx * s + nz * c; // 船頭方向（ry＝0 朝 +z）
    const side = nx * c - nz * s;
    b.wob = { t: 0, a: Math.min(1, a), px: -fwd, pz: side };
    onBump?.(b.d);
  };
  let onBump = null;
  const pairTouch = new Set();

  let showFn = null;
  let ownSailing = false;
  // 🛥️ 停在岸邊的私人船（只是擺著看）
  const moorGroup = new THREE.Group();
  group.add(moorGroup);
  let moorSig = '';
  return {
    setMoor(all = []) {
      // 作者 11/29：最多 6 艘 → 自己的船一定有、再來是人在湖畔的、再來是其他在線上的；人太多就每分鐘輪流換
      const N = MOOR_SLOTS.length;
      const me = all.filter((m) => m.sid === selfId);
      const here = all.filter((m) => m.sid !== selfId && m.here);
      const away = all.filter((m) => m.sid !== selfId && !m.here);
      const turn = Math.floor(Date.now() / 60000);
      const rot = (arr, n) => (arr.length <= n ? arr : Array.from({ length: n }, (_, i) => arr[(turn * n + i) % arr.length]));
      const room = N - me.length;
      const h = rot(here, room);
      const list = [...me.map((m) => ({ ...m, me: 1 })), ...h, ...rot(away, room - h.length)].map(({ sid, ...m }) => m);
      const sig = JSON.stringify(list);
      if (sig === moorSig) return;
      moorSig = sig;
      for (const ch of [...moorGroup.children]) {
        moorGroup.remove(ch);
        // 🧹 名牌貼圖、材質也要釋放（原本只丟幾何）
        ch.traverse((o) => {
          o.geometry?.dispose?.();
          if (o.isSprite) (o.material.map?.dispose(), o.material.dispose());
        });
      }
      list.slice(0, MOOR_SLOTS.length).forEach((m, i) => {
        const k = BOATS[m.k];
        if (!k) return;
        const st = MOOR_SLOTS[i];
        const mesh = buildBoatMesh(m.k, m.c);
        mesh.scale.setScalar(k.scale);
        mesh.position.set(st.x, waterY - 0.12, st.z);
        mesh.rotation.y = st.ry;
        mesh.userData.bob = Math.random() * 6;
        mesh.add(nameTag(`🛥️ ${m.nm || m.on}`, m.k));
        addFlags(mesh, m.fl, m.k); // 🚩
        mesh.userData.me = !!m.me;
        mesh.visible = !(m.me && ownSailing);
        moorGroup.add(mesh);
      });
    },
    /** 🛥️ 自己的私人船出航：岸邊那艘先藏起來（on＝藏；開不成再放回來） */
    hideOwnMoor(on) {
      ownSailing = !!on;
      for (const m of moorGroup.children) if (m.userData.me) m.visible = !ownSailing;
    },
    /** fn(riders)：這艘船上有沒有人正在舉魚 */
    setShowFn(fn) {
      showFn = fn;
    },
    /** fn(d)：哪艘船被撞了（main.js：自己的船就震一下鏡頭、出聲音） */
    setBumpFn(fn) {
      onBump = fn;
    },
    setSelf(id) {
      selfId = id;
    },
    /** 伺服器的完整名單 */
    set(list = []) {
      // 12/5 施工區 5：自己的私人船出航中 → 岸邊那艘馬上藏起來（不用等伺服器下一次名單）
      ownSailing = list.some((d) => d.mine && d.o === selfId);
      for (const m of moorGroup.children) if (m.userData.me) m.visible = !ownSailing;
      const keep = new Set(list.map((d) => d.id));
      for (const id of [...boats.keys()]) if (!keep.has(id)) remove(id);
      for (const d of list) {
        const old = boats.get(d.id);
        if (old && old.d.mine && (old.d.c !== d.c || old.d.nm !== d.nm)) remove(d.id); // 🛥️ 改了顏色、名字：重畫
        const b = boats.get(d.id) ?? add(d);
        b.d = d;
        if (d.o !== selfId) [b.tx, b.tz, b.tr] = [d.x, d.z, d.ry];
      }
    },
    /** 船主送來的位置 */
    move(id, x, z, ry) {
      const b = boats.get(id);
      if (b && b.d.o !== selfId) [b.tx, b.tz, b.tr] = [x, z, ry];
      return !!b; // false＝這艘船我這邊沒有（名單漏收）
    },
    clear() {
      for (const id of [...boats.keys()]) remove(id);
    },
    get(id) {
      return boats.get(id)?.d ?? null;
    },
    /** 我在哪艘船、第幾個座位 */
    mine() {
      if (!selfId) return null;
      for (const b of boats.values()) {
        const i = b.d.r.indexOf(selfId);
        if (i >= 0) return { id: b.d.id, d: b.d, seat: i, owner: b.d.o === selfId };
      }
      return null;
    },
    /** 某個人在船上的話，他該坐的位置（給別人的角色用）：{ x, y, z, ry } */
    seatOf(sid, t = performance.now() / 1000) {
      for (const b of boats.values()) {
        const i = b.d.r.indexOf(sid);
        if (i < 0) continue;
        const s = seatAt({ k: b.d.k, x: b.x, z: b.z, ry: b.ry }, i);
        return { x: s.x, y: boatY(b, t) + 0.12 + (BOATS[b.d.k]?.y ?? 0.1), z: s.z, ry: b.ry };
      }
      return null;
    },
    /** 自己是船主：用自己的位置（座位 0）反推船的中心，碰到湖邊、碼頭、別的船就推開 */
    steer(pos, ry) {
      const m = this.mine();
      if (!m?.owner) return null;
      const b = boats.get(m.id);
      const k = BOATS[b.d.k];
      const c = centerFromSeat(b.d.k, pos.x, pos.z, ry, 0);
      keepOnLake(c, k.r * 0.6);
      for (const o of boats.values()) {
        if (o === b || b.d.race || o.d.race) continue; // 🚣 比賽船互相穿過、也不撞租的船
        const rr = (BOATS[o.d.k]?.r ?? 1) * 0.75 + k.r * 0.75;
        const dx = c.x - o.x;
        const dz = c.z - o.z;
        const d = Math.hypot(dx, dz);
        if (d < rr && d > 1e-4) {
          c.x = o.x + (dx / d) * rr;
          c.z = o.z + (dz / d) * rr;
        }
      }
      keepOnLake(c, k.r * 0.6);
      [b.x, b.z, b.ry] = [c.x, c.z, ry];
      const s = seatAt({ k: b.d.k, x: b.x, z: b.z, ry: b.ry }, 0);
      pos.x = s.x;
      pos.z = s.z;
      return b;
    },
    /** 附近有空位、可以上去的船（自己不在船上時） */
    boardable(pos) {
      let best = null;
      let bd = 3.2;
      for (const b of boats.values()) {
        if (!b.d.r.includes(null) || b.d.r.includes(selfId)) continue;
        const d = Math.hypot(pos.x - b.x, pos.z - b.z);
        if (d < bd) [best, bd] = [b.d, d];
      }
      return best;
    },
    /** 船的中心（給鏡頭、雲鯨用） */
    center(id) {
      const b = boats.get(id);
      return b ? { x: b.x, z: b.z, ry: b.ry } : null;
    },
    update(dt, t) {
      for (const m of moorGroup.children) {
        m.position.y = waterY - 0.12 + Math.sin(t * 1.4 + m.userData.bob) * 0.025;
        if (m.userData.hasFlag) waveFlags(m, t);
      }
      for (const b of boats.values()) if (b.mesh.userData.hasFlag) waveFlags(b.mesh, t);
      const k = 1 - Math.exp(-8 * dt);
      for (const b of boats.values()) {
        if (b.d.o !== selfId && b.tx != null) {
          b.x += (b.tx - b.x) * k;
          b.z += (b.tz - b.z) * k;
          let dr = b.tr - b.ry;
          dr = Math.atan2(Math.sin(dr), Math.cos(dr));
          b.ry += dr * k;
        }
        // 🦢 船上有人舉魚炫耀：頂棚變淡（作者 11/27：大白鯊這種大魚舉起來會穿出頂棚）
        if (b.canopy.length) {
          const want = showFn?.(b.d.r ?? []) ? 0.15 : 0.6; // 平常半透明（作者 11/27），有人舉魚更淡
          for (const o of b.canopy) {
            o.material.opacity += (want - o.material.opacity) * k;
            o.material.depthWrite = false;
          }
        }
        // 速度（畫面上的，用來決定撞得多大力）
        const v = dt > 0 ? Math.hypot(b.x - b.px, b.z - b.pz) / dt : 0;
        b.spd += (v - b.spd) * k;
        b.px = b.x;
        b.pz = b.z;
        // 貼到湖邊、碼頭：用比較大一點的半徑試推，被推動＝碰到了
        const kk = BOATS[b.d.k] ?? BOATS.row;
        const c = { x: b.x, z: b.z };
        keepOnLake(c, kk.r * 0.6 + 0.04);
        const edge = Math.abs(c.x - b.x) + Math.abs(c.z - b.z) > 0.002;
        if (edge && !b.edge && b.spd > 0.4) bump(b, c.x - b.x, c.z - b.z, b.spd / 2.5);
        b.edge = edge;
      }
      // 船跟船：剛碰到的那一下兩艘都晃
      const list = [...boats.values()];
      for (let i = 0; i < list.length; i++) {
        for (let j = i + 1; j < list.length; j++) {
          const a = list[i];
          const o = list[j];
          if (a.d.race || o.d.race) continue; // 🚣 比賽船不晃
          const rr = (BOATS[a.d.k]?.r ?? 1) * 0.75 + (BOATS[o.d.k]?.r ?? 1) * 0.75 + 0.06;
          const dx = a.x - o.x;
          const dz = a.z - o.z;
          const d = Math.hypot(dx, dz);
          const key = a.d.id < o.d.id ? `${a.d.id}|${o.d.id}` : `${o.d.id}|${a.d.id}`;
          const touch = d < rr;
          if (touch && !pairTouch.has(key) && d > 1e-4) {
            const f = Math.max(0.35, (a.spd + o.spd) / 2.5);
            bump(a, dx / d, dz / d, f);
            bump(o, -dx / d, -dz / d, f);
          }
          if (touch) pairTouch.add(key);
          else if (d > rr + 0.15) pairTouch.delete(key);
        }
      }
      for (const b of boats.values()) {
        let px = 0;
        let pz = 0;
        if (b.wob) {
          const w = b.wob;
          w.t += dt;
          const e = Math.exp(-3.2 * w.t) * Math.sin(w.t * 13) * 0.09 * w.a; // 搖幾下、越來越小
          px = w.px * e;
          pz = w.pz * e;
          if (w.t > WOB_T) b.wob = null;
        }
        b.mesh.position.set(b.x, boatY(b, t), b.z);
        b.mesh.rotation.y = b.ry;
        b.mesh.rotation.x = px;
        b.mesh.rotation.z = Math.sin(t * 1.3 + b.bob) * 0.02 + pz;
      }
    },
    seatY(id, t = performance.now() / 1000) {
      const b = boats.get(id);
      return b ? boatY(b, t) + 0.12 + (BOATS[b.d.k]?.y ?? 0.1) : 0;
    },
    get list() {
      return [...boats.values()].map((b) => b.d);
    },
  };
}

