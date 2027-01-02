import { rainStep } from '../../scene/rainDance.js'; // 🌧️ 雨中跳舞
import * as THREE from 'three';
import { createCarriedStone } from '../../rooms/cairns.js';
import { octoFxUpdate, inkFace, buildHeldAqua } from './octoFx.js';
import { createRoastStick, createLogProp, createBlanket, createFishingRod, swapRodSkin, twinkleRod, donenessColor } from '../props.js';
import { makeSparks } from '../../fx/sparks.js';
import { paintCols } from '../../game/rods.js';
import { FUR_PALETTES } from './furPalettes.js';
import { SPECIES } from './species.js';
import { buildAccessory } from '../accessories.js';
import { buildOutfit, animateOutfit, addSoot } from '../outfit3d.js';
import { OUTFIT_BY_ID, splitColor, colorOf } from '../../game/outfits.js';
import { buildPassSleeve } from '../outfitPass.js';
import { HAIR_VOLUME } from '../hair3d.js';
import { buildCream } from '../cream.js'; // 🍰 驚喜箱的奶油臉
import { stickOut } from '../outfitManga.js';
import { boxTick, BODY_BOX } from '../outfitBox.js'; // 📦 紙箱機器人
import { kiteOn, kiteOff, kiteTick, kiteHand } from '../kite.js'; // 🪁 我的魚風箏
import { buildCocoaMug } from '../cocoaMug.js'; // ☕ 熱可可
import { petTick, petHand } from '../holdPet.js'; // 🐣 抱小雞
import { balloonOn, balloonOff, balloonTick, balloonHand } from '../balloon.js'; // 🎈 造型氣球
import { bugSuitOn, bugSuitOff, bugSuitTick } from '../outfitBug.js'; // 🐛🦋 毛毛蟲變蝴蝶裝
import { parrotCapeWear } from '../outfitParrot.js'; // 🦜 鸚鵡連帽斗篷
import { mermaidWear, mermaidTick } from '../outfitMermaid.js'; // 🧜‍♀️ 珍珠人魚的魚尾
import { setBugOn, placeBugOn, bugOnTick } from '../bugOn.js';
import { setParrot, placeParrot, parrotTick } from '../parrotOn.js'; // 🦜 3/15
import { buildClip, clipFit, clipOut } from '../clip3d.js';
import { animateClip, drapeClip } from '../clipJan.js';
import { mergeStatic } from '../../scene/mergeStatic.js';
import { createCatchMesh, fishScale, applyHoldOffset, disposeFishMesh } from '../../fishing/fishModel.js';
import { buildSleeve, buildPuff, makeStir, tuckUnderChefHat } from '../outfitChef.js'; // 👨‍🍳 2027/1 廚師服袖子
import { makeTray } from '../ovenTray.js'; // 🥧 12/24 廚師裝用小烤箱：端出烤盤
import { buildRideBike, rideFoot } from '../../rooms/yardBig.js'; // 🚲

/**
 * 內建角色：用平滑球體拼成的圓滾滾 Q 版小狐狸（大頭、短身、短腳），五官是平面畫上去的。
 * 沒有 .glb 模型時使用；所有動作都是程序動畫。
 *
 * 角色共同介面（GltfCharacter 也實作同一套）：
 *   root                     THREE.Object3D
 *   setPose(name)            'idle' | 'walk' | 'run' | 'sit' | 'throw' | 'roast' | 'blanket' | 'lookUp'
 *   setProp(name, visible)   'log' | 'stick' | 'blanket' | 'stone'
 *   stick.setDoneness(p)     棉花糖熟度 0 ~ 1+
 *   getHeadWorldPosition(v)
 *   getHandWorldPosition(v)
 *   update(dt, elapsed, speed)
 */

const UP_Y = new THREE.Vector3(0, 1, 0);
const SIT_POSES = new Set(['sit', 'roast', 'blanket', 'lookUp', 'reel', 'sleep', 'eat', 'ride', 'piano', 'kotatsu', 'tug', 'tugPull', 'tugDrag', 'squid', 'squidReel', 'squidLunge', 'pillion', 'drive']); // 🚲 12/21 坐後座 // ♨️ 1/15 暖桌、🐙 12/21 船上拔河／夜釣

// 兩隻腳（像小人一樣站著，手是另外兩顆小丸子）
const FEET_STAND = [[-0.13, 0.07, 0.04], [0.13, 0.07, 0.04]];
const FEET_SIT = [[-0.14, 0.07, 0.3], [0.14, 0.07, 0.3]]; // 坐下時腳伸到前面
const DOWN = new THREE.Vector3(0, -1, 0); // 袖子平常袖口朝下
const SLEEVE_D = new THREE.Vector3();
const NO_TURN = new THREE.Quaternion();
const THICK = new Set(['painter', 'gardener']);
const ARMS_REST = [[-0.29, 0.36, 0.1], [0.29, 0.36, 0.1]];
const WIDE_COAT = ['maiddress', 'hdress', 'mgdress', 'pdress', 'pcoat']; // 👗 裙襬、下擺很寬的衣服
const BAG_OUT = 0.06; // 👗 穿大裙子時，手提包再往外一點（手本身也張開 ARM_OUT）
const ARM_OUT = 0.08; // 👗 12/19 作者「包包外移但手跟它分開」→ 拿包包那隻手一起往外張開，包包還是掛在手上
const ARMS_ROAST = [[-0.1, 0.42, 0.3], [0.17, 0.44, 0.3]];
const BOW_ASIDE = new Set(['roast', 'reel', 'squid', 'squidReel', 'squidLunge', 'ride', 'drive', 'blanket', 'kotatsu']); // 💖 這些動作的手會碰到胸前大蝴蝶結
const MAGIC_L = new THREE.Vector3(-0.4, 0.5, 0.08); // 🪄 魔法陣旁邊的動作
const MAGIC_R = new THREE.Vector3(0.4, 0.84, 0.1);
const ARMS_HOLD = [[-0.2, 0.5, 0.28], [0.2, 0.5, 0.28]];
const ARMS_WINDUP = [[-0.2, 0.68, 0.06], [0.2, 0.68, 0.06]];
const ARMS_TOSS = [[-0.18, 0.6, 0.38], [0.18, 0.6, 0.38]];
const ARMS_BLANKET = [[-0.16, 0.4, 0.3], [0.16, 0.4, 0.3]];
const ARMS_REEL = [[-0.12, 0.5, 0.2], [0.15, 0.52, 0.2]]; // 拉竿：手往胸口收
const ARMS_SHOW = [[-0.2, 1.02, 0.06], [0.2, 1.02, 0.06]]; // 舉魚：雙手高舉
const ARMS_REACH = [[-0.12, 0.2, 0.36], [0.12, 0.2, 0.36]]; // 採摘：彎腰伸手到地上
const ARMS_PULL = [[-0.14, 0.62, 0.24], [0.14, 0.62, 0.24]]; // 用力拔起來
const ARMS_NET = [[0.05, 0.95, 0.12], [0.2, 0.98, 0.1]]; // 揮網：雙手舉高

const v3 = (a) => new THREE.Vector3(...a);

/**
 * 畫在臉上的五官（平面貼圖，不凸起）：小豆豆眼、腮紅、小鼻子、ω 嘴，以及下半臉的奶油色。
 * 回傳睜眼與閉眼兩張貼圖，眨眼／打瞌睡時直接換圖。
 */
