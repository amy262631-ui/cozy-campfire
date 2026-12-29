import * as THREE from 'three';
import { buildFurniture, canTint } from '/home/claude/cc-shop/src/game/furniture.js';
import { CATALOG_BY_ID, ALL_COLORS, hasColors } from '/home/claude/cc-shop/src/game/furnitureCatalog.js';
const r=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,alpha:true});document.body.append(r.domElement);r.setSize(200,200);
const B=CATALOG_BY_ID;
window.ids=()=>Object.values(B).filter(f=>hasColors(f)).map(f=>[f.id,f.zh,!!canTint(f.id)]);
window.shot=(id,c)=>{const s=new THREE.Scene();s.add(new THREE.HemisphereLight(0xffffff,0xd8c0a0,1.9));const L=new THREE.DirectionalLight(0xfff2dd,1.8);L.position.set(2,4,3);s.add(L);
 let o;try{o=buildFurniture(id,{color:c})}catch(e){return null}s.add(o);s.updateMatrixWorld(true);const b=new THREE.Box3().setFromObject(o),S=b.getBoundingSphere(new THREE.Sphere());
 const k=new THREE.PerspectiveCamera(26,1,.05,60),d=S.radius/Math.sin(13*Math.PI/180);k.position.copy(S.center).add(new THREE.Vector3(.5,.45,1).normalize().multiplyScalar(d));k.lookAt(S.center);r.setClearColor(0,0);r.render(s,k);return r.domElement.toDataURL('image/png').split(',')[1]};
