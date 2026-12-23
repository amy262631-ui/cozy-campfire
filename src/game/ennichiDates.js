/**
 * 🏮 營地緣日的日期（純資料；ennichi.js 和家具目錄都讀這個檔）
 */
export const ENNICHI_FROM = '2027-01-14'; // 推版日（攤位、燈籠這天以前都不出現）
/** 一場一行：這一場的每一天（平常是 [週五, 週六]）。1 月作者定的；2 月起預設每月第 2、第 4 個週五六（作者要換日期改這裡就好） */
/** 🧧 新春緣日：除夕～初六連開 7 晚（作者 12/23）；原本自動排的 2/12～13 拿掉 */
const CNY_2027 = ['2027-02-05', '2027-02-06', '2027-02-07', '2027-02-08', '2027-02-09', '2027-02-10', '2027-02-11'];
export const ENNICHI_DATES = [['2027-01-15', '2027-01-16'], ['2027-01-29', '2027-01-30'], CNY_2027, ...autoDates('2027-02', 11).filter(([d]) => d !== '2027-02-12')];
/** 這一場是不是新春緣日（連開好幾晚） */
export const isLongEnn = (d) => (d?.length ?? 0) > 2;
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
