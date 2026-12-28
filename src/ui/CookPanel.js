import { t } from '../i18n/i18n.js';
import { materialOf } from '../game/materials.js';

/**
 * 🍲 營火料理的外框和排法（作者 12/24：「更像時下遊戲設計」「更直覺好操作」「配色沿用本來的微調，別太亮色」）
 *   上面（進度、分頁）和料理卡片固定，只有中間的食譜會滑；電腦、橫的平板右邊放大圖詳細
 *   大按鈕永遠是「下一步」：能煮＝煮！、不在鍋子旁＝帶我去、缺材料＝去那個材料的地方
 *   食譜的規則、能不能煮都在 main.js（cook 分頁），這裡只有樣子和「下一步去哪」
 */
const CSS = `
.fish-modal.solo .fish-modal-card:has(.ck) { position: relative; display: flex; flex-direction: column; width: min(1080px, calc(100vw - 40px)); max-width: none; height: min(720px, calc(100dvh - 48px)); max-height: none; padding: 0; overflow: hidden; border-radius: 24px; background: #2b1f19; border: 2px solid #8a6440; box-shadow: 0 0 0 4px #1b130f99, 0 18px 50px #000a; }
.fish-modal-card:has(.ck) > .fish-modal-title, .fish-modal-card:has(.ck) > .fish-modal-close { display: none; }
.fish-modal-card:has(.ck) > :has(.ck) { flex: 1; min-height: 0; display: flex; flex-direction: column; }
.fish-modal-card:has(.ck) > .x-close { position: absolute; float: none; margin: 0; right: 12px; top: 12px; z-index: 5; }
/* 料理視窗開著：右上角的放大、語言、聲音先收起來，不要蓋住關閉 */
#ui:has(.fish-modal.solo.show .ck) > :is(#lang, #mixer, .ui-size-btn) { visibility: hidden; }
.ck { flex: 1; min-height: 0; display: flex; flex-direction: column; position: relative; }
.ck-top { flex: none; padding: 12px 14px 0; background: linear-gradient(#553b27, #402c1e); border-radius: 22px 22px 0 0; }
.ck-ttl { display: flex; align-items: center; gap: 11px; padding-right: 48px; }
.ck-ttl > i { flex: none; width: 46px; height: 46px; border-radius: 50%; display: grid; place-items: center; font-style: normal; font-size: 27px; background: #2b1f19; border: 2px solid #a87a4a; }
.ck-ttl b { font-size: 18px; }
.ck-prog { display: flex; align-items: center; gap: 8px; margin-top: 2px; font-size: 13px; color: #ecd3ad; }
.ck-prog u { width: 120px; height: 9px; border-radius: 9px; background: #0005; overflow: hidden; }
.ck-prog u i { display: block; height: 100%; border-radius: 9px; background: linear-gradient(90deg, #d98f45, #f0bb68); }
.ck-tabs { display: flex; gap: 5px; margin-top: 10px; }
.ck-tabs button { flex: 1 1 auto; min-width: 0; overflow: hidden; text-overflow: ellipsis; min-height: 44px; padding: 0 4px; border: 0; border-radius: 14px 14px 0 0; background: #0000002e; color: #d9bf9b; font: inherit; font-size: 15px; font-weight: 700; white-space: nowrap; cursor: pointer; }
.ck-tabs .on { background: #2b1f19; color: #ffd08a; }
.ck-tabs em { margin-left: 5px; padding: 1px 7px; border-radius: 9px; background: #b9522f; color: #fff; font-style: normal; font-size: 12px; }
.ck-body { flex: 1; min-height: 0; display: flex; }
.ck-scroll { flex: 1; min-width: 0; overflow-y: auto; overscroll-behavior: contain; -webkit-overflow-scrolling: touch; padding: 12px 14px 16px; scrollbar-width: thin; scrollbar-color: #7a5a3c transparent; }
.ck-rail { flex: none; width: 146px; padding: 12px 8px; display: flex; flex-direction: column; gap: 7px; overflow-y: auto; background: #241a15; scrollbar-width: none; }
.ck-rail button { position: relative; flex: none; min-height: 50px; display: flex; align-items: center; gap: 7px; padding: 0 10px; border: 2px solid transparent; border-radius: 14px; background: #3a2a20; color: #e8d3b4; font: inherit; font-size: 14px; font-weight: 700; text-align: left; cursor: pointer; }
.ck-rail i { font-style: normal; font-size: 21px; line-height: 1; }
.ck-rail span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.ck-rail em { margin-left: auto; padding: 1px 7px; border-radius: 9px; background: #0006; font-style: normal; font-size: 12px; }
.ck-rail .on { background: #6b4a2c; border-color: #d79a55; color: #ffe2b4; }
.ck .dish-grid { grid-template-columns: repeat(auto-fill, minmax(112px, 1fr)); gap: 12px 10px; margin: 0; padding-top: 6px; }
.ck .dish-card { padding: 9px 4px 8px; gap: 1px; border-radius: 17px; background: linear-gradient(#4d3829, #3e2c20); border-color: #6a4d35; min-height: 112px; }
.ck .dish-card.ok { border-color: #86b35c; background: linear-gradient(#4f4128, #403420); }
.ck .dish-card.sel { border-color: #f0b060; box-shadow: 0 0 0 3px #f0b06055, 0 3px 0 #0006; }
.ck .dish-card.lock:not(.ok) { opacity: 1; background: #33251c; border-color: #4a3627; color: #a08870; }
.ck-plate { position: relative; width: 74px; height: 54px; display: grid; place-items: center; }
.ck-plate::before { content: ''; position: absolute; left: 2px; right: 2px; bottom: 0; height: 28px; border-radius: 50%; background: radial-gradient(#cdbda6 0 46%, #b3a28a 50%, #8f7d67 100%); box-shadow: 0 3px 3px #0004; }
.dish-card.lock .ck-plate::before { opacity: .35; }
.ck .dish-card .dc-ic { position: relative; top: -5px; font-size: 38px; line-height: 44px; filter: drop-shadow(0 2px 1px #0006); }
.ck .dish-card.lock .dc-ic { filter: brightness(0) opacity(.5); }
.ck .dish-card .dc-nm { font-size: 13px; padding: 0 2px; white-space: normal; line-height: 1.2; min-height: 16px; display: -webkit-box; -webkit-box-orient: vertical; -webkit-line-clamp: 2; }
.ck .dc-fx { font-size: 12px; color: #e0b060; letter-spacing: -1px; }
.ck .dish-card .dc-badge { left: 50%; right: auto; top: -10px; transform: translateX(-50%); padding: 1px 9px; font-size: 11px; background: #6d9c47; color: #fff; white-space: nowrap; }
.ck .dc-have { position: absolute; right: 5px; top: 7px; z-index: 1; padding: 0 6px; border-radius: 9px; background: #1c1310d9; color: #ffdca6; font-size: 12px; font-weight: 700; }
.ck .cook-sheet { position: static; margin: 0; border-radius: 0; background: #37281e; border: 0; box-shadow: none; }
.ck-det { flex: none; }
.ck .cs-go { min-height: 50px; height: auto; padding: 6px 10px; border-radius: 16px; font-size: 18px; line-height: 1.25; background: linear-gradient(#e6a452, #c9782f); box-shadow: 0 4px 0 #7f451a; color: #2c1505; }
.ck .cs-go.go { background: linear-gradient(#739a5c, #547a42); box-shadow: 0 4px 0 #34512a; color: #fff; }
.ck .cs-go:disabled { background: #4d3b2e; color: #cbb59a; box-shadow: none; font-size: 14px; }
.ck .cs-why { margin: 0 0 8px; font-size: 13px; color: #ffab8c; text-align: left; }
.ck .cs-step { border-radius: 16px; }
.ck .cs-step button { width: 44px; height: 50px; }
.ck .cs-need { flex-direction: row; min-height: 34px; background: #0003; }
.ck .cs-need em { font-style: normal; }
.ck .cs-need.ok i { color: #a4cf7c; }
.ck .cs-need.no { box-shadow: inset 0 0 0 1.5px #b8634a; }
.ck .cs-big { background: none; }
.ck-done { display: grid; grid-template-columns: 1fr 1fr 1fr; gap: 8px; }
.ck-done > * { width: 100%; min-width: 0; margin: 0; }
.ck-done select.mini-sel { min-height: 50px; border-radius: 16px; border: 0; background: linear-gradient(#739a5c, #547a42); box-shadow: 0 4px 0 #34512a; color: #fff; font: inherit; font-size: 16px; font-weight: 800; text-align: center; text-align-last: center; padding: 0 4px; appearance: none; }
.ck-done select option { color: #222; background: #fff; }
.ck .cs-go.again { background: linear-gradient(#8a6a4c, #6b4f37); box-shadow: 0 4px 0 #42301f; color: #fff; }
.ck-mine { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 10px; }
.ck-mine .craft-row { margin: 0; }
.ck-mine .mini-btn, .ck-mine .mini-sel { min-height: 44px; min-width: 64px; }
.ck-empty { padding: 40px 16px; text-align: center; opacity: .85; line-height: 1.7; }
.ck-empty i { display: block; font-style: normal; font-size: 46px; }
.ck-in { max-width: 720px; margin: 0 auto; }
.ck-scroll:has(.pot-bar) { padding-bottom: 0; }
/* 電腦、橫的平板：右邊固定一欄放大圖 */
@media (min-width: 900px) and (min-aspect-ratio: 1/1) {
  .ck-menu .ck-det { width: 310px; border-left: 2px solid #1c1310; background: #37281e; overflow-y: auto; }
  .ck-menu .ck-det .cook-sheet { min-height: 100%; display: flex; flex-direction: column; padding: 18px 16px 18px; box-sizing: border-box; }
  .ck-menu .cs-row { flex-direction: column; text-align: center; gap: 4px; }
  .ck-menu .cs-row > div { align-items: center; }
  .ck-menu .cs-nm { font-size: 21px; }
  .ck-menu .cs-big { position: relative; width: 170px; height: 128px; font-size: 92px; line-height: 1; }
  .ck-menu .cs-big::before { content: ''; position: absolute; left: 2px; right: 2px; bottom: 2px; height: 70px; border-radius: 50%; background: radial-gradient(#cdbda6 0 46%, #b3a28a 50%, #8f7d67 100%); box-shadow: 0 5px 7px #0005; }
  .ck-menu .cs-big span { position: relative; top: -14px; filter: drop-shadow(0 4px 2px #0006); }
  .ck-menu .cs-needs { display: grid; grid-template-columns: 1fr; margin: 12px 0; }
  .ck-menu .cs-need { min-height: 40px; padding: 4px 12px; font-size: 14px; }
  .ck-menu .cs-need i { margin-left: auto; }
  .ck-menu .cs-need b { font-size: 20px; }
  .ck-menu .cs-end { margin-top: auto; }
}
/* 直的平板、手機：料理卡片固定在下面 */
@media (max-width: 899px), (max-aspect-ratio: 1/1) {
  .fish-modal.solo .fish-modal-card:has(.ck) { height: min(980px, calc(100dvh - 48px)); }
  .ck-menu.ck-body { display: grid; grid-template-columns: auto 1fr; grid-template-rows: minmax(0, 1fr) auto; }
  .ck-menu .ck-det { grid-column: 1 / -1; border-top: 2px solid #b98a50; border-radius: 22px 22px 0 0; background: #37281e; box-shadow: 0 -8px 20px #0007; overflow: hidden; z-index: 1; }
  .ck-menu .cook-sheet { padding: 12px 14px 14px; }
  .ck-menu .cs-big { width: 56px; height: 50px; font-size: 42px; }
}
@media (max-width: 640px) {
  .fish-modal.solo .fish-modal-card:has(.ck) { width: calc(100vw - 16px) !important; height: calc(100dvh - 16px) !important; border-radius: 20px; }
  .ck-top { padding: 9px 10px 0; }
  .ck-ttl > i { width: 40px; height: 40px; font-size: 23px; }
  .ck-tabs { margin-top: 7px; }
  .ck-tabs button { font-size: 14px; }
  html:not([lang^='zh']) .ck-tabs button { font-size: 12.5px; }
  .ck-menu.ck-body { grid-template-columns: 1fr; grid-template-rows: auto minmax(0, 1fr) auto; }
  .ck-rail { width: auto; flex-direction: row; gap: 6px; padding: 9px 10px 7px; overflow: visible; }
  .ck-rail button { flex: 1 1 0; min-width: 0; min-height: 48px; padding: 3px 0 2px; flex-direction: column; justify-content: center; gap: 1px; font-size: 11px; text-align: center; border-radius: 13px; }
  .ck-rail span { max-width: 100%; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; }
  .ck-rail i { font-size: 19px; }
  .ck-rail em { position: absolute; right: -3px; top: -6px; margin: 0; padding: 0 6px; background: #6d9c47; color: #fff; font-size: 11px; }
  .ck-scroll { padding: 8px 10px 12px; }
  .ck .cs-needs { display: grid; grid-auto-flow: column; grid-auto-columns: minmax(0, 1fr); gap: 6px; margin: 9px 0; }
  .ck .cs-need { flex-direction: column; justify-content: center; gap: 0; padding: 4px 2px; font-size: 12px; line-height: 1.25; }
  .ck .cs-need b { font-size: 19px; }

  /* 12/24 作者「菜色按鈕小一點」：一排 4 個、下面那塊壓扁，一次看得到更多道 */
  .ck .dish-grid { grid-template-columns: repeat(4, 1fr); gap: 11px 7px; }
  .ck .dish-card { min-height: 88px; padding: 7px 2px 5px; border-radius: 14px; }
  .ck-plate { width: 54px; height: 39px; }
  .ck .ck-plate .dish-pic { width: 58px; height: 58px; }
  .ck-plate::before { height: 20px; }
  .ck .dish-card .dc-ic { top: -4px; font-size: 28px; line-height: 33px; }
  .ck .dish-card .dc-nm { font-size: 11.5px; line-height: 1.15; }
  .ck .dc-fx { font-size: 11px; line-height: 1.2; }
  .ck .dish-card .dc-badge { top: -9px; padding: 0 7px; font-size: 10.5px; }
  .ck .dc-have { right: 3px; top: 5px; padding: 0 5px; font-size: 11px; }
  .ck-menu .cook-sheet { padding: 8px 12px 12px; }
  .ck-menu .cs-big { width: 44px; height: 40px; font-size: 34px; }
  .ck .cs-needs { margin: 6px 0 8px; }
  .ck .cs-need { display: grid; grid-template-columns: auto auto; justify-content: center; align-items: center; column-gap: 4px; min-height: 40px; padding: 3px 2px; font-size: 11.5px; line-height: 1.15; }
  .ck .cs-need b { font-size: 17px; line-height: 1.1; white-space: nowrap; }
  .ck .cs-need i { order: 1; font-size: 13px; white-space: nowrap; }
  .ck .cs-need em { order: 2; grid-column: 1 / -1; max-width: 100%; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; text-align: center; }
  .ck .cs-go { min-height: 46px; }
  .ck .cs-step button { height: 46px; }
  .ck .cs-why { margin-bottom: 6px; font-size: 12.5px; }
}
`;
let styled = false;
export function cookStyle() {
  if (styled) return;
  styled = true;
  const s = document.createElement('style');
  s.textContent = CSS;
  document.head.appendChild(s);
}

