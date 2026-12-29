import * as THREE from 'three';
/**
 * 🪩 星空投影燈的星空（作者 12/29 12:23「效果回到之前、再華麗一點，不要現在星星」；選圖 221 的 B：會發光的小鑽石＋銀河＋燈光，12:30「白霧淡淡的」）
 *   全部的光點只畫一次（形狀、閃爍都交給顯示卡算），不會比原本 26 顆分開畫重
 */
const rnd = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647);
const PAL = [0xfff4c8, 0xffffff, 0xbfdcff, 0xffd3ea, 0xd9c8ff];
const VS = `attribute float size; attribute vec3 tone; attribute vec2 k; uniform float t; uniform float px; varying vec3 c; varying float a; varying float kind;
void main(){ c=tone; kind=k.y; vec3 p=position; float w=0.5+0.5*sin(t*(1.1+fract(k.x*7.3)*1.6)+k.x*40.0);
 a=kind<0.5?0.35+0.65*w*w:kind<1.5?0.75+0.25*w:0.8+0.2*sin(t*0.4+k.x*9.0);
 p.y+=sin(t*0.6+k.x*30.0)*0.018; vec4 m=modelViewMatrix*vec4(p,1.0); gl_Position=projectionMatrix*m;
 gl_PointSize=min(size*(kind<0.5?0.75+0.35*w:1.0)*length(modelMatrix[1].xyz)*px*projectionMatrix[1][1]/max(0.05,-m.z),kind<1.5?160.0:360.0); }`;
// 0＝亮亮的小鑽石＋四個尖角拉長的光　1＝細細的星塵　2＝柔柔的星雲
const FS = `varying vec3 c; varying float a; varying float kind;
void main(){ vec2 q=(gl_PointCoord-0.5)*2.0; float d=length(q); if(d>1.0) discard; vec2 b=abs(q); float v;
 if(kind<0.5) v=smoothstep(0.30,0.20,b.x*1.25+b.y)+(1.0-d)*(0.012/(b.x*b.y*3.0+0.014))*0.85+pow(1.0-d,3.0)*0.45;
 else if(kind<1.5) v=pow(1.0-d,1.6); else v=pow(1.0-d,2.0)*0.13;
 gl_FragColor=vec4(mix(c,vec3(1.0),kind<0.5?clamp(v-0.75,0.0,0.75):0.0),min(1.0,v*a)); }`;
const N = 64;
let geo = null;
const mat = new THREE.ShaderMaterial({ uniforms: { t: { value: 0 }, px: { value: 400 } }, vertexShader: VS, fragmentShader: FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending });
/** 形狀大家共用：一圈一圈往外散，中間高、旁邊低 */
function skyGeo() {
  if (geo) return geo;
  const R = rnd(77);
  const [P, S, T, K] = [[], [], [], []];
  const c = new THREE.Color();
  const put = (x, y, z, size, col, kind) => {
    P.push(x, y, z);
    S.push(size);
    c.setHex(col);
    T.push(c.r, c.g, c.b);
    K.push(R(), kind);
  };
  for (let i = 0; i < N; i++) {
    const a = i * 2.399;
    const r = 0.18 + Math.sqrt((i + 0.5) / N) * 0.98;
    const big = i % 9 === 4;
    put(Math.cos(a) * r, 0.34 * (1 - (r / 1.16) ** 2) + (R() - 0.5) * 0.3, Math.sin(a) * r, big ? 0.36 : 0.13 + R() * 0.12, PAL[big ? i % 2 : i % 5], 0);
  }
  // 銀河：斜斜一道弧
  for (let i = 0; i < 150; i++) {
    const u = R() * 2 - 1;
    const w = (R() + R() - 1) * 0.2;
    put(u * 1.12, 0.36 * (1 - u * u) + w * 0.5 + 0.04, u * 0.42 + w, 0.022 + R() * 0.028, PAL[1 + (i % 4)], 1);
  }
  for (let i = 0; i < 11; i++) {
    const u = i / 5 - 1;
    put(u, 0.34 * (1 - u * u) + 0.03, u * 0.4, 0.95, [0x8f7bff, 0xff8fc8, 0x6fb4ff][i % 3], 2);
  }
  geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3));
  geo.setAttribute('size', new THREE.Float32BufferAttribute(S, 1));
  geo.setAttribute('tone', new THREE.Float32BufferAttribute(T, 3));
  geo.setAttribute('k', new THREE.Float32BufferAttribute(K, 2));
  return geo;
}
/** 從燈往上灑開的光：淡淡的，邊邊慢慢不見（作者：不要很白） */
const beamGeo = new THREE.CylinderGeometry(0.95, 0.1, 1.2, 40, 1, true);
const beamMat = new THREE.ShaderMaterial({
  vertexShader: 'varying float h; varying vec3 n; varying vec3 e; void main(){ h=uv.y; n=normalMatrix*normal; vec4 m=modelViewMatrix*vec4(position,1.0); e=-m.xyz; gl_Position=projectionMatrix*m; }',
  fragmentShader: 'varying float h; varying vec3 n; varying vec3 e; void main(){ float f=abs(dot(normalize(n),normalize(e))); gl_FragColor=vec4(0.72,0.66,1.0,pow(f,3.0)*pow(1.0-h,1.3)*0.11); }',
  transparent: true,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
  side: THREE.DoubleSide,
});
const V4 = new THREE.Vector4();
const sized = (p) => {
  p.onBeforeRender = (r) => {
    mat.uniforms.px.value = r.getCurrentViewport(V4).w * 0.5; // 手機、電腦、小圖都一樣大
    mat.uniformsNeedUpdate = true;
  };
  return p;
};
/** 🔭 望遠鏡看星星用同一種光點：[x, y, z, 大小, 顏色, 種類（0 小鑽石 1 星塵 2 星雲）]；收的時候只丟形狀 */
export function glints(list) {
  const c = new THREE.Color();
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(list.flatMap((q) => q.slice(0, 3)), 3));
  g.setAttribute('size', new THREE.Float32BufferAttribute(list.map((q) => q[3]), 1));
  g.setAttribute('tone', new THREE.Float32BufferAttribute(list.flatMap((q) => (c.setHex(q[4]), [c.r, c.g, c.b])), 3));
  g.setAttribute('k', new THREE.Float32BufferAttribute(list.flatMap((q, i) => [(i * 0.618) % 1, q[5]]), 2));
  const p = sized(new THREE.Points(g, mat));
  p.frustumCulled = false;
  return p;
}
export const glintTick = (t) => (mat.uniforms.t.value = t);
/** 星空一片；userData.tick(時間) 會慢慢轉、一閃一閃 */
export function buildStarSky() {
  const g = new THREE.Group();
  const p = new THREE.Points(skyGeo(), mat);
  const beam = new THREE.Mesh(beamGeo, beamMat);
  beam.position.y = 0.95;
  beam.userData.isBeam = true; // 光不會有影子
  p.renderOrder = beam.renderOrder = 3; // 跟玻璃一樣晚一點畫，不會被半透明的二樓地板蓋掉
  beam.raycast = () => {};
  g.add(p, beam);
  p.position.y = 1.6;
  p.raycast = () => {}; // 點家具時不要點到光點
  sized(p);
  g.userData.tick = (t) => {
    mat.uniforms.t.value = t;
    p.rotation.y = t * 0.12;
  };
  return g;
}
/** 大家共用的形狀、材質（清家具時留著） */
export const starSkyShared = () => [skyGeo(), mat, beamGeo, beamMat];
