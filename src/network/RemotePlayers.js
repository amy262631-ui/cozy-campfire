import { AUTHOR_MARK } from '../game/nameRules.js';
import { fireSeatY } from '../rooms/fireSeats.js';
import { HELD_AQUA } from '../game/octopus.js';
import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { spawnHuu, huuWait } from '../fx/huuBubble.js';
import { STONE_FLAG } from '../rooms/cairns.js';
import { ProceduralFox } from '../player/characters/ProceduralFox.js';
import { lerpAngle } from '../player/Player.js';
import { unpackFish } from '../fishing/fishData.js';
import { outfitOfCode, okC } from '../game/outfits.js';
import { kiteOff } from '../player/kite.js';
import { balloonOff } from '../player/balloon.js';
import { RP_OUTFIT } from '../game/redpack.js';
import { SpiritFollower } from '../player/spiritFollower.js';
import { buildMerchantCart } from '../rooms/merchantCart.js';
import { makeTitledTag } from './nameTag.js';
import { measureRich, fillRich } from '../game/canvasText.js'; // 🔤 12/10 名字裡的 🪄🔥✨ 另外量

/** 線上同步的造型代號 [頭, 背, 脖子] → { head, back, neck } */
export const wearOfCodes = (ot, oc) => {
  const w = {};
  const list = Array.isArray(ot) ? ot : [];
  for (let i = 0; i < list.length; i++) {
    const o = outfitOfCode(list[i]);
    const c = Array.isArray(oc) ? oc[i] | 0 : 0; // 🎨 12/18 換色：第幾色（跟 ot 同順序）
    if (o) w[o.slot] = c > 0 && okC(o, c) ? `${o.id}~${c}` : o.id;
  }
  return w;
};

const POS_SMOOTH = 10; // 位置插值係數（越大越貼近最新位置，越小越平滑）
const ROT_SMOOTH = 10;
const HAND_GAP = 0.8; // 🤝 牽著手前後離多遠（跟 ui/HandHold.js 的 GAP 一樣）
const SNAP_DIST = 4; // 一次跳太遠（例如重連）就直接瞬移

/** 遠端玩家的動作狀態 → 角色姿勢 */
const POSE_OF = {
  addWood: 'throw', roast: 'roast', eat: 'eat', ride: 'ride', blanket: 'blanket', stargaze: 'lookUp', fish: 'roast', reel: 'reel', showFish: 'showOff', shrimp: 'roast', octo: 'reel', // 🎣 1/15 釣蝦、🐙 1/8 拉章魚壺
  drive: 'drive', carpool: 'sit', // 🚙 12/28 開車、坐車
  pillion: 'pillion', // 🚲 12/21 坐後座
  tug: 'tug', tugPull: 'tugPull', tugDrag: 'tugDrag', squid: 'squid', squidReel: 'squidReel', squidLunge: 'squidLunge', octoShow: 'showOff', // 🐙🦑 12/21 拔河、夜釣、舉起來
  wave: 'wave', salute: 'salute', bye: 'bye', pray: 'pray', wish: 'pray', dance: 'dance', clap: 'clap', jump: 'jump', heart: 'heart', bow: 'bow', think: 'think', cry: 'cry', // 表情動作
  pick: 'pick', catch: 'catch', plant: 'plant', water: 'water', // 採摘、揮網、種菜、澆水
  shake: 'shake', // 🌳 搖樹
  snow: 'snow', snowCheer: 'snowCheer', // ⛄ 12/21 堆雪人
  shuck: 'shuck', rake: 'rake', // 🦪 12/18 潮間帶：撬牡蠣、挖貝
  paste: 'paste', // 🍢 12/19 打魚漿：抱碗擠魚丸
  sofa: 'sit', sleep: 'sleep', // 🛋️ 坐沙發、躺床
  bounce: 'bounce', // 🛏️ 彈簧床
  piano: 'piano', // 🎹 彈鋼琴
  boat: 'sit', // ⛵ 坐在船上
};

