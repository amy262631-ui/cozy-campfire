import * as THREE from 'three';

/**
 * 🪟 專注帳篷紗網門外「真的營火廣場」（作者 12/19 14:04：要真的看到外面實際情形、名字和聊天泡泡都顯示、感受到旁邊有人陪伴）
 *   做法：所有房間在同一個場景裡（各自一個 group 開關），所以在帳篷裡時，多畫一次「只有營火廣場」的畫面：
 *   鏡頭＝把玩家的鏡頭搬到廣場上那頂專注帳篷的門口（一樣的角度，像真的從紗網看出去），
 *   用「斜的近平面」把門後面（帳篷裡、廣場那頂帳篷本身）切掉，畫進一張圖，再貼到紗網後面。
 *   廣場上的人：plaza（另一組 RemotePlayers，放在廣場 group 裡），伺服器 plazaView 送真的位置、外觀。
 * createFocusPortal({ renderer, scene, camera, forest, win, plaza, lowPower })
 *   render(dt, t)：在帳篷裡、紗網打開、看得到門的時候每幀呼叫（手機隔一幀）
 */
export function createFocusPortal({ renderer, scene, camera, forest, win, plaza, lowPower }) {
  const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType });
  win.setTexture(rt.texture);
  const vcam = new THREE.PerspectiveCamera();
  vcam.matrixAutoUpdate = false;
  vcam.matrixWorldAutoUpdate = false;
  const off = new THREE.Matrix4();
  const M = new THREE.Matrix4();
  const tmp = new THREE.Matrix4();
  const frustum = new THREE.Frustum();
  const P = new THREE.Vector3();
  const N = new THREE.Vector3();
  const plane = new THREE.Plane();
  const clip = new THREE.Vector4();
  const q = new THREE.Vector4();
  const size = new THREE.Vector2();
  const camPos = new THREE.Vector3();
  const vis = [];
  let frame = 0;

  // 💬 聊天泡泡（窗外的人說話，頭上冒 6 秒）
  const bubbles = [];
  const makeBubble = (text) => {
    const font = '600 34px "Noto Sans TC", "PingFang TC", "Microsoft JhengHei", sans-serif';
    const cv = document.createElement('canvas');
    const g = cv.getContext('2d');
    g.font = font;
    const w = Math.ceil(Math.min(560, g.measureText(text).width)) + 44;
    cv.width = w;
    cv.height = 70;
    g.font = font;
    g.fillStyle = 'rgba(255,250,240,0.95)';
    g.beginPath();
    g.roundRect(2, 2, w - 4, 52, 22);
    g.fill();
    g.beginPath();
    g.moveTo(w / 2 - 10, 53);
    g.lineTo(w / 2, 68);
    g.lineTo(w / 2 + 10, 53);
    g.fill();
    g.fillStyle = '#3a2a1e';
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(text, w / 2, 29, 540);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, depthTest: false, fog: false }));
    const h = 0.42;
    sp.scale.set((h * w) / 70, h, 1);
    sp.renderOrder = 11;
    return sp;
  };

  return {
    /** 窗外的人說話（plazaChat） */
    say(id, text) {
      const p = plaza.get(id);
      if (!p || !text) return;
      for (const b of bubbles.filter((b) => b.p === p)) b.until = 0; // 同一個人只留最新一句
      const sp = makeBubble(String(text).slice(0, 40));
      sp.position.y = (p.tagBase ?? 1.6) + 0.42;
      p.group.add(sp);
      bubbles.push({ p, sp, until: performance.now() + 6000 });
    },
    clear() {
      for (const b of bubbles) b.sp.parent?.remove(b.sp);
      bubbles.length = 0;
    },
    render(dt, t) {
      const now = performance.now();
      for (let i = bubbles.length - 1; i >= 0; i--) {
        const b = bubbles[i];
        if (now < b.until && b.p.group.parent) continue;
        b.sp.parent?.remove(b.sp);
        b.sp.material.map.dispose();
        b.sp.material.dispose();
        bubbles.splice(i, 1);
      }
      const tent = forest.focusTent;
      if (!win.open || !tent) return;
      // 看不到紗網門（背對著）就不畫，省電
      camera.updateMatrixWorld();
      win.portal.updateWorldMatrix(true, false);
      frustum.setFromProjectionMatrix(tmp.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      if (!frustum.intersectsObject(win.portal)) return;
      if (lowPower && frame++ & 1) return; // 📱 手機：隔一幀畫一次
      // 圖的大小：電腦 75%、手機一半（貼上去隔著紗網，看不出來）
      renderer.getDrawingBufferSize(size);
      win.setRes(size.x, size.y);
      const k = lowPower ? 0.5 : 0.75;
      const w = Math.max(16, Math.round(size.x * k));
      const h = Math.max(16, Math.round(size.y * k));
      if (rt.width !== w || rt.height !== h) rt.setSize(w, h);

      // 帳篷裡的座標 → 廣場上那頂帳篷：門口對門口
      off.makeTranslation(0, 0, forest.focusDoorZ - win.zf);
      tent.updateWorldMatrix(true, false);
      M.multiplyMatrices(tent.matrixWorld, off);
      vcam.matrixWorld.multiplyMatrices(M, camera.matrixWorld);
      vcam.matrixWorldInverse.copy(vcam.matrixWorld).invert();
      vcam.projectionMatrix.copy(camera.projectionMatrix);
      // 斜的近平面：只畫門外面那一側
      P.set(0, 0, win.zf).applyMatrix4(M);
      N.set(0, 0, 1).transformDirection(M);
      plane.setFromNormalAndCoplanarPoint(N, P).applyMatrix4(vcam.matrixWorldInverse);
      clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant);
      const e = vcam.projectionMatrix.elements;
      q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]);
      clip.multiplyScalar(2 / clip.dot(q));
      e[2] = clip.x;
      e[6] = clip.y;
      e[10] = clip.z + 1;
      e[14] = clip.w;
      vcam.projectionMatrixInverse.copy(vcam.projectionMatrix).invert();

      // 廣場上的東西照常動（聖誕燈、雪、雪人…；營火、天空本來就一直在跑）
      camPos.setFromMatrixPosition(vcam.matrixWorld);
      vcam.position.copy(camPos); // 招牌淡出、雪花跟著鏡頭用的
      try {
        forest.update?.(dt, t, vcam);
      } catch {
        /* 廣場小動畫出錯也不影響帳篷 */
      }
      plaza.update(dt, t, { cam: camPos });

      // 只留營火廣場：其他東西（帳篷、自己、帳篷裡的人）先藏起來
      vis.length = 0;
      for (const o of scene.children) {
        vis.push(o.visible);
        o.visible = o === forest.group;
      }
      forest.group.visible = true;
      tent.visible = false;
      const sign = forest.focusSign;
      if (sign) sign.visible = false;
      const sky = forest.world?.sky;
      const skyParent = sky?.parent;
      const skyVis = sky?.visible;
      if (sky) {
        forest.group.add(sky);
        sky.visible = true;
      }
      const fog = scene.fog;
      const bg = scene.background;
      scene.fog = forest.fog ?? null;
      scene.background = forest.background ?? null;
      const shadowNeed = renderer.shadowMap.needsUpdate;
      renderer.shadowMap.needsUpdate = false;
      try {
        renderer.setRenderTarget(rt);
        renderer.render(scene, vcam);
      } finally {
        renderer.setRenderTarget(null);
        renderer.shadowMap.needsUpdate = shadowNeed;
        scene.fog = fog;
        scene.background = bg;
        if (sky) {
          if (skyParent && skyParent !== forest.group) skyParent.add(sky);
          sky.visible = skyVis;
        }
        tent.visible = true;
        if (sign) sign.visible = true;
        scene.children.forEach((o, i) => (o.visible = vis[i] ?? o.visible));
      }
    },
  };
}
