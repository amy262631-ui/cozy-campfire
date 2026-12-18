import * as THREE from 'three';

/**
 * 🤝 兩個玩家靠近，小精靈會互動（作者 12/16 代辦 2；12/18 作者「都執行」）
 *   兩個玩家站在 2.5 公尺內（都停下來）→ 兩隻小精靈飛到中間面對面，一直跳、冒 💕✨♪
 *   在一起 30 秒後 → 開始繞著彼此轉圈
 *   有人走開（超過 3.2 公尺）、去玩精靈家具、躲貓貓 → 各自回到主人身邊
 *   純前端：每個人的畫面自己判斷（大家都看得到別人的小精靈），所以旁邊的人也看得到
 *   12/18 作者：不送禮物；自己的小精靈第一次跟別人互動時，跳一行小字提示（只跳一次，記在這台裝置）
 *   ⚡ 手機：每 0.5 秒才找新的一對；特效圖一開始做好重複用，每幀不 new
 *
 *   setupSpiritMeet({ scene, player, mySpirit, remotes, busy, onFirst }) → { update(dt) }
 *     onFirst()：自己的小精靈第一次跟別人玩（main 跳提示）
 *     busy()：自己的小精靈正在忙（跟它玩小遊戲）就不參加
 */
export const MEET_NEAR = 2.5;
const MEET_KEEP = 3.2; // 開始以後，走到這麼遠才分開（不會在 2.5 公尺邊緣一直開開關關）
const SPIN_AFTER = 30;
const GAP = 0.22; // 兩隻之間各離中間多遠
const GLYPHS = ['💕', '✨', '♪'];