const faceCache = new Map();
/** 💄 臉部造型（任務獎勵，作者 11/22）：畫在臉的貼圖上，不另外加模型 */
function drawMakeup(g, mk, eyesClosed) {
  const blob = (x, y, r, inner, outer) => {
    const b = g.createRadialGradient(x, y, 0, x, y, r);
    b.addColorStop(0, inner);
    b.addColorStop(1, outer);
    g.fillStyle = b;
    g.beginPath();
    g.arc(x, y, r, 0, Math.PI * 2);
    g.fill();
  };
  const star = (cx, cy, r, color) => {
    g.fillStyle = color;
    g.beginPath();
    for (let i = 0; i < 10; i++) {
      const a = -Math.PI / 2 + (i * Math.PI) / 5;
      const rr = i % 2 ? r * 0.45 : r;
      g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    g.closePath();
    g.fill();
  };
  if (mk === 'mk_pink') {
    // 🌸 粉嫩腮紅：大一點、粉一點，上面三條小斜線
    for (const x of [108, 404]) {
      blob(x, 300, 66, 'rgba(255, 110, 150, 0.85)', 'rgba(255, 130, 160, 0)');
      g.strokeStyle = 'rgba(230, 80, 120, 0.7)';
      g.lineWidth = 5;
      g.lineCap = 'round';
      for (const dx of [-18, 0, 18]) {
        g.beginPath();
        g.moveTo(x + dx - 6, 312);
        g.lineTo(x + dx + 6, 290);
        g.stroke();
      }
    }
  } else if (mk === 'mk_peach') {
    // 🍑 蜜桃腮紅：橘橘的、橫向橢圓
    for (const x of [112, 400]) {
      g.save();
      g.translate(x, 302);
      g.scale(1.35, 0.8);
      blob(0, 0, 58, 'rgba(255, 150, 90, 0.85)', 'rgba(255, 170, 110, 0)');
      g.restore();
    }
  } else if (mk === 'mk_freckle') {
    // 🫘 小雀斑：鼻子兩邊一點一點
    g.fillStyle = 'rgba(150, 90, 60, 0.75)';
    for (const side of [-1, 1]) {
      for (const [dx, dy] of [[70, 272], [92, 290], [110, 270], [84, 252], [124, 292]]) {
        g.beginPath();
        g.arc(256 + side * (dx + 40), dy + 8, 9, 0, Math.PI * 2);
        g.fill();
      }
    }
  } else if (mk === 'mk_star') {
    // ⭐ 星星貼紙：右眼下面一顆金色星星＋小亮點
    star(384, 302, 50, '#ffc81f');
    star(384, 302, 28, '#fff1a8');
    star(436, 252, 16, '#ffc81f');
  } else if (mk === 'mk_heart') {
    // 💗 愛心貼紙：左臉頰一顆粉紅愛心
    g.fillStyle = '#ff6f9a';
    g.beginPath();
    const hx = 124;
    const hy = 290;
    g.moveTo(hx, hy + 44);
    g.bezierCurveTo(hx - 68, hy, hx - 44, hy - 50, hx, hy - 18);
    g.bezierCurveTo(hx + 44, hy - 50, hx + 68, hy, hx, hy + 44);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,0.8)';
    g.beginPath();
    g.arc(hx - 18, hy - 14, 9, 0, Math.PI * 2);
    g.fill();
  } else if (mk === 'mk_shimmer' && !eyesClosed) {
    // ✨ 閃閃眼影：眼睛上方淡紫色＋小亮片
    for (const x of [158, 354]) {
      g.save();
      g.translate(x, 204);
      g.scale(1.6, 0.8);
      blob(0, 0, 46, 'rgba(160, 100, 230, 0.95)', 'rgba(180, 130, 240, 0)');
      g.restore();
      for (const [dx, dy] of [[-26, -14], [22, -20], [2, -30]]) star(x + dx, 200 + dy, 10, 'rgba(255,255,255,0.95)');
    }
  } else if (mk === 'mk_bandaid') {
    // 🩹 OK 繃：右臉頰斜斜一片，中間淺色小方塊＋小洞洞
    g.save();
    g.translate(392, 296);
    g.rotate(-0.5);
    g.fillStyle = '#e8a46c';
    g.strokeStyle = '#b8743e';
    g.lineWidth = 4;
    g.beginPath();
    g.roundRect(-62, -20, 124, 40, 20);
    g.fill();
    g.stroke();
    g.fillStyle = '#fbe3c6';
    g.fillRect(-20, -16, 40, 32);
    g.fillStyle = 'rgba(190, 140, 100, 0.6)';
    for (const [dx, dy] of [[-44, -7], [-44, 7], [-34, 0], [44, -7], [44, 7], [34, 0]]) {
      g.beginPath();
      g.arc(dx, dy, 3, 0, Math.PI * 2);
      g.fill();
    }
    g.restore();
  } else if (mk === 'mk_mole') {
    // 🖤 淚痣（作者 12/2）：右眼斜下方一顆小小的痣
    g.fillStyle = '#3a2420';
    g.beginPath();
    g.arc(386, 286, 9, 0, Math.PI * 2);
    g.fill();
  } else if (mk === 'mk_walrus') {
    // 🥸 12/18 助手組：紳士大鬍子（比八字小鬍子大一圈、蓬一點，兩端往上捲）
    g.fillStyle = '#6a4a34';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(256, 306);
      g.bezierCurveTo(256 + side * 40, 284, 256 + side * 104, 300, 256 + side * 128, 280);
      g.bezierCurveTo(256 + side * 148, 262, 256 + side * 150, 292, 256 + side * 132, 312);
      g.bezierCurveTo(256 + side * 104, 352, 256 + side * 40, 352, 256, 332);
      g.closePath();
      g.fill();
    }
    g.strokeStyle = 'rgba(255, 230, 200, 0.35)';
    g.lineWidth = 4;
    for (const side of [-1, 1]) for (const k of [0.3, 0.55, 0.8]) {
      g.beginPath();
      g.moveTo(256 + side * 110 * k, 318 + k * 6);
      g.lineTo(256 + side * 110 * k + side * 14, 330 + k * 4);
      g.stroke();
    }
  } else if (mk === 'mk_mustache') {
    // 🥸 八字小鬍子：鼻子下面兩撇往上捲
    g.fillStyle = '#4a3428';
    for (const side of [-1, 1]) {
      g.beginPath();
      g.moveTo(256, 318);
      g.bezierCurveTo(256 + side * 30, 300, 256 + side * 70, 312, 256 + side * 84, 300);
      g.bezierCurveTo(256 + side * 96, 290, 256 + side * 98, 304, 256 + side * 86, 316);
      g.bezierCurveTo(256 + side * 66, 340, 256 + side * 28, 336, 256, 326);
      g.closePath();
      g.fill();
    }
  } else if (mk === 'mk_shimmer') {
    for (const x of [158, 354]) {
      g.save();
      g.translate(x, 214);
      g.scale(1.5, 0.6);
      blob(0, 0, 40, 'rgba(180, 130, 230, 0.85)', 'rgba(190, 140, 240, 0)');
      g.restore();
    }
  }
}
/** 👓 眼鏡（作者 12/2：臉部造型穿插中性一點的造型）：畫在眼睛上面，所以在眼睛之後才畫 */
function drawGlasses(g, mk) {
  const L = [158, 232];
  const R = [354, 232];
  g.lineCap = g.lineJoin = 'round';
  if (mk === 'gl_monocle') {
    // 🧐 12/18 偵探組：右眼（畫面左邊）一片金框單片眼鏡＋往下垂的細鍊子
    const [x, y] = L;
    g.fillStyle = 'rgba(220, 240, 255, 0.22)';
    g.beginPath();
    g.arc(x, y, 52, 0, Math.PI * 2);
    g.fill();
    g.strokeStyle = '#c89a3a';
    g.lineWidth = 10;
    g.stroke();
    g.strokeStyle = 'rgba(255,255,255,0.7)';
    g.lineWidth = 6;
    g.beginPath();
    g.arc(x, y, 36, Math.PI * 1.1, Math.PI * 1.4);
    g.stroke();
    g.fillStyle = '#c89a3a';
    for (let i = 0; i < 9; i++) {
      const u = i / 8;
      g.beginPath();
      g.arc(x - 46 - u * 24, y + 22 + u * 120, 5, 0, Math.PI * 2);
      g.fill();
    }
  } else if (mk === 'gl_round') {
    // 🤓 圓框眼鏡：咖啡色細框、鏡片淡淡反光
    for (const [x, y] of [L, R]) {
      g.fillStyle = 'rgba(220, 240, 255, 0.22)';
      g.beginPath();
      g.arc(x, y, 50, 0, Math.PI * 2);
      g.fill();
      g.strokeStyle = '#5a3a26';
      g.lineWidth = 11;
      g.stroke();
      g.strokeStyle = 'rgba(255,255,255,0.7)';
      g.lineWidth = 6;
      g.beginPath();
      g.arc(x, y, 34, Math.PI * 1.1, Math.PI * 1.4);
      g.stroke();
    }
    g.strokeStyle = '#5a3a26';
    g.lineWidth = 10;
    g.beginPath();
    g.arc(256, 232, 46, Math.PI * 1.15, Math.PI * 1.85);
    g.stroke();
    for (const [x0, x1] of [[108, 40], [404, 472]]) {
      g.beginPath();
      g.moveTo(x0, 218);
      g.lineTo(x1, 206);
      g.stroke();
    }
  } else if (mk === 'gl_sun') {
    // 🕶️ 墨鏡：黑色圓角鏡片、上緣一條橫桿、斜斜的反光
    for (const [x, y] of [L, R]) {
      g.fillStyle = '#1d1d26';
      g.beginPath();
      g.roundRect(x - 62, y - 40, 124, 84, 34);
      g.fill();
      g.strokeStyle = 'rgba(255,255,255,0.55)';
      g.lineWidth = 7;
      g.beginPath();
      g.moveTo(x - 36, y - 14);
      g.lineTo(x - 14, y - 30);
      g.stroke();
    }
    g.strokeStyle = '#1d1d26';
    g.lineWidth = 12;
    g.beginPath();
    g.moveTo(96, 196);
    g.lineTo(416, 196);
    g.stroke();
  } else if (mk === 'gl_star') {
    // ⭐ 星星眼鏡：黃色星星框、粉紅鏡片
    for (const [x, y] of [L, R]) {
      g.beginPath();
      for (let i = 0; i < 10; i++) {
        const a = -Math.PI / 2 + (i * Math.PI) / 5;
        const rr = i % 2 ? 34 : 70;
        g.lineTo(x + Math.cos(a) * rr, y + 6 + Math.sin(a) * rr);
      }
      g.closePath();
      g.fillStyle = 'rgba(255, 150, 200, 0.35)';
      g.fill();
      g.strokeStyle = '#ffc81f';
      g.lineWidth = 12;
      g.stroke();
    }
    g.strokeStyle = '#ffc81f';
    g.lineWidth = 10;
    g.beginPath();
    g.moveTo(222, 226);
    g.lineTo(290, 226);
    g.stroke();
  }
}
function makeFaceTextures(kind = 'fox', makeup = '') {
  const key = `${kind}|${makeup}`;
  if (faceCache.has(key)) return faceCache.get(key);
  const S = 512;
  const draw = (eyesClosed) => {
    const c = document.createElement('canvas');
    c.width = c.height = S;
    const g = c.getContext('2d');

    // 熊貓：眼睛外圍的黑色眼圈（先畫，眼睛疊在上面）
    if (kind === 'panda') {
      g.fillStyle = 'rgba(40, 36, 36, 0.95)';
      for (const [x, rot] of [[146, 0.55], [366, -0.55]]) {
        g.beginPath();
        g.ellipse(x, 246, 70, 88, rot, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 下半臉奶油色（邊緣柔化，和毛色自然融合）；熊的嘴巴是一圈小圓
    const muzzle =
      kind === 'bear'
        ? g.createRadialGradient(256, 330, 20, 256, 330, 105)
        : g.createRadialGradient(256, 372, 40, 256, 372, 190);
    muzzle.addColorStop(0, 'rgba(255, 248, 236, 1)');
    muzzle.addColorStop(0.62, 'rgba(255, 248, 236, 0.95)');
    muzzle.addColorStop(1, 'rgba(255, 248, 236, 0)');
    g.fillStyle = muzzle;
    g.beginPath();
    if (kind === 'bear') g.ellipse(256, 330, 110, 85, 0, 0, Math.PI * 2);
    else g.ellipse(256, 372, 200, 150, 0, 0, Math.PI * 2);
    g.fill();

    // 柴犬的「麻呂眉」：眼睛上方兩顆奶油色小圓點
    if (kind === 'dog') {
      g.fillStyle = 'rgba(255, 246, 230, 0.95)';
      for (const x of [168, 344]) {
        g.beginPath();
        g.ellipse(x, 172, 20, 13, 0, 0, Math.PI * 2);
        g.fill();
      }
    }

    // 腮紅
    for (const x of [108, 404]) {
      const b = g.createRadialGradient(x, 300, 0, x, 300, 52);
      b.addColorStop(0, 'rgba(255, 140, 140, 0.75)');
      b.addColorStop(1, 'rgba(255, 150, 150, 0)');
      g.fillStyle = b;
      g.beginPath();
      g.arc(x, 300, 52, 0, Math.PI * 2);
      g.fill();
    }

    if (makeup) drawMakeup(g, makeup, eyesClosed);

    // 眼睛：睜眼＝小豆豆，閉眼＝彎彎的線（熊貓的眼圈是黑的，閉眼線改用白色）
    const eyeColor = kind === 'panda' ? '#141010' : '#3a2824';
    g.fillStyle = g.strokeStyle = eyeColor;
    if (kind === 'panda' && eyesClosed) g.strokeStyle = '#f6f3ec';
    g.lineCap = 'round';
    for (const x of [158, 354]) {
      if (eyesClosed) {
        g.lineWidth = 11;
        g.beginPath();
        g.arc(x, 226, 26, Math.PI * 0.15, Math.PI * 0.85);
        g.stroke();
      } else {
        g.beginPath();
        g.ellipse(x, 236, 22, 27, 0, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = 'rgba(255, 255, 255, 0.9)'; // 小小的反光點（也是平面畫上去的）
        g.beginPath();
        g.arc(x - 7, 226, 7, 0, Math.PI * 2);
        g.fill();
        g.fillStyle = eyeColor;
      }
    }

    if (makeup?.startsWith('gl_')) drawGlasses(g, makeup); // 👓 眼鏡蓋在眼睛上

    // 小鼻子（貓、兔子是粉紅色的小三角；熊、熊貓大一點）
    const pinkNose = kind === 'cat' || kind === 'rabbit';
    const bigNose = kind === 'bear' || kind === 'panda';
    g.fillStyle = pinkNose ? '#f08f9a' : '#3a2824';
    g.beginPath();
    if (pinkNose) {
      g.moveTo(240, 290);
      g.lineTo(272, 290);
      g.lineTo(256, 308);
      g.closePath();
    } else g.ellipse(256, 298, bigNose ? 22 : 16, bigNose ? 15 : 11, 0, 0, Math.PI * 2);
    g.fill();
    g.fillStyle = g.strokeStyle = '#3a2824';

    // 貓和兔子的鬍鬚
    if (pinkNose) {
      g.strokeStyle = 'rgba(80, 60, 55, 0.55)';
      g.lineWidth = 4;
      for (const side of [-1, 1]) {
        for (const dy of [-12, 6, 24]) {
          g.beginPath();
          g.moveTo(256 + side * 70, 312 + dy * 0.4);
          g.lineTo(256 + side * 150, 300 + dy);
          g.stroke();
        }
      }
      g.strokeStyle = '#3a2824';
    }

    // ω 嘴
    g.lineWidth = 7;
    g.beginPath();
    g.arc(240, 314, 16, Math.PI * 0.1, Math.PI * 0.9);
    g.arc(272, 314, 16, Math.PI * 0.1, Math.PI * 0.9);
    g.stroke();

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    return tex;
  };
  const pair = { open: draw(false), closed: draw(true) };
  faceCache.set(key, pair);
  return pair;
}

/**
 * ⚡ 效能（作者 11/28：營火旁 8 個人只剩 43 fps、807 次繪製）：造型（假髮 20 多顆小球、帽子、圍巾、背包）同一種材質的零件合成一塊
 *   一個穿滿的人從約 38 塊變成約 10 塊。會動的（翅膀 userData.wingL/R）、有名字的（紅鼻子）、被 userData 記住的（燈籠）不合
 */
/** 🧹 12/24 換下來的衣服：從身上拿掉、把模型佔的顯示記憶體還回去（name＝'pass' 的是大家共用的，不動） */
function offWear(o) {
  if (!o) return;
  o.removeFromParent();
  o.traverse((m) => {
    if (!m.isMesh || m.name === 'pass' || m.name === 'deerEar' || m.userData.shared) return;
    m.geometry.dispose();
    for (const x of [m.material].flat()) if (!x.userData.shared) for (const v of Object.values(x)) if (v?.isTexture) v.dispose(); // 布料圖案（格子、直條紋、布紋凹凸…）
  });
}
function mergeOutfit(g) {
  const keep = new Set();
  for (const v of Object.values(g.userData)) for (const x of [v].flat()) if (x?.isObject3D) x.traverse((o) => keep.add(o));
  g.traverse((o) => o.name && o.traverse((c) => keep.add(c)));
  mergeStatic(
    g,
    (o) => {
      for (let p = o; p && p !== g; p = p.parent) if (keep.has(p)) return true;
      return false;
    },
    { keepShadow: true },
  );
}

export class ProceduralFox {
  /**
   * @param {{ fur?: number, species?: number }} [options]
   *   fur = 毛色索引（furPalettes.js）、species = 動物種類（species.js）
   */
  constructor({ fur = 0, species = 0, tail = '', ears = '' } = {}) {
    this._furIndex = fur;
    this.speciesIndex = SPECIES[species] ? species : 0;
    // 🐾 可以換別的尾巴、耳朵形狀（looks.js）
    this.species = { ...SPECIES[this.speciesIndex], ...(tail ? { tail } : {}), ...(ears ? { ears } : {}) };
    this.tailId = tail;
    this.earId = ears;
    this.root = new THREE.Group();
    this.pose = 'idle';
    this.poseTime = 0;

    this.#build();

    this._walkPhase = 0;
    this._blinkTimer = 2 + Math.random() * 3;
    this._earTimer = 4;
    this._tmp = new THREE.Vector3();
    this._feetTarget = FEET_STAND.map(v3);
    this._armsTarget = ARMS_REST.map(v3);
  }

  #build() {
    // 柔和的杏桃色系，霧面材質（不反光），整體更溫暖療癒
    const mat = (color, roughness = 0.95) => new THREE.MeshStandardMaterial({ color, roughness });
    const sp = this.species;
    const palette = sp.fixed ?? FUR_PALETTES[this._furIndex] ?? FUR_PALETTES[0];
    const fur = mat(palette.fur);
    const furDark = mat(palette.dark);
    this.furMat = fur;
    this.furDarkMat = furDark;
    const cream = mat(0xfff6ea);
    const pink = mat(0xffc9c2);

    // 球的細緻度依大小：頭、身體 28×20，手腳尾巴這些小球 16×12（畫面上看不出差別，三角形少很多，營火區人多時比較順）
    const ball = (r) => (r >= 0.2 ? new THREE.SphereGeometry(r, 28, 20) : r >= 0.1 ? new THREE.SphereGeometry(r, 20, 14) : new THREE.SphereGeometry(r, 16, 12));
    const add = (parent, r, material, [x, y, z], [sx, sy, sz] = [1, 1, 1], shadow = true) => {
      const m = new THREE.Mesh(ball(r), material);
      m.position.set(x, y, z);
      m.scale.set(sx, sy, sz);
      m.castShadow = shadow;
      parent.add(m);
      return m;
    };

    // 兩隻小腳
    this.feet = FEET_STAND.map((p) => add(this.root, 0.1, furDark, p, [1, 0.72, 1.25]));

    // 身體
    const torso = new THREE.Group();
    this.root.add(torso);
    add(torso, 0.34, fur, [0, 0.36, 0], [1.02, 0.88, 0.95]);
    add(torso, 0.24, cream, [0, 0.31, 0.215], [0.95, 1, 0.5], false);
    // 熊貓的手是黑的
    this.arms = ARMS_REST.map((p) => add(torso, 0.08, sp.fixed ? furDark : fur, p, [0.85, 1.1, 0.85]));

    // 頭：一顆完整的圓球，五官是畫上去的平面貼圖
    const head = new THREE.Group();
    head.position.set(0, 0.82, 0.02);
    torso.add(head);
    const HEAD_R = 0.37;
    const HEAD_SCALE = [1.1, 0.95, 1];
    add(head, HEAD_R, fur, [0, 0, 0], HEAD_SCALE);

    this.faceKind = sp.face;
    this.faceTextures = makeFaceTextures(sp.face);
    this.faceMat = new THREE.MeshStandardMaterial({
      map: this.faceTextures.open,
      transparent: true,
      depthWrite: false,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -2,
    });
    // 只覆蓋臉部的一塊球面，半徑幾乎相同 → 完全貼合、沒有凸起
    const face = new THREE.Mesh(
      new THREE.SphereGeometry(HEAD_R * 1.003, 36, 24, Math.PI / 2 - 0.85, 1.7, 0.95, 1.45),
      this.faceMat,
    );
    face.scale.set(...HEAD_SCALE);
    head.add(face);
    this.faceMesh = face; // 🖤 12/21 噴墨：在臉上蓋一層一樣形狀的墨漬（octoFx.js）
    this.eyesClosed = false;

    this.#buildEars(head, add, { fur, furDark, pink, cream });
    this.#buildTail(torso, add, { fur, furDark, cream });

    this.torso = torso;
    this.head = head;

    // ---- 道具 ----
    this.stick = createRoastStick();
    this.stick.group.position.set(0.16, 0.44, 0.3);
    this.stick.group.rotation.x = -0.3; // 往前上方伸向火堆
    this.stick.group.visible = false;
    torso.add(this.stick.group);
    this.#buildEat(torso, head);

    // 釣竿（湖畔碼頭）：往前上方翹起
    this.rod = createFishingRod();
    this.rod.group.position.set(0.16, 0.44, 0.28);
    this.rod.group.rotation.x = -0.55;
    this.rod.group.visible = false;

    // 舉在頭上炫耀的魚（setHeldFish 換魚）
    this.heldFish = new THREE.Group();
    this.heldFish.position.set(0, 1.42, 0.06);
    this.heldFish.visible = false;
    torso.add(this.heldFish);
    torso.add(this.rod.group);

    // 石塔祈願：頂在頭上的小石頭
    this.headStone = createCarriedStone();
    this.headStone.position.set(0, 0.4, 0);
    this.headStone.visible = false;
    head.add(this.headStone);

    // 🦋 捕蟲網（揮網時才出現）
    this.netProp = new THREE.Group();
    const netPole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.014, 0.75, 6), mat(0xb08a5a));
    netPole.position.y = 0.37;
    const netRing = new THREE.Mesh(new THREE.TorusGeometry(0.13, 0.012, 6, 18), mat(0xe8e0cc));
    netRing.position.y = 0.86;
    const netBag = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.26, 14, 1, true), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: 0.45, side: THREE.DoubleSide, roughness: 1 }));
    netBag.position.set(0, 0.86, -0.12);
    netBag.rotation.x = -Math.PI / 2;
    this.netProp.add(netPole, netRing, netBag);
    this.netProp.visible = false;
    torso.add(this.netProp);

    // 🚿 小澆水壺（澆水時才出現），壺嘴灑出小水滴
    this.canProp = new THREE.Group();
    const canMat = new THREE.MeshStandardMaterial({ color: 0x7ab8d8, roughness: 0.5, metalness: 0.2 });
    const canBody = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.13, 14), canMat);
    const canHandle = new THREE.Mesh(new THREE.TorusGeometry(0.05, 0.012, 6, 12, Math.PI), canMat);
    canHandle.position.set(0, 0.06, -0.04);
    canHandle.rotation.y = Math.PI / 2;
    const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.02, 0.16, 6), canMat);
    spout.position.set(0, 0.03, 0.12);
    spout.rotation.x = 1.0;
    const rose = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.025, 10), canMat);
    rose.position.set(0, 0.085, 0.19);
    rose.rotation.x = 1.0;
    this.canProp.add(canBody, canHandle, spout, rose);
    const dropMat = new THREE.MeshBasicMaterial({ color: 0x9fd8ff, transparent: true, opacity: 0.85 });
    this.drops = Array.from({ length: 8 }, (_, i) => {
      const d = new THREE.Mesh(new THREE.SphereGeometry(0.016, 6, 4), dropMat);
      d.userData.p = i / 8;
      d.scale.y = 1.6;
      this.canProp.add(d);
      return d;
    });
    this.canProp.visible = false;
    torso.add(this.canProp);

    // 🦪 12/18 潮間帶：🔪 蚵刀＋手上一顆牡蠣（撬牡蠣 shuck）、⛏️ 長柄耙子（挖貝 rake）；別人也看得到在做什麼
    this.knifeProp = new THREE.Group();
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.012, 0.11), new THREE.MeshStandardMaterial({ color: 0xd8dce0, roughness: 0.25, metalness: 0.7 }));
    blade.position.z = 0.07;
    const kHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.02, 0.09, 8), mat(0x8a5a34));
    kHandle.rotation.x = Math.PI / 2;
    kHandle.position.z = -0.03;
    this.knifeProp.add(blade, kHandle);
    this.oysterProp = new THREE.Group();
    const oMat = mat(0xa8a49a);
    const oTop = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 6), oMat);
    oTop.scale.set(1.2, 0.35, 0.9);
    oTop.position.y = 0.02;
    const oBot = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 6), oMat);
    oBot.scale.set(1.2, 0.4, 0.9);
    this.oysterTop = oTop;
    this.oysterProp.add(oTop, oBot);
    this.knifeProp.visible = this.oysterProp.visible = false;
    torso.add(this.knifeProp, this.oysterProp);
    // 🍢 12/19 打魚漿（作者 21:02「拿一個碗，另一隻手感覺在擠丸子」「固定白碗藍邊」）：白碗＋藍邊＋一團魚漿；另一隻手擠出小魚丸
    this.pasteBowl = new THREE.Group();
    const pbMat = mat(0xf7f0e4, 0.6);
    const pbBody = new THREE.Mesh(new THREE.SphereGeometry(0.1, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), pbMat);
    pbBody.material.side = THREE.DoubleSide;
    const pbRim = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.011, 6, 20), mat(0x5b8fc7, 0.6));
    pbRim.rotation.x = Math.PI / 2;
    const pbPaste = new THREE.Mesh(new THREE.SphereGeometry(0.078, 12, 8), mat(0xfbf6ee, 0.5));
    pbPaste.scale.set(1, 0.42, 1);
    pbPaste.position.y = -0.01;
    this.pastePaste = pbPaste;
    this.pasteBowl.add(pbBody, pbRim, pbPaste);
    this.pasteBall = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 8), mat(0xffffff, 0.45));
    this.pasteBowl.visible = this.pasteBall.visible = false;
    torso.add(this.pasteBowl, this.pasteBall);
    this.rakeProp = new THREE.Group();
    const rPole = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.015, 0.9, 6), mat(0xb08a5a));
    rPole.position.y = 0.45;
    const rHead = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.03, 0.03), mat(0x6a6a6a));
    rHead.position.y = 0.9;
    this.rakeProp.add(rPole, rHead);
    for (let k = 0; k < 5; k++) {
      const tine = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.07, 4), mat(0x6a6a6a));
      tine.position.set(-0.09 + k * 0.045, 0.93, 0.03);
      tine.rotation.x = 1.1;
      this.rakeProp.add(tine);
    }
    this.rakeProp.visible = false;
    torso.add(this.rakeProp);

    this.log = createLogProp();
    this.log.position.set(0, 0.52, 0.34);
    this.log.visible = false;
    torso.add(this.log);

    const blanket = createBlanket();
    blanket.body.position.set(0, 0.38, 0.02);
    blanket.hood.position.set(0, 0.04, -0.03);
    blanket.body.visible = blanket.hood.visible = false;
    torso.add(blanket.body);
    head.add(blanket.hood);
    this.blanket = blanket;
  }

  /** 依動物種類做耳朵；userData.baseZ 記住原本的角度（抖耳朵用） */
  #buildEars(head, add, { fur, furDark, pink, cream }) {
    const type = this.species.ears;
    const earMat = this.species.fixed ? furDark : fur; // 熊貓黑耳朵
    this.ears = [];
    for (const side of [-1, 1]) {
      const ear = new THREE.Group();
      head.add(ear);
      if (type === 'fox') {
        ear.position.set(0.2 * side, 0.27, -0.03);
        ear.rotation.z = -0.38 * side;
        add(ear, 0.12, earMat, [0, 0.05, 0], [0.82, 1.05, 0.45]);
        add(ear, 0.078, pink, [0, 0.045, 0.035], [0.75, 0.95, 0.3], false);
      } else if (type === 'cat' || type === 'dog') {
        // 圓圓的三角耳（柴犬大一點、裡面是奶油色）
        const big = type === 'dog';
        ear.position.set((big ? 0.21 : 0.2) * side, big ? 0.27 : 0.26, -0.02);
        ear.rotation.z = -(big ? 0.3 : 0.35) * side;
        const outer = new THREE.Mesh(new THREE.ConeGeometry(big ? 0.13 : 0.11, big ? 0.24 : 0.21, 20), earMat);
        outer.scale.z = 0.55;
        outer.position.y = 0.06;
        outer.castShadow = true;
        ear.add(outer);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(big ? 0.08 : 0.065, big ? 0.16 : 0.14, 16), big ? cream : pink);
        inner.scale.z = 0.3;
        inner.position.set(0, 0.045, 0.04);
        ear.add(inner);
      } else if (type === 'round') {
        // 熊、熊貓：圓圓的小耳朵
        ear.position.set(0.25 * side, 0.24, -0.02);
        ear.rotation.z = -0.5 * side;
        add(ear, 0.105, earMat, [0, 0.04, 0], [1, 1, 0.55]);
        add(ear, 0.06, furDark, [0, 0.04, 0.04], [1, 1, 0.3], false);
      } else if (type === 'fold') {
        // 折耳（作者 11/21 給的折耳貓參考圖）：頭頂兩側各一片圓圓的小三角，往前往下折、平平地貼在頭上，
        // 上緣是折起來的那條線（微微鼓起）。耳朵本身不立起來。
        const a = 0.37 * 1.1, b = 0.37 * 0.95, c = 0.37; // 頭的橢圓半徑
        // 先算右邊那隻，左邊用鏡射（兩邊才會一模一樣）
        const dir = new THREE.Vector3(0.66, 0.7, 0.26).normalize();
        const k = 1 / Math.hypot(dir.x / a, dir.y / b, dir.z / c);
        const p = dir.multiplyScalar(k);
        const n = new THREE.Vector3(p.x / (a * a), p.y / (b * b), p.z / (c * c)).normalize();
        const down = new THREE.Vector3(0.2, -1, 0.55);
        down.addScaledVector(n, -down.dot(n)).normalize(); // 貼著頭往下、往前
        const up = down.clone().negate();
        const xAxis = new THREE.Vector3().crossVectors(up, n).normalize();
        ear.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, up, n));
        ear.position.copy(p).addScaledVector(n, -0.01);
        if (side < 0) {
          ear.position.x *= -1;
          ear.quaternion.set(ear.quaternion.x, -ear.quaternion.y, -ear.quaternion.z, ear.quaternion.w);
        }
        const lobe = new THREE.Group();
        lobe.rotation.x = -0.22;
        ear.add(lobe);
        // 作者 11/21：耳朵跟頭接的地方要滑順，不要凸一塊 → 用壓扁的圓球，一半埋進頭裡，邊緣自然融進去
        const flap = add(lobe, 0.14, earMat, [0, -0.07, 0.014], [1.08, 1.0, 0.4]); // 作者 11/21：再大一點、不要白色彎弧
        flap.castShadow = true;
      } else if (type === 'droopy') {
        // 🐰 垂垂耳（作者 12/9 給垂耳兔參考圖）：一整片軟軟的長耳朵（一個形狀、不是一顆顆球），
        //   從頭頂兩側長出來，順著頭的弧度往外再往下，垂到臉頰下面，下面寬一點、圓一點
        //   折耳是頭頂一小片往前貼平，垂垂耳是兩側長長垂下來
        ear.position.set(0.25 * side, 0.29, -0.03);
        ear.rotation.z = 0.04 * side;
        const L = 0.31; // 半長
        const g = new THREE.SphereGeometry(1, 28, 20);
        const pos = g.attributes.position;
        for (let k = 0; k < pos.count; k++) {
          let x = pos.getX(k) * 0.05; // 薄
          let y = pos.getY(k) * L;
          let z = pos.getZ(k) * 0.12;
          const u = (L - y) / (2 * L); // 0＝根部、1＝尾端
          z *= 0.72 + 0.5 * Math.sin(Math.min(1, u * 1.15) * Math.PI * 0.5); // 越下面越寬
          x += 0.17 * Math.sin(Math.min(1, u * 1.6) * Math.PI * 0.5); // 先順著頭往外彎、再直直垂下
          y -= L; // 根部在原點
          pos.setXYZ(k, x * side, y, z);
        }
        // 🐛 12/10 作者「垂耳右邊破圖」：右邊用 x×(−1) 鏡像，三角形的方向反了 → 看到的是背面（被裁掉、像破洞）→ 把三角形頂點順序反過來
        if (side < 0 && g.index) {
          const ix = g.index.array;
          for (let k = 0; k < ix.length; k += 3) [ix[k + 1], ix[k + 2]] = [ix[k + 2], ix[k + 1]];
          g.index.needsUpdate = true;
        }
        g.computeVertexNormals();
        const flap = new THREE.Mesh(g, earMat);
        flap.castShadow = true;
        ear.add(flap);
      } else if (type === 'fennec') {
        // 大耳狐：又大又尖的耳朵
        ear.position.set(0.21 * side, 0.29, -0.03);
        ear.rotation.z = -0.45 * side;
        const outer = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.36, 20), earMat);
        outer.scale.z = 0.45;
        outer.position.y = 0.12;
        outer.castShadow = true;
        ear.add(outer);
        const inner = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.26, 16), pink);
        inner.scale.z = 0.3;
        inner.position.set(0, 0.1, 0.04);
        ear.add(inner);
      } else if (type === 'long') {
        // 兔子：長長的耳朵，微微往外張
        ear.position.set(0.11 * side, 0.3, -0.04);
        ear.rotation.z = -0.15 * side;
        add(ear, 0.085, earMat, [0, 0.2, 0], [0.8, 2.6, 0.45]);
        add(ear, 0.055, pink, [0, 0.2, 0.035], [0.75, 2.5, 0.3], false);
      }
      ear.userData.baseZ = ear.rotation.z;
      this.ears.push(ear);
    }
  }

  /** 依動物種類做尾巴（尾巴整組會左右擺） */
  #buildTail(torso, add, { fur, furDark, cream }) {
    const type = this.species.tail;
    this.tail = new THREE.Group();
    this.tail.position.set(0, 0.28, -0.3);
    torso.add(this.tail);
    if (type === 'fox') {
      add(this.tail, 0.14, fur, [0, 0, -0.02]);
      add(this.tail, 0.13, fur, [0, 0.09, -0.14]);
      add(this.tail, 0.1, cream, [0, 0.18, -0.21]);
    } else if (type === 'cat') {
      // 細長、往上捲的貓尾巴
      const pts = [[0, 0, -0.02], [0, 0.03, -0.1], [0, 0.08, -0.17], [0, 0.16, -0.21], [0, 0.25, -0.22], [0, 0.33, -0.19], [0, 0.38, -0.13]];
      pts.forEach((p, i) => add(this.tail, 0.055 - i * 0.002, fur, p));
    } else if (type === 'stub') {
      add(this.tail, 0.08, this.species.fixed ? fur : furDark, [0, 0, 0]);
    } else if (type === 'cotton') {
      add(this.tail, 0.1, cream, [0, 0, 0]);
    } else if (type === 'sleek') {
      // 滑順的長尾巴：一條平滑的弧線往上翹
      const curve = new THREE.CatmullRomCurve3([[0, 0, -0.02], [0, 0.04, -0.14], [0, 0.14, -0.22], [0, 0.28, -0.24], [0, 0.4, -0.17], [0, 0.44, -0.09]].map((p) => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 24, 0.045, 10), fur);
      tube.castShadow = true;
      this.tail.add(tube);
      add(this.tail, 0.047, fur, [0, 0.44, -0.09]);
    } else if (type === 'lion') {
      // 獅子尾：細細的尾巴，尾端一撮深色毛球
      const curve = new THREE.CatmullRomCurve3([[0, 0, -0.02], [0, -0.02, -0.16], [0, 0.04, -0.28], [0, 0.14, -0.34]].map((p) => new THREE.Vector3(...p)));
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 16, 0.03, 8), fur);
      tube.castShadow = true;
      this.tail.add(tube);
      add(this.tail, 0.075, furDark, [0, 0.17, -0.36], [1, 1.2, 1]);
    } else if (type === 'fluffy') {
      // 大蓬蓬尾：比狐狸尾巴更大更蓬
      add(this.tail, 0.17, fur, [0, 0.02, -0.04]);
      add(this.tail, 0.18, fur, [0, 0.16, -0.18]);
      add(this.tail, 0.15, fur, [0, 0.3, -0.24]);
      add(this.tail, 0.11, cream, [0, 0.42, -0.25]);
    } else if (type === 'curl') {
      // 柴犬的捲尾巴：在背上捲一圈
      const curl = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.055, 12, 24, Math.PI * 1.6), fur);
      curl.rotation.y = Math.PI / 2;
      curl.position.set(0, 0.12, -0.04);
      curl.castShadow = true;
      this.tail.add(curl);
      add(this.tail, 0.05, cream, [0, 0.03, 0.03]);
    }
  }

  /** 更換毛色（進場選色後呼叫） */
  setFur(index) {
    if (this.species.fixed) return; // 熊貓固定黑白
    const palette = FUR_PALETTES[index] ?? FUR_PALETTES[0];
    this._furIndex = index;
    this.furMat.color.setHex(palette.fur);
    this.furDarkMat.color.setHex(palette.dark);
  }

  /** 🍡 吃棉花糖用的小道具：手上的棉花糖、金黃的小星星、焦黑的黑煙、生的牽絲 */
  #buildEat(torso, head) {
    this.eatMallow = new THREE.Mesh(new THREE.CapsuleGeometry(0.05, 0.05, 6, 12), new THREE.MeshStandardMaterial({ color: 0xfff8ee, roughness: 0.7 }));
    this.eatMallow.visible = false;
    torso.add(this.eatMallow);
    // 🍲 吃料理用的小碗（左手捧著，右手一口一口送到嘴邊）（11/07）
    this.eatBowl = new THREE.Group();
    const bowlMat = new THREE.MeshStandardMaterial({ color: 0xc98a5a, roughness: 0.6 });
    const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.075, 14, 8, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), bowlMat);
    bowl.material.side = THREE.DoubleSide;
    this.eatFood = new THREE.Mesh(new THREE.CircleGeometry(0.068, 14), new THREE.MeshStandardMaterial({ color: 0xe8a050, roughness: 0.8 }));
    this.eatFood.rotation.x = -Math.PI / 2;
    this.eatFood.position.y = -0.012;
    this.eatBowl.add(bowl, this.eatFood);
    this.eatBowl.visible = false;
    torso.add(this.eatBowl);
    this.eatString = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.013, 1, 6), new THREE.MeshBasicMaterial({ color: 0xfff6e6 }));
    this.eatString.visible = false;
    torso.add(this.eatString);
    const starMat = new THREE.MeshBasicMaterial({ color: 0xffd84a, transparent: true, fog: false, toneMapped: false });
    this.eatStars = Array.from({ length: 5 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.OctahedronGeometry(0.06, 0), starMat);
      m.userData.a = (i / 5) * Math.PI * 2;
      m.visible = false;
      head.add(m);
      return m;
    });
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x5a5250, transparent: true, depthWrite: false, fog: false });
    this.eatSmoke = Array.from({ length: 3 }, (_, i) => {
      const m = new THREE.Mesh(new THREE.SphereGeometry(0.11 + i * 0.03, 8, 6), smokeMat);
      m.visible = false;
      head.add(m);
      return m;
    });
    this.eatKind = 1;
  }

  /**
   * 吃棉花糖：依烤的程度有不同反應（d＝熟度）
   *   生的（< 0.35）牽絲拉長、金黃（< 0.75）冒星星＋開心轉圈、有點焦（< 1）點頭讚、黑炭 冒黑煙＋搖頭
   */
  setEat(d) {
    this.eatDish = false;
    this.eatKind = d < 0.35 ? 0 : d < 0.75 ? 1 : d < 1 ? 2 : 3;
    donenessColor(Math.min(d, 1.2), this.eatMallow.material.color);
  }

  /** 🍲 吃一道料理：捧著小碗吃，吃完開心轉圈（color＝碗裡食物的顏色） */
  setEatDish(color = 0xe8a050) {
    this.eatDish = true;
    this.eatKind = 1;
    this.eatFood.material.color.set(color);
  }

  /** ☕ 接下來這一口喝的是熱可可（自己和朋友的畫面都由 cocoa 通知叫） */
  sipCocoa() {
    if (!this.cocoaMug) this.eatBowl.parent.add((this.cocoaMug = buildCocoaMug()));
    this._cocoaEnd = performance.now() + 5000;
  }

  setPose(name) {
    if (name === this.pose) return;
    this.pose = name;
    this.poseTime = 0;
    // 🎉 月票調色釣竿（作者 11/29）：舉魚炫耀時，選的顏色的亮片從魚旁邊爆開（大家都看得到）
    if (name === 'showOff') {
      const sk = this.rod?.skin;
      const cols = paintCols(sk) ?? (sk === 'gold' ? [0xffd84a, 0xfff6c0] : sk === 'star' ? [0xbfe8ff, 0xd8c8ff] : null); // 🌟🌌 黃金、星河也有（作者 11/29）
      if (cols) {
        this.sparks ??= makeSparks(this.root, 30);
        this._sparkAt ??= new THREE.Vector3();
        this.sparks.emit(this._sparkAt.set(0, (this.fishY ?? 1.42) + 0.1, 0.1), [...cols, 0xffffff], 24, { speed: 1.2, up: 1.1, life: 1.0, size: 0.024 });
      }
    }
  }

  /** 🐙 12/21 被章魚噴墨：臉上墨汁往下流幾秒 */
  inkFace(sec = 5) {
    inkFace(this, sec);
  }

  /** 🦋 蟲停在身上：[種類, 異色, 到幾點]；null 拿掉 */
  setBugOn(bg) {
    setBugOn(this, bg);
  }

  /** 🦜 鸚鵡：[種類, 站哪裡]；null 拿掉 */
  /** 🤝 牽手：i 0 左手、1 右手；p＝握手的位置（世界座標），null＝放開 */
  holdHand(i, p) {
    (this._hh ??= [null, null])[i] = p;
  }
  setParrot(pt) {
    setParrot(this, pt);
  }

  setProp(name, visible) {
    if (name === 'bike') {
      // 🚲 騎門口的腳踏車：腳踏車放在腳下（角色整個抬高坐在座墊上）
      if (visible && !this.bike) {
        this.bike = buildRideBike();
        this.bike.scale.setScalar(0.8);
        this.bike.rotation.y = -Math.PI / 2;
        this.bike.position.set(0, -0.4, 0.06);
        this.root.add(this.bike);
      }
      if (this.bike) this.bike.visible = visible;
      return;
    }
    if (name === 'torch') {
      // 🔦 晚上照蟲：右手拿手電筒（第一次用才做；兩塊）
      if (visible && !this.torchProp) {
        this.torchProp = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.16, 10).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0x3a4a5a, roughness: 0.5 }));
        const head = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.036, 0.06, 12).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xf2c14e, roughness: 0.5, emissive: 0xffe8a0, emissiveIntensity: 0.35 }));
        head.position.z = 0.1;
        this.torchProp.add(body, head);
        this.torso.add(this.torchProp);
      }
      this._torchOn = !!visible;
      if (this.torchProp) this.torchProp.visible = this._torchOn;
      return;
    }
    if (name === 'stick') this.stick.group.visible = visible;
    else if (name === 'rod') this.rod.group.visible = visible;
    else if (name === 'fish') this.heldFish.visible = visible;
    else if (name === 'log') this.log.visible = visible;
    else if (name === 'stone') this.headStone.visible = visible;
    else if (name === 'blanket') {
      this.blanket.body.visible = this.blanket.hood.visible = visible;
      if (this.outfit?.back) this.outfit.back.visible = !visible;
      if (this.outfit?.head) this.outfit.head.visible = !visible;
      if (this.prtHood) this.prtHood.visible = !visible;
      if (this.outfit?.hair) this.outfit.hair.visible = !visible && !this.prtHood;
    }
  }

  getHeadWorldPosition(target = new THREE.Vector3()) {
    return this.head.getWorldPosition(target);
  }

  /** 贊助者頭飾：0 無、1 小黃花、2 四葉草（插在頭頂右側；戴帽子時插在帽子上，不會被蓋掉） */
  setAccessory(code) {
    if (this._accCode === code) return;
    this._accCode = code;
    if (this.accessory) this.head.remove(this.accessory);
    this.accessory = buildAccessory(code);
    if (this.accessory) this.head.add(this.accessory);
    this.#placeAccessory();
  }

  #placeAccessory() {
    if (!this.accessory) return;
    const top = this.outfit?.head?.userData.hatTop ?? (this.prtHood ? 0.42 : 0);
    if (top) {
      // 帽子：插在帽子右側外面一點，往上翹，整朵露出來
      this.accessory.position.set(0.24, Math.max(0.3, top - 0.1), 0.06);
      this.accessory.rotation.z = -0.55;
    } else {
      this.accessory.position.set(0.13, 0.3, 0.03);
      this.accessory.rotation.z = -0.25;
    }
  }

  /** 造型：{ head, back, neck }（造型代號，沒穿是 null） */
  /** 💄 換臉部造型（'' ＝ 沒有） */
  setMakeup(mk = '') {
    if ((this.makeup ?? '') === mk) return;
    this.makeup = mk;
    this.faceTextures = makeFaceTextures(this.faceKind, mk);
    this.faceMat.map = this.faceTextures.open;
    this.faceMat.needsUpdate = true;
  }

  /** 🧧 暫時戴在頭上的（撒松果後 1 小時的金冠）：蓋過原本的帽子，拿掉就換回來 */
  setTempHead(id = null) {
    if ((this._tempHead ?? null) === id) return;
    this._tempHead = id;
    this._outfitKey = null;
    this.setOutfit(this._wear ?? {});
  }

  setOutfit(wear = {}) {
    this._wear = wear;
    if (this._tempHead) wear = { ...wear, head: this._tempHead };
    const key = `${wear.head ?? ''}|${wear.back ?? ''}|${wear.neck ?? ''}|${wear.hair ?? ''}|${wear.clip ?? ''}|${wear.face ?? ''}|${wear.coat ?? ''}|${wear.feet ?? ''}|${wear.apron ?? ''}|${wear.hand ?? ''}`;
    if (this._outfitKey === key) return;
    this._outfitKey = key;
    const bugWas = this.bugSuit; // 🐛 換別的部位時，蛹、蝴蝶接著原本的樣子
    bugSuitOff(this);
    // 🎨 12/18 換色：部位的值可能是 'id~色'；做模型用原本的字串（wearRaw），查造型資料用拿掉顏色的（wear）
    const wearRaw = wear;
    this.wearNow = wear; // 🪄 現在穿什麼（魔法裝在魔法陣旁邊會演，scene/magicShow.js）
    wear = Object.fromEntries(Object.entries(wear).map(([k, v]) => [k, typeof v === 'string' ? splitColor(v)[0] : v]));
    const faceO = OUTFIT_BY_ID[wear.face];
    this.setMakeup(faceO?.kind === 'beard' ? '' : wear.face ?? ''); // 💄 臉部造型（任務本集章送的；id 就是臉部造型的樣子）
    // 🧔 臉部造型格的鬍子（作者 11/30 聖誕老人）：是立體的，掛在頭上
    offWear(this.outfit?.beard);
    const beard = faceO?.kind === 'beard' ? buildOutfit(wear.face) : null;
    if (beard) this.head.add(beard);
    this.outfit ??= {};
    this.outfit.beard = beard;
    // 💇 頭髮會看同時戴了什麼：戴帽子就收起頭頂的丸子、刺刺；背背包、圍圍巾就把長髮收短一點
    const fit = { hat: !!wear.head && !OUTFIT_BY_ID[wear.head]?.band, back: !!wear.back && OUTFIT_BY_ID[wear.back]?.kind !== 'pbag', neck: !!wear.neck, wide: WIDE_COAT.includes(OUTFIT_BY_ID[wear.coat]?.kind), bare: !wear.coat && !wear.apron, hand: !!wear.hand, deep: OUTFIT_BY_ID[wear.head]?.st === 'rainhat', tilt: ['rainhat', 'newsboy'].includes(OUTFIT_BY_ID[wear.head]?.st), long: OUTFIT_BY_ID[wear.hair]?.hair === 'wavy' }; // 👜 側背包不在背後，長髮、尾巴都不用讓 // 🎀 12/18 髮箍（band）不算帽子：假髮的丸子、刺刺不用收
    for (const slot of ['head', 'back', 'neck', 'hair', 'coat', 'apron']) {
      offWear(this.outfit[slot]);
      const g = wear[slot] ? buildOutfit(wearRaw[slot], slot === 'hair' || slot === 'coat' || slot === 'back' ? fit : undefined) : null; // 🦺 背心也看有沒有圍圍巾（裝飾讓開）
      if (g) mergeOutfit(g);
      this.outfit[slot] = g;
      if (g) (slot === 'head' || slot === 'hair' ? this.head : this.torso).add(g);
    }
    // 📦 紙箱機器人：頭套裡看不到頭髮（會從箱子穿出來）、耳朵伸到箱頂外面；紙箱身體把背包、圍巾、圍裙先藏起來，手在箱子外面
    const boxH = (this._boxH = OUTFIT_BY_ID[wear.head]?.kind === 'boxhead');
    this._bugB = OUTFIT_BY_ID[wear.coat]?.kind === 'bugsuit'; // 🐛 身體也比較胖，手跟紙箱一樣放外面
    this._boxB = OUTFIT_BY_ID[wear.coat]?.kind === 'boxbody' || this._bugB;
    if (boxH && this.outfit.hair) this.outfit.hair.visible = false;
    // 📦 箱子比肚子寬：釣竿、樹枝拿到箱子前面來，才不會插在箱子裡
    this.rod.group.position.z = this._boxB ? 0.45 : 0.28;
    this.stick.group.position.z = this._boxB ? 0.45 : 0.3;
    this.log.position.z = this._boxB ? 0.5 : 0.34;
    if (this._boxB) for (const k of ['back', 'neck', 'apron']) if (this.outfit[k]) this.outfit[k].visible = false;
    for (const e of this.ears ?? []) {
      const u = (e.userData.boxBase ??= { y: e.position.y, s: e.scale.clone() });
      e.position.y = u.y + (boxH ? 0.1 : 0);
      e.scale.copy(u.s).multiplyScalar(boxH ? 1.12 : 1);
    }
    // 👨‍🍳 有袖子的外套（2027/1 廚師服）：兩隻手各套一節袖子
    for (const b of this.outfit.sleeves ?? []) offWear(b);
    this.outfit.sleeves = [];
    const coatO = OUTFIT_BY_ID[wear.coat];
    if (coatO?.kind === 'pdress' || coatO?.kind === 'psuit' || coatO?.kind === 'pcoat') {
      for (const a of this.arms ?? []) {
        const b = buildPassSleeve(coatO.st, splitColor(wearRaw.coat)[1] || 0, a); // 🎫 漢服寬袖、西裝袖子…
        if (b) a.add(b), this.outfit.sleeves.push(b);
      }
    }
    this._bigBow = coatO?.kind === 'hdress';
    this._thick = THICK.has(coatO?.st); // 🎨 背心比較厚：手放在外面
    const puff = coatO?.kind === 'hdress' || coatO?.kind === 'maiddress'; // 🎀 泡泡短袖
    if (coatO?.sleeve || puff) {
      for (const a of this.arms ?? []) {
        const b = puff ? buildPuff(colorOf(coatO, splitColor(wearRaw.coat)[1]), coatO.kind === 'maiddress') : buildSleeve(colorOf(coatO, splitColor(wearRaw.coat)[1]));
        a.add(b);
        this.outfit.sleeves.push(b);
      }
    }
    // ✋ 12/18 手拿（醫生提包、魔杖）：掛在右手上，跟著手一起擺（手是壓扁的球，抵銷壓扁）
    offWear(this.outfit.hand);
    this.outfit.hand = null;
    this._armOut = 0;
    const kiteC = OUTFIT_BY_ID[wear.hand]?.kind === 'kite' ? splitColor(wearRaw.hand)[1] || 0 : -1; // 🪁 換衣服時風箏不用重做
    if (this.kite?.c !== kiteC) kiteOff(this), kiteC >= 0 && kiteOn(this, kiteC);
    const foil = OUTFIT_BY_ID[wear.hand]?.kind === 'foil' ? OUTFIT_BY_ID[wear.hand] : null; // 🎈
    if (this.balloon?.key !== (foil ? wearRaw.hand : undefined)) balloonOff(this), foil && balloonOn(this, wearRaw.hand, foil.st, splitColor(wearRaw.hand)[1] || 0);
    const handArm = this.arms?.[1];
    if (wear.hand && handArm) {
      const hg = buildOutfit(wearRaw.hand, { held: true });
      if (hg) {
        const k = hg.scale.x; // 👜 12/18 手提包自己放大一點（outfit3d 設的），一起算進去
        hg.scale.set(k / handArm.scale.x, k / handArm.scale.y, k / handArm.scale.z);
        // 👗 12/19 作者「女僕裝裙子較大，遮擋手提包」→ 穿大裙子（女僕、愛心魔法少女、魔法少女洋裝）時，手提包往外移，掛在裙子外面
        //   （魔杖不用：拿在手上、本來就在裙子上面）
        const wide = WIDE_COAT.includes(OUTFIT_BY_ID[splitColor(wearRaw.coat ?? '')[0]]?.kind);
        const bag = OUTFIT_BY_ID[splitColor(wearRaw.hand)[0]]?.kind;
        this._armOut = wide && bag && !['mgwand', 'hwand', 'pbrolly', 'kite', 'foil'].includes(bag) ? ARM_OUT : 0;
        if (this._armOut) hg.position.x += BAG_OUT / handArm.scale.x;
        handArm.add(hg);
        this.outfit.hand = hg;
      }
    }
    // 🥾 鞋子（作者 11/29）：兩隻腳各套一隻（腳是壓扁的球，套進去時把壓扁抵銷掉）
    for (const b of this.outfit.feetMeshes ?? []) offWear(b);
    this.outfit.feetMeshes = [];
    if (wear.feet) {
      for (const f of this.feet ?? []) {
        const b = buildOutfit(wearRaw.feet);
        if (!b) break;
        b.scale.set(1 / f.scale.x, 1 / f.scale.y, 1 / f.scale.z);
        f.add(b);
        this.outfit.feetMeshes.push(b);
      }
    }
    // 耳朵太長（兔耳）時帽子稍微往上
    if (this.outfit.head && this.species.ears === 'long') this.outfit.head.position.y = 0.03;
    // 🎒 背了背包、翅膀、披風：尾巴往後下方翹開，不會插進背上的東西
    const backOn = fit.back || this._boxB || ['raincoat', 'parrotCape'].includes(OUTFIT_BY_ID[wear.coat]?.st); // ☂️ 雨衣背後有連帽，尾巴也要讓開
    const low = ['wings', 'lanternpack', 'backpack', 'cape', 'shell', 'pinepack'].includes(OUTFIT_BY_ID[wear.back]?.kind); // 🎒 12/24：背這些時尾巴垂到最下面，不擋花紋
    this.tail.rotation.x = low ? -1.5 : backOn ? -0.75 : 0;
    this.tail.position.set(0, low ? 0.15 : backOn ? 0.2 : 0.28, backOn ? -0.34 : -0.3);
    mermaidWear(this, OUTFIT_BY_ID[wear.coat]?.st, splitColor(wearRaw.coat ?? '')[1] || 0); // 🧜‍♀️ 魚尾；自己的尾巴、腳藏起來
    // 有頭髮的時候，帽子跟著頭髮的蓬度放大、往上一點，戴在頭髮上面（不會陷進頭髮裡）
    const vol = this.outfit.hair && !boxH ? (HAIR_VOLUME[OUTFIT_BY_ID[wear.hair]?.hair] ?? 0.04) : 0;
    if (this.outfit.head && vol) {
      this.outfit.head.scale.setScalar(1 + vol * 1.5);
      this.outfit.head.position.y += vol * (this.outfit.head.userData.low ? 0.18 : 0.6);
    }
    if (OUTFIT_BY_ID[wear.head]?.kind === 'chefhat') tuckUnderChefHat(this.outfit.hair, this.outfit.head, ['pony', 'bun', 'scholar'].includes(OUTFIT_BY_ID[wear.hair]?.hair)); // 👨‍🍳 頭髮收進廚師帽
    // 🦌 馴鹿角：耳朵收起來（耳朵變成鹿角）；紅鼻子不管帽子怎麼縮放、移動，都對準臉上的鼻子
    const hideEars = !!this.outfit.head?.userData.hideEars;
    for (const e of this.ears ?? []) e.visible = !hideEars;
    // 🦌 作者 12/5：馴鹿角的麋鹿耳朵跟玩家本身的毛色一樣（用身體同一個材質，換毛色也會跟著變；熊貓這種耳朵是深色的就用深色）
    this.outfit.head?.traverse((o) => {
      if (o.name === 'deerEar') o.material = this.species.fixed ? this.furDarkMat : this.furMat;
    });
    const nose = this.outfit.head?.getObjectByName('rednose');
    if (nose) {
      const h = this.outfit.head;
      nose.position.set(-h.position.x / h.scale.x, (-0.078 - h.position.y) / h.scale.y, (0.37 - h.position.z) / h.scale.z);
      nose.scale.set(1.1 / h.scale.x, 0.9 / h.scale.y, 0.75 / h.scale.z);
    }
    // 🪨 頂石頭：戴帽子時放在帽子頂上（不然石頭會陷在帽子裡、看起來像不見了）；有頭髮就放在頭髮上面
    const hat = this.outfit.head;
    const hatTop = hat?.userData.hatTop ?? 0;
    this.headStone.position.y = hatTop ? hat.position.y + hatTop * hat.scale.y + 0.07 : 0.4 + vol;
    // 🐟 舉魚炫耀：戴帽子（尤其大大的蘑菇帽）時魚舉高一點，不會卡在帽子裡（作者 11/12 回報）
    this.fishY = Math.max(1.42, 0.82 + (hatTop ? hat.position.y + hatTop * hat.scale.y + 0.3 : 0.4 + vol + 0.2));
    // 📎 髮夾（月票本月造型，作者 11/20：每種頭髮都適用）：照頭髮蓬度、有沒有戴帽子放在頭的右前側
    offWear(this.outfit.clip);
    this.outfit.clip = null;
    const co = colorOf(OUTFIT_BY_ID[wear.clip], splitColor(wearRaw.clip ?? '')[1]); // 🎨 12/18 流蘇、和風髮飾合成一件選顏色：照選的顏色畫
    if (co?.kind === 'clip') {
      // ⚡ 雪花有 20 多個小零件，合成幾塊；會晃的緞帶、流蘇（userData.dyn）不合併；髮捲裡的頭髮用玩家的頭髮顏色
      const g = mergeStatic(buildClip(co.clip, { hairColor: OUTFIT_BY_ID[wear.hair]?.c1 ?? this.furMat?.color.getHex(), c1: co.c1, c2: co.c2 }), (o) => !!o.userData.dyn);
      clipFit(g, OUTFIT_BY_ID[wear.hair]?.hair ?? (wear.hair ? 'x' : ''), !!wear.head, this.outfit.hair);
      g.traverse((o) => o.isMesh && (o.castShadow = true));
      this.head.add(g);
      drapeClip(g, this.outfit.hair); // 🎀 流蘇、緞帶照重力往下垂
      this.outfit.clip = g;
    } else if (co?.kind === 'mgpin' || co?.kind === 'hclip' || co?.kind === 'pclip' || co?.kind === 'foxmask' || co?.kind === 'manga') { // 🦊 狐狸面具也掛在頭的右前側 // 💖 hclip＝愛心蝴蝶結髮夾（12/18）
      // 🪄 12/18 魔法少女髮夾（🔥 小火苗、🌙 彎月）：頭的右前側；戴假髮時跟著頭髮蓬度往外一點
      const g = buildOutfit(wearRaw.clip);
      if (g) {
        if (co.kind !== 'manga') g.scale.setScalar(1 + vol * 1.5);
        this.head.add(g);
        if (co.st === 'zzz') hatTop && g.position.set(0.12, Math.max(0, hat.position.y + hatTop * hat.scale.y - 0.42), 0); // 💤 戴帽子就飄在帽子上面
        else if (co.kind === 'manga') stickOut(g, [this.outfit.hair, hat]); // 戴帽子：同樣高度，貼在帽子外面
        else if (this.outfit.hair) clipOut(g, this.outfit.hair); // 頭髮厚的往外推，不要被頭髮蓋住
        this.outfit.clip = g;
      }
    }
    parrotCapeWear(this, coatO?.st, splitColor(wearRaw.coat ?? '')[1] || 0, !!wear.head); // 🦜 連帽、手上的羽毛
    if (this.prtCape && wear.back === 'dt_star_cape') this.outfit.back?.scale.set(1.22, 1, 1.28); // 星空披風披在羽毛外面
    if (this.prtHood) {
      this.headStone.position.y = 0.5; // 石頭頂在連帽上
      this.fishY = Math.max(this.fishY, 1.58); // 舉魚高一點，不卡到頭頂翹毛
    }
    if (this._bugB) bugSuitOn(this, bugWas); // 🐛🦋 帽子、後面幾節、蛹、翅膀
    if (this.parrot) placeParrot(this); // 🦜 換帽子、頭髮：重新站好
    if (this.bugObj) placeBugOn(this); // 🦋 換帽子、頭髮：蟲重新停在最外面
    if (this.cream) this.setCream(this.cream.left); // 🍰 換帽子、頭髮：奶油重擺
    // 😵 吃了黑暗料理的時候換了頭髮：重新套一次（假髮要變焦黑、捲捲頭要拿掉或加回來）
    if (this.burnt) {
      this.setBurnt(false);
      this.setBurnt(true);
    }
    this.#placeAccessory();
  }

  /** 換成要炫耀的魚（魚種索引、公分） */
  setHeldFish(index, size, shiny = false, trash) {
    const key = `${index}:${size}:${shiny ? 1 : 0}:${trash ?? ''}`;
    if (this._heldKey === key) return;
    this._heldKey = key;
    for (const c of this.heldFish.children) disposeFishMesh(c); // 施工區 19：舊的魚釋放顯存
    this.heldFish.clear();
    const mesh = createCatchMesh(index, shiny, trash); // ✨ 異色魚；♻️ 垃圾舉的是袋子裡那一件
    const sc = Math.max(0.42, fishScale(size) * 1.5);
    mesh.scale.setScalar(sc); // 炫耀用：放大一點比較看得清楚
    applyHoldOffset(mesh, sc); // 翻車魚等大魚往上舉，不擋臉
    mesh.traverse((o) => o.isMesh && (o.castShadow = true));
    this.heldFish.add(mesh);
  }

  /** 🐙🦑 12/21 舉在頭上的章魚、小管（kind 'octo'｜'squid'） */
  setHeldAqua(kind, color) {
    const key = `aq:${kind}:${color}`;
    if (this._heldKey === key) return;
    this._heldKey = key;
    for (const c of this.heldFish.children) disposeFishMesh(c);
    this.heldFish.clear();
    this.heldFish.add(buildHeldAqua(kind, color));
  }

  getHandWorldPosition(target = new THREE.Vector3()) {
    return this.log.getWorldPosition(target);
  }

  #updateEat(P, armsT, t) {
    const on = P === 'eat';
    const pt = this.poseTime;
    const kind = this.eatKind;
    // 手上的棉花糖：咬一口小一點，咬第二口就吃完了
    // 🍲 吃料理：碗捧在左手，吃到 1.4 秒（開始開心反應）才收起來；不拿棉花糖
    if (this._cocoaEnd && !on && (this._cupOn || performance.now() > this._cocoaEnd)) this._cocoaEnd = 0; // 喝完了，或 5 秒內沒喝到（正在忙）
    const cup = on && !!this._cocoaEnd;
    this._cupOn = cup; // ☕ 熱可可：不拿碗、不拿棉花糖，右手捧杯子
    if (this.cocoaMug) {
      this.cocoaMug.visible = cup;
      if (cup) {
        this.cocoaMug.position.copy(this.arms[1].position).add(this._cupOff ?? (this._cupOff = new THREE.Vector3(-0.04, 0.025, 0.07)));
        this.cocoaMug.rotation.x = pt < 1.4 ? -0.35 : 0;
        this.cocoaMug.userData.tick(t);
      }
    }
    this.eatBowl.visible = on && this.eatDish && pt < 1.45 && !cup;
    if (this.eatBowl.visible) this.eatBowl.position.copy(this.arms[0].position).add(this._bowlOff ?? (this._bowlOff = new THREE.Vector3(0.06, 0.04, 0.06)));
    const left = !on || cup || this.eatDish ? 0 : pt < 0.5 ? 1 : pt < 0.9 ? 0.62 : pt < (kind === 0 ? 1.25 : 1.15) ? 0.4 : 0;
    this.eatMallow.visible = left > 0;
    if (left > 0) {
      this.eatMallow.position.copy(this.arms[1].position).add(this._eatOff ?? (this._eatOff = new THREE.Vector3(-0.02, 0.07, 0.05)));
      this.eatMallow.scale.setScalar(left);
    }
    // 生的：嘴巴和手之間牽一條白白的絲
    const str = on && kind === 0 && pt > 0.55 && pt < 1.25;
    this.eatString.visible = str;
    if (str) {
      const a = this._eatMouth ?? (this._eatMouth = new THREE.Vector3(0.02, 0.7, 0.4));
      const b = this.eatMallow.visible ? this.eatMallow.position : this.arms[1].position;
      const mid = this._eatMid ?? (this._eatMid = new THREE.Vector3());
      mid.copy(a).add(b).multiplyScalar(0.5);
      this.eatString.position.copy(mid);
      const len = a.distanceTo(b);
      this.eatString.scale.set(1, Math.max(0.01, len), 1);
      const dir = (this._eatDir ?? (this._eatDir = new THREE.Vector3())).copy(b).sub(a).normalize();
      this.eatString.quaternion.setFromUnitVectors(UP_Y, dir);
    }
    // 金黃：頭上冒出小星星，整個人開心轉一圈
    const r = pt - 1.4;
    const stars = on && kind === 1 && r > 0 && r < 1.1;
    for (const m of this.eatStars) {
      m.visible = stars;
      if (!stars) continue;
      const a = m.userData.a + r * 2.5;
      const rad = 0.3 + r * 0.25;
      m.position.set(Math.cos(a) * rad, 0.3 + r * 0.35, Math.sin(a) * rad);
      m.rotation.y = t * 6;
      m.material.opacity = Math.max(0, 1 - r / 1.1);
    }
    const spin = on && kind === 1 && r > 0.05 && r < 0.75 ? ((r - 0.05) / 0.7) * Math.PI * 2 : 0;
    if (!this._rainOn) this.root.rotation.y = spin; // 🌧️🍰 雨中跳舞、草莓洋裝正在轉圈就別歸零（12/29）
    // 黑炭：頭上冒一小團黑煙，搖搖頭
    const smoke = on && kind === 3 && pt > 1.0 && pt < 2.5;
    this.eatSmoke.forEach((m, i) => {
      m.visible = smoke;
      if (!smoke) return;
      const s = pt - 1.0 - i * 0.15;
      m.position.set((i - 1) * 0.1, 0.32 + Math.max(0, s) * 0.35, 0.05);
      m.scale.setScalar(Math.max(0.01, Math.min(1, s * 2.2)) * (1 + Math.max(0, s) * 0.5));
      m.material.opacity = Math.max(0, 0.8 - Math.max(0, s) * 0.55);
    });
    this.head.rotation.y = on && kind === 3 && r > 0 && r < 1.0 ? Math.sin(r * 16) * 0.35 * (1 - r) : 0;
  }

  /** 💀 吃了黑暗料理：臉焦黑、頭髮炸開、頭上冒綠煙（作者 11/19）；on＝false 恢復 */
  /** 🍰 被驚喜箱噴到奶油（sec 秒後不見；0＝馬上拿掉） */
  setCream(sec = 60) {
    if (this.cream) this.head.remove(this.cream.g);
    this.cream = null;
    if (sec <= 0) return;
    const g = buildCream(!!this.outfit?.head || !!this.outfit?.hair);
    this.head.add(g);
    this.cream = { g, left: sec };
  }

  setBurnt(on) {
    if (!on) {
      if (this.burnt) this.head.remove(this.burnt.g);
      this.burnt = null;
      this.#charHair(false);
      return;
    }
    if (this.burnt) return;
    const g = new THREE.Group();
    // 戴假髮（或灰頭土臉造型）時：不加捲捲頭，假髮變成焦黑色（作者 11/19 選 B）
    const wig = !!this.outfit?.hair;
    addSoot(g, new THREE.MeshStandardMaterial({ color: 0x2a2018, roughness: 1 }), new THREE.MeshStandardMaterial({ color: 0x120e0c, roughness: 1 }), { curls: !wig });
    this.#charHair(wig);
    this.smokeY = wig ? 0.58 : 0.44;
    // 綠煙：幾顆小球一直往上飄
    const smokeMat = new THREE.MeshStandardMaterial({ color: 0x8fd07a, transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
    const puffs = [];
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 8), smokeMat.clone());
      p.userData.ph = i / 5;
      g.add(p);
      puffs.push(p);
    }
    this.head.add(g);
    this.burnt = { g, puffs };
  }

  /** 🔥 假髮燒焦：材質複製一份、顏色往焦黑色拉；off 換回原本的材質 */
  #charHair(on) {
    const hair = this.outfit?.hair;
    if (!hair) return;
    const soot = new THREE.Color(0x2a2220);
    hair.traverse((m) => {
      if (!m.isMesh) return;
      if (on && !m.userData.origMat) {
        m.userData.origMat = m.material;
        m.material = m.material.clone();
        m.material.color?.lerp(soot, 0.72);
      } else if (!on && m.userData.origMat) {
        m.material.dispose?.();
        m.material = m.userData.origMat;
        delete m.userData.origMat;
      }
    });
  }

  /** 🎄 釣竿皮膚（'' 原本、'xmas' 聖誕竿） */
  setRodSkin(skin) {
    swapRodSkin(this, skin);
  }

  /** 🧧 小跳一下（搶松果時） */
  hop() {
    if (!(this._hopT > 0.1)) this._hopT = 0.35;
  }

  /** 🍳 穿廚師造型煮料理：拿平底鍋翻炒、冒熱氣（outfitChef.js） */
  chefStir() {
    if (!this._stir) this._stir = makeStir(this);
  }

  /** 🥧 穿廚師造型用小烤箱：戴隔熱手套端出烤盤（q：1 普通、2 金黃版、3 烤焦；手套跟圍裙同色，沒穿圍裙＝奶茶色） */
  chefTray(q = 1) {
    if (this._stir) return;
    const [id, c] = splitColor(this._wear?.apron || 'apron_tea');
    this._stir = makeTray(this, q, colorOf(OUTFIT_BY_ID[id] ?? OUTFIT_BY_ID.apron_tea, c));
  }

  update(dt, t, speed) {
    this.poseTime += dt;
    twinkleRod(this.rod, t);
    this.sparks?.update(dt);
    bugOnTick(this, dt, t); // 🦋 停在身上的蟲
    parrotTick(this, dt, t, speed); // 🦜
    octoFxUpdate(this, dt, t); // 🐙 12/21 拔河冒汗、臉上墨汁往下流
    if (this._stir && !this._stir.update(dt)) this._stir = null; // 🍳 廚師翻炒
    // ✋ 12/18 作者「釣魚或一些動作，包包還在嗎」：右手要拿別的東西時（釣竿、烤棉花糖、舉魚、搬柴、吃東西、捕蟲網、翻炒、騎車、裹毯子），手上的提包／魔杖先收起來，做完自動拿回來
    if (this.outfit?.hand) {
      const busy = !!(this.rod?.group.visible || this.stick?.group.visible || this.heldFish?.visible || this.log?.visible || this.eatMallow?.visible || this.eatBowl?.visible || this.netProp?.visible || this.torchProp?.visible || this.knifeProp?.visible || this.rakeProp?.visible || this._stir || this.bike?.visible || this.blanket?.body.visible || this._pupa);
      if (this.outfit.hand.visible === busy) this.outfit.hand.visible = !busy;
    }
    if (this.burnt) {
      for (const p of this.burnt.puffs) {
        const f = (t * 0.45 + p.userData.ph) % 1;
        p.position.set(Math.sin(f * 9 + p.userData.ph * 6) * 0.06, (this.smokeY ?? 0.44) + f * 0.55, Math.cos(f * 7) * 0.04);
        p.scale.setScalar(0.6 + f * 1.4);
        p.material.opacity = 0.6 * (1 - f);
      }
    }
    if (this.outfit?.back) animateOutfit(this.outfit.back, t);
    if (this.outfit?.head?.userData.ny) animateOutfit(this.outfit.head, t); // 🎆 2027 髮箍
    boxTick(this); // 📦 紙箱機器人的燈
    this._sitNow = SIT_POSES.has(this.pose);
    bugSuitTick(this, dt, t, (this.pose === 'walk' || this.pose === 'run') && speed > 0.3); // 🐛🦋
    if (this.kite) kiteTick(this, dt, t); // 🪁
    if (this.balloon) balloonTick(this, dt, t); // 🎈
    if (this.pet) petTick(this, this.pose ?? 'idle', t); // 🐣
    if (this.merm) mermaidTick(this, dt, t, (this.pose === 'walk' || this.pose === 'run') && speed > 0.3); // 🧜‍♀️ 魚尾擺動
    if (this.cream && (this.cream.left -= dt) <= 0) this.setCream(0);
    this.outfit?.clip?.userData.manga?.(t); // 💢 漫畫符號輕輕動
    if (this.outfit?.clip?.userData.swing) animateClip(this.outfit.clip, dt); // 🎀 髮夾的緞帶、流蘇跟著甩
    if (this.outfit?.head?.userData.swing) animateClip(this.outfit.head, dt); // 🦁 舞獅毛帽的綁帶毛球跟著晃
    const k = 1 - Math.exp(-12 * dt);
    const P = this.pose;
    const moving = (P === 'walk' || P === 'run') && speed > 0.3;
    const sitting = SIT_POSES.has(P);

    // 目標值（每個姿勢覆寫自己關心的部分）
    let torsoY = 0;
    let torsoRX = 0;
    let torsoRZ = 0;
    let headRX = 0;
    let headRZ = 0;
    let scaleY = 1 + Math.sin(t * 2.2) * 0.022; // 呼吸
    let tailWag = Math.sin(t * 1.6) * 0.3;
    let eyesOpen = 1.12;
    const feetT = this._feetTarget;
    const armsT = this._armsTarget;
    FEET_STAND.forEach((p, i) => feetT[i].set(...p));
    ARMS_REST.forEach((p, i) => armsT[i].set(...p));

    if (moving) {
      this._walkPhase += dt * (5 + speed * 2.6);
      const ph = this._walkPhase;
      const hop = Math.abs(Math.sin(ph));
      torsoY = hop * 0.07;
      scaleY = 1 - (1 - hop) * 0.07;
      torsoRZ = Math.sin(ph) * 0.07;
      torsoRX = 0.06;
      this.feet.forEach((f, i) => {
        const s = Math.sin(ph + (i === 0 ? 0 : Math.PI));
        feetT[i].z += s * 0.07;
        feetT[i].y += Math.max(0, s) * 0.06;
      });
      // 手跟腳反方向前後擺，像小人走路
      armsT[0].z += -Math.sin(ph) * 0.07;
      armsT[1].z += Math.sin(ph) * 0.07;
      tailWag = Math.sin(ph * 0.5) * 0.45;
    } else if (sitting) {
      torsoY = -0.1;
      torsoRX = -0.12;
      FEET_SIT.forEach((p, i) => feetT[i].set(...p));

      if (P === 'roast') {
        ARMS_ROAST.forEach((p, i) => armsT[i].set(...p));
        headRX = 0.12;
        this.stick.group.rotation.x = -0.3 + Math.sin(t * 1.3) * 0.03; // 手微微晃動
        this.stick.group.rotation.y = Math.sin(t * 0.9) * 0.04;
        this.rod.group.rotation.x = -0.55 + Math.sin(t * 1.1) * 0.025; // 釣魚等待時竿子也輕輕晃
      } else if (P === 'reel') {
        // 拉竿：身體往後仰、竿子高高翹起、全身用力抖
        ARMS_REEL.forEach((p, i) => armsT[i].set(...p));
        torsoRX = -0.3 + Math.sin(t * 19) * 0.04;
        headRX = -0.08;
        this.rod.group.rotation.x = -1.0 + Math.sin(t * 23) * 0.07;
        this.rod.group.rotation.y = Math.sin(t * 9) * 0.08;
        tailWag = Math.sin(t * 9) * 0.5;
      } else if (P === 'tug' || P === 'tugPull' || P === 'tugDrag') {
        // 🐙 12/21 章魚拔河（作者 1～5）：雙手一前一後握繩子、身體往後仰、腳往前蹬
        //   tugPull＝按「拉！」用力往後扯（頭上冒汗）；tugDrag＝章魚吸緊，被往前拖一下（眼睛睜大）
        const pull = P === 'tugPull';
        const drag = P === 'tugDrag';
        const shake = Math.sin(t * 21) * 0.012;
        armsT[0].set(-0.08, 0.46, drag ? 0.5 : pull ? 0.2 : 0.38);
        armsT[1].set(0.1, 0.44 + shake, drag ? 0.44 : pull ? 0.08 : 0.24);
        feetT[0].z += drag ? 0 : 0.06;
        feetT[1].z += drag ? 0 : 0.06;
        torsoRX = drag ? 0.26 : pull ? -0.42 + shake : -0.2 + shake;
        headRX = drag ? 0.16 : pull ? -0.16 : -0.06;
        eyesOpen = pull ? 0.35 : drag ? 1.35 : 1.12;
        tailWag = Math.sin(t * (pull ? 14 : 5)) * (pull ? 0.6 : 0.25);
      } else if (P === 'squid' || P === 'squidReel' || P === 'squidLunge') {
        // 🦑 12/21 夜釣小管：一手拿竿、一手轉捲線器；牠往下衝的時候竿子被拉彎、人往前傾
        ARMS_ROAST.forEach((p, i) => armsT[i].set(...p));
        if (P === 'squidReel') {
          armsT[1].x += Math.cos(t * 14) * 0.035; // 右手轉捲線器
          armsT[1].y += Math.sin(t * 14) * 0.035;
          torsoRX = -0.12;
          this.rod.group.rotation.x = -0.85 + Math.sin(t * 17) * 0.03;
          tailWag = Math.sin(t * 7) * 0.35;
        } else if (P === 'squidLunge') {
          armsT[0].z += 0.1;
          armsT[1].z += 0.1;
          torsoRX = 0.24 + Math.sin(t * 25) * 0.03;
          headRX = 0.14;
          eyesOpen = 1.35;
          this.rod.group.rotation.x = -0.15 + Math.sin(t * 25) * 0.06; // 竿尖被往水裡拉
        } else {
          headRX = 0.08;
          this.rod.group.rotation.x = -0.6 + Math.sin(t * 1.1) * 0.025;
        }
      } else if (P === 'blanket') {
        ARMS_BLANKET.forEach((p, i) => armsT[i].set(...p));
        headRX = 0.18;
        headRZ = Math.sin(t * 0.5) * 0.12; // 打瞌睡左右晃
        scaleY = 1 + Math.sin(t * 1.1) * 0.035; // 呼吸變慢變深
        eyesOpen = 0.12;
        tailWag = Math.sin(t * 0.6) * 0.1;
      } else if (P === 'sleep') {
        // 躺在床上睡覺：閉眼、慢慢呼吸（整個人躺平在下面處理）
        headRX = -0.1;
        eyesOpen = 0.12;
        scaleY = 1 + Math.sin(t * 1.0) * 0.03;
        tailWag = Math.sin(t * 0.5) * 0.08;
      } else if (P === 'kotatsu') {
        // ♨️ 1/15 縮在暖桌裡：肩膀縮起來、兩手伸進棉被（往前往下）、頭微低、瞇眼，慢慢呼吸
        armsT[0].set(-0.13, 0.34, 0.34);
        armsT[1].set(0.13, 0.34, 0.34);
        torsoY = -0.05;
        torsoRX = 0.14;
        headRX = 0.12;
        headRZ = Math.sin(t * 0.6) * 0.06;
        scaleY = 1 + Math.sin(t * 1.0) * 0.03;
        eyesOpen = 0.12;
        tailWag = Math.sin(t * 0.5) * 0.08;
      } else if (P === 'lookUp') {
        // 🌌 看星星＝坐著抬頭（作者 11/14：原本身體往後仰太多，從上面看像躺著）→ 身體幾乎坐直，只有頭抬起來
        torsoRX = -0.06;
        headRX = -0.62;
        tailWag = Math.sin(t * 1.0) * 0.2;
      } else if (P === 'pillion') {
        // 🚲 12/21 側坐在後座：一手往前扶著騎車的人、一手撐在座位上，腳晃晃
        armsT[0].set(-0.12, 0.46, 0.18);
        armsT[1].set(0.2, 0.3, -0.06);
        feetT[0].z += Math.sin(t * 3) * 0.04;
        feetT[1].z -= Math.sin(t * 3) * 0.04;
        headRX = -0.04;
        tailWag = Math.sin(t * 4) * 0.4;
      } else if (P === 'drive') {
        // 🚙 兩手握方向盤
        armsT[0].set(-0.13, 0.47, 0.33);
        armsT[1].set(0.13, 0.47, 0.33);
        headRX = -0.03;
      } else if (P === 'ride') {
        armsT[0].set(-0.16, 0.5, 0.32);
        armsT[1].set(0.16, 0.5, 0.32);
        torsoRX = 0.12;
        headRX = -0.05;
      } else if (P === 'eat') {
        // 🍡 拿到嘴邊（0～0.45 秒）→ 小口咬兩下（0.5、0.9 秒）→ 依熟度的反應（1.4 秒之後）
        const pt = this.poseTime;
        const kind = this.eatKind;
        const reacting = pt > 1.4;
        armsT[0].set(-0.12, 0.5, 0.3);
        const pull = kind === 0 && pt > 0.55 && pt < 1.25 ? Math.min(1, (pt - 0.55) / 0.4) : 0; // 生的：咬了往外拉，牽出一條絲
        armsT[1].set(0.07 + pull * 0.26, reacting ? 0.42 : 0.64 - pull * 0.16, reacting ? 0.3 : 0.38 + pull * 0.12);
        const bite = (at) => Math.max(0, 1 - Math.abs(pt - at) / 0.12);
        headRX = 0.1 + (bite(0.5) + bite(0.9)) * 0.12 + (pt > 0.5 && pt < 1.4 ? Math.sin(pt * 22) * 0.025 : 0); // 咬＋嚼嚼
        if (reacting) {
          const r = pt - 1.4;
          if (kind === 1) {
            eyesOpen = 0.12; // 開心瞇眼
            tailWag = Math.sin(t * 12) * 0.6;
            torsoY = -0.1 + Math.abs(Math.sin(r * 9)) * 0.03;
          } else if (kind === 0) {
            eyesOpen = 0.12;
            torsoRZ = Math.sin(r * 8) * 0.1; // 軟綿綿地晃一晃
            tailWag = Math.sin(t * 8) * 0.4;
          } else if (kind === 2) {
            headRX = 0.1 + Math.max(0, Math.sin(r * 9)) * 0.28; // 點頭讚
            eyesOpen = 0.12;
          } else {
            headRZ = 0;
            tailWag = Math.sin(t * 3) * 0.1;
          }
        }
      }
    } else if (P === 'bounce') {
      // 🛏️ 彈簧床（作者 11/22）：整個人一直往上彈，手舉高、腳縮起來，開心瞇眼
      const b = Math.abs(Math.sin(t * 5));
      torsoY = b * 0.42;
      scaleY = 1 + (b - 0.5) * 0.12;
      feetT.forEach((f) => (f.y += b * 0.42 + b * 0.04));
      armsT[0].set(-0.34, 0.62 + b * 0.08, 0.1);
      armsT[1].set(0.34, 0.62 + b * 0.08, 0.1);
      eyesOpen = 0.4;
      tailWag = Math.sin(t * 10) * 0.6;
    } else if (P === 'wave') {
      // 打招呼：右手舉到脖子旁邊，短短地快速左右擺（作者 11/21：原本手在頭上揮、看不出來；手不要變長）、開心瞇眼
      armsT[1].set(0.34 + Math.sin(t * 14) * 0.035, 0.56, 0.24);
      headRZ = Math.sin(t * 5) * 0.12;
      torsoY = Math.abs(Math.sin(this.poseTime * 5)) * 0.03;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 12) * 0.6;
    } else if (P === 'salute') {
      // 敬禮：站直、右手貼在右邊額頭外側（作者 11/21：原本手埋在頭裡看不到）
      armsT[1].set(0.3, 0.98, 0.27);
      torsoRX = -0.06;
      headRX = -0.06;
      tailWag = 0;
    } else if (P === 'bye') {
      // 掰掰：右手舉到脖子旁邊，慢慢短短地左右擺、頭微微歪
      armsT[1].set(0.34 + Math.sin(t * 6) * 0.04, 0.55, 0.24);
      headRZ = -0.15;
      tailWag = Math.sin(t * 4) * 0.4;
    } else if (P === 'pray') {
      // 🙏 拜拜（作者 11/30「鞠躬跟拜拜根本一樣」→ 做出差別）：
      //   身體站直、雙手合十舉到臉前面，上下拜三下（每拜一下頭跟著點），閉眼
      const pt = this.poseTime;
      const up = Math.min(1, pt / 0.35);
      const beat = pt > 0.35 && pt < 2.15 ? Math.max(0, Math.sin(((pt - 0.35) / 0.6) * Math.PI)) : 0; // 三拜：0.35～2.15 秒，每 0.6 秒一下
      armsT[0].set(-0.035, 0.52 + 0.22 * up - beat * 0.16, 0.34 + beat * 0.04);
      armsT[1].set(0.035, 0.52 + 0.22 * up - beat * 0.16, 0.34 + beat * 0.04);
      torsoRX = 0.04 + beat * 0.12;
      headRX = 0.08 + beat * 0.22;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 1.2) * 0.1;
    } else if (P === 'piano') {
      // 🎹 彈鋼琴：坐著、兩手在琴鍵上左右輪流按、頭跟著輕輕搖、瞇眼陶醉
      const k = Math.sin(t * 9);
      armsT[0].set(-0.17 + Math.sin(t * 2.3) * 0.05, 0.5 + Math.max(0, k) * 0.05, 0.36);
      armsT[1].set(0.17 + Math.sin(t * 2.9) * 0.05, 0.5 + Math.max(0, -k) * 0.05, 0.36);
      headRZ = Math.sin(t * 2) * 0.12;
      torsoRZ = Math.sin(t * 2) * 0.04;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 3) * 0.3;
    } else if (P === 'dance') {
      if (this.rainT != null) {
        // 🌧️ 雨中跳舞（scene/rainDance.js；穿青蛙雨衣）
        const r = rainStep(this.rainT);
        torsoY = r.up;
        torsoRZ = r.lean;
        headRZ = r.head;
        headRX = r.look ?? 0;
        r.arms.forEach((p, i) => armsT[i].set(...p));
        feetT.forEach((f, i) => (f.y += r.feet[i]));
        eyesOpen = r.look ? 1 : 0.12;
        this.root.rotation.y = r.spin;
        this._rainOn = true;
      } else {
        // 💃 跳舞（作者 11/30 多一些動作）：左右扭、兩手一上一下輪流、腳一抬一抬
        const k = Math.sin(t * 6);
        torsoRZ = k * 0.16;
        torsoY = Math.abs(k) * 0.05;
        headRZ = -k * 0.12;
        armsT[0].set(-0.36, 0.52 + k * 0.18, 0.14);
        armsT[1].set(0.36, 0.52 - k * 0.18, 0.14);
        feetT.forEach((f, i) => (f.y += Math.max(0, Math.sin(t * 6 + i * Math.PI)) * 0.07));
        eyesOpen = 0.12;
        tailWag = Math.sin(t * 12) * 0.7;
      }
    } else if (P === 'clap') {
      // 👏 拍手：兩手在胸前一開一合、輕輕跳
      const c = Math.abs(Math.sin(t * 11));
      armsT[0].set(-0.04 - c * 0.13, 0.56, 0.3);
      armsT[1].set(0.04 + c * 0.13, 0.56, 0.3);
      torsoY = Math.abs(Math.sin(t * 5.5)) * 0.03;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 10) * 0.5;
    } else if (P === 'jump') {
      // 🦘 開心跳跳：原地跳、雙手舉高
      const b = Math.abs(Math.sin(t * 6.5));
      torsoY = b * 0.28;
      feetT.forEach((f) => (f.y += b * 0.28));
      scaleY = 1 + (b - 0.5) * 0.08;
      armsT[0].set(-0.4, 0.58 + b * 0.12, 0.12); // 兩手往外張開（太高會躲到頭後面）
      armsT[1].set(0.4, 0.58 + b * 0.12, 0.12);
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 12) * 0.6;
    } else if (P === 'heart') {
      // 💕 比愛心：兩手捧著臉頰、身體左右輕輕搖（頭上會冒 ❤️，大家看得到）
      if (this.twirlT != null) (this.root.rotation.y = this.twirlT), (this._rainOn = true); // 🍰 草莓蛋糕洋裝：捧著臉轉兩圈（scene/sweetShow.js）
      armsT[0].set(-0.25, 0.7, 0.27);
      armsT[1].set(0.25, 0.7, 0.27);
      torsoRZ = Math.sin(t * 3) * 0.08;
      headRZ = Math.sin(t * 3) * 0.1;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 6) * 0.5;
    } else if (P === 'bow') {
      // 🙇 鞠躬：雙手貼在身體兩側、整個上半身深深彎下去（比拜拜彎很多），停一下再慢慢起來，眼睛張著
      const pt = this.poseTime;
      const d = pt < 0.5 ? pt / 0.5 : pt < 1.5 ? 1 : Math.max(0, 1 - (pt - 1.5) / 0.6);
      armsT[0].set(-0.3, 0.3, 0.04);
      armsT[1].set(0.3, 0.3, 0.04);
      torsoRX = 0.6 * d;
      headRX = 0.12 * d;
      tailWag = 0;
    } else if (P === 'think') {
      // 🤔 想一想：右手托下巴、左手抱胸、頭歪一邊
      // 🧥 有袖子：左手垂在旁邊（作者 12/30 19:47：抱胸那隻的袖子沒接到肩膀，像一顆球黏在身體中間）
      if (!this.outfit?.sleeves?.length) armsT[0].set(-0.06, 0.44, 0.3);
      armsT[1].set(0.12, 0.62, 0.32);
      headRZ = 0.2 + Math.sin(t * 1.5) * 0.04;
      headRX = -0.05;
      tailWag = Math.sin(t * 2) * 0.25;
    } else if (P === 'cry') {
      // 😭 哭哭：兩手揉眼睛、肩膀一抖一抖、頭低低的
      armsT[0].set(-0.13 + Math.sin(t * 14) * 0.015, 0.74, 0.3);
      armsT[1].set(0.13 - Math.sin(t * 14) * 0.015, 0.74, 0.3);
      torsoRZ = Math.sin(t * 18) * 0.025;
      torsoY = Math.abs(Math.sin(t * 9)) * 0.015;
      headRX = 0.15;
      eyesOpen = 0.12;
      tailWag = 0;
    } else if (P === 'showOff') {
      // 舉魚炫耀：雙手高舉、開心瞇眼、一跳一跳
      const bounce = Math.abs(Math.sin(this.poseTime * 6.5));
      torsoY = bounce * 0.06;
      torsoRX = -0.08;
      headRX = -0.22;
      ARMS_SHOW.forEach((p, i) => armsT[i].set(...p));
      eyesOpen = 0.12; // 閉眼貼圖是彎彎的笑眼
      tailWag = Math.sin(t * 11) * 0.6;
      this.heldFish.rotation.z = Math.sin(t * 9) * 0.15; // 魚在手上扭來扭去
      this.heldFish.position.y = (this.fishY ?? 1.42) + bounce * 0.03;
    } else if (P === 'snow') {
      // ⛄ 12/21 堆雪人（作者 1～3）：0～0.75 秒兩手往前推雪球、身體前傾、腳一步一步蹬；之後兩手輪流在雪人身上拍拍，手邊飛出小雪花
      const pt = this.poseTime;
      if (pt < 0.75) {
        const step = Math.sin(pt * 16);
        armsT[0].set(-0.14, 0.44, 0.4 + Math.max(0, step) * 0.04);
        armsT[1].set(0.14, 0.44, 0.4 + Math.max(0, -step) * 0.04);
        feetT[0].z += step * 0.08;
        feetT[1].z -= step * 0.08;
        feetT[0].y += Math.max(0, step) * 0.04;
        feetT[1].y += Math.max(0, -step) * 0.04;
        torsoRX = 0.32;
        headRX = 0.1;
        torsoY = Math.abs(step) * 0.03;
      } else {
        const pat = Math.sin((pt - 0.75) * 18);
        armsT[0].set(-0.13, 0.5 + Math.max(0, pat) * 0.12, 0.36);
        armsT[1].set(0.13, 0.5 + Math.max(0, -pat) * 0.12, 0.36);
        torsoRX = 0.12;
        eyesOpen = 0.12; // 笑眼
        tailWag = Math.sin(t * 9) * 0.5;
        const k = Math.floor((pt - 0.75) * 18 / Math.PI); // 每拍一下噴一點雪花
        if (k !== this._patK) {
          this._patK = k;
          this.sparks ??= makeSparks(this.root, 30);
          this._sparkAt ??= new THREE.Vector3();
          this.sparks.emit(this._sparkAt.set(k % 2 ? 0.13 : -0.13, 0.55, 0.42), [0xffffff, 0xe6f4ff], 7, { speed: 0.7, up: 0.6, life: 0.7, size: 0.03 });
        }
      }
    } else if (P === 'snowCheer') {
      // ⛄ 雪人完成一段：雙手在頭的兩邊舉高揮一揮（藏在頭後面會看不到）、跳一跳
      const wave = Math.sin(this.poseTime * 14) * 0.05;
      armsT[0].set(-0.4 + wave, 0.92, 0.12);
      armsT[1].set(0.4 - wave, 0.92, 0.12);
      torsoY = Math.abs(Math.sin(this.poseTime * 8)) * 0.1;
      headRX = -0.2;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 12) * 0.7;
    } else if (P === 'pick') {
      // 0~0.4 蹲下伸手、0.4~0.75 用力往上拔（身體往後仰一下）、之後開心地拿起來
      const pt = this.poseTime;
      if (pt < 0.4) {
        ARMS_REACH.forEach((p, i) => armsT[i].set(...p));
        torsoY = -0.1;
        torsoRX = 0.5;
        headRX = 0.25;
      } else if (pt < 0.75) {
        ARMS_PULL.forEach((p, i) => armsT[i].set(...p));
        const w = Math.sin(pt * 40) * 0.04; // 拔的時候抖一抖
        torsoY = -0.04;
        torsoRX = -0.18 + w;
        torsoRZ = w;
        headRX = -0.1;
        eyesOpen = 0.1;
      } else {
        ARMS_HOLD.forEach((p, i) => armsT[i].set(...p));
        torsoY = Math.abs(Math.sin((pt - 0.75) * 9)) * 0.06; // 開心跳一下
        headRX = -0.15;
        eyesOpen = 0.12;
        tailWag = Math.sin(t * 12) * 0.6;
      }
    } else if (P === 'plant') {
      // 種菜：蹲下、兩手輪流挖土，最後拍拍土
      const pt = this.poseTime;
      torsoY = -0.1;
      torsoRX = 0.5;
      headRX = 0.3;
      const dig = Math.sin(pt * 14);
      armsT[0].set(-0.12, 0.2 + Math.max(0, dig) * 0.1, 0.36);
      armsT[1].set(0.12, 0.2 + Math.max(0, -dig) * 0.1, 0.36);
      if (pt > 1.1) {
        // 拍拍土、開心
        torsoY = -0.06 + Math.abs(Math.sin(pt * 10)) * 0.02;
        eyesOpen = 0.12;
        tailWag = Math.sin(t * 12) * 0.6;
      }
    } else if (P === 'shuck') {
      // 🦪 撬牡蠣：蹲著，左手捧牡蠣、右手拿蚵刀插進殼縫扭啊扭（身體跟著使力，偶爾頓一下＝「喀」）
      const pt = this.poseTime;
      torsoY = -0.08;
      torsoRX = 0.32;
      headRX = 0.35;
      const twist = Math.sin(pt * 9) * (0.5 + 0.5 * Math.sin(pt * 1.7));
      armsT[0].set(-0.07, 0.42, 0.34);
      armsT[1].set(0.06 + twist * 0.02, 0.46 + Math.abs(twist) * 0.03, 0.36);
      torsoRZ = twist * 0.06;
      eyesOpen = Math.sin(pt * 3) > 0.6 ? 0.1 : 1; // 用力時瞇眼
      tailWag = twist * 0.4;
      this.oysterProp.position.set(-0.02, 0.44, 0.42);
      this.oysterProp.rotation.set(0.3, 0, twist * 0.15);
      this.oysterTop.rotation.z = Math.max(0, twist) * 0.25; // 殼被撬得一開一合
      this.knifeProp.position.set(0.05, 0.47, 0.38);
      this.knifeProp.rotation.set(-0.3, -0.6, twist * 0.9);
    } else if (P === 'paste') {
      // 🍢 打魚漿：站著低頭，左手把白碗抱在胸前；右手在碗口握一握 → 虎口冒出一顆小魚丸 → 往旁邊輕輕一丟（約 1.3 秒一顆）
      const pt = this.poseTime;
      const cyc = (pt / 1.3) % 1;
      const squeeze = cyc < 0.6 ? Math.abs(Math.sin((cyc / 0.6) * Math.PI * 3)) : 0; // 握 3 下
      const toss = cyc >= 0.6 ? (cyc - 0.6) / 0.4 : 0;
      torsoY = -0.02;
      torsoRX = 0.12;
      headRX = 0.22;
      armsT[0].set(-0.08, 0.34, 0.4);
      armsT[1].set(0.08 + toss * 0.1, 0.46 + squeeze * 0.025 + toss * 0.08, 0.46 - toss * 0.04);
      torsoRZ = squeeze * 0.03;
      eyesOpen = squeeze > 0.8 ? 0.15 : 1;
      tailWag = Math.sin(pt * 6) * 0.35;
      this.pasteBowl.position.set(-0.03, 0.36, 0.5);
      this.pasteBowl.rotation.set(0.45, 0, 0.08); // 往前傾一點，旁邊的人看得到碗裡的魚漿
      this.pastePaste.scale.set(1 + squeeze * 0.06, 0.42 - squeeze * 0.05, 1 + squeeze * 0.06);
      // 魚丸：握到第 3 下才冒出來，丟的時候往右前方飛出去、變小不見
      const show = cyc > 0.4;
      this.pasteBall.visible = show;
      if (show) {
        const grow = Math.min(1, (cyc - 0.4) / 0.2);
        this.pasteBall.scale.setScalar(0.4 + grow * 0.6 - toss * 0.5);
        this.pasteBall.position.set(0.08 + toss * 0.24, 0.52 + toss * 0.1 - toss * toss * 0.25, 0.5 + toss * 0.1);
      }
    } else if (P === 'rake') {
      // ⛏️ 挖貝：拿著長耙子往後扒沙，一下一下，屁股翹起來、尾巴甩
      const pt = this.poseTime;
      const stroke = (pt * 1.6) % 1; // 一下大約 0.6 秒
      const pull = stroke < 0.45 ? stroke / 0.45 : 1 - (stroke - 0.45) / 0.55;
      torsoRX = 0.35 + pull * 0.15;
      torsoY = -0.05;
      headRX = 0.3;
      armsT[0].set(-0.08, 0.5 - pull * 0.08, 0.34 - pull * 0.1);
      armsT[1].set(0.1, 0.56 - pull * 0.08, 0.3 - pull * 0.1);
      tailWag = Math.sin(pt * 10) * 0.7;
      this.rakeProp.position.set(0.04, 0.1 - pull * 0.05, 0.5 - pull * 0.18);
      this.rakeProp.rotation.set(1.15 + pull * 0.25, 0, 0);
    } else if (P === 'shake') {
      // 🌳 搖樹：兩隻手扶著樹幹，身體前後用力搖
      const pt = this.poseTime;
      ARMS_REACH.forEach((p, i) => armsT[i].set(p[0], p[1] + 0.16, p[2]));
      const w = pt < 0.15 ? 0 : Math.sin((pt - 0.15) * 23) * Math.max(0, 1 - pt / 1.15);
      torsoRX = 0.14 + w * 0.14;
      torsoRZ = w * 0.06;
      headRX = -0.22;
      eyesOpen = pt < 0.8 ? 0.15 : 1;
      tailWag = Math.sin(t * 14) * 0.5;
    } else if (P === 'water') {
      // 澆水：拿著小水壺往前傾，水滴灑下去，尾巴搖搖
      const pt = this.poseTime;
      const tilt = Math.min(1, pt / 0.35);
      ARMS_HOLD.forEach((p, i) => armsT[i].set(p[0] * 0.6, p[1] - 0.04, p[2] + 0.06));
      torsoRX = 0.18 * tilt;
      headRX = 0.2;
      eyesOpen = 0.12;
      tailWag = Math.sin(t * 10) * 0.5;
      this.canProp.position.set(0, 0.48, 0.42);
      this.canProp.rotation.x = 0.9 * tilt + Math.sin(pt * 6) * 0.06;
      for (const d of this.drops) {
        const u = (pt * 1.8 + d.userData.p) % 1;
        d.visible = tilt > 0.9;
        d.position.set(Math.sin(d.userData.p * 20) * 0.03, 0.06 - u * 0.35, 0.22 + u * 0.08);
      }
    } else if (P === 'catch') {
      // 揮網：舉高 → 往前撲 → 收回來
      const pt = this.poseTime;
      this.netProp.position.copy(this.arms[1].position);
      this.netProp.rotation.x = pt < 0.35 ? -0.3 : pt < 0.7 ? 1.1 : 0.4;
      if (pt < 0.35) {
        ARMS_NET.forEach((p, i) => armsT[i].set(...p));
        torsoRX = -0.15;
        headRX = -0.3;
      } else if (pt < 0.7) {
        ARMS_TOSS.forEach((p, i) => armsT[i].set(...p));
        torsoRX = 0.3;
        torsoY = 0.05;
      } else {
        ARMS_HOLD.forEach((p, i) => armsT[i].set(...p));
        eyesOpen = 0.12;
        tailWag = Math.sin(t * 12) * 0.6;
      }
    } else if (P === 'throw') {
      // 0~0.5 抱起木柴、0.5~0.9 往後蓄力、0.9~1.1 丟出、之後回復
      const pt = this.poseTime;
      if (pt < 0.5) {
        ARMS_HOLD.forEach((p, i) => armsT[i].set(...p));
      } else if (pt < 0.9) {
        ARMS_WINDUP.forEach((p, i) => armsT[i].set(...p));
        torsoRX = -0.2;
        headRX = -0.1;
      } else if (pt < 1.2) {
        ARMS_TOSS.forEach((p, i) => armsT[i].set(...p));
        torsoRX = 0.25;
        torsoY = 0.04;
      }
      this.log.position.copy(armsT[0]).add(armsT[1]).multiplyScalar(0.5);
      this.log.position.y += 0.02;
      this.log.position.z += 0.06;
      if (this._boxB) this.log.position.z = Math.max(this.log.position.z, 0.5);
    } else {
      headRZ = Math.sin(t * 0.7) * 0.06; // idle 歪頭晃晃
    }

    this.#updateEat(P, armsT, t);
    this.netProp.visible = P === 'catch';
    if (this.torchProp) {
      // 🔦 站著、走路時拿在前面；做別的動作先收起來
      const hold = this._torchOn && (P === 'idle' || P === 'walk' || P === 'run');
      this.torchProp.visible = hold;
      if (hold) {
        const z = this._boxB ? 0.46 : 0.33;
        armsT[1].set(0.2, 0.46, z);
        this.torchProp.position.set(0.2, 0.5, z + 0.09);
        this.torchProp.rotation.x = -0.12 + Math.sin(t * 1.3) * 0.03;
      }
    }
    this.canProp.visible = P === 'water';
    this.knifeProp.visible = this.oysterProp.visible = P === 'shuck'; // 🦪 12/18
    this.rakeProp.visible = P === 'rake';
    this.pasteBowl.visible = P === 'paste';
    if (P !== 'paste') this.pasteBall.visible = false;

    // 舉著魚到處走：雙手一直舉高，魚在頭上扭來扭去
    if (this.heldFish.visible && P !== 'showOff' && !sitting) {
      ARMS_SHOW.forEach((p, i) => armsT[i].set(...p));
      this.heldFish.rotation.z = Math.sin(t * 9) * 0.15;
      this.heldFish.position.y = this.fishY ?? 1.42;
    }
    // 🧥 12/20 有袖子的外套（粗花呢、廚師服）：舉魚時手在頭裡面，袖口會從頭頂穿出來變兩顆黑點 → 舉魚時先藏起來
    if (this.outfit?.sleeves?.length) {
      const hide = this.heldFish.visible && (P === 'showOff' || !sitting);
      for (const b of this.outfit.sleeves) b.visible = !hide;
    }

    // 😴 掛機打瞌睡（坐著、釣魚、看星星時沒操作）：頭慢慢垂下、一點一點，眼睛閉起來
    if (this.doze && !moving) {
      headRX += 0.34 + Math.sin(t * 1.2) * 0.06;
      eyesOpen = 0.1;
    }

    if (this._pupa) (eyesOpen = 0.1), (headRX = headRZ = 0); // 🐛 在蛹裡睡覺

    // 套用（插值讓姿勢切換平滑）
    const tor = this.torso;
    tor.position.y += (torsoY - tor.position.y) * (moving || P === 'bounce' ? 1 : k);
    tor.rotation.x += (torsoRX - tor.rotation.x) * k;
    tor.rotation.z += (torsoRZ - tor.rotation.z) * (moving ? 1 : k);
    const sxz = moving ? 2 - scaleY : 1;
    tor.scale.set(sxz, scaleY, sxz);
    this.head.rotation.x += (headRX - this.head.rotation.x) * k;
    this.head.rotation.z += (headRZ - this.head.rotation.z) * k;
    this.tail.rotation.y = tailWag;
    this.feet.forEach((f, i) => f.position.lerp(feetT[i], moving ? 1 : k));
    this.arms.forEach((a, i) => {
      let tg = armsT[i];
      // 👗 穿大裙子拿手提包：那隻手往外張開一點（包包看得到、手也還拿著包包）；忙著做別的事（包包收起來）就不用
      if (i === 1 && this._armOut && this.outfit?.hand?.visible) tg = (this._armTg ??= new THREE.Vector3()).copy(tg).add(this._armV ?? (this._armV = new THREE.Vector3(this._armOut, 0.02, 0)));
      // 🪄 魔法陣出現：右手（魔杖）高高舉起、左手往旁邊張開
      if (this.magic) tg = (this._mgTg ??= new THREE.Vector3()).copy(tg).lerp(i ? MAGIC_R : MAGIC_L, this.magic.e);
      // 🥧 端烤盤：兩隻手扶著烤盤兩邊；🍳 平底鍋：右手握鍋柄
      if (this._stir?.hands?.[i]) tg = (this._mgTg ??= new THREE.Vector3()).copy(tg).lerp(this._stir.hands[i], this._stir.e);
      // 🤝 12/26 牽手：手伸到兩個人中間握在一起（站著、走路、跑步才牽；太遠、手上舉著東西就照原本）
      const hh = this._hh?.[i];
      if (hh && (P === 'idle' || P === 'walk' || P === 'run') && !this.heldFish.visible && !this.log.visible) {
        const w = this.torso.worldToLocal((this._hhV ??= new THREE.Vector3()).copy(hh));
        const r = Math.hypot(w.x, w.z);
        if (r < 0.95) tg = w.set(r > 0.5 ? (w.x / r) * 0.5 : w.x, 0.42, r > 0.5 ? (w.z / r) * 0.5 : w.z);
      }
      // 🎋 書生長衫坐下拿扇子：右手舉在胸前旁邊、跟著搧（scene/springShow.js）
      if (i === 1 && this.fanW != null && (P === 'sit' || P === 'lookUp')) tg = (this._mgTg ??= new THREE.Vector3()).set(0.37 + this.fanW * 0.02, 0.47 + this.fanW * 0.015, 0.3);
      if (i === 1 && this.kite?.out) tg = kiteHand(this); // 🪁 手伸到身體外面拿線
      if (i === 1 && this.balloon?.out && (P === 'idle' || P === 'walk' || P === 'run' || P === 'sit')) tg = balloonHand(this); // 🎈
      if (this.pet?.out && (P === 'idle' || P === 'walk' || P === 'run' || P === 'sit')) tg = petHand(i); // 🐣 兩隻手抱著小雞
      // 💖 愛心魔法少女：胸前蝴蝶結很大，釣魚、烤棉花糖、騎車、蓋毯子時手往兩邊讓開，不插進蝴蝶結
      if (this._bigBow && BOW_ASIDE.has(P)) tg = (this._mgTg ??= new THREE.Vector3()).set(i ? Math.max(tg.x, 0.215) : -0.235, tg.y - 0.02, tg.z + 0.02);
      // 📦 紙箱身體：手要在箱子外面（本來在肚子兩邊，會被箱子蓋住）
      if (this._boxB && tg.y < BODY_BOX.y + 0.28 && Math.abs(tg.x) < 0.45 && tg.z < 0.43) {
        const front = tg.z > 0.2;
        tg = (this._mgTg ??= new THREE.Vector3()).set(front ? tg.x : i ? 0.45 : -0.45, tg.y, front ? 0.44 : tg.z);
      }
      // 🧜‍♀️ 魚鱗裙比較蓬：手放在裙子外面
      if (this.merm && tg.y < 0.64 && Math.abs(tg.x) < 0.37) {
        const front = Math.abs(tg.x) < 0.24 || tg.z >= 0.22; // 拿東西時手在貝殼前面，不然在裙子兩邊
        tg = (this._mgTg ??= new THREE.Vector3()).set(front ? tg.x : i ? 0.37 : -0.37, front ? tg.y : tg.y + 0.03, front ? Math.max(tg.z, 0.4) : tg.z);
      }
      // 🎨 背心、吊帶褲比較厚：垂著的手往外一點，不然埋在衣服裡看不到（作者：衣服要看得到手）
      if (this._thick && tg.y < 0.55 && tg.z < 0.24 && Math.abs(tg.x) < 0.335) tg = (this._mgTg ??= new THREE.Vector3()).set(i ? 0.335 : -0.335, tg.y + 0.035, Math.max(tg.z, 0.12));
      // 📦 頭套：跳舞、舉高時手在頭箱外面（比在臉前面的不用動，從電視窗看得到）
      if (this._boxH && tg.y >= 0.55 && tg.y < 1.3 && tg.z < 0.22 && Math.abs(tg.x) < 0.54) tg = (this._mgTg ??= new THREE.Vector3()).set(i ? 0.54 : -0.54, tg.y, tg.z);
      a.position.lerp(tg, P === 'throw' ? 1 - Math.exp(-20 * dt) : k);
      // 🧥 12/23 作者「這是袖子跑到臉上嗎」：手舉起來時，袖子從肩膀接到手腕、貼著手，手掌露在外面（原本袖子永遠朝下，舉手就整隻手包在袖子裡）
      const slv = this.outfit?.sleeves?.[i];
      if (slv) {
        const b = (slv.userData.base ??= slv.scale.clone());
        // 舉高、或往旁邊平伸（跳舞）才算；平常垂著、拿提包照舊
        const side = Math.min(1, Math.max(0, (Math.abs(a.position.x) - 0.32) / 0.04)) * Math.min(1, Math.max(0, (a.position.y - 0.4) / 0.04));
        // 🎀 泡泡短袖：手伸到胸前（釣魚、烤棉花糖）時，袖子留在肩膀那邊，不跟著擠到蝴蝶結上
        const front = slv.userData.puff ? Math.min(1, Math.max(0, (a.position.z - 0.16) / 0.08)) : 0;
        const up = Math.min(1, Math.max(0, (a.position.y - 0.47) / 0.07, side, front));
        if (up) {
          const cuff = slv.userData.cuff ?? (slv.userData.wide ? 0.1 : 0.039); // 袖口離手的中心多遠（漢服寬袖比較長）
          const d = SLEEVE_D.set(a.position.x - (i ? 0.24 : -0.24), a.position.y - 0.45, a.position.z - 0.1);
          const st = Math.min(2.4, Math.max(0.8, d.length() / (cuff + (slv.userData.top ?? 0.094))));
          d.normalize();
          slv.quaternion.setFromUnitVectors(DOWN, d).slerp(NO_TURN, 1 - up);
          slv.position.copy(d).multiplyScalar(-(cuff * st - 0.004) * up);
          const w = 1 - (slv.userData.wide ? 0.36 : 0.17) * up;
          slv.scale.set(b.x * w, b.y * (1 + (st - 1) * up), b.z * w);
        } else if (slv.position.y || slv.scale.x !== b.x) {
          slv.quaternion.identity();
          slv.position.set(0, 0, 0);
          slv.scale.copy(b);
        }
      }
    });
    // 🛏️ 躺平：整個人往後倒，頭朝後面（床頭）
    const lie = P === 'sleep';
    this.root.rotation.x += ((lie ? -Math.PI / 2 : 0) - this.root.rotation.x) * k;
    const riding = P === 'ride' || P === 'pillion'; // 🚲 後座也坐高一點
    this._baseY = (this._baseY ?? this.root.position.y) + ((lie ? 0.2 : riding ? 0.4 : 0) - (this._baseY ?? this.root.position.y)) * k;
    // 🧧 作者 12/2：搶松果時小跳一下（hop() 開始，0.35 秒）
    let hopY = 0;
    if (this._hopT > 0) {
      this._hopT = Math.max(0, this._hopT - dt);
      hopY = Math.sin((1 - this._hopT / 0.35) * Math.PI) * 0.22;
      // 手舉起來一點；🥧 12/31 作者「手往上飛、盤子不動」：端著烤盤、拿平底鍋時不甩手，跟著盤子一起跳
      if (!this._stir) for (const a of this.arms) a.position.y += hopY * 0.8;
    }
    this.root.position.y = this._baseY + hopY + (this._flyLift ?? 0); // 🦋 變蝴蝶時離地一點點
    // 🪄 魔法裝：飄起來、轉圈（坐著就只舉手，腳才不會穿過木頭）
    if (this.magic) {
      this.root.position.y += sitting ? 0 : this.magic.lift;
      this.root.rotation.y = sitting ? 0 : this.magic.spin;
      this._mgOn = true;
    } else if (this._mgOn) (this.root.rotation.y = 0), (this._mgOn = false);
    if (this._rainOn && this.rainT == null && this.twirlT == null) (this.root.rotation.y = 0), (this._rainOn = false); // 🌧️ 雨中跳舞轉到一半停下來
    if (P === 'ride') {
      // 踩腳踏車：腳一上一下（手握把手在上面的姿勢裡）；🐛 12/22 後座不踩（別人畫面裡後座的人在移動，腳會跟著踩）
      // 👗 12/24 作者回報「裙子與腳會干涉」：腳放低到踏板的位置，不要縮在肚子前面
      // 🚲 12/28 新腳踏車：腳踩在踏板上跟著轉，輪子照實際速度轉（用累加的，忽快忽慢也不會跳）
      const v = Math.min(speed, 8);
      this._pedal = (this._pedal ?? 0) + dt * Math.min(9, v * 3);
      this._wheel = (this._wheel ?? 0) + (dt * v) / 0.232;
      this.bike?.userData.ride(this._wheel, this._pedal);
      this.feet.forEach((f, i) => {
        const [fy, fz] = rideFoot(i, this._pedal);
        f.position.y = fy - 0.4;
        f.position.z = fz;
      });
    }

    // 眨眼（裹毯時閉眼）：直接換成閉眼貼圖
    this._blinkTimer -= dt;
    let closed = eyesOpen < 0.5;
    if (!closed && this._blinkTimer < 0) {
      closed = true;
      if (this._blinkTimer < -0.13) this._blinkTimer = 2.5 + Math.random() * 3.5;
    }
    if (closed !== this.eyesClosed) {
      this.eyesClosed = closed;
      this.faceMat.map = closed ? this.faceTextures.closed : this.faceTextures.open;
    }

    // 偶爾抖耳朵
    this._earTimer -= dt;
    const twitch = this._earTimer < 0 ? Math.sin(-this._earTimer * 40) * 0.25 : 0;
    if (this._earTimer < -0.3) this._earTimer = 3 + Math.random() * 5;
    this.ears[1].rotation.z = this.ears[1].userData.baseZ + twitch;

    // 頭上的小花跟著動作輕輕搖晃（走路時晃得比較大，像被風吹）
    if (this.accessory) {
      const walk = moving ? Math.sin(this._walkPhase) * 0.28 : 0;
      this.accessory.rotation.z = -0.25 + Math.sin(t * 2.4) * 0.1 + walk;
      this.accessory.rotation.x += ((moving ? -0.3 : 0) + Math.sin(t * 1.7) * 0.05 - this.accessory.rotation.x) * k;
    }
  }
}
