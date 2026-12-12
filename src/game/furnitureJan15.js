import * as THREE from 'three';

/**
 * 🏕️ 2027/1/15（五）一般家具（作者 12/12 15:42 要；月票是暖桌 furnitureKotatsu.js）
 *   露營風：jan_campchair 露營折疊椅（坐）、jan_cot 行軍床（躺）、jan_lights 露營燈串（燈，按 E 開關）
 *   （之後同一天的粉彩圓弧、編織地墊、月票浴室小物也放這個檔）
 * 規則（規範 11）：靜態模型，沒有每幀動畫。
 */
export const JAN15_IDS = ['jan_campchair', 'jan_cot', 'jan_lights'];

/** 做模型；不是這個檔的就回 false（furniture.js 照順序問下去） */
export function buildJan15(id, g, { box, cyl, ball, add, mat, glow }) {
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
    default:
      return false;
  }
}
