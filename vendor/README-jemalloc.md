# jemalloc（記憶體管理工具）

- 檔案：libjemalloc.so.2（jemalloc 5.3.0，取自 Ubuntu 24.04 套件 libjemalloc2；需要 glibc 2.34 以上）
- 授權：BSD-2-Clause（Copyright Jason Evans 等），可自由再散布。
- 用途：12/16 Render 上記憶體 rss 一直長、但 JS 只用 50～60MB → 是系統預設的記憶體管理不肯還空間。
  `scripts/start.sh` 啟動時先試載入，成功才用；失敗（系統太舊、檔案壞掉）自動改回系統預設，不會開不起來。
- 想關掉：Render 環境變數加 `NO_JEMALLOC=1`。
