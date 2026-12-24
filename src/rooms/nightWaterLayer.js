import * as THREE from 'three';
import { AQUA_BY_ID, NW_NEAR, nightDayOpen } from '../game/aquatic.js';
import { buildAquaCreature, buildNightHalo } from './aquaModels.js';
import { bedY } from './lakeWade.js';
import { t } from '../i18n/i18n.js';
import { makeSign } from './shared.js';

/**
 * 🔦 夜間照水（12/11；12/25 開，規則在 game/aquatic.js、伺服器 handlers/nightWater.js）
 *   伺服器廣播 'nightWater' { on, list: [[k, id, x, z]] } → setList
 *   螃蟹在岸邊沙地左右橫著走、水母在水面下一縮一放地飄；底下都有一圈淡淡的光
 *   🔦 手電筒（作者 12/11「自己有動作打開照明，增加點操作性」）：晚上在湖畔按 E 打開／關掉
 *      沒開：螃蟹水母只有一點點微光，看得出那邊有東西，但撈不到（按 E 會先打開手電筒）
 *      打開：前面照出一道光，照到的螃蟹水母整隻亮起來，才撈得到（不加燈光、不會變卡）
 *      作者 12/12：旁邊的人看得到彼此的光，別人照到的也會亮起來（好看）；但要撈還是要自己的燈照到
 *      setTorches(ids)／setTorch(id, on)：別人的手電筒；remoteOf(id) → { pos, ry }（main 給）
 *   near(pos) → 照得到、最近的一隻 { k, id } 或 null；nearDark(pos) → 附近有但還沒照到
 *   🪼 12/13 list 第 5 個＝有人正在撈（頭上「🪼 撈撈中」牌子，o.held）
 */
const SCALE = 3.2; // 缸裡的小生物放大，湖邊看得清楚
const WHITE = new THREE.Color(0xffffff);

