import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { buildNightHalo } from './aquaModels.js';
import { buildLampBug, LAMP_SCALE } from './lampBugModels.js';
import { LAMP_TREES, LAMP_NEAR, LAMP_PATIENCE, LAMP_PATIENCE_STRONG, LAMP_BEAM, LAMP_BEAM_STRONG } from '../game/lampBugs.js';
import { makeRadialTexture } from '../scene/textures.js';
import { isSpider } from '../game/spiders.js';
import { buildWildWeb } from './spiderModels.js';

/**
 * 🔦 迷霧森林晚上照蟲（規則 game/lampBugs.js、伺服器 handlers/lampBugs.js、接線 ui/LampBugUI.js）
 *   沒照到：只剩眼睛兩點微微的反光；照到：整隻亮起來，走近按 E 抓
 *   用跑的靠近、或照著超過 8 秒沒抓 → 飛走（onFlee 通知伺服器，過一下在別棵樹出現）
 *   ⚡ 蟲只有照到的才畫；一盞燈（手機不加燈，用光圈代替）；離開森林全部清掉
 */
const lampTex = () => (lampTex.t ??= makeRadialTexture([[0, 'rgba(255,255,255,1)'], [0.3, 'rgba(255,255,255,0.45)'], [1, 'rgba(255,255,255,0)']]));

