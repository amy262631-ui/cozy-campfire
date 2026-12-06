/**
 * 🥚 表情彩蛋（前端、伺服器共用；原本兩邊各寫一份，12/6 收成一份，免得對不上）
 *   同一個表情做滿 EGG_N 次解鎖，之後每次做這個表情都有特效（大家看得到）。位元：存在 player.eg 傳給別人
 *   12/2 跳舞、鞠躬、開心跳；12/5 哭哭、拜拜；12/6 打招呼、敬禮、掰掰、拍手、比愛心、想一想
 */
export const EGG_N = 50;
export const EGG_BITS = { dance: 1, bow: 2, jump: 4, cry: 8, pray: 16, wave: 32, salute: 64, bye: 128, clap: 256, heart: 512, think: 1024 };