export function createNightWaterLayer(group, waterY) {
  const live = new Map(); // k → { k, id, x, z, obj, halo, born, type }
  let on = false;
  let torchOn = false;
  let me = null; // 自己（update 時更新）：照到哪裡要看面向
  // 手電筒：一圈腳邊的光＋往前一道橢圓的光（裝在一個會跟著轉的小群組裡）
  const makeTorch = (dim = 1) => {
    const g = new THREE.Group();
    const foot = buildNightHalo(0xfff2c8, 1.4, 0.35 * dim);
    const beam = buildNightHalo(0xfff6d8, 1, 0.75 * dim);
    beam.scale.set(1.7, 3, 1); // 平面躺下去以後，y 方向＝往前
    beam.position.z = 1.5;
    g.add(foot, beam);
    g.position.y = 0.08;
    return g;
  };
  const dropTorch = (g) => {
    group.remove(g);
    g.traverse((x) => (x.geometry?.dispose(), x.material?.dispose())); // 光圈貼圖共用，不 dispose
  };
  const torchG = new THREE.Group();
  if (nightDayOpen()) {
    torchG.add(makeTorch());
    torchG.visible = false;
    group.add(torchG);
  }
  const others = new Map(); // 別人的手電筒：socket id → 光（群組）
  let remoteOf = () => null;
  /** 從 (x, z) 面向 r 的手電筒照不照得到這一隻（前方 3 公尺、左右約 50 度內；貼很近也算） */
  const inBeam = (o, x, z, r, strong = false) => {
    const dx = o.obj.position.x - x;
    const dz = o.obj.position.z - z;
    const d = Math.hypot(dx, dz);
    if (d < 0.9) return true;
    if (d > (strong ? 5 : 3.2)) return false; // 🔦 強光手電筒（緣日商店）：照到 5 公尺、比較寬
    return (dx * Math.sin(r) + dz * Math.cos(r)) / d > (strong ? 0.45 : 0.62);
  };
  let strong = false;
  /** 自己的手電筒照到（撈得到） */
  const lit = (o) => torchOn && !!me && inBeam(o, me.position.x, me.position.z, me.rotationY ?? 0, strong);
  /** 誰的燈照到都算（畫面上亮起來） */
  const litAny = (o) => {
    if (lit(o)) return true;
    for (const [id] of others) {
      const rp = remoteOf(id);
      if (rp && inBeam(o, rp.pos.x, rp.pos.z, rp.ry ?? 0)) return true;
    }
    return false;
  };

  /** 🪼 有人正在撈：頭上一塊「撈撈中」牌子 */
  const setHeld = (o, h) => {
    o.held = h;
    if (h && !o.sign) {
      o.sign = makeSign(t('🪼 撈撈中'), { height: 0.24 });
      group.add(o.sign);
    } else if (!h && o.sign) {
      group.remove(o.sign);
      o.sign.material?.map?.dispose();
      o.sign.material?.dispose();
      o.sign.geometry?.dispose();
      o.sign = null;
    }
  };
  const drop = (o) => {
    setHeld(o, false);
    group.remove(o.obj, o.halo);
    for (const m of [o.obj, o.halo])
      m.traverse((x) => {
        x.geometry?.dispose();
        x.material?.dispose(); // 光圈的貼圖共用，不 dispose
      });
    live.delete(o.k);
  };

  return {
    waterY,
    set remoteOf(fn) {
      remoteOf = fn;
    },
    /** 別人開關手電筒 */
    setTorch(id, v) {
      if (v && on && !others.has(id) && torchG.parent) {
        const g = makeTorch(0.75); // 別人的光淡一點，分得出哪個是自己的
        group.add(g);
        others.set(id, g);
      } else if (!v && others.has(id)) dropTorch(others.get(id)), others.delete(id);
    },
    setTorches(ids = []) {
      const want = new Set(ids);
      for (const id of [...others.keys()]) if (!want.has(id)) this.setTorch(id, false);
      for (const id of want) this.setTorch(id, true);
    },
    setList(v) {
      on = !!v?.on;
      if (v?.torches) this.setTorches(on ? v.torches : []);
      const keep = new Set();
      for (const [k, id, x, z, h] of v?.list ?? []) {
        keep.add(k);
        if (live.has(k)) {
          setHeld(live.get(k), !!h);
          continue;
        }
        const it = AQUA_BY_ID[id];
        if (!it) continue;
        const obj = buildAquaCreature(it);
        obj.scale.setScalar(SCALE);
        // 晚上看得到：身體自己微微發光（材質是這一隻自己的，改了不影響缸裡的）
        obj.traverse((m) => m.material?.vertexColors && m.material.color.setScalar(2.4)); // 🦀 新的樣子顏色寫在模型裡：調亮，看得清楚小臉
        obj.traverse((m) => m.material?.emissive && !m.material.vertexColors && m.material.emissiveIntensity < 0.4 && (m.material.emissive.setHex(it.color), (m.material.emissiveIntensity = 0.45)));
        const jelly = it.type === 'jelly';
        obj.position.set(x, jelly ? waterY - 0.2 : 0.05, z);
        obj.rotation.y = (Math.random() - 0.5) * (jelly ? 0.8 : 0.5); // 小臉朝岸上，螃蟹橫著走
        const halo = buildNightHalo(new THREE.Color(it.color).lerp(WHITE, 0.35).getHex(), jelly ? 1.8 : 1.5, 0.9);
        halo.position.set(x, jelly ? waterY + 0.02 : 0.08, z);
        group.add(obj, halo);
        live.set(k, { k, id, x, z, obj, halo, type: it.type, born: performance.now() / 1000, ph: Math.random() * 6 });
        setHeld(live.get(k), !!h);
      }
      for (const o of [...live.values()]) if (!keep.has(o.k)) drop(o);
    },
    clear() {
      for (const o of [...live.values()]) drop(o);
      this.setTorches([]);
    },
    /** 🔦 強光手電筒：光照更遠更寬（自己的燈換成大一號的光） */
    setStrong(v) {
      if (strong === !!v || !torchG.parent) return;
      strong = !!v;
      for (const c of [...torchG.children]) (torchG.remove(c), c.traverse((x) => (x.geometry?.dispose(), x.material?.dispose())));
      torchG.add(makeTorch(strong ? 1.35 : 1));
      if (strong) torchG.children[0].children[1].scale.set(2.4, 4.6, 1), (torchG.children[0].children[1].position.z = 2.3);
    },
    get torchOn() {
      return torchOn;
    },
    /** 現在可以開手電筒嗎（晚上、照水開了） */
    get canTorch() {
      return on && !!torchG.parent;
    },
    toggleTorch(v = !torchOn) {
      torchOn = !!v && on;
      return torchOn;
    },
    /** 附近（伸手範圍）有一隻還沒照到的 */
    nearDark(pos) {
      for (const o of live.values()) if (!lit(o) && Math.hypot(pos.x - o.obj.position.x, pos.z - o.obj.position.z) < NW_NEAR) return o;
      return null;
    },
    near(pos) {
      let best = null;
      let bd = NW_NEAR;
      for (const o of live.values()) {
        if (!lit(o)) continue;
        const d = Math.hypot(pos.x - o.obj.position.x, pos.z - o.obj.position.z);
        if (d < bd) [best, bd] = [o, d];
      }
      return best;
    },
    prompt(pos) {
      const o = this.near(pos);
      if (!o) return null;
      return o.type === 'crab' ? t('<kbd>E</kbd> 🦀 抓螃蟹') : o.held ? t('🪼 有人正在撈這隻水母') : t('<kbd>E</kbd> 🪼 撈水母');
    },
    update(dt, time, player) {
      me = player ?? null;
      if (!on) torchOn = false; // 天亮了自動關
      torchG.visible = torchOn && !!me;
      if (torchG.visible) {
        torchG.position.x = me.position.x;
        torchG.position.z = me.position.z;
        torchG.rotation.y = me.rotationY ?? 0;
      }
      for (const [id, g] of others) {
        const rp = remoteOf(id);
        if (!rp || !on) {
          this.setTorch(id, false); // 走掉了、天亮了
          continue;
        }
        g.position.x = rp.pos.x;
        g.position.z = rp.pos.z;
        g.rotation.y = rp.ry ?? 0;
      }
      for (const o of live.values()) {
        const u = time + o.ph;
        const fade = Math.min(1, (time - o.born) * 0.8); // 剛冒出來：慢慢浮上來／從沙裡爬出來
        if (o.type === 'crab') {
          // 橫著走：左右來回、走一走停一下
          const step = Math.sin(u * 0.7);
          o.obj.position.x = o.x + step * 0.45;
          o.obj.position.y = 0.05 - (1 - fade) * 0.12; // 地面有一點起伏，墊高一點不會陷進沙裡
          const moving = Math.abs(Math.cos(u * 0.7)) > 0.3;
          const legs = o.obj.userData.legs;
          if (legs && moving) for (let i = 0; i < legs.length; i++) legs[i].rotation.x = Math.sin(u * 14 + i) * 0.4;
        } else {
          o.obj.position.x = o.x + Math.sin(u * 0.35) * 0.25;
          o.obj.position.z = o.z + Math.cos(u * 0.3) * 0.2;
          o.obj.position.y = Math.max(this.waterY - 0.2, bedY(o.obj.position.z) + 0.03) - (1 - fade) * 0.3 + Math.sin(u * 1.2) * 0.02; // 傘頂剛好冒出水面（淺灘不要陷進湖底）
          o.obj.userData.pulse?.(u);
        }
        o.halo.position.x = o.obj.position.x;
        o.halo.position.z = o.obj.position.z;
        if (o.sign) o.sign.position.set(o.obj.position.x, 1.1, o.obj.position.z);
        if (o.netUp != null) o.obj.position.y += o.netUp; // 🪼 撈網小遊戲：水母跟著浮沉條一上一下（ui/JellyNet.js 設）
        // 沒照到：只剩一點點微光（看得出那邊有東西）；照到：整隻亮起來
        const l = litAny(o);
        o.k2 = (o.k2 ?? 0) + ((l ? 1 : 0) - (o.k2 ?? 0)) * Math.min(1, dt * 6);
        o.halo.material.opacity = (0.12 + o.k2 * (AQUA_BY_ID[o.id].rarity >= 3 ? 0.88 : 0.68)) * (0.8 + Math.sin(u * 2) * 0.2) * fade;
        o.obj.visible = o.k2 > 0.05 || o.type === 'jelly'; // 螃蟹沒照到就看不見（只剩地上的微光）；水母自己就有一點光 // 稀有的比較亮
      }
    },
  };
}
