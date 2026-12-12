import * as THREE from 'three';

/**
 * 🏕️ 2027/1/15（五）一般家具（作者 12/12 15:42 要；月票是暖桌 furnitureKotatsu.js）
 *   露營風：jan_campchair 露營折疊椅（坐）、jan_cot 行軍床（躺）、jan_lights 露營燈串（燈，按 E 開關）
 *   粉彩圓弧：jan_wavymirror 波浪邊框鏡、jan_cloudtable 雲朵小邊桌（上面可以放小東西）；地墊：jan_wovenrug 編織圓地墊
 *   🎫 月票浴室小物（作者：一般玩家沒有浴缸 → 跟泡泡浴缸湊成月票浴室）：pass_sink 洗手台、pass_towel 小黃鴨浴巾架
 * 規則（規範 11）：靜態模型，沒有每幀動畫。
 */
export const JAN15_IDS = ['jan_campchair', 'jan_cot', 'jan_lights', 'jan_wavymirror', 'jan_cloudtable', 'jan_wovenrug', 'pass_sink', 'pass_towel'];

/**
 * 🪞 鏡面（作者 12/12 選 B）：一張固定的「帳篷裡面」反射貼圖（上面米白天花板、中間奶油色木牆和兩扇亮窗、下面木地板），
 *   金屬＋很光滑 → 鏡面會隨角度映出淡淡的房間；照不出角色（即時反射太吃手機效能）。整個遊戲共用一份。
 */
let _mirror = null;
function mirrorMat(shared) {
  if (_mirror || typeof document === 'undefined') return _mirror;
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const x = c.getContext('2d');
  const sky = x.createLinearGradient(0, 0, 0, 128);
  sky.addColorStop(0, '#fbf3e4'); // 天花板
  sky.addColorStop(0.38, '#e8d6b8'); // 牆
  sky.addColorStop(0.6, '#d2b68e');
  sky.addColorStop(0.62, '#8a6440'); // 地板
  sky.addColorStop(1, '#5e4228');
  x.fillStyle = sky;
  x.fillRect(0, 0, 256, 128);
  x.fillStyle = 'rgba(120, 84, 50, 0.18)'; // 木牆的直紋
  for (let i = 0; i < 256; i += 11) x.fillRect(i, 40, 2, 38);
  x.fillStyle = '#fffaf0'; // 兩扇亮亮的窗
  for (const wx of [40, 168]) x.fillRect(wx, 46, 30, 22);
  x.fillStyle = 'rgba(255, 220, 160, 0.5)'; // 一盞暖色的燈
  x.beginPath();
  x.arc(118, 30, 9, 0, Math.PI * 2);
  x.fill();
  const tex = shared(new THREE.CanvasTexture(c));
  tex.mapping = THREE.EquirectangularReflectionMapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  _mirror = shared(new THREE.MeshStandardMaterial({ color: 0xffffff, metalness: 1, roughness: 0.06, envMap: tex, envMapIntensity: 1.1 }));
  return _mirror;
}

