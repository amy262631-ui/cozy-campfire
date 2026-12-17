#!/bin/sh
# 🧠 12/16 啟動伺服器：先試著用 jemalloc（比較會把用完的記憶體還給系統），不行就照舊
cd "$(dirname "$0")/.." || exit 1
SO="$(pwd)/vendor/libjemalloc.so.2"
if [ -z "$NO_JEMALLOC" ] && [ -f "$SO" ] && [ -z "$(LD_PRELOAD="$SO" node -e 0 2>&1)" ]; then
  export LD_PRELOAD="$SO"
  # 12/17：只開 2 個分區（Render 主機 CPU 很多，預設會開上百個，各自留空間）、用完 1 秒就還
  export MALLOC_CONF="${MALLOC_CONF:-narenas:2,background_thread:true,dirty_decay_ms:1000,muzzy_decay_ms:0}"
  echo "[記憶體] 啟動：使用 jemalloc"
else
  echo "[記憶體] 啟動：jemalloc 沒有載入，用系統預設"
fi
exec node server/index.js
