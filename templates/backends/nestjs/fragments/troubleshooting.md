- **後端 `npm run build` 出現型別錯誤**：先確認已在 `backend/` 執行 `npm install`，
  且 Node.js 版本符合需求（{{backendRequirements}}）。
- **相對路徑 import 找不到模組**：本專案為 ESM（`"type": "module"`），相對路徑 import 需寫
  `.js` 副檔名（例如 `import { AppModule } from './app.module.js'`）。
- **連接埠 {{backendDevPort}} 已被占用**：設定環境變數 `PORT` 改用其他埠，並同步調整前端的代理設定。
- **後端啟動時找不到資料庫**：確認 `database` 選項是否為 `postgresql`，以及
  `DATABASE_URL` 是否正確、資料庫服務是否已啟動。