/** 做模型；不是這個檔的就回 false（furniture.js 照順序問下去） */
export function buildJan15(id, g, { box, cyl, ball, add, mat, glow, shared }) {
  switch (id) {
    case 'jan_campchair': {
      // 🪑 露營折疊椅：黑色 X 型鋁腳、墨綠帆布椅面和椅背（微微下凹）、右手扶手有杯架（座高 0.28）
      const frame = mat(0x2a2a2e, { metalness: 0.5, roughness: 0.45 });
      const canvas = mat(0x3e5a3a);
      for (const sx of [-1, 1]) {
        // 兩側的 X 腳
        for (const r of [0.55, -0.55]) {
          const leg = cyl(0.012, 0.012, 0.36, frame, sx * 0.2, 0.16, 0, 6);
          leg.rotation.x = r;
        }
        box(0.03, 0.025, 0.36, frame, sx * 0.21, 0.37, 0.01); // 扶手
        cyl(0.012, 0.012, 0.6, frame, sx * 0.2, 0.42, -0.16, 6).rotation.x = -0.2; // 椅背桿
      }
      box(0.38, 0.03, 0.32, canvas, 0, 0.255, 0.02); // 椅面（低一點＝坐下去會陷）
      box(0.34, 0.02, 0.28, canvas, 0, 0.24, 0.02);
      const back = box(0.38, 0.34, 0.025, canvas, 0, 0.52, -0.17);
      back.rotation.x = -0.2;
      // 杯架＋一杯熱可可
      add(new THREE.TorusGeometry(0.036, 0.008, 6, 14), frame, 0.21, 0.39, 0.15).rotation.x = Math.PI / 2; // 杯架嵌在右邊扶手前端
      cyl(0.03, 0.026, 0.07, mat(0xe8e0d0), 0.21, 0.405, 0.15, 12);
      cyl(0.028, 0.028, 0.005, mat(0x6a3e22), 0.21, 0.44, 0.15, 12);
      return true;
    }
    case 'jan_cot': {
      // 🛏️ 行軍床：卡其帆布繃在鋁管架上、三組 X 腳、床頭一捆睡袋當枕頭（跟睡鋪一樣往後多佔半格，躺高 0.3）
      const z0 = -0.3;
      const tube = mat(0x9aa0a6, { metalness: 0.6, roughness: 0.35 });
      const canvas = mat(0xb8a070);
      box(0.62, 0.02, 1.36, canvas, 0, 0.27, z0); // 帆布
      for (const sx of [-1, 1]) {
        const rail = cyl(0.016, 0.016, 1.42, tube, sx * 0.32, 0.27, z0, 8); // 兩側長管
        rail.rotation.x = Math.PI / 2;
      }
      for (const dz of [-0.62, 0, 0.62]) {
        for (const r of [1.15, -1.15]) {
          const leg = cyl(0.012, 0.012, 0.62, tube, 0, 0.135, z0 + dz, 6);
          leg.rotation.z = r; // X 腳（左右交叉）
        }
        const bar = cyl(0.012, 0.012, 0.64, tube, 0, 0.27, z0 + dz, 6); // 橫桿
        bar.rotation.z = Math.PI / 2;
      }
      // 床頭的睡袋捲（橘色，綁兩條帶子）
      const roll = cyl(0.09, 0.09, 0.5, mat(0xd86a3a), 0, 0.37, -0.86, 14);
      roll.rotation.z = Math.PI / 2;
      for (const x of [-0.14, 0.14]) {
        const strap = cyl(0.094, 0.094, 0.03, mat(0x3a3a3e), x, 0.37, -0.86, 14);
        strap.rotation.z = Math.PI / 2;
      }
      // 腳邊一條摺好的毯子
      box(0.5, 0.04, 0.3, mat(0x7a9ac0), 0, 0.3, 0.16);
      return true;
    }
    case 'jan_lights': {
      // 💡 露營燈串：兩根細木桿（左右兩邊）中間垂一條電線，掛 6 顆暖黃小燈泡（按 E 開關；人走得過去）
      const wood = mat(0x7a5236);
      const H = 1.05;
      for (const sx of [-1, 1]) {
        cyl(0.018, 0.022, H, wood, sx * 0.36, H / 2, -0.3, 6);
        cyl(0.05, 0.06, 0.03, wood, sx * 0.36, 0.015, -0.3, 8); // 底座
      }
      // 電線：兩端在桿子頂端、中間往下垂
      const sag = (u) => H - 0.04 - Math.sin(u * Math.PI) * 0.16;
      const pts = [];
      for (let i = 0; i <= 12; i++) {
        const u = i / 12;
        pts.push(new THREE.Vector3(-0.36 + u * 0.72, sag(u), -0.3));
      }
      add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 24, 0.005, 4, false), mat(0x2a2a2a));
      const bulb = glow(0xffd28a);
      const cap = mat(0x3a3a3a);
      for (let i = 0; i < 6; i++) {
        const u = (i + 0.5) / 6;
        const x = -0.36 + u * 0.72;
        const y = sag(u);
        cyl(0.012, 0.012, 0.025, cap, x, y - 0.02, -0.3, 6); // 燈座
        ball(0.028, bulb, x, y - 0.055, -0.3, 1, 1.25, 1); // 燈泡
      }
      return true;
    }
    case 'jan_wavymirror': {
      // 🪞 波浪邊框鏡：落地的橢圓立鏡，奶油色一圈圓圓的波浪邊、後面兩根斜腳撐著（鏡面淡淡反光；配色只換邊框）
      const frame = mat(0xf3e6cf);
      const CY = 0.66;
      const RX = 0.22;
      const RY = 0.42;
      const glassM = mirrorMat(shared) ?? mat(0xd6dde0); // 🪞 固定的房間反射貼圖（共用）
      const face = cyl(1, 1, 0.02, glassM, 0, CY, 0.0, 28);
      face.rotation.x = Math.PI / 2;
      face.scale.set(RX, 1, RY);
      const back = cyl(1, 1, 0.03, frame, 0, CY, -0.02, 28);
      back.rotation.x = Math.PI / 2;
      back.scale.set(RX + 0.03, 1, RY + 0.03);
      for (let i = 0; i < 22; i++) {
        const a = (i / 22) * Math.PI * 2;
        ball(0.045, frame, Math.cos(a) * (RX + 0.035), CY + Math.sin(a) * (RY + 0.035), 0.0, 1, 1, 0.6); // 波浪邊
      }
      // 反光：兩條斜斜的亮線
      for (const [x, y, w] of [[-0.07, CY + 0.12, 0.05], [-0.01, CY + 0.18, 0.025]]) {
        const sh = box(w, 0.36, 0.004, mat(0xffffff, { transparent: true, opacity: 0.3 }), x, y, 0.013);
        sh.rotation.z = -0.5;
      }
      for (const sx of [-1, 1]) {
        const leg = cyl(0.018, 0.018, 0.9, mat(0xd9c6a4), sx * 0.13, 0.42, -0.19, 6); // 後面的斜腳（上端頂在鏡子背面）
        leg.rotation.x = 0.32;
      }
      return true;
    }
    case 'jan_cloudtable': {
      // ☁️ 雲朵小邊桌：三團圓圓的雲疊成桌身、上面一片圓桌面（粉白；桌面 0.42 可以放小東西）
      const cloud = mat(0xf6d8e0);
      for (const [x, y, z, r] of [[0, 0.1, 0, 0.17], [-0.1, 0.2, 0.05, 0.12], [0.1, 0.22, -0.04, 0.13], [0.0, 0.3, 0.06, 0.11], [0.02, 0.33, -0.06, 0.1]]) ball(r, cloud, x, y, z, 1, 0.85, 1);
      const top = cyl(0.22, 0.22, 0.04, mat(0xfff4f6), 0, 0.4, 0, 22);
      top.userData.tableTop = true;
      cyl(0.225, 0.225, 0.012, cloud, 0, 0.376, 0, 22);
      return true;
    }
    case 'jan_wovenrug': {
      // 🧶 編織圓地墊：米白和焦糖色一圈一圈、邊緣一圈流蘇（可以走、上面可以擺家具）
      const cream = mat(0xefe4cf, { side: THREE.DoubleSide });
      const cara = mat(0xb9874e, { side: THREE.DoubleSide });
      const rings = [[0, 0.08, cara], [0.08, 0.15, cream], [0.15, 0.21, cara], [0.21, 0.27, cream], [0.27, 0.32, cara], [0.32, 0.37, cream]];
      for (const [r0, r1, m] of rings) {
        const ring = add(r0 ? new THREE.RingGeometry(r0, r1, 32) : new THREE.CircleGeometry(r1, 32), m, 0, 0.016, 0);
        ring.rotation.x = -Math.PI / 2;
      }
      cyl(0.37, 0.37, 0.012, cream, 0, 0.006, 0, 32); // 底
      for (let i = 0; i < 28; i++) {
        const a = (i / 28) * Math.PI * 2;
        const f = box(0.012, 0.006, 0.05, cream, Math.cos(a) * 0.395, 0.004, Math.sin(a) * 0.395); // 流蘇
        f.rotation.y = -a + Math.PI / 2;
      }
      return true;
    }
    case 'pass_sink': {
      // 🚰 洗手台（月票）：木頭檯面＋薄荷色櫃門、白色陶瓷圓盆、銀色水龍頭、後面一面小圓鏡、牙刷杯（配色換櫃門）
      const wood = mat(0x7a5236);
      const door = mat(0x9fd6c4);
      const white = mat(0xf8f6f2);
      const chrome = mat(0xd8dce2, { metalness: 0.8, roughness: 0.25 });
      box(0.5, 0.5, 0.34, door, 0, 0.27, 0); // 櫃身
      box(0.005, 0.4, 0.005, wood, 0, 0.27, 0.172); // 兩扇門中間的縫
      for (const s of [-1, 1]) ball(0.015, chrome, s * 0.04, 0.38, 0.175); // 門把
      box(0.56, 0.04, 0.38, wood, 0, 0.54, 0); // 檯面
      box(0.5, 0.02, 0.32, wood, 0, 0.02, 0); // 底座
      cyl(0.13, 0.09, 0.08, white, 0, 0.6, 0.02, 20); // 陶瓷盆
      cyl(0.11, 0.11, 0.005, mat(0xc8dce8), 0, 0.638, 0.02, 20); // 盆裡一點點水
      cyl(0.012, 0.012, 0.12, chrome, 0, 0.62, -0.13, 8); // 水龍頭
      const spout = cyl(0.01, 0.01, 0.08, chrome, 0, 0.68, -0.1, 8);
      spout.rotation.x = Math.PI / 2;
      box(0.5, 0.36, 0.03, wood, 0, 0.74, -0.175); // 後面的木板
      cyl(0.13, 0.13, 0.02, white, 0, 0.8, -0.155, 22).rotation.x = Math.PI / 2; // 鏡框
      cyl(0.11, 0.11, 0.02, mirrorMat(shared) ?? mat(0xd6dde0), 0, 0.8, -0.148, 22).rotation.x = Math.PI / 2; // 鏡面（共用的房間反射）
      cyl(0.03, 0.026, 0.07, white, 0.19, 0.595, 0.05, 10); // 牙刷杯
      for (const [dx, c] of [[-0.008, 0xff8aa0], [0.01, 0x8ac8ff]]) {
        const br = cyl(0.005, 0.005, 0.12, mat(c, { transparent: true, opacity: 1 }), 0.19 + dx, 0.66, 0.05, 6); // 牙刷（不換色）
        br.rotation.z = dx * 12;
      }
      return true;
    }
    case 'pass_towel': {
      // 🦆 小黃鴨浴巾架（月票）：木頭梯子形的立架掛兩條條紋浴巾，頂端坐一隻小黃鴨（配色換浴巾）
      const wood = mat(0x8a5e38);
      for (const sx of [-1, 1]) {
        const post = box(0.03, 0.95, 0.03, wood, sx * 0.2, 0.47, 0);
        post.rotation.x = -0.06;
      }
      for (const y of [0.35, 0.62, 0.88]) box(0.43, 0.025, 0.025, wood, 0, y, y * 0.06 - 0.02); // 橫桿
      const towel = mat(0x7ab0d8);
      const stripe = mat(0xffffff);
      for (const [y, d, w] of [[0.62, 0.28, 0.34], [0.88, 0.2, 0.3]]) {
        box(w, d, 0.05, towel, 0, y - d / 2 + 0.01, y * 0.06 - 0.02); // 掛下來的浴巾
        for (const k of [0.3, 0.7]) box(w + 0.004, 0.02, 0.054, stripe, 0, y + 0.01 - d * k, y * 0.06 - 0.02); // 白色條紋
      }
      // 小黃鴨（透明材質＝不被換色）
      const duckM = mat(0xffd84a, { transparent: true, opacity: 1 });
      ball(0.06, duckM, 0, 0.95, 0.02, 1.2, 0.9, 1);
      ball(0.04, duckM, 0.05, 1.02, 0.02);
      const bk = add(new THREE.ConeGeometry(0.014, 0.03, 6), mat(0xff8a3a, { transparent: true, opacity: 1 }), 0.095, 1.015, 0.02);
      bk.rotation.z = -Math.PI / 2;
      for (const s of [-1, 1]) ball(0.006, mat(0x2a1a14), 0.07, 1.035, 0.02 + s * 0.022);
      return true;
    }
    default:
      return false;
  }
}
