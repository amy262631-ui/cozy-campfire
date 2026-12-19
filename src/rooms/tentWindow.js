import * as THREE from 'three';
import { GlowLight } from '../scene/GlowLight.js';
import { FUR_PALETTES } from '../player/characters/furPalettes.js';

/**
 * 🪟 專注帳篷的紗窗（日本玩家 12/19 建議「Ambient Social Presence」；作者 13:27「要跟真的帳篷看出去一樣，跟著帳篷的形狀」）
 *   後牆整面換成跟帳篷一樣的三角形紗窗（帆布邊框＋細格紗網），往外看是霧濛濛的夜晚森林，
 *   遠處一小團營火，旁邊坐著營火廣場「現在的人數」那麼多個暖色剪影（最多 8 個；有人來慢慢浮現、離開慢慢淡掉）
 *   只看得到影子：沒有名字、衣服、位置（隱私、不分心）；番茄鐘的「🪟 窗外」可以關（關了＝放下帆布簾）
 * createTentWindow(group, { W, H, D, canvas })：W 半寬、H 高、D 帳篷長；回傳 { setPop(n), setOpen(on), update(dt, t) }
 */
export function createTentWindow(group, { W, H, D, canvas }) {
  const zb = -D / 2;
  // 三角形的形狀（往內縮一點當帆布邊框）
  const tri = (inset) => new THREE.Shape([new THREE.Vector2(-W + inset * 1.9, inset * 0.6), new THREE.Vector2(W - inset * 1.9, inset * 0.6), new THREE.Vector2(0, H - inset * 1.6)]);
  // 帆布邊框：外三角挖掉內三角
  const frameShape = tri(0);
  frameShape.holes.push(new THREE.Path(tri(0.32).getPoints()));
  const frame = new THREE.Mesh(new THREE.ShapeGeometry(frameShape), canvas);
  frame.position.z = zb;
  group.add(frame);
  // 紗網：細格子、半透明（看得到外面）
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(230,220,195,0.3)';
  g.lineWidth = 1;
  for (let i = 0; i <= 64; i += 8) {
    g.beginPath();
    g.moveTo(i + 0.5, 0);
    g.lineTo(i + 0.5, 64);
    g.moveTo(0, i + 0.5);
    g.lineTo(64, i + 0.5);
    g.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(W * 1.6, H * 1.6);
  const screenGeo = new THREE.ShapeGeometry(tri(0.32));
  const uv = screenGeo.attributes.uv;
  const pos = screenGeo.attributes.position;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W) / (W * 2), pos.getY(i) / H);
  const screen = new THREE.Mesh(screenGeo, new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.85, depthWrite: false, side: THREE.DoubleSide }));
  screen.position.z = zb + 0.01;
  group.add(screen);
  // 窗簾（關掉時放下來＝原本的帆布牆）
  const curtain = new THREE.Mesh(new THREE.ShapeGeometry(tri(0.3)), canvas);
  curtain.position.z = zb + 0.02;
  curtain.visible = false;
  group.add(curtain);
  // 框邊的木條（沿著三角形）
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.9 }); // 紗網的深色包邊
  const pts = tri(0.32).getPoints();
  for (let i = 0; i < 3; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 3];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), wood);
    bar.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, zb + 0.03);
    bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
    group.add(bar);
  }

  // 🎪 作者 13:32「中間是有拉簾感」、13:35 附照片「中間有一個開縫處，但是是閉合的」：
  //   像真的紗網帳篷的門——整片紗網，正中間從頂點到底一條拉鍊縫（閉合著），底下一圈深色布邊
  const flaps = new THREE.Group();
  group.add(flaps);
  const zip = new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.7 });
  const inner = tri(0.32).getPoints(); // [左下, 右下, 頂點]
  const zh = inner[2].y - inner[0].y;
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.07, zh, 0.02), zip); // 拉鍊布條
  seam.position.set(0, inner[0].y + zh / 2, zb + 0.04);
  flaps.add(seam);
  // 拉鍊齒（左右交錯的小齒，作者 13:35「應該是拉鍊設計」）
  const teethN = Math.floor(zh / 0.05);
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.022, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a8478, metalness: 0.5, roughness: 0.5 }), teethN);
  const tm = new THREE.Object3D();
  for (let k = 0; k < teethN; k++) {
    tm.position.set(k % 2 ? 0.012 : -0.012, inner[0].y + 0.03 + k * 0.05, zb + 0.052);
    tm.updateMatrix();
    teeth.setMatrixAt(k, tm.matrix);
  }
  flaps.add(teeth);
  // 拉鍊頭（停在中間偏下，一看就知道是拉鍊）
  const puller = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.03), new THREE.MeshStandardMaterial({ color: 0xb8b0a0, metalness: 0.6, roughness: 0.4 }));
  puller.position.set(0.04, inner[0].y + zh * 0.35, zb + 0.06);
  flaps.add(puller);
  // 底下一圈深色布邊（紗網帳篷的防水底）
  const hem = new THREE.Mesh(new THREE.BoxGeometry(inner[1].x - inner[0].x + 0.2, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 1 }));
  hem.position.set(0, inner[0].y + 0.15, zb + 0.035);
  flaps.add(hem);

  // ---- 窗外：夜晚的森林、遠處的營火、營火旁的人影 ----
  const out = new THREE.Group();
  group.add(out);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 30), new THREE.MeshBasicMaterial({ color: 0x141a14 }));
  ground.rotation.x = -Math.PI / 2;
  ground.position.set(0, -0.02, zb - 15);
  out.add(ground);
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(60, 20), new THREE.MeshBasicMaterial({ color: 0x0e1a26, fog: false }));
  sky.position.set(0, 8, zb - 28);
  out.add(sky);
  const treeMat = new THREE.MeshBasicMaterial({ color: 0x0f2220 });
  for (let i = 0; i < 16; i++) {
    const x = -14 + (i * 28) / 15 + Math.sin(i * 7.3) * 0.8;
    const z = zb - 12 - ((i * 37) % 9);
    const h = 3.5 + ((i * 13) % 5) * 0.6;
    const tr = new THREE.Mesh(new THREE.ConeGeometry(h * 0.32, h, 6), treeMat);
    tr.position.set(x, h / 2, z);
    out.add(tr);
  }
  const FX = 1.4; // 營火稍微偏右，不會被正中間的拉鍊擋住
  const FZ = zb - 6; // 遠處的營火
  const logs = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.6, 5), new THREE.MeshBasicMaterial({ color: 0x3a2414 }));
  logs.rotation.z = Math.PI / 2;
  logs.position.set(FX, 0.08, FZ);
  out.add(logs);
  const flameMat = new THREE.MeshBasicMaterial({ color: 0xffa040 });
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.55, 6), flameMat);
  flame.position.set(FX, 0.35, FZ);
  out.add(flame);
  const glow = new GlowLight(0xff9a40, 4, 9);
  glow.position.set(FX, 0.5, FZ);
  out.add(glow);
  const halo = new GlowLight(0xffb060, 2.2, 3);
  halo.position.set(FX, 0.35, FZ);
  out.add(halo);
  // 🧑‍🤝‍🧑 營火廣場的真人（作者 13:43「他是想要看到真實的互動，感覺有人陪伴」）：伺服器每 1.5 秒送大家的位置、面向、動作、毛色，
  //   這裡照真的位置排在窗外的營火旁（從專注帳篷那個方向看過去），走路會走、坐著會矮一點、跳舞拍手會跳；不顯示名字
  const tint = new THREE.Color(0xffb070);
  const figs = [];
  const fig = () => {
    const m = new THREE.MeshBasicMaterial({ color: 0x8a5a3a, transparent: true, opacity: 0, fog: false });
    const p = new THREE.Group();
    const inner = new THREE.Group();
    p.add(inner);
    const body = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), m);
    body.scale.set(1, 0.85, 0.9);
    body.position.y = 0.25;
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.24, 10, 8), m);
    head.position.y = 0.62;
    inner.add(body, head);
    for (const sx of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.14, 4), m);
      ear.position.set(sx * 0.14, 0.84, 0);
      ear.rotation.z = -sx * 0.3;
      inner.add(ear);
    }
    p.scale.setScalar(1.1);
    p.visible = false;
    out.add(p);
    const o = { p, inner, m, want: 0, x: 0, z: 0, ry: 0, tx: 0, tz: 0, tr: 0, a: 'idle', ph: figs.length * 1.7, fresh: true };
    figs.push(o);
    return o;
  };
  // 從專注帳篷看營火廣場：帳篷入口在營火的 2.6 方向（forestRoom 的 ENTRANCES），所以視線＝從那個方向看向營火
  const ENT = 2.6;
  const fx = -Math.sin(ENT);
  const fz = -Math.cos(ENT); // 視線方向（帳篷→營火）
  const rx = -fz;
  const rz = fx; // 視線的右手邊
  const S = 0.55; // 廣場縮小放進窗外
  const SIT = new Set(['roast', 'eat', 'blanket', 'stargaze', 'fish', 'reel', 'showFish', 'sofa', 'pray', 'think']);
  const HOP = new Set(['dance', 'jump', 'clap', 'heart', 'wave', 'bounce']);
  const place = (x, z) => ({ x: FX + S * (x * rx + z * rz), z: FZ - S * (x * fx + z * fz) });
  let live = false; // 收到真的位置以後就不用人數版
  let open = true;
  try {
    open = localStorage.getItem('cc_focus_win') !== '0';
  } catch {
    /* 記不住就預設打開 */
  }
  const apply = () => {
    screen.visible = open;
    out.visible = open;
    flaps.visible = open;
    curtain.visible = !open;
  };
  apply();
  return {
    /** 營火廣場現在幾個人（舊的：只有人數時用；有真的位置就用 setPeople） */
    setPop(n) {
      if (live) return;
      this.setPeople(Array.from({ length: Math.min(8, n) }, (_, i) => [Math.cos(i * 0.8) * 3.2, Math.sin(i * 0.8) * 3.2, 0, 'roast', 0]));
    },
    /** 營火廣場大家：[[x, z, ry, 動作, 毛色], …]（伺服器 plazaView） */
    setPeople(list, real = false) {
      if (real) live = true;
      const shown = (list ?? []).filter(([x, z]) => Math.hypot(x, z) < 12).slice(0, 12);
      while (figs.length < shown.length) fig();
      figs.forEach((o, i) => {
        const d = shown[i];
        if (!d) return (o.want = 0);
        const w = place(d[0], d[1]);
        o.tx = w.x;
        o.tz = w.z;
        const hx = Math.sin(d[2]) * rx + Math.cos(d[2]) * rz;
        const hf = Math.sin(d[2]) * fx + Math.cos(d[2]) * fz;
        o.tr = Math.atan2(hx, -hf);
        o.a = d[3];
        o.m.color.setHex(FUR_PALETTES[d[4]]?.fur ?? 0xf4b27e).lerp(tint, 0.35).multiplyScalar(0.62); // 毛色＋營火的暖光（暗一點，像隔著紗網）
        o.want = 0.92;
        if (o.fresh || o.m.opacity < 0.05) Object.assign(o, { x: o.tx, z: o.tz, ry: o.tr, fresh: false });
      });
    },
    setOpen(on) {
      open = !!on;
      try {
        localStorage.setItem('cc_focus_win', open ? '1' : '0');
      } catch {
        /* 記不住也沒關係 */
      }
      apply();
    },
    get open() {
      return open;
    },
    update(dt, t) {
      if (!open) return;
      flame.scale.set(1 + Math.sin(t * 9) * 0.08, 1 + Math.sin(t * 7.3) * 0.15, 1);
      glow.intensity = 3.6 + Math.sin(t * 5.1) * 0.5;
      for (const o of figs) {
        const cur = o.m.opacity;
        if (cur !== o.want) o.m.opacity = cur < o.want ? Math.min(o.want, cur + dt * 0.5) : Math.max(0, cur - dt * 0.5); // 慢慢浮現、慢慢淡掉
        o.p.visible = o.m.opacity > 0.01;
        if (!o.p.visible) continue;
        // 走過去（1.5 秒一筆位置，中間慢慢移）
        const k = Math.min(1, dt * 1.6);
        const moving = Math.hypot(o.tx - o.x, o.tz - o.z) > 0.03;
        o.x += (o.tx - o.x) * k;
        o.z += (o.tz - o.z) * k;
        o.ry += Math.atan2(Math.sin(o.tr - o.ry), Math.cos(o.tr - o.ry)) * k;
        o.p.position.set(o.x, 0, o.z);
        o.p.rotation.y = o.ry;
        const walk = moving || o.a === 'walk' || o.a === 'run';
        const sit = SIT.has(o.a);
        const hop = HOP.has(o.a);
        o.inner.position.y = hop ? Math.abs(Math.sin(t * 6 + o.ph)) * 0.18 : walk ? Math.abs(Math.sin(t * 9 + o.ph)) * 0.06 : 0;
        o.inner.scale.y += ((sit ? 0.78 : 1) - o.inner.scale.y) * k; // 坐著矮一點
        o.inner.rotation.z = walk ? Math.sin(t * 9 + o.ph) * 0.08 : Math.sin(t * 0.8 + o.ph) * 0.03;
      }
    },
  };
}
