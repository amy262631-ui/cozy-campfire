/**
 * 🏮 營地緣日的日期（純資料；ennichi.js 和家具目錄都讀這個檔）
 */
export const ENNICHI_FROM = '2027-01-14'; // 推版日（攤位、燈籠這天以前都不出現）
/** 一場一行：[週五, 週六]。1 月作者定的；2 月起預設每月第 2、第 4 個週五六（作者要換日期改這裡就好） */
export const ENNICHI_DATES = [['2027-01-15', '2027-01-16'], ['2027-01-29', '2027-01-30'], ...autoDates('2027-02', 11)];
export const ENNICHI_HOURS = [18, 24];

/** 從某個月開始往後 n 個月，每月第 2、第 4 個週五＋隔天週六 */
function autoDates(ym, n) {
  const out = [];
  let [y, m] = ym.split('-').map(Number);
  for (let k = 0; k < n; k++) {
    const fri = [];
    for (let d = 1; d <= 31 && fri.length < 4; d++) {
      const dt = new Date(Date.UTC(y, m - 1, d));
      if (dt.getUTCMonth() !== m - 1) break;
      if (dt.getUTCDay() === 5) fri.push(dt);
    }
    for (const f of [fri[1], fri[3]].filter(Boolean)) {
      const sat = new Date(f.getTime() + 86400e3);
      out.push([f.toISOString().slice(0, 10), sat.toISOString().slice(0, 10)]);
    }
    m++;
    if (m > 12) [y, m] = [y + 1, 1];
  }
  return out;
}


/** 🏮 緣日紀念燈籠：每一場一個（木牌寫那一場的日期，可以收集）；id 例：enn_lamp_270115 */
export const ennLampId = (fri) => `enn_lamp_${fri.slice(2).replace(/-/g, '')}`;