export function makeNameTag(name, npc = false, ti = '') {
  if (ti) return makeTitledTag(name, ti, npc); // 🏅 12/7 稱號：名牌上面多一條緞帶（src/network/nameTag.js）
  const c = document.createElement('canvas');
  const g = c.getContext('2d');
  const font = '600 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
  g.font = font;
  const w = Math.ceil(measureRich(g, name, font)) + 40;
  c.width = w;
  c.height = 56;
  g.font = font;
  g.fillStyle = npc ? 'rgba(40, 70, 45, 0.7)' : 'rgba(15, 18, 30, 0.55)';
  g.beginPath();
  g.roundRect(0, 4, w, 48, 24);
  g.fill();
  g.fillStyle = npc ? '#d8f5c8' : '#fff3e0';
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  fillRich(g, name, w / 2, 29, font);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const sprite = new THREE.Sprite(
    // 11/12：名字一律畫在最上層（不會被帽子、假髮、前面的人、釣竿擋住）
    new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }),
  );
  const h = 0.2;
  sprite.scale.set((h * w) / 56, h, 1);
  sprite.renderOrder = 10;
  return sprite;
}

/** 營地居民的名字（伺服器傳中文，這裡換成玩家選的語言） */
const NPC_NAMES = {
  撿柴的小橡: t('撿柴的小橡'),
  釣魚的阿樂: t('釣魚的阿樂'),
  愛睡的布丁: t('愛睡的布丁'),
  樹屋的咪咪: t('樹屋的咪咪'),
  看星星的露露: t('看星星的露露'),
  守林人阿松: t('守林人阿松'),
};
const npcName = (name) => {
  const raw = String(name).replace(/^🏕️\s*/, '');
  return `🏕️ ${NPC_NAMES[raw] ?? raw}`;
};

class RemotePlayer {
  constructor({ id, name, fur, sp = 0, tl = '', er = '', rw = 0, ot = null, oc = null, pb = 0, rd = '', s, npc = false, mc = 0, rp = 0, rpd = 0, ti = '', wk = 0, ow = 0, eg = 0, nys = 0, gd = 0, bg = null, pt = null }) {
    this.id = id;
    this.npc = npc; // 營地居民（電腦角色）
    this.mc = !!mc; // 🛒 熊老闆（收購商）
    this.name = name;
    this.character = new ProceduralFox({ fur, species: sp, tail: tl, ears: er });
    this.character.inWorld = true; // 🪁 魚風箏會飛起來
    this.character.setOutfit(wearOfCodes(ot, oc)); // 造型（帽子、背包、圍巾）；🎨 oc＝換色
    this.character.setAccessory(rw); // 贊助者的小花
    if (rd) this.character.setRodSkin(rd); // 🎄 釣竿皮膚
    this.group = new THREE.Group();
    this.group.add(this.character.root);
    if (this.mc) this.group.add(buildMerchantCart()); // 🛒 小攤車

    // 🔥 營火月票的支持者：名字前面一個小營火
    this._tagText = gd ? `🧧 ${t('財神熊老闆')}` : mc ? `🛒 ${t('熊老闆')}・${t('收購中')}` : npc ? npcName(name) : pb === 9 ? `${AUTHOR_MARK} ${name}` : pb === 2 ? `✨ ${name}` : pb ? `🔥 ${name}` : name; // 月票徽章：🔥 小營火、✨ 星空
    if (wk) this._tagText = `🏆 ${this._tagText}`; // 🏆 上週最大魚前 3 名（作者 12/2）
    this._ti = ti || ''; // 🏅 12/7 戴的稱號
    this.tag = makeNameTag(rpd ? `🧧 ${this._tagText}` : this._tagText, npc, this._ti);
    this._rpd = !!rpd;
    this.eg = eg || 0; // 🥚 解鎖的彩蛋特效（1 跳舞舞台燈、2 鞠躬花瓣）
    this.ow = ow || 0; // ♨️ 剛泡完湯：身上冒熱氣到幾點
    this.nys = nys || 0; // 🎇 12/6 跨年：手上拿著仙女棒
    this.rpUntil = rp || 0; // 🧧 撒松果：金冠戴到幾點
    if (this.rpUntil > Date.now()) this.character.setTempHead(RP_OUTFIT);
    this.pt = pt; // 🦜 [哪一種, 站哪裡, 親密等級, 句子]
    if (pt) this.character.setParrot(pt);
    this.tagBase = this.#headTop();
    if (bg) this.character.setBugOn(bg); // 🦋 停在身上的蟲
    this.tag.position.y = this.tagBase;
    this.group.add(this.tag);

    this.target = { x: 0, z: 0, ry: 0, a: 'idle', d: 0, e: 0 };
    this.pos = new THREE.Vector3();
    this.ry = 0;
    this.speed = 0;
    this.state = 'idle';
    this.stateTime = 0;
    this._zzzTimer = 0.6;
    this.setState(s, true);
  }