export function createLampBugLayer(group, { lite = false } = {}) {
  const live = new Map(); // k → 蟲
  const others = new Map(); // 別人的燈 id → 光
  let on = false;
  let torchOn = false;
  let strong = false;
  let me = null;
  let running = false;
  let remoteOf = () => null;

  const beamOf = () => (strong ? LAMP_BEAM_STRONG : LAMP_BEAM);
  // 腳邊一圈光＋往前一道光（跟湖畔手電筒一樣）
  const makeGlow = (dim, big) => {
    const g = new THREE.Group();
    const foot = buildNightHalo(0xfff2c8, 1.4, 0.3 * dim);
    const beam = buildNightHalo(0xfff6d8, 1, 0.55 * dim);
    beam.scale.set(big ? 2.4 : 1.7, big ? 4.6 : 3, 1);
    beam.position.z = big ? 2.3 : 1.5;
    g.add(foot, beam);
    g.position.y = 0.045;
    return g;
  };
  const dropGlow = (g) => {
    group.remove(g);
    g.traverse((x) => (x.geometry?.dispose(), x.material?.dispose())); // 光圈貼圖共用，不清
  };
  let glow = null;
  // 照到樹幹上的光：電腦用一盞真的燈（一直在場上、平常亮度 0，開燈不用重新準備畫面，不會卡一下）
  const spot = lite ? null : new THREE.SpotLight(0xffeec0, 0, 7.5, 0.46, 0.7, 1.3);
  if (spot) group.add(spot, spot.target);
  // ⚡ 手機：不加燈，改在照到的那棵樹幹前面貼一塊「照亮的樹皮」（一塊、跟著燈換樹）
  const bark = lite ? new THREE.Mesh(new THREE.CylinderGeometry(0.297, 0.352, 1.7, 20, 1, true, -1.35, 2.7).translate(0, 0.98, 0), new THREE.MeshBasicMaterial({ map: lampTex(), color: 0x9a6a42, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })) : null;
  if (bark) (bark.visible = false), group.add(bark);
  const barkOn = () => {
    const b = beamOf();
    const p = me.position;
    const r = me.rotationY ?? 0;
    let best = null;
    let bd = b.far;
    for (const tr of LAMP_TREES) {
      const dx = tr[0] - p.x;
      const dz = tr[1] - p.z;
      const d = Math.hypot(dx, dz);
      if (d < bd && (dx * Math.sin(r) + dz * Math.cos(r)) / d > b.cos) (best = tr), (bd = d);
    }
    return best;
  };

  const inBeam = (o, x, z, r, b) => {
    const dx = o.x - x;
    const dz = o.z - z;
    const d = Math.hypot(dx, dz);
    if (d > b.far) return false;
    if (dx * Math.sin(o.a) + dz * Math.cos(o.a) > 0.25 * d) return false; // 站在樹的背面照不到
    return d < 0.9 || (dx * Math.sin(r) + dz * Math.cos(r)) / d > b.cos;
  };
  const lit = (o) => torchOn && !!me && !o.bye && inBeam(o, me.position.x, me.position.z, me.rotationY ?? 0, beamOf());
  const litAny = (o) => {
    if (lit(o)) return true;
    for (const id of others.keys()) {
      const r = remoteOf(id);
      if (r && inBeam(o, r.pos.x, r.pos.z, r.ry ?? 0, LAMP_BEAM)) return true;
    }
    return false;
  };
  const drop = (o) => {
    group.remove(o.obj, o.eyes);
    for (const m of o.mats) m.dispose();
    if (o.web) group.remove(o.web.obj), o.web.mats.forEach((m) => m.dispose());
    o.eyes.traverse((x) => x.material?.dispose());
    live.delete(o.k);
  };
  const dot = (color, size, opacity) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: lampTex(), color, transparent: true, opacity, depthWrite: false, fog: false, blending: THREE.AdditiveBlending }));
    s.scale.setScalar(size);
    return s;
  };
  const add = ([k, id, tr, a, y, sh = 0]) => {
    const b = buildLampBug(id, sh);
    if (!b) return;
    const [tx, tz, ts] = LAMP_TREES[tr];
    const r = (0.35 - (y / 4 / ts) * 0.13) * ts * 0.97; // 樹幹下粗上細，貼著樹皮
    const o = { k, id, sh, a, y, x: tx + Math.sin(a) * r, z: tz + Math.cos(a) * r, ...b, k2: 0, wait: 0, ph: (k * 1.7) % 6 };
    o.obj.position.set(o.x, y, o.z);
    o.obj.rotation.set(0, a, 0);
    o.eyes = new THREE.Group();
    o.eyes.position.copy(o.obj.position);
    o.eyes.rotation.copy(o.obj.rotation);
    o.eyes.scale.setScalar(LAMP_SCALE);
    for (const s of [-1, 1]) {
      const d = dot(0xffe08a, 0.16, 0.5);
      d.position.set(s * (b.eye[0] + 0.022), b.eye[1], b.eye[2] + 0.03);
      o.eyes.add(d);
    }
    if (b.glow) {
      const d = dot(0xb8ff60, 0.42, 0.6); // 🐛 幼蟲屁股的光：沒照到也看得到一點
      d.position.set(...b.glow);
      o.eyes.add(d);
    }
    if (sh) {
      const d = dot(0xfff2c0, 0.9, 0.5); // ✨ 異色：身邊一圈淡淡的光
      d.position.set(0, 0, 0.12);
      o.eyes.add(d);
    }
    if (isSpider(id)) {
      // 🕸️ 網：沒照到也會偶爾反光一閃（順著光找得到牠）
      o.web = buildWildWeb(id);
      o.web.obj.position.copy(o.obj.position);
      o.web.obj.rotation.y = a;
      group.add(o.web.obj);
    }
    o.obj.visible = false;
    group.add(o.obj, o.eyes);
    live.set(k, o);
  };

  const api = {
    /** LampBugUI 設定 */
    onFlee: null,
    set remoteOf(fn) {
      remoteOf = fn;
    },
    set running(v) {
      running = !!v;
    },
    get torchOn() {
      return torchOn;
    },
    get canTorch() {
      return on;
    },
    /** 除錯用 */
    live,
    setList(v) {
      on = !!v?.on;
      if (v?.strong != null && !!v.strong !== strong) (strong = !!v.strong), glow && (dropGlow(glow), (glow = null));
      const keep = new Set();
      for (const row of on ? (v.list ?? []) : []) {
        keep.add(row[0]);
        if (!live.has(row[0])) add(row);
      }
      for (const o of [...live.values()]) if (!keep.has(o.k) && !o.bye) drop(o);
      if (!on) api.toggleTorch(false);
    },
    toggleTorch(v = !torchOn) {
      torchOn = !!v && on;
      return torchOn;
    },
    setTorch(id, v) {
      if (v && on && !others.has(id)) {
        const g = makeGlow(0.7, false);
        group.add(g);
        others.set(id, g);
        remoteOf(id)?.character?.setProp('torch', true);
      } else if (!v && others.has(id)) {
        dropGlow(others.get(id));
        others.delete(id);
        remoteOf(id)?.character?.setProp('torch', false);
      }
    },
    setTorches(ids = []) {
      for (const id of [...others.keys()]) if (!ids.includes(id)) api.setTorch(id, false);
      for (const id of ids) api.setTorch(id, true);
    },
    clear() {
      for (const o of [...live.values()]) drop(o);
      api.setTorches([]);
      on = torchOn = false;
      if (glow) dropGlow(glow), (glow = null);
      if (spot) spot.intensity = 0;
    },
    /** 照得到、伸手抓得到的那一隻 */
    near(p) {
      let best = null;
      let bd = LAMP_NEAR;
      for (const o of live.values()) {
        if (!lit(o)) continue;
        const d = Math.hypot(p.x - o.x, p.z - o.z);
        if (d < bd) [best, bd] = [o, d];
      }
      return best;
    },
    prompt(p) {
      if (!on) return null;
      if (api.near(p)) return t('<kbd>E</kbd> 🦋 抓住牠');
      return torchOn ? t('<kbd>E</kbd> 🔦 關燈　照照樹幹，找反光的眼睛') : t('<kbd>E</kbd> 🔦 開燈照樹幹');
    },
    /** 抓到了：收起來 */
    take(o) {
      drop(o);
    },
    update(dt, time, player) {
      me = player ?? null;
      const show = torchOn && !!me;
      if (show && !glow) group.add((glow = makeGlow(strong ? 1.3 : 1, strong)));
      if (glow) {
        glow.visible = show;
        if (show) (glow.position.x = me.position.x), (glow.position.z = me.position.z), (glow.rotation.y = me.rotationY ?? 0);
      }
      if (spot) {
        spot.intensity += ((show ? (strong ? 13 : 8) : 0) - spot.intensity) * Math.min(1, dt * 10);
        if (show) {
          const r = me.rotationY ?? 0;
          spot.position.set(me.position.x + Math.sin(r) * 0.3, 0.95, me.position.z + Math.cos(r) * 0.3);
          spot.target.position.set(me.position.x + Math.sin(r) * 3, 0.95, me.position.z + Math.cos(r) * 3);
        }
      }
      if (bark) {
        const tr = show ? barkOn() : null;
        if (tr) {
          bark.position.set(tr[0], 0, tr[1]);
          bark.scale.set(tr[2] * 1.03, 1, tr[2] * 1.03);
          bark.rotation.y = Math.atan2(me.position.x - tr[0], me.position.z - tr[1]);
        }
        bark.material.opacity += ((tr ? 0.85 : 0) - bark.material.opacity) * Math.min(1, dt * 9);
        bark.visible = bark.material.opacity > 0.02;
      }
      for (const [id, g] of others) {
        const r = remoteOf(id);
        if (!r || !on) {
          api.setTorch(id, false);
          continue;
        }
        if (!r.character._torchOn) r.character.setProp?.('torch', true); // 換動物、剛走進來：補上手電筒
        g.position.x = r.pos.x;
        g.position.z = r.pos.z;
        g.rotation.y = r.ry ?? 0;
      }
      for (const o of [...live.values()]) {
        const u = time + o.ph;
        if (o.bye) {
          // 飛走：離開樹幹、越飛越高
          o.bye += dt;
          const e = o.bye / 1.3;
          const grow = o.id === 'firefly_larva' || o.id === 'baby_stick'; // 這兩隻不會飛：躲到樹後面
          if (o.web) {
            // 🕷️ 拉著絲咻一下溜上去
            o.obj.position.set(o.x, o.y + e * e * 2.6, o.z);
            o.web.mat.opacity = 0.8 * (1 - e);
          } else if (grow) o.obj.position.set(o.x, o.y - e * 0.12, o.z), o.obj.scale.setScalar(LAMP_SCALE * Math.max(0.01, 1 - e));
          else o.obj.position.set(o.x + Math.sin(o.a + Math.sin(e * 5) * 0.5) * e * 1.4, o.y + e * 2.2, o.z + Math.cos(o.a + Math.sin(e * 5) * 0.5) * e * 1.4);
          for (const w of o.wings) w.w.rotation.y = -w.x * (0.5 + Math.sin(u * 34) * 0.8);
          if (e >= 1) drop(o);
          continue;
        }
        const l = litAny(o);
        const mine = l && lit(o);
        o.k2 += ((l ? 1 : 0) - o.k2) * Math.min(1, dt * 7);
        o.obj.visible = o.k2 > 0.04;
        if (o.obj.visible) {
          // 手機沒有那盞燈：照到時自己亮一點；電腦也補一點，暗的地方看得清楚
          for (const m of o.mats) {
            m.color.setScalar(0.3 + o.k2 * (lite ? o.gain : o.gain * 0.09));
          }
          for (const w of o.wings) w.w.rotation.y = -w.x * (0.16 + Math.max(0, Math.sin(u * 1.1)) * 0.28); // 翅膀慢慢開合
          if (!o.wings.length) o.obj.rotation.z = Math.sin(u * 1.6) * 0.07;
        }
        if (o.web) o.web.mat.opacity = 0.1 + o.k2 * 0.75 + (1 - o.k2) * (torchOn ? 0.5 : 0.3) * Math.max(0, Math.sin(u * 0.8) - 0.82) * 5;
        // 眼睛反光：近一點才看得到，偶爾眨一下；照到後變淡
        const d = me ? Math.hypot(me.position.x - o.x, me.position.z - o.z) : 99;
        const far = Math.min(1, Math.max(0, (9 - d) / 3));
        const blink = Math.sin(u * 0.9) > 0.93 ? 0 : 1;
        o.eyes.visible = far > 0;
        o.eyes.children[0].material.opacity = o.eyes.children[1].material.opacity = (torchOn ? 0.75 : 0.4) * far * blink * (1 - o.k2 * 0.85);
        if (o.eyes.children[2]) o.eyes.children[2].material.opacity = (0.45 + Math.sin(u * 2) * 0.25) * far;
        // 嚇跑：自己照著太久、用跑的靠近
        if (mine) o.wait += dt;
        else o.wait = Math.max(0, o.wait - dt * 0.5);
        if ((mine && o.wait > (strong ? LAMP_PATIENCE_STRONG : LAMP_PATIENCE)) || (running && mine && d < 2.4)) {
          o.bye = 0.001;
          o.obj.visible = true;
          o.eyes.visible = false;
          api.onFlee?.(o, running && d < 2.4);
        }
      }
    },
  };
  return api;
}
