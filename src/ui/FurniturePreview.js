import * as THREE from 'three';
import { buildFurniture, disposeFurniture } from '../game/furniture.js';

/**
 * 🪑 家具／擺飾的 3D 預覽（12/5 施工區 10，規範第 10 條：兌換物要看得到 3D 模型）
 *   跟小舖的帳篷預覽（TentPreview.js）同一套做法：一個小 3D 畫面、自己慢慢轉；手指／滑鼠拖曳可以轉著看
 *   set(id)  換成要看的那一件；mount(el) 放進畫面
 *   畫面被拿掉（視窗關掉、換分頁）時自動 close()：模型、材質、WebGL 畫面全部 dispose
 */
export class FurniturePreview {
  constructor(width = 300, height = 190) {
    this.w = width;
    this.h = height;
    this.canvas = document.createElement('canvas');
    this.canvas.className = 'furn-preview';
    this.canvas.style.touchAction = 'none';
    this.renderer = null;
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, width / height, 0.01, 100);
    this.scene.add(new THREE.HemisphereLight(0xfff6ea, 0x6a5848, 1.7));
    const key = new THREE.DirectionalLight(0xfff0dc, 2.0);
    key.position.set(2, 3, 3);
    this.scene.add(key);
    this.model = null;
    this.id = '';
    this.angle = 0.6;
    this.dist = 3;
    this.center = new THREE.Vector3();
    this.running = false;
    this.drag = null;
    this.canvas.addEventListener('pointerdown', (e) => {
      e.stopPropagation();
      this.drag = { x: e.clientX, a: this.angle };
      this.canvas.setPointerCapture?.(e.pointerId);
    });
    this.canvas.addEventListener('pointermove', (e) => {
      if (!this.drag) return;
      this.angle = this.drag.a + (e.clientX - this.drag.x) * 0.012;
    });
    const up = () => (this.drag = null);
    this.canvas.addEventListener('pointerup', up);
    this.canvas.addEventListener('pointercancel', up);
  }

  /** 換成要看的家具 */
  set(id) {
    if (id === this.id && this.model) return;
    this.id = id;
    this.#dropModel();
    let obj = null;
    try {
      obj = buildFurniture(id, {});
    } catch {
      obj = null;
    }
    if (!obj) return;
    this.model = obj;
    this.scene.add(obj);
    obj.updateMatrixWorld(true);
    obj.userData.show?.(); // 🍁 平常躲著的（落葉堆裡的熊老闆）露出來
    const box = new THREE.Box3();
    obj.traverseVisible((o) => {
      if (!(o.isMesh || o.isPoints) || !o.geometry) return; // isPoints：🪩 星空投影燈上面的光點也要拍進去
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      box.union(new THREE.Box3().copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld));
    });
    if (box.isEmpty()) box.setFromObject(obj);
    box.getCenter(this.center);
    this.dist = (box.getSize(new THREE.Vector3()).length() || 1) * 1.9;
  }

  /** 放進畫面上的某個位置，開始轉 */
  mount(el) {
    if (!el) return;
    el.appendChild(this.canvas);
    this.start();
  }

  start() {
    if (this.running) return;
    this.running = true;
    let last = performance.now();
    const loop = (now) => {
      if (!this.running) return;
      // 視窗關掉、換掉內容 → 自己收乾淨
      if (!this.canvas.isConnected) return this.close();
      if (now - last >= 33) {
        if (!this.drag) this.angle += Math.min(0.1, (now - last) / 1000) * 0.5; // 沒在拖的時候慢慢自己轉
        last = now;
        this.model?.userData.tick?.(0.033, now / 1000);
        this.#draw();
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  }

  /** 🧹 關掉：模型、材質（共用的留著）、WebGL 畫面都釋放 */
  close() {
    this.running = false;
    this.#dropModel();
    this.id = '';
    if (this.renderer) {
      this.renderer.dispose();
      this.renderer.forceContextLoss?.();
      this.renderer = null;
    }
  }

  #dropModel() {
    if (!this.model) return;
    this.scene.remove(this.model);
    disposeFurniture(this.model);
    this.model = null;
  }

  #draw() {
    if (!this.model) return;
    if (!this.renderer) {
      try {
        this.renderer = new THREE.WebGLRenderer({ canvas: this.canvas, antialias: true, alpha: true });
      } catch {
        return;
      }
      this.renderer.setPixelRatio(Math.min(1.5, window.devicePixelRatio || 1));
      this.renderer.setSize(this.w, this.h, false);
      this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    }
    const c = this.center;
    this.camera.position.set(c.x + Math.sin(this.angle) * this.dist, c.y + this.dist * 0.42, c.z + Math.cos(this.angle) * this.dist);
    this.camera.lookAt(c);
    this.renderer.render(this.scene, this.camera);
  }
}