  /** 🧧 撒了松果：今天名字前 🧧、頭上戴金冠到 until */
  setRedPack(until, day, ti) {
    this.rpUntil = until || 0;
    this.character.setTempHead(this.rpUntil > Date.now() ? RP_OUTFIT : null);
    if ((day && !this._rpd) || (ti != null && ti !== this._ti)) {
      this._rpd ||= !!day;
      if (ti != null) this._ti = ti;
      const old = this.tag;
      this.tag = makeNameTag(this._rpd ? `🧧 ${this._tagText}` : this._tagText, this.npc, this._ti);
      this.group.remove(old);
      old.material?.map?.dispose();
      old.material?.dispose();
      this.group.add(this.tag);
    }
    this.refreshTag();
    this.tag.position.y = this.tagBase;
  }

  /** 名字放多高：頭頂（含帽子、假髮）再高一點，最低 1.55（戴高帽子時名字跟著往上，不會被擋住） */
  #headTop() {
    // 只算看得到的東西（釣竿、木柴這些沒拿出來的道具不算）
    const box = new THREE.Box3();
    const tmp = new THREE.Box3();
    this.character.root.updateWorldMatrix(true, true);
    const walk = (o) => {
      if (!o.visible) return;
      if (o.isMesh && o.geometry) {
        if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
        tmp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
        box.union(tmp);
      }
      for (const c of o.children) walk(c);
    };
    walk(this.character.root);
    this.group.updateWorldMatrix(true, false);
    const gy = this.group.getWorldPosition(new THREE.Vector3()).y;
    const sc = this.group.scale.y || 1;
    if (!Number.isFinite(box.max.y)) return 1.55;
    return Math.max(1.55, (box.max.y - gy) / sc + 0.16);
  }
  /** 換了造型：名字高度重算 */
  refreshTag() {
    this.tagBase = this.#headTop();
  }

  setState(s, snap = false) {
    if (!Array.isArray(s)) return;
    const [x, z, ry, a, d, e = 0, zz = 0] = s;
    const t = this.target;
    Object.assign(t, { x, z, ry, a, d, e, zz });
    if (snap || Math.hypot(x - this.pos.x, z - this.pos.z) > SNAP_DIST) {
      this.pos.set(x, 0, z);
      this.ry = ry;
    }
  }

  /**
   * 🤝 12/27 被牽著的人（作者「中間隔一段距離」）：網路會慢半拍，照網路的位置畫會落在 2 公尺外
   *   → 每支手機自己把他畫在前面那個人旁邊、像繩子一樣跟著；停下來才慢慢回到他真正站的位置
   */
  #rope(dt, px, pz) {
    const t = this.target;
    const f = this.hd && (t.a === 'idle' || t.a === 'walk' || t.a === 'run') ? RemotePlayers.handFront?.(this.hd) : null;
    let dx = f ? f.x - px : 99;
    let dz = f ? f.z - pz : 0;
    let d = Math.hypot(dx, dz);
    if (d > 7) return void (this.hl = 0); // 沒牽手、剛換地圖還沒站好
    this.hl = Math.max(HAND_GAP, Math.min(this.hl || d, d) - dt * 4); // 剛牽上：慢慢靠近，不要一下跳過去
    if (f.speed < 0.4) {
      const k = 1 - Math.exp(-3 * dt);
      px += (t.x - px) * k;
      pz += (t.z - pz) * k;
      dx = f.x - px;
      dz = f.z - pz;
      d = Math.hypot(dx, dz);
    } else if (d > HAND_GAP * 0.9) this.ry = lerpAngle(this.ry, Math.atan2(dx, dz), 1 - Math.exp(-ROT_SMOOTH * dt));
    const m = d > this.hl ? (d - this.hl) / d : 0;
    this.pos.x = px + dx * m;
    this.pos.z = pz + dz * m;
  }

  /** far：離鏡頭很遠（看不清楚）→ 骨架／姿勢動畫降到每秒約 10 次（施工區 19：遠處的人不用每幀算） */
  update(dt, elapsed, zzz, far = false) {
    if (this.rpUntil && this.rpUntil < Date.now()) this.setRedPack(0, false); // 🧧 1 小時到了，冠拿掉
    const t = this.target;
    const prevX = this.pos.x;
    const prevZ = this.pos.z;
    const k = 1 - Math.exp(-POS_SMOOTH * dt);
    this.pos.x += (t.x - this.pos.x) * k;
    this.pos.z += (t.z - this.pos.z) * k;
    this.ry = lerpAngle(this.ry, t.ry, 1 - Math.exp(-ROT_SMOOTH * dt));
    // 🚲 12/22 坐後座的人：直接黏在旁邊騎車的人後座（各自用網路位置慢慢移，後座會慢半拍飄在後面像放風箏）
    if (t.a === 'pillion') {
      const r = RemotePlayers.riderNear?.(this);
      if (r) {
        this.pos.x = r.x - Math.sin(r.ry) * 0.42;
        this.pos.z = r.z - Math.cos(r.ry) * 0.42;
        this.ry = r.ry + Math.PI / 2;
      }
    }
    if (t.a === 'carpool') {
      const c = RemotePlayers.carOf?.(this); // 🚙 坐在誰的車上
      if (c) (this.pos.x = c.x), (this.pos.z = c.z), (this.ry = c.ry);
    }
    this.#rope(dt, prevX, prevZ);

    // 用實際位移估算速度，讓走路動畫的快慢自然
    const v = dt > 0 ? Math.hypot(this.pos.x - prevX, this.pos.z - prevZ) / dt : 0;
    this.speed += (v - this.speed) * (1 - Math.exp(-8 * dt));

    if (t.a !== this.state) {
      this.state = t.a;
      this.stateTime = 0;
      if (this.eg) RemotePlayers.onEmote?.(this, t.a); // 🥚 有解鎖彩蛋的人跳舞、鞠躬：播特效
      RemotePlayers.onState?.(this, t.a); // 👯 12/12 雙人動作彩蛋（social/pairEmotes.js）
    }
    this.stateTime += dt;

    const c = this.character;
    const locomotion = this.speed < 0.3 ? 'idle' : t.a === 'run' ? 'run' : 'walk';
    const onBoat = boatFn?.(this.id) ?? null; // ⛵ 在船上：坐在船的座位上（位置跟著船，不跟著他自己送的）
    const kot = t.a === 'sofa' && !onBoat && !!heightFn?.kotatsu?.(this.pos.x, this.pos.z, this._y ?? 0); // ♨️ 1/15 坐在暖桌：縮在棉被裡、偶爾「呼～」
    c.setPose(onBoat && (t.a === 'idle' || t.a === 'walk' || t.a === 'run') ? 'sit' : kot ? 'kotatsu' : t.a === 'sofa' && !onBoat && heightFn?.shower?.(this.pos.x, this.pos.z, this._y ?? 0) ? 'idle' : (POSE_OF[t.a] ?? locomotion));
    if (!kot) this._huuT = 3;
    else if ((this._huuT = (this._huuT ?? 3) - dt) <= 0) {
      this._huuT = huuWait();
      spawnHuu(zzz, c.getHeadWorldPosition((this._hv ??= new THREE.Vector3())));
    }
    c.setProp('stick', t.a === 'roast');
    c.setProp('blanket', t.a === 'blanket');
    c.setProp('rod', t.a === 'fish' || t.a === 'reel' || t.a === 'shrimp' || t.a.startsWith?.('squid'));
    c.setProp?.('bike', t.a === 'ride'); // 🚲 騎門口的腳踏車
    // 舉著魚：坐著炫耀（showFish），或舉著魚到處走（走路、站著時也帶著魚的代碼）
    const aq = t.a === 'octoShow' ? HELD_AQUA[t.e] : null; // 🐙🦑 12/21 舉著章魚、小管
    if (aq) c.setHeldAqua?.(aq[0], aq[1].color);
    const holdsFish = !!aq || (!!t.e && t.e !== STONE_FLAG);
    if (holdsFish && !aq) {
      const { index, size, shiny } = unpackFish(t.e);
      c.setHeldFish?.(index, size, shiny);
    }
    c.setProp('fish', holdsFish);
    c.setProp('stone', t.a !== 'showFish' && t.e === STONE_FLAG); // 頭上頂著石頭
    c.setProp('log', t.a === 'addWood' && this.stateTime < 0.95);
    if (t.a === 'roast') c.stick.setDoneness(t.d);
    if (t.a === 'eat' && this._eatD !== t.d) {
      this._eatD = t.d;
      c.setEat?.(t.d); // 🍡 依熟度的吃東西反應
    }
    if (t.a !== 'eat') this._eatD = null;
    this._animAcc = (this._animAcc ?? 0) + dt;
    if (!far || this._animAcc >= 0.1) {
      c.update(this._animAcc, elapsed, this.speed);
      this._animAcc = 0;
    }

    c.doze = !!t.zz && t.a !== 'blanket' && t.a !== 'sleep'; // 😴 坐著、釣魚時打瞌睡
    if (t.a === 'blanket' || t.zz) {
      this._zzzTimer -= dt;
      if (this._zzzTimer <= 0) {
        this._zzzTimer = 1.1 + Math.random() * 0.4;
        zzz?.spawn(c.getHeadWorldPosition((this._zv ??= new THREE.Vector3())));
      }
    } else {
      this._zzzTimer = 0.6;
    }

    // 裹毯時名牌稍微低一點
    const lift = (this.poopUntil > Date.now() ? 0.3 : 0) + (this.tagUp ?? 0); // 💩 頭上有便便：名牌往上讓開
    this.tag.visible = t.a !== 'showFish'; // 🎣 12/28 玩家建議：舉魚的時候名字先藏，才看得到魚
    this.tag.position.y += ((t.a === 'blanket' ? this.tagBase - 0.1 : this.tagBase) + lift - this.tag.position.y) * k;

    this.group.position.copy(this.pos);
    // 🏡 小木屋的樓梯、二樓：用目前房間的高度規則算（伺服器只傳平面位置）
    if (heightFn) {
      this._y = heightFn(this.pos.x, this.pos.z, this._y ?? 0);
      const a = this.target?.a;
      const sy = heightFn.seat && ['sofa', 'eat', 'sleep', 'bounce', 'piano'].includes(a) ? heightFn.seat(this.pos.x, this.pos.z, this._y) : null; // 🪑 跟對方自己畫面一樣的家具高度
      this.group.position.y = sy ?? this._y + (a === 'sleep' ? 0.26 : a === 'sofa' ? 0.2 : 0);
    } else {
      this._y = 0;
      // 🪵 營火旁的圓木：別人坐著也要抬到木頭上面（作者 11/14：別人坐下會陷進木頭裡）
      if (fireSeatsOn && FIRE_SIT.has(this.target?.a)) {
        const y = fireSeatY(this.pos.x, this.pos.z);
        if (y != null) this.group.position.y = y;
      }
    }
    // 🪢 坐在會盪的鞦韆上（樹屋鞦韆）：跟著鞦韆一起盪（位置由房間算，盪的力道＝對方選的段數）
    if (spotFn && this.target?.a === 'sofa') {
      const s = spotFn(this.pos.x, this.pos.z, this.target.d ?? 0);
      if (s) this.group.position.copy(s);
      if (s?.ry != null) this.ry = s.ry; // 🎠 臉跟著木馬轉
    }
    if (onBoat) {
      this.group.position.set(onBoat.x, onBoat.y, onBoat.z);
      if (t.a === 'boat' || t.a === 'idle' || t.a === 'walk' || t.a === 'run') this.ry = onBoat.ry;
    }
    this.group.rotation.y = this.ry;
  }

  dispose() {
    kiteOff(this.character); // 🪁
    balloonOff(this.character); // 🎈
    this.tag.material.map.dispose();
    this.tag.material.dispose();
    this.group.traverse((o) => {
      if (o.isMesh && !o.userData.shared) o.geometry.dispose(); // 🛒 熊老闆的小攤車是共用的形狀，不丟
    });
  }
}

