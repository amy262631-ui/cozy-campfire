import * as THREE from 'three';

/**
 * 🪟 專注帳篷的紗網門（日本玩家 12/19 建議「Ambient Social Presence」）
 *   作者 14:04：「入口那一處就是紗網」「要真的看到外面實際情形，沒有虛假」「要感受到旁邊有人陪伴」
 *   → 入口整面換成跟帳篷一樣形狀的紗網（帆布邊框、中間一條閉合的拉鍊、底下深色布邊），
 *     紗網後面那片（portal）貼的是「從這頂帳篷門口看出去的真的營火廣場」（focusPortal.js 每幀畫好的圖）。
 *   番茄鐘的「🪟 窗外」可以關（關了＝放下帆布簾）。
 * createTentWindow(group, { W, H, D, canvas })：W 半寬、H 高、D 帳篷長；
 *   回傳 { portal, zf, open, setOpen(on), setTexture(tex), setRes(w, h), update(dt, t) }
 */
export function createTentWindow(group, { W, H, D, canvas }) {
  const zf = D / 2; // 入口那面
  const IN = -1; // 往帳篷裡面的方向
  // 三角形的形狀（往內縮一點當帆布邊框）
  const tri = (inset) => new THREE.Shape([new THREE.Vector2(-W + inset * 1.9, inset * 0.6), new THREE.Vector2(W - inset * 1.9, inset * 0.6), new THREE.Vector2(0, H - inset * 1.6)]);
  // 帆布邊框：外三角挖掉內三角
  const frameShape = tri(0);
  frameShape.holes.push(new THREE.Path(tri(0.32).getPoints()));
  const frame = new THREE.Mesh(new THREE.ShapeGeometry(frameShape), canvas);
  frame.position.z = zf;
  group.add(frame);

  // 👀 門外真的景色：螢幕座標取樣（跟著鏡頭看出去，像真的開了一個洞）
  const screenUv = (geo) => {
    const uv = geo.attributes.uv;
    const pos = geo.attributes.position;
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (pos.getX(i) + W) / (W * 2), pos.getY(i) / H);
    return geo;
  };
  const portalMat = new THREE.ShaderMaterial({
    uniforms: { map: { value: null }, res: { value: new THREE.Vector2(1, 1) }, has: { value: 0 } },
    vertexShader: 'void main(){ gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform sampler2D map; uniform vec2 res; uniform float has;
      void main(){
        vec3 c = has > 0.5 ? texture2D(map, gl_FragCoord.xy / res).rgb : vec3(0.02, 0.03, 0.04);
        gl_FragColor = vec4(c * 0.92, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
    side: THREE.DoubleSide,
    fog: false,
  });
  const portal = new THREE.Mesh(screenUv(new THREE.ShapeGeometry(tri(0.32))), portalMat);
  portal.position.z = zf + 0.01;
  portal.frustumCulled = true;
  group.add(portal);

  // 紗網：細格子、很淡（看得清楚外面，又知道隔著一層紗）
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(230,220,195,0.22)';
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
  const screen = new THREE.Mesh(screenUv(new THREE.ShapeGeometry(tri(0.32))), new THREE.MeshBasicMaterial({ map: tex, transparent: true, opacity: 0.8, depthWrite: false, side: THREE.DoubleSide }));
  screen.position.z = zf + IN * 0.01;
  group.add(screen);
  // 帆布簾（關掉時放下來）
  const curtain = new THREE.Mesh(new THREE.ShapeGeometry(tri(0.3)), canvas);
  curtain.position.z = zf + IN * 0.06;
  curtain.visible = false;
  group.add(curtain);
  // 紗網的深色包邊（沿著三角形）
  const wood = new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 0.9 });
  const pts = tri(0.32).getPoints();
  for (let i = 0; i < 3; i++) {
    const a = pts[i];
    const b = pts[(i + 1) % 3];
    const len = Math.hypot(b.x - a.x, b.y - a.y);
    const bar = new THREE.Mesh(new THREE.BoxGeometry(len, 0.05, 0.05), wood);
    bar.position.set((a.x + b.x) / 2, (a.y + b.y) / 2, zf + IN * 0.03);
    bar.rotation.z = Math.atan2(b.y - a.y, b.x - a.x);
    group.add(bar);
  }

  // 🎪 作者 13:32「中間是有拉簾感」、13:35「中間有一個開縫處，但是是閉合的」「應該是拉鍊設計」：
  //   正中間從頂點到底一條拉鍊縫（閉合著），底下一圈深色布邊
  const flaps = new THREE.Group();
  group.add(flaps);
  const zip = new THREE.MeshStandardMaterial({ color: 0x2a221c, roughness: 0.7 });
  const inner = tri(0.32).getPoints(); // [左下, 右下, 頂點]
  const zh = inner[2].y - inner[0].y;
  const seam = new THREE.Mesh(new THREE.BoxGeometry(0.07, zh, 0.02), zip);
  seam.position.set(0, inner[0].y + zh / 2, zf + IN * 0.04);
  flaps.add(seam);
  const teethN = Math.floor(zh / 0.05);
  const teeth = new THREE.InstancedMesh(new THREE.BoxGeometry(0.035, 0.022, 0.02), new THREE.MeshStandardMaterial({ color: 0x8a8478, metalness: 0.5, roughness: 0.5 }), teethN);
  const tm = new THREE.Object3D();
  for (let k = 0; k < teethN; k++) {
    tm.position.set(k % 2 ? 0.012 : -0.012, inner[0].y + 0.03 + k * 0.05, zf + IN * 0.052);
    tm.updateMatrix();
    teeth.setMatrixAt(k, tm.matrix);
  }
  flaps.add(teeth);
  const puller = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.15, 0.03), new THREE.MeshStandardMaterial({ color: 0xb8b0a0, metalness: 0.6, roughness: 0.4 }));
  puller.position.set(0.04, inner[0].y + zh * 0.35, zf + IN * 0.06);
  flaps.add(puller);
  const hem = new THREE.Mesh(new THREE.BoxGeometry(inner[1].x - inner[0].x + 0.2, 0.3, 0.02), new THREE.MeshStandardMaterial({ color: 0x3a3028, roughness: 1 }));
  hem.position.set(0, inner[0].y + 0.15, zf + IN * 0.035);
  flaps.add(hem);

  let open = true;
  try {
    open = localStorage.getItem('cc_focus_win') !== '0';
  } catch {
    /* 記不住就預設打開 */
  }
  const apply = () => {
    portal.visible = open;
    screen.visible = open;
    flaps.visible = open;
    curtain.visible = !open;
  };
  apply();
  return {
    portal,
    zf,
    setTexture(t) {
      portalMat.uniforms.map.value = t;
      portalMat.uniforms.has.value = t ? 1 : 0;
    },
    /** 畫面的實際像素大小（螢幕座標取樣用） */
    setRes(w, h) {
      portalMat.uniforms.res.value.set(w, h);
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
    update() {},
  };
}