export function setupSpiritMeet({ scene, player, mySpirit, remotes, busy = () => false, onFirst = null }) {
  let firstDone = (() => {
    try {
      return localStorage.getItem('cozy-spirit-meet') === '1';
    } catch {
      return true;
    }
  })();
  const pairs = new Map(); // 'a|b' → { a, b, t, hopT, fxT, ang }
  let findT = 0;

  // 💕✨♪ 小圖示：3 張圖、12 個重複用
  const texs = GLYPHS.map((ch) => {
    const c = document.createElement('canvas');
    c.width = c.height = 64;
    const g = c.getContext('2d');
    g.font = '48px "Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", sans-serif';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillStyle = ch === '♪' ? '#ffe9a8' : '#ff8fb8';
    g.fillText(ch, 32, 36);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  });
  const fx = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: texs[0], transparent: true, depthWrite: false }));
    sp.scale.setScalar(0.22);
    sp.visible = false;
    sp.renderOrder = 7;
    sp.userData = { life: 0, vx: 0 };
    scene.add(sp);
    fx.push(sp);
  }
  let fxNext = 0;
  function puff(x, y, z) {
    const sp = fx[fxNext];
    fxNext = (fxNext + 1) % fx.length;
    sp.material.map = texs[Math.floor(Math.random() * texs.length)];
    sp.position.set(x + (Math.random() - 0.5) * 0.3, y, z + (Math.random() - 0.5) * 0.3);
    sp.userData.life = 1.6;
    sp.userData.vx = (Math.random() - 0.5) * 0.25;
    sp.material.opacity = 1;
    sp.visible = true;
  }

  const list = [];
  const byId = new Map();
  const free = (e) => !!e && !e.sp.playAt && !e.sp.hideAt;
  /** 這一幀畫面上有哪些小精靈（自己的＋同一個房間的別人） */
  function collect() {
    list.length = 0;
    byId.clear();
    if (mySpirit.obj && mySpirit.obj.visible && !busy()) {
      const p = player.position;
      const e = { id: '', sp: mySpirit, x: p.x, y: p.y, z: p.z, still: Math.hypot(player.velocity.x, player.velocity.z) < 0.4 };
      list.push(e);
      byId.set('', e);
    }
    for (const p of remotes.players.values()) {
      if (p.npc || !p.spirit?.obj || !p.spirit.obj.visible || !p.group.visible || !p.group.parent) continue;
      const g = p.group.position;
      const e = { id: p.id, sp: p.spirit, x: g.x, y: g.y, z: g.z, still: (p.speed ?? 0) < 0.4 };
      list.push(e);
      byId.set(p.id, e);
    }
  }
  function end(pr) {
    for (const id of [pr.a, pr.b]) {
      const sp = id === '' ? mySpirit : remotes.players.get(id)?.spirit;
      if (sp) sp.meetAt = null;
    }
  }
  function step(pr, A, B, dt) {
    pr.t += dt;
    const mx = (A.x + B.x) / 2;
    const mz = (A.z + B.z) / 2;
    const y = (A.y + B.y) / 2 + 1.15;
    let dx = B.x - A.x;
    let dz = B.z - A.z;
    const d = Math.hypot(dx, dz) || 1;
    dx /= d;
    dz /= d;
    if (pr.t > SPIN_AFTER) {
      // 30 秒後：一起繞圈圈
      pr.ang += dt * 1.6;
      dx = Math.sin(pr.ang);
      dz = Math.cos(pr.ang);
    }
    const a = (A.sp.meetAt ??= {});
    const b = (B.sp.meetAt ??= {});
    a.x = mx - dx * GAP;
    a.z = mz - dz * GAP;
    a.y = y;
    a.ry = Math.atan2(dx, dz); // 面對對方
    b.x = mx + dx * GAP;
    b.z = mz + dz * GAP;
    b.y = y;
    b.ry = Math.atan2(-dx, -dz);
    pr.hopT -= dt;
    if (pr.hopT <= 0) {
      const spin = pr.t > SPIN_AFTER;
      A.sp.react(spin ? 'happy' : 'love', 1.2, { hop: true, spin });
      setTimeout(() => B.sp.react(spin ? 'happy' : 'love', 1.2, { hop: true, spin }), 180); // 一前一後跳，比較可愛
      pr.hopT = spin ? 2.4 : 1.3 + Math.random() * 0.4;
    }
    pr.fxT -= dt;
    if (pr.fxT <= 0) {
      puff(mx, y + 0.25, mz);
      pr.fxT = 0.6 + Math.random() * 0.5;
    }
  }

  return {
    update(dt) {
      collect();
      // 已經在一起的：繼續；有人走開、去忙就分開
      for (const [k, pr] of pairs) {
        const A = byId.get(pr.a);
        const B = byId.get(pr.b);
        if (!free(A) || !free(B) || Math.hypot(A.x - B.x, A.z - B.z) > MEET_KEEP) {
          end(pr);
          pairs.delete(k);
          continue;
        }
        step(pr, A, B, dt);
      }
      // 找新的一對（每 0.5 秒一次；一隻小精靈一次只跟一隻玩，挑最近的）
      findT -= dt;
      if (findT <= 0 && list.length > 1) {
        findT = 0.5;
        const used = new Set();
        for (const pr of pairs.values()) used.add(pr.a), used.add(pr.b);
        const cand = [];
        for (let i = 0; i < list.length; i++) {
          const A = list[i];
          if (used.has(A.id) || !A.still || !free(A)) continue;
          for (let j = i + 1; j < list.length; j++) {
            const B = list[j];
            if (used.has(B.id) || !B.still || !free(B)) continue;
            const d = Math.hypot(A.x - B.x, A.z - B.z);
            if (d < MEET_NEAR && Math.abs(A.y - B.y) < 1) cand.push([d, A, B]);
          }
        }
        cand.sort((p, q) => p[0] - q[0]);
        for (const [, A, B] of cand) {
          if (used.has(A.id) || used.has(B.id)) continue;
          used.add(A.id);
          used.add(B.id);
          pairs.set(`${A.id}|${B.id}`, { a: A.id, b: B.id, t: 0, hopT: 0.6, fxT: 0.3, ang: Math.atan2(B.x - A.x, B.z - A.z) });
          if (!firstDone && (A.id === '' || B.id === '')) {
            firstDone = true;
            try {
              localStorage.setItem('cozy-spirit-meet', '1');
            } catch {}
            onFirst?.();
          }
        }
      }
      // 💕✨♪ 往上飄、慢慢淡掉
      for (const sp of fx) {
        if (!sp.visible) continue;
        const u = sp.userData;
        u.life -= dt;
        if (u.life <= 0) {
          sp.visible = false;
          continue;
        }
        sp.position.y += dt * 0.35;
        sp.position.x += u.vx * dt;
        sp.material.opacity = Math.min(1, u.life / 0.6);
      }
    },
  };
}