const SIT_STATES = new Set(['sofa', 'eat', 'sit', 'fish', 'reel', 'roast', 'showFish', 'swing', 'drive', 'carpool']);
/** 管理所有遠端玩家：加入、離開、狀態更新、碰撞資料 */
/** 目前房間的地面高度（小木屋才有）；null＝平地 */
let heightFn = null;
let spotFn = null;
let boatFn = null;
/** ⛵ 湖上的船：回傳某個人在船上該坐的位置（不在船上 null） */
export const setRemoteBoat = (fn) => {
  boatFn = fn;
};
/** 房間給的「會動的座位」：回傳那個人現在該在的位置（沒有就 null） */
export const setRemoteSpot = (fn) => {
  spotFn = fn;
};
/** 現在在中央營火（有圓木座位）的房間 */
let fireSeatsOn = false;
const FIRE_SIT = new Set(['sofa', 'roast', 'eat', 'addWood', 'blanket']);
export const setRemoteFireSeats = (on) => {
  fireSeatsOn = on;
};
export const setRemoteHeight = (fn) => {
  heightFn = fn;
};
/** 角色大小（帳篷裡縮小一點，家具比例才對） */
let charScale = 1;
export const setCharScale = (s, remotes) => {
  charScale = s;
  for (const p of remotes?.players?.values?.() ?? []) p.group.scale.setScalar(s);
};