/** 外框：n／total 進度、分頁（tabs：[[id, 文字, 右邊小數字]]） */
export const cookShell = ({ n, total, tabs, view, body }) => `<div class="ck"><div class="ck-top"><div class="ck-ttl"><i>🍲</i><div><b>${t('營火料理')}</b><div class="ck-prog"><u><i style="width:${Math.min(100, (n / Math.max(1, total)) * 100).toFixed(1)}%"></i></u>${n}／${total}</div></div></div>
  <div class="ck-tabs">${tabs.map(([id, label, k]) => `<button type="button" class="${view === id ? 'on' : ''}" data-cookview="${id}">${label}${k ? `<em>${k}</em>` : ''}</button>`).join('')}</div></div>${body}</div>`;

/** 缺的材料去哪裡拿：{ to: 地方, txt } */
function whereOf(spec) {
  const m = spec.id ? materialOf(spec.id) : null;
  const type = m?.type ?? spec.type;
  const name = m ? t(m.zh) : '';
  if (type === 'veg') return { to: 'campground', txt: m ? t('🌱 去菜園種{x}', { x: name }) : t('🌱 去菜園種菜') };
  if (spec.id === 'salt_egg') return { to: 'home', txt: t('🏺 回帳篷醃鹹蛋') };
  if (type === 'egg') return { to: 'campground', txt: t('🐔 回營位撿蛋') };
  if (['flower', 'mush', 'fruit', 'nut'].includes(type)) return { to: 'mist_forest', txt: m ? t('🍄 去迷霧森林找{x}', { x: name }) : t('🍄 去迷霧森林採集') };
  if (['shell', 'stone', 'shrimp', 'clam', 'crab', 'oyster', 'tideshell', 'pondshrimp', 'octo', 'squid'].includes(type)) return { to: 'lake_dock', txt: m ? t('🏖️ 去湖畔找{x}', { x: name }) : t('🏖️ 去湖畔找') };
  return null;
}
/**
 * 下一步：回傳 { txt, to }（to：hud.onGo 的地方、'pot'＝走到料理鍋、'season'＝買調味料）；沒有可以帶去的地方就 null（按鈕照舊寫原因）
 * k：{ on 現在煮得出來的季節, atHome, grill, miss 缺的第一樣材料, sea 缺調味料, egg 缺溫泉蛋, onsen 溫泉谷開了沒, here }
 */
export function nextStep(d, k) {
  if (d.spa || (k.egg && !k.miss)) return k.onsen ? { to: 'onsen', txt: t('♨️ 去溫泉谷泡蛋') } : null;
  if (d.enn || !k.on) return null;
  if (k.miss) return whereOf(k.miss);
  if (k.sea) return { to: 'season', txt: t('🧂 去買調味料') };
  if (d.grill && !k.grill) return { to: 'campground', txt: t('🍖 去營地找烤肉爐') };
  if (d.pond) return { to: 'lake_dock', txt: t('🎣 去釣蝦場烤') };
  if (d.bake && k.atHome !== 'oven') return { to: 'home', txt: t('🥧 回帳篷用小烤箱') };
  if (k.atHome && k.homeNo) return null;
  if (!k.here) return { to: 'pot', txt: t('👉 帶我去料理鍋') };
  return null;
}
