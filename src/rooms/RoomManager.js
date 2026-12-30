import * as THREE from 'three';
import { t } from '../i18n/i18n.js';

const FADE_MS = 450;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

/**
 * 房間（地點）管理：
 * - 玩家走進入口 → 黑幕淡出 → 換場景資料（Group、霧、燈光、碰撞、聲音）→ 通知伺服器換房 → 淡入
 * - 森林的星空會搬到戶外的子房間（樹屋、湖畔）共用
 */
export class RoomManager {
  /**
   * @param {object} o
   * @param {THREE.Scene} o.scene
   * @param {Record<string, any>} o.rooms   id → room
   * @param {string} o.start                起始房間
   */
  constructor({ scene, rooms, start, player, cameraRig, actions, input, hud, audio, onEnter }) {
    Object.assign(this, { scene, rooms, player, cameraRig, actions, input, hud, audio, onEnter });
    this.forest = rooms.forest_main;
    this.current = null;
    this.busy = false;

    for (const room of Object.values(rooms)) {
      room.group.visible = false;
      scene.add(room.group);
    }

    this.fadeEl = document.createElement('div');
    this.fadeEl.className = 'fade';
    document.body.appendChild(this.fadeEl);

    this.#activate(rooms[start]);
  }

  /** 立刻切到某個房間（不含淡出淡入與網路） */
  #activate(room, from = null) {
    if (this.current) this.current.group.visible = false;
    if (this.current && this.current !== room) this.current.onHide?.(); // 🔦 離開房間：收拾（迷霧森林的蟲、燈）
    this.current = room;
    room.group.visible = true;
    this.scene.fog = room.fog ?? null;
    this.scene.background = room.background ?? null;

    // 星空：戶外房間共用森林那片天空
    const sky = this.forest.world.sky;
    if (room.outdoor) room.group.add(sky);
    sky.visible = !!room.outdoor && !room.foggySky; // 🌫️ 起霧的森林：天空也是霧，看不到星星

    // 玩家位置
    const spawn = (from && room.returnSpawn?.[from]) || room.spawn;
    if (spawn) {
      this.player.position.set(spawn.x, 0, spawn.z);
      this.player.rotationY = spawn.ry;
    }
    this.player.velocity.set(0, 0, 0);

    // 動作與相機
    this.actions.room = room;
    this.actions.campfire = room.campfire ?? null;
    this.cameraRig.occluders = room.occluders ?? [];
    this.cameraRig.indoor = (room.cameraDistance ?? 7) < 6; // 帳篷、樹屋、交流帳篷：掛機時鏡頭不拉遠
    this.#snapCamera(room.cameraDistance ?? 7, spawn);

    this.audio.setRoomPreset(room.audio, { focusMode: !!room.focusMode });
    if (room.campfire) this.audio.setFirePosition({ x: 0, y: 0.5, z: 0 });
    this.onEnter?.(room, from);
  }

  #snapCamera(distance, spawn) {
    const rig = this.cameraRig;
    // 在角色背後；房間可以指定稍微偏一點的角度（避開招牌、看到更多場景）
    const yaw = this.player.rotationY + Math.PI + (spawn?.camYaw ?? 0);
    rig.pitch = rig.target.pitch = spawn?.camPitch ?? 0.36;
    rig.yaw = rig.target.yaw = yaw;
    rig.distance = rig.target.distance = distance;
    rig.blockedDistance = Infinity;
    rig.focus.copy(this.player.position).add(new THREE.Vector3(0, 1, 0));
  }

  /**
   * 換房間（含黑幕與伺服器通知）
   * @param {string} id
   * @param {(id: string) => Promise<any>} [network] 回傳伺服器的房間資料
   */
  async switchTo(id, network, { force = false } = {}) {
    const target = this.rooms[id];
    if (!target || this.busy || (target === this.current && !force)) return; // force：同一個房間也重進（別人帳篷 → 我的帳篷）
    this.busy = true;
    const from = this.current.id;

    this.input.enabled = false;
    this.actions.forceFree();
    this.fadeEl.textContent = target.label;
    this.fadeEl.classList.add('show');
    await wait(FADE_MS);

    this.#activate(target, from);
    let netResult = null;
    try {
      netResult = await network?.(id);
    } catch {
      /* 離線或逾時：當作單人模式 */
    }
    const stay = this.onSwitched?.(target, netResult, from) !== false; // false：那裡滿了，馬上要送回原本的地方

    await wait(250);
    this.fadeEl.classList.remove('show');
    this.input.enabled = true;
    this.input.markActive();
    this.busy = false;
    if (stay) this.hud.toast(t('來到了 {place}', { place: target.label }));
  }

  /** 每幀：檢查是否走進入口、更新房間動畫 */
  update(dt, elapsed, camera) {
    const room = this.current;
    // 森林的天空與火持續運作（星空在戶外房間共用，火勢多人同步）
    this.forest.world.update(dt, elapsed, camera);
    this.forest.campfire.update(dt, elapsed);
    room.update?.(dt, elapsed, camera, this.actions);

    // 🚲 12/9 作者「騎車可以穿越區域門」：騎腳踏車也能走進營地的拱門（換區照樣騎著；大門回營火會自動下車）
    if (this.busy || (this.actions.state !== 'free' && this.actions.state !== 'ride' && this.actions.state !== 'drive')) return null;
    if (this.holdExit?.()) return null; // 🛠️ 作者 11/27：布置中不會因為走到門口就被送出帳篷（要按「離開」才出去）
    const p = this.player.position;
    for (const e of room.entrances ?? []) {
      if (e.closed?.()) continue; // 🧭 12/20 週末才開的入口
      if (Math.hypot(p.x - e.x, p.z - e.z) >= e.r) continue;
      // 🚪 12/30 作者 20:06：自己走進去才換地方；被別人擠進門口的不算（自己走出來、再走進去才算）
      const v = this.player.velocity;
      if (this.actions.state === 'free' && Math.hypot(v.x, v.z) < 0.05) this._shoved = true;
      return this._shoved ? null : e.to;
    }
    this._shoved = false;
    return null;
  }
}