export class RemotePlayers {
  constructor(scene, zzz) {
    this.scene = scene;
    this.zzz = zzz;
    /** @type {Map<string, RemotePlayer>} */
    this.players = new Map();
  }

  /** 真人玩家數（不含營地居民） */
  get count() {
    let n = 0;
    for (const p of this.players.values()) if (!p.npc) n++;
    return n;
  }

  isNpc(id) {
    return !!this.players.get(id)?.npc;
  }

  add(info) {
    if (this.players.has(info.id)) this.remove(info.id);
    const p = new RemotePlayer(info);
    p.group.scale.setScalar(charScale);
    // ✨ 小精靈（營地居民沒有）
    if (!p.npc) {
      p.spirit = new SpiritFollower(this.scene);
      p.spirit.setCode(info.sr);
      p.spirit.setName(info.sn);
      p.spk = info.spk; // ✨ 主人的小精靈正在玩哪件精靈家具（main.js 每幀對上）
    }
    this.players.set(info.id, p);
    p.hd = info.hd ?? null; // 🤝 牽著前面的誰
    this.scene.add(p.group);
    return p;
  }

  remove(id) {
    const p = this.players.get(id);
    p?.spirit?.playAt?.done?.();
    if (!p) return null;
    this.scene.remove(p.group);
    p.spirit?.dispose();
    p.dispose();
    this.players.delete(id);
    return p;
  }

