import * as THREE from 'three';
import { t } from '../i18n/i18n.js';
import { CONSTELLATIONS, SKY_N, skyCount } from '../game/constellations.js';
import { glints, glintTick } from '../game/starSky.js';

/**
 * 🔭 望遠鏡看星星（作者 12/29 13:00「看到營地天空」、13:03「不要營地 很假」、13:04「可以」；圖 223）
 *   圓圓的視野裡就是營地那片天空（World.js 的 sky：同一批星星、月亮、流星），只多一道淡淡的銀河
 *   滑一滑找 6 個營地星座，對準一下下就連成線；不送松果，找到哪幾個存在帳號（伺服器 starFind）
 *   家具「星空望遠鏡」（plain）只看星星和流星，沒有星座（作者 12/29 13:22「只看星星和流星」）
 *   ⚡ 看的時候只畫天空、不畫房間，比平常還省；關掉就全部收起來
 */
const RAD = Math.PI / 180;
const dirOf = (az, el, v = new THREE.Vector3()) => v.set(Math.sin(az * RAD) * Math.cos(el * RAD), Math.sin(el * RAD), Math.cos(az * RAD) * Math.cos(el * RAD));

export function createStarGaze({ renderer, world, input, audio, net, room }) {
  let on = null;
  let known = 0; // 這次上線已經知道找到哪幾個（再打開時不用等伺服器）

  /** 星座的星星、連線、銀河 */
  function buildSky(plain) {
    const g = new THREE.Group();
    const list = [];
    const cons = (plain ? [] : CONSTELLATIONS).map((q) => {
      const c = dirOf(q.az, q.el);
      const right = new THREE.Vector3().crossVectors(c, new THREE.Vector3(0, 1, 0)).normalize();
      const up = new THREE.Vector3().crossVectors(right, c);
      const at = q.p.map(([x, y]) => c.clone().addScaledVector(right, x * 0.0022).addScaledVector(up, y * 0.0022).normalize().multiplyScalar(130));
      at.forEach((p, i) => list.push([p.x, p.y, p.z, i % 3 ? 5.6 : 7.6, i % 2 ? 0xdfeaff : 0xffffff, 0]));
      const pos = [];
      const side = new THREE.Vector3();
      for (const [a, b] of q.l) {
        const [A, B] = [at[a].clone().lerp(at[b], 0.07), at[b].clone().lerp(at[a], 0.07)];
        side.subVectors(B, A).cross(c).normalize().multiplyScalar(0.22);
        const [p1, p2, p3, p4] = [A.clone().add(side), A.clone().sub(side), B.clone().add(side), B.clone().sub(side)];
        for (const v of [p1, p2, p3, p3, p2, p4]) pos.push(v.x, v.y, v.z);
      }
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      const line = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: 0xffdc94, transparent: true, opacity: 0, depthWrite: false, depthTest: false, side: THREE.DoubleSide, toneMapped: false }));
      line.renderOrder = 2;
      line.frustumCulled = false;
      g.add(line);
      return { q, c, line, k: 0 };
    });
    // 銀河：從天空一邊斜斜跨到另一邊
    for (let i = 0; i < 78; i++) {
      const u = (i / 78) * 360;
      const v = dirOf(u, 40 + 22 * Math.sin((u + 40) * RAD) + ((i * 7) % 5) - 2).multiplyScalar(132);
      list.push([v.x, v.y, v.z, 46, [0x5b58b8, 0x8a5aa8, 0x3f74b4][i % 3], 2]);
    }
    let s = 91;
    const R = () => (s = (s * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < 420; i++) {
      const u = R() * 360;
      const v = dirOf(u, 40 + 22 * Math.sin((u + 40) * RAD) + (R() + R() - 1) * 9).multiplyScalar(131);
      list.push([v.x, v.y, v.z, 0.7 + R() * 0.8, [0xcfdcff, 0xffe0f0, 0xffffff][i % 3], 1]);
    }
    const pts = glints(list);
    pts.renderOrder = 3;
    g.add(pts);
    return { g, cons, pts };
  }

  function layout() {
    const [w, h] = [innerWidth, innerHeight];
    const wide = h < 520 && w > h;
    const r = wide ? h * 0.42 : Math.min(w * 0.45, h * 0.31);
    on.el.style.setProperty('--r', `${Math.round(r)}px`);
    on.el.classList.toggle('wide', wide);
    on.cam.aspect = w / h;
    on.cam.fov = (2 * Math.atan((Math.tan(17 * RAD) * (h / 2)) / r)) / RAD; // 圓圈裡剛好看得到 34 度
    on.cam.updateProjectionMatrix();
    on.perPx = 17 / r;
    on.r = r;
  }

  const say = (txt) => on.cap.textContent !== txt && (on.cap.textContent = txt);
  const count = () => (on.num.textContent = t('✨ 找到 {n}／{m}', { n: skyCount(on.mask), m: SKY_N }));

  function found(c, i) {
    known = on.mask |= 1 << i;
    c.k = 0.001;
    count();
    audio.sfx('bell');
    net.socket?.emit('starFind', { i });
    on.idle = 0;
  }

  /** onSea：「改看海」按鈕；plain：只看星星和流星；onMeteor：看到第一顆流星（回傳要說的話） */
  function open({ onSea, plain = false, onMeteor } = {}) {
    if (on) return;
    const sky = world.sky;
    const scene = new THREE.Scene();
    const el = document.createElement('div');
    el.className = 'sgz';
    el.innerHTML = `<div class="sgz-view"></div><i class="sgz-ring"></i><i class="sgz-hint" hidden></i>
      <b class="sgz-title">${t('🔭 看星星')}</b><button type="button" class="sgz-x" aria-label="${t('關閉')}">✕</button>
      <div class="sgz-num"${plain ? ' hidden' : ''}></div><div class="sgz-name"></div><div class="sgz-cap"></div>
      ${onSea ? `<button type="button" class="sgz-sea">${t('🌊 改看海')}</button>` : ''}`;
    document.body.append(el);
    document.body.classList.add('gazing');
    const starU = sky.children.find((o) => o.isPoints && o.material.uniforms?.uTime)?.material.uniforms.uPR;
    on = { el, scene, sky, parent: sky.parent, vis: sky.visible, starU, pr: starU?.value ?? 1, cam: new THREE.PerspectiveCamera(50, 1, 0.1, 400), az: -120, el2: 46, vx: 0, vy: 0, mask: known, hold: 0, idle: 0, met: 5, keys: new Set(), plain, onMeteor, msgT: 0, num: el.querySelector('.sgz-num'), cap: el.querySelector('.sgz-cap'), name: el.querySelector('.sgz-name'), hint: el.querySelector('.sgz-hint'), ...buildSky(plain) };
    if (starU) starU.value = on.pr * 1.5; // 望遠鏡裡星星大一點
    scene.add(sky, on.g);
    sky.visible = true;
    input.enabled = false;
    layout();
    count();
    say(t('左右、上下滑，轉望遠鏡'));
    audio.sfx('kuji');
    const me = on;
    if (plain) on.met = 2.5;
    else net.request?.('starInfo', {})?.then?.((r) => {
      if (on !== me || !r?.ok) return;
      known = on.mask |= r.mask ?? 0;
      count();
    });
    // 滑動、方向鍵
    const view = el.querySelector('.sgz-view');
    let last = null;
    view.addEventListener('pointerdown', (e) => ((last = [e.pointerId, e.clientX, e.clientY]), view.setPointerCapture(e.pointerId)));
    view.addEventListener('pointermove', (e) => {
      if (!on || last?.[0] !== e.pointerId) return;
      on.vx = (e.clientX - last[1]) * on.perPx;
      on.vy = (e.clientY - last[2]) * on.perPx;
      turn(on.vx, on.vy);
      last = [e.pointerId, e.clientX, e.clientY];
      on.drag = true;
    });
    const up = () => ((last = null), on && (on.drag = false));
    view.addEventListener('pointerup', up);
    view.addEventListener('pointercancel', up);
    on.key = (e) => {
      const k = e.key.toLowerCase();
      if (e.type === 'keydown' && k === 'escape') return e.stopImmediatePropagation(), close();
      if (!/^(arrow(left|right|up|down)|[wasd])$/.test(k)) return;
      e.type === 'keydown' ? on.keys.add(k) : on.keys.delete(k);
      e.preventDefault();
    };
    addEventListener('keydown', on.key, true);
    addEventListener('keyup', on.key, true);
    addEventListener('resize', layout);
    el.querySelector('.sgz-x').addEventListener('click', close);
    el.querySelector('.sgz-sea')?.addEventListener('click', () => (close(), onSea()));
  }

  const turn = (dx, dy) => {
    on.az += dx / Math.max(0.35, Math.cos(on.el2 * RAD));
    on.el2 = Math.min(78, Math.max(20, on.el2 + dy));
  };

  function close() {
    if (!on) return;
    const o = on;
    on = null;
    removeEventListener('keydown', o.key, true);
    removeEventListener('keyup', o.key, true);
    removeEventListener('resize', layout);
    if (o.starU) o.starU.value = o.pr;
    // 天空放回原本的地方（已經換房間的話，房間自己拿走了）
    if (o.sky.parent === o.scene) (o.parent ? o.parent.add(o.sky) : o.scene.remove(o.sky)), (o.sky.visible = o.vis);
    o.pts.geometry.dispose();
    for (const c of o.cons) c.line.geometry.dispose(), c.line.material.dispose();
    o.el.remove();
    document.body.classList.remove('gazing');
    input.enabled = true;
  }

  const look = new THREE.Vector3();
  const v = new THREE.Vector3();
  /** 每幀：有在看星星就畫天空（回 true，主畫面這一幀不用畫） */
  function render(dt, time) {
    if (!on) return false;
    if (on.sky.parent !== on.scene || room() !== 'home') return close(), false;
    const K = on.keys;
    const kx = (K.has('arrowleft') || K.has('a') ? 1 : 0) - (K.has('arrowright') || K.has('d') ? 1 : 0);
    const ky = (K.has('arrowup') || K.has('w') ? 1 : 0) - (K.has('arrowdown') || K.has('s') ? 1 : 0);
    if (kx || ky) turn(kx * 26 * dt, ky * 26 * dt);
    if (!on.drag && (on.vx || on.vy)) {
      // 放手後再滑一小段
      const f = Math.exp(-dt * 5);
      turn(on.vx, on.vy);
      on.vx = Math.abs(on.vx) < 0.01 ? 0 : on.vx * f;
      on.vy = Math.abs(on.vy) < 0.01 ? 0 : on.vy * f;
    }
    dirOf(on.az, on.el2, look);
    on.cam.position.copy(on.sky.position);
    on.g.position.copy(on.sky.position);
    on.cam.lookAt(v.copy(look).add(on.sky.position));
    on.cam.updateMatrixWorld();
    // 對準哪個星座
    let near = null;
    let want = null;
    on.cons.forEach((c, i) => {
      const a = look.angleTo(c.c) / RAD;
      const got = (on.mask >> i) & 1;
      if (a < 13 && (!near || a < near.a)) near = { c, i, a, got };
      if (!got && (!want || a < want.a)) want = { c, a };
      if (got) c.k = Math.min(1, c.k + dt * (a < 13 ? 0.8 : 0)); // 看到了才一條一條連起來
      c.line.material.opacity = c.k ? 0.85 : 0;
      c.line.geometry.setDrawRange(0, Math.ceil(c.k * c.q.l.length) * 6);
    });
    if (near && !near.got) {
      on.idle = 0;
      on.hold = near.a < 5.5 ? on.hold + dt : 0;
      if (on.hold > 0.7) (on.hold = 0), found(near.c, near.i);
    } else {
      on.hold = 0;
      on.idle += dt;
    }
    const name = near?.got && near.c.k > 0.55 ? `${near.c.q.icon} ${t(near.c.q.zh)}` : '';
    if (on.name.textContent !== name) on.name.textContent = name;
    const all = on.plain || skyCount(on.mask) >= SKY_N;
    on.msgT -= dt;
    if (on.msgT > 0) {
      /* 流星的話還在 */
    } else if (on.plain) say(t('左右、上下滑，轉望遠鏡'));
    else if (name) say(t(near.c.q.say));
    else if (near && !near.got) say(t('好像有什麼圖案⋯⋯'));
    else if (all) say(t('🌌 6 個都找到了，這片天空你最熟'));
    else if (on.idle > 6) say(t('金色的小光點那邊，好像有什麼'));
    // 找很久沒找到：圈圈上有一顆小光點，指著最近的那個
    const show = !all && on.idle > 6 && want;
    on.hint.hidden = !show;
    if (show) {
      v.copy(want.c.c).add(on.sky.position).applyMatrix4(on.cam.matrixWorldInverse);
      const a = Math.atan2(v.y, v.x);
      on.hint.style.transform = `translate(${Math.cos(a) * on.r}px, ${-Math.sin(a) * on.r}px)`;
    }
    // 流星：平常偶爾一顆，營火時間的流星雨一顆接一顆
    on.met -= dt;
    if (on.met <= 0) {
      const m = world.meteorMode;
      world.meteorMode = 'shower'; // 只有這一顆：出現在正在看的方向
      world.spawnMeteor(on.cam);
      world.meteorMode = m;
      if (on.plain && on.msgT <= 0) say(on.onMeteor?.() || t('🌠 流星！快許願')), (on.msgT = 4);
      on.met = world.eventShower ? 1 + Math.random() * 1.6 : 9 + Math.random() * 10;
    }
    glintTick(time);
    renderer.render(on.scene, on.cam);
    return true;
  }
  return { open, close, render, get on() { return !!on; } };
}
