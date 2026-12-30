import * as THREE from 'three';

/**
 * 🎇 跨年仙女棒（作者 12/6：大家都看得到）：拿在右手邊，一直冒金色小火花；人一走動、跳舞，火花就拖成一條軌跡
 *   不接到角色骨架上（兩種角色的手不一樣），放在角色右前方、手的高度，跟著角色轉
 *   set(key, getChar, on)：誰拿著（自己 'me'、別人 'r<id>'）
 * ⚡ 規範 11～13（作者 12/31 05:56 改）：自己的一定看得到；別人最近的 STICKS 支看得到棒子，其中最近的 SPARKS 支才冒火花
 *   棒子全部一次畫完（InstancedMesh）；火花一開始就建好；每幀不 new；手機火花少一點
 */
const SPARKS = 8; // 別人最多幾支冒火花（自己的另外算）
const STICKS = 20; // 別人最多看得到幾支棒子

/**
 * ✨ 更絢爛（作者 12/31 05:56）：0 號點＝棒子頭往四周噴的放射光（線條一直換），其他＝會閃的小星芒，金白為主、帶一點粉藍紫
 *   樣子都在顯示卡裡算，一個人只畫一次；life 1 → 0 慢慢變小變暗
 */
const TONES = [0xffd76a, 0xfff3c4, 0xffb347, 0xffffff, 0xffd76a, 0xff9ec8, 0x9fd0ff, 0xffe08a, 0xcfa8ff, 0xffc46a];
const VS = `attribute vec3 tone; attribute vec2 k; attribute float life; uniform float px; varying vec3 c; varying float a; varying float kind; varying float sd;
void main(){ c=tone; kind=k.y; a=life; sd=fract(k.x*91.7+position.y*3.0); vec4 m=modelViewMatrix*vec4(position,1.0); gl_Position=projectionMatrix*m;
 float s=kind>0.5?k.x:k.x*(0.35+0.65*life); gl_PointSize=life<=0.0?0.0:min(s*px*projectionMatrix[1][1]/max(0.05,-m.z),kind>0.5?420.0:90.0); }`;
const FS = `uniform float t; varying vec3 c; varying float a; varying float kind; varying float sd;
float h(float n){ return fract(sin(n*12.9898)*43758.5453); }
void main(){ if(a<=0.0) discard; vec2 q=(gl_PointCoord-0.5)*2.0; float d=length(q); if(d>1.0) discard; vec2 b=abs(q); float v; vec3 col=c;
 if(kind>0.5){ float f=floor(t*16.0); float an=(atan(q.y,q.x)/6.28318+0.5)*26.0; float id=floor(an); float r=h(id+f*3.7+sd); float w=abs(fract(an)-0.5)*d*2.0;
  float len=0.35+0.65*r; float ray=smoothstep(0.11,0.0,w)*smoothstep(len,len*0.25,d);
  v=ray*0.9+pow(1.0-d,6.0)*1.5+pow(1.0-d,2.0)*0.16; col=mix(mix(c,vec3(1.0,0.62,0.78),step(0.86,h(id+f*1.3))),vec3(1.0),clamp(1.1-d*3.2,0.0,1.0)); }
 else { v=smoothstep(0.34,0.16,b.x*1.2+b.y)+(1.0-d)*(0.012/(b.x*b.y*3.0+0.014))*0.8+pow(1.0-d,3.0)*0.4; col=mix(c,vec3(1.0),clamp(v-0.8,0.0,0.8)); v*=min(1.0,a*1.8); }
 gl_FragColor=vec4(col,min(1.0,v)); }`;