  /** 斷線重連後用伺服器給的完整名單重建 */
  reset(list) {
    for (const id of [...this.players.keys()]) this.remove(id);
    for (const info of list) this.add(info);
  }

  applyStates(batch, selfId) {
    for (const [id, s] of Object.entries(batch)) {
      if (id === selfId) continue;
      this.players.get(id)?.setState(s);
    }
  }

  get(id) {
    return this.players.get(id);
  }

  /** 🎄 別人換了釣竿皮膚 */
  setRodSkin(id, rd) {
    this.players.get(id)?.character.setRodSkin(rd || '');
  }

  /** 🧧 別人撒了松果 */
  setRedPack(id, until, day, ti) {
    this.players.get(id)?.setRedPack(until, day, ti);
  }

  /** 🏅 別人換了稱號（'' ＝拿掉） */
  setTitle(id, ti) {
    const p = this.players.get(id);
    if (p) p.setRedPack(p.rpUntil, false, ti ?? '');
  }

  /** 別人換了造型 */
  setOutfit(id, ot, oc) {
    const p = this.players.get(id);
    p?.character.setOutfit(wearOfCodes(ot, oc));
    p?.refreshTag();
  }

  /** ✨ 別人的小精靈換了樣子 */
  /** 🦜 別人的鸚鵡：換一隻、換位置、學了新的話 */
  setParrot(id, pt) {
    const r = this.players.get(id);
    if (!r) return;
    r.pt = pt ?? null;
    r.character.setParrot(r.pt);
    r.refreshTag();
  }
  setSpirit(id, sr, sn) {
    const sp = this.players.get(id)?.spirit;
    sp?.setCode(sr);
    sp?.setName(sn);
  }
  /** 點到別人的小精靈（回傳那隻）：螢幕座標 x, y 附近 r 像素內最近的 */
  spiritAt(x, y, camera, w, h, r = 48) {
    let best = null;
    let bd = r;
    for (const p of this.players.values()) {
      const q = p.spirit?.screenPos(camera, w, h);
      if (!q) continue;
      const d = Math.hypot(q.x - x, q.y - y);
      if (d < bd) [best, bd] = [p.spirit, d];
    }
    return best;
  }
  spiritReact(id, face, sec, opts) {
    this.players.get(id)?.spirit?.react(face, sec, opts);
  }

