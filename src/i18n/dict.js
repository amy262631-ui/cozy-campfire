/**
 * 翻譯表（由中文原文對應到各語言）。12/5 起依語言拆成 en.js、ja.js、ko.js（規範第 14 條），這裡只負責合起來。
 * 遊戲本身不從這裡載入（i18n.js 只下載玩家選的那個語言），留著給需要一次拿全部語言的工具用。
 * 新增文字時：在程式裡用 t('中文')，再到 en.js、ja.js、ko.js 補上翻譯；俄文在 dict_ru.js。
 */
import { EN } from './en.js';
import { JA } from './ja.js';
import { KO } from './ko.js';

export const DICT = { en: EN, ja: JA, ko: KO };