export function createSparklers(scene, { lowFx = false } = {}) {
  const N = lowFx ? 44 : 84;
  const LIFE = 0.95; // 火花飛多久（秒）
  const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, px: { value: 400 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
  const v4 = new THREE.Vector4();
  const c = new THREE.Color();
  const tone = new Float32Array(N * 3);
  const kind = new Float32Array(N * 2);
  for (let i = 0; i < N; i++) {
    c.setHex(i ? TONES[i % TONES.length] : 0xffd27a).toArray(tone, i * 3);
    kind[i * 2] = i ? 0.08 + ((i * 0.618) % 1) * 0.12 : 0.95;
    kind[i * 2 + 1] = i ? 0 : 1;
  }
  const toneA = new THREE.BufferAttribute(tone, 3); // 大家共用
  const kindA = new THREE.BufferAttribute(kind, 2);
  const stickGeo = new THREE.CylinderGeometry(0.008, 0.008, 0.42, 4);
  stickGeo.translate(0, 0.21, 0);
  const inst = (geo, mat) => {
    const m = new THREE.InstancedMesh(geo, mat, STICKS + 1);
    m.count = 0;
    m.visible = false;
    m.frustumCulled = false;
    m.raycast = () => {};
    scene.add(m);
    return m;
  };
  const sticks = inst(stickGeo, new THREE.MeshStandardMaterial({ color: 0x8a8a8a, metalness: 0.6, roughness: 0.4 }));
  const tips = inst(new THREE.SphereGeometry(0.03, 8, 6), new THREE.MeshBasicMaterial({ color: 0xfff2b0, toneMapped: false, fog: false }));
  // 火花：0 號固定給自己，其他給最近的人
  const fx = Array.from({ length: SPARKS + 1 }, () => {
    const pos = new Float32Array(N * 3).fill(-99);
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const life = new Float32Array(N);
    geo.setAttribute('life', new THREE.BufferAttribute(life, 1));
    geo.setAttribute('tone', toneA);
    geo.setAttribute('k', kindA);
    const pts = new THREE.Points(geo, mat);
    pts.renderOrder = 3;
    pts.raycast = () => {};
    pts.onBeforeRender = (rd) => {
      mat.uniforms.px.value = rd.getCurrentViewport(v4).w * 0.5;
      mat.uniformsNeedUpdate = true;
    };
    pts.frustumCulled = false;
    pts.visible = false;
    scene.add(pts);
    return { who: null, pts, pos, life, geo, ps: Array.from({ length: N }, () => ({ p: new THREE.Vector3(0, -99, 0), v: new THREE.Vector3(), t: 9 })), spawn: 0 };
  });
  const holders = new Map(); // key → { key, get, d, fx, show }
  let near = []; // 這一輪看得到的（自己排第一，再來由近到遠）
  let pickT = 0;
  const root = new THREE.Vector3();
  const quat = new THREE.Quaternion();
  const off = new THREE.Vector3();
  const tipW = new THREE.Vector3();
  const one = new THREE.Vector3(1, 1, 1);
  const sc = new THREE.Vector3();
  const m4 = new THREE.Matrix4();
  const tilt = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(1, 0, 0), 0.7);

  /** 人還在畫面上嗎（換房間、太遠被藏起來的不畫） */
  const seen = (h) => {
    const r = h.get()?.root;
    return !!r?.parent && r.visible && r.parent.visible;
  };
  const drop = (f) => {
    if (f.who) f.who.fx = null;
    f.who = null;
    f.pts.visible = false;
  };
  const give = (f, h) => {
    f.who = h;
    h.fx = f;
    f.spawn = 0;
    for (const q of f.ps) q.t = 9;
    f.pos.fill(-99);
    f.life.fill(0);
  };
  const remove = (key) => {
    const h = holders.get(key);
    if (!h) return;
    if (h.fx) drop(h.fx);
    holders.delete(key);
    pickT = 0;
  };
  /** 半秒重新挑一次：誰離鏡頭近 */
  const pick = (eye) => {
    near = [];
    for (const h of holders.values()) {
      if (!seen(h)) h.d = Infinity;
      else if (h.key === 'me') h.d = -1;
      else {
        h.get().root.getWorldPosition(root);
        h.d = eye ? root.distanceToSquared(eye) * (h.fx ? 0.8 : 1) : 0; // 已經在冒的優先一點，才不會兩個人一直換來換去
      }
      if (h.d < Infinity) near.push(h);
    }
    near.sort((a, b) => a.d - b.d);
    const me = near[0]?.key === 'me' ? 1 : 0;
    near.length = Math.min(near.length, STICKS + me);
    for (const f of fx) if (f.who && near.indexOf(f.who) < 0) drop(f);
    for (let i = SPARKS + me; i < near.length; i++) if (near[i].fx) drop(near[i].fx);
    for (let i = 0; i < near.length && i < SPARKS + me; i++) {
      const h = near[i];
      if (h.fx) continue;
      const f = h.key === 'me' ? fx[0] : fx.find((x, k) => k > 0 && !x.who);
      if (f) give(f, h);
    }
  };

  return {
    /** key 拿起／收起仙女棒 */
    set(key, getChar, on) {
      if (!on) return remove(key);
      const h = holders.get(key);
      if (h) h.get = getChar;
      else {
        holders.set(key, { key, get: getChar, d: 0, fx: null });
        pickT = 0;
      }
    },
    has(key) {
      return holders.has(key);
    },
    /** 已經不在畫面上的人（離開房間、下線）收掉，把位子讓出來 */
    prune(alive) {
      for (const key of holders.keys()) if (!alive(key)) remove(key);
    },
    /** eye＝鏡頭位置（挑最近的人用） */
    update(dt, eye) {
      if (!holders.size) {
        if (sticks.visible) {
          sticks.visible = tips.visible = false;
          near = [];
        }
        return;
      }
      if ((pickT -= dt) <= 0) {
        pickT = 0.5;
        pick(eye);
      }
      mat.uniforms.t.value = (mat.uniforms.t.value + dt) % 60;
      let n = 0;
      for (const h of near) {
        const f = h.fx;
        if (!holders.has(h.key) || !seen(h)) {
          if (f) f.pts.visible = false;
          continue;
        }
        const ch = h.get();
        ch.root.getWorldPosition(root);
        ch.root.getWorldQuaternion(quat);
        // 右手邊前面、手的高度；棒子往前上斜
        off.set(-0.3, 0.42, 0.18).applyQuaternion(quat);
        root.add(off);
        quat.multiply(tilt);
        sticks.setMatrixAt(n, m4.compose(root, quat, one));
        tipW.set(0, 0.42, 0).applyQuaternion(quat).add(root);
        tips.setMatrixAt(n, m4.compose(tipW, quat, sc.setScalar((f ? 0.8 : 1.1) + Math.random() * 0.5)));
        n++;
        if (!f) continue;
        f.pts.visible = true;
        f.spawn = Math.min(24, f.spawn + dt * (lowFx ? 52 : 100));
        tipW.toArray(f.pos, 0);
        f.life[0] = 1;
        for (let i = 1; i < N; i++) {
          const q = f.ps[i];
          if (q.t >= LIFE && f.spawn >= 1) {
            f.spawn -= 1;
            q.t = Math.random() * 0.2;
            q.p.copy(tipW);
            const a = Math.random() * Math.PI * 2;
            const b = Math.random() * 2 - 1;
            const w = Math.sqrt(1 - b * b);
            const sp = i % 7 === 0 ? 1.9 + Math.random() * 0.7 : 0.6 + Math.random() * 1.1; // 有幾顆飛得特別遠
            q.v.set(w * Math.cos(a) * sp, b * sp + 0.25, w * Math.sin(a) * sp);
          }
          if (q.t < LIFE) {
            q.t += dt;
            q.v.multiplyScalar(1 - Math.min(0.5, 1.6 * dt));
            q.v.y -= 1.9 * dt;
            q.p.addScaledVector(q.v, dt);
            q.p.toArray(f.pos, i * 3);
            f.life[i] = Math.max(0, 1 - q.t / LIFE);
          } else f.life[i] = 0;
        }
        f.geo.attributes.life.needsUpdate = true;
        f.geo.attributes.position.needsUpdate = true;
      }
      sticks.count = tips.count = n;
      sticks.visible = tips.visible = n > 0;
      sticks.instanceMatrix.needsUpdate = tips.instanceMatrix.needsUpdate = true;
    },
  };
}