  /** env：{ cam 鏡頭位置, night, party(x, z) 營火時間在營火旁 } */
  update(dt, elapsed, env = {}) {
    // 👕 作者 12/3：開衣櫃時，擋在鏡頭和自己中間的玩家（例如坐在營火對面一圈的人）、貼在旁邊的人先藏起來
    const hn = this.hideNear;
    const hc = this.hideCam;
    const segD = (x, z) => {
      if (!hc) return Infinity;
      const vx = hc.x - hn.x;
      const vz = hc.z - hn.z;
      const L = vx * vx + vz * vz || 1;
      const k = Math.max(0, Math.min(1.3, ((x - hn.x) * vx + (z - hn.z) * vz) / L)); // 鏡頭後面一點點也算
      return Math.hypot(x - (hn.x + vx * k), z - (hn.z + vz * k));
    };
    const cam = env.cam;
    for (const p of this.players.values()) {
      // ⚡ 施工區 19：離鏡頭 30 公尺以外、或被藏起來的人，動作降頻
      const far = !p.group.visible || (!!cam && (p.pos.x - cam.x) ** 2 + (p.pos.z - cam.z) ** 2 > 900);
      p.update(dt, elapsed, this.zzz, far);
      const hide = !!hn && (Math.hypot(p.pos.x - hn.x, p.pos.z - hn.z) < 2 || segD(p.pos.x, p.pos.z) < 1.4);
      if (p.group.visible === hide) p.group.visible = !hide;
      if (p.spirit?.obj && p.spirit.obj.visible === hide) p.spirit.obj.visible = !hide;
      if (!p.spirit?.obj) continue;
      const a = p.target.a;
      const g = p.group.position;
      p.spirit.near = !!env.me && Math.hypot(g.x - env.me.x, g.z - env.me.z) < 3; // 靠近才顯示名字
      p.spirit.update(dt, { x: g.x, y: g.y, z: g.z, ry: p.ry, scale: p.group.scale.x, speed: p.speed, state: a === 'sleep' || a === 'blanket' ? 'sleep' : SIT_STATES.has(a) ? 'sit' : 'idle', cam: env.cam, night: env.night, party: env.party?.(g.x, g.z) });
    }
  }

  /** 讓本地玩家不會跟其他小動物重疊（輕微推開） */
  /** 某個位置附近有沒有其他玩家（營火圓木有沒有人坐） */
  /** 附近有沒有人坐著（鞦韆、搖椅會不會搖） */
  anySeatedNear(x, z, r) {
    for (const p of this.players.values()) if (['sofa', 'eat', 'sleep', 'bounce'].includes(p.state) && Math.hypot(p.pos.x - x, p.pos.z - z) < r) return true;
    return false;
  }

  /** 🛏️ 床上有沒有人躺（只算躺著的，站在床邊的不算；樓上樓下分開） */
  anyLying(x, z, y, r) {
    for (const p of this.players.values()) if (p.state === 'sleep' && Math.hypot(p.pos.x - x, p.pos.z - z) < r && Math.abs((p._y ?? y) - y) < 1.2) return true;
    return false;
  }

  anyNear(x, z, r) {
    for (const p of this.players.values()) if (Math.hypot(p.pos.x - x, p.pos.z - z) < r) return true;
    return false;
  }

  pushOut(pos, radius) {
    for (const p of this.players.values()) {
      if (p.npc || p.noPush) continue; // 營地居民會自己讓路，不推人；🤝 牽著手的人不互推
      if (p.state === 'pillion' || p.state === 'ride' || p.state === 'drive' || p.state === 'carpool') continue; // 🚲 12/22 雙載：後座跟騎車的人貼在一起，不要互相推（會一直閃、撞來撞去）
      const dx = pos.x - p.pos.x;
      const dz = pos.z - p.pos.z;
      const min = radius + 0.3;
      const d2 = dx * dx + dz * dz;
      if (d2 > 0.0001 && d2 < min * min) {
        const d = Math.sqrt(d2);
        const push = (min - d) / d;
        pos.x += dx * push;
        pos.z += dz * push;
      }
    }
  }
}
