# ProjectCreator 開發進度紀錄

> 此檔案記錄目前（本次 commit 當下）已完成與尚未完成的工作，供下一次接續開發時參考。
> 完成最終版本後可視情況移除或整併進其他文件。

## 已完成

- [x] 規劃文件：`docs/product-requirements.md`、`docs/architecture.md`。
- [x] 專案骨架：根目錄 npm workspaces（`server/`、`web/`）、`.gitignore`。
- [x] 技術組合註冊表（`server/src/stacks/registry.ts`）：可擴充設計，目前僅開放
      `angular-spring-boot`。
- [x] 路徑與指令安全（`server/src/core/pathSafety.ts`、`commandWhitelist.ts`、
      `processRunner.ts`）：含路徑穿越防護、非空資料夾保護、白名單指令執行。
- [x] 範本引擎與檔案樹計算（`templateEngine.ts`、`fileTree.ts`）。
- [x] 生成與驗證流程（`generator.ts`、`verifier.ts`、`store.ts`、`logger.ts`、
      `zipper.ts`）。
- [x] REST API 路由（`routes/`）：`/api/stacks`、`/api/validate-target`、
      `/api/preview`、`/api/generate`（含 SSE 進度 `/events`、`/status`）、
      `/api/generate/:id/verify-plan`、`/api/generate/:id/verify`、
      `/api/generate/:id/zip`。
- [x] Angular + Spring Boot 專案範本（`templates/angular-spring-boot/`）：
  - 前端：以真正執行過的 `npx @angular/cli@22 new` 輸出為基礎調整（Angular 22、
    Vitest + jsdom 測試，**已實際執行 `npm install` + `npm test` 確認可通過**）。
  - 後端：Maven／Gradle 皆附上以本機 Maven 3.9.12 / 下載的 Gradle 9.9.3 實際產生的
    wrapper 檔案（非手刻）。
  - 5 個 Agent Skills（`.agents/skills/`）、`AGENTS.md`、`project.config.json`、
    `docs/architecture.md`、`docs/acceptance-criteria.md`、`.env.example`、
    `scripts/verify/verify.sh` + `verify.ps1`。
- [x] 伺服器端測試（`server/test/*.test.ts`，Vitest）：**55 個測試全數通過**，涵蓋
  路徑安全、指令白名單、檔案樹計算、端對端檔案生成（寫入暫存目錄並檢查內容、
  確認無殘留的 `{{...}}` 佔位字串）、HTTP API。
- [x] `npx tsc --noEmit`（`server/tsconfig.lint.json`）通過，無型別錯誤。

## 尚未完成（下一步）

1. **React 前端介面（`web/`）尚未實作** — 目前只有空的資料夾骨架。需要：
   - 技術組合選擇、專案設定表單、預覽（檔案樹＋指令清單＋目標路徑）、
     生成進度（訂閱 SSE `/api/generate/:id/events`）、結果與錯誤摘要、
     ZIP 下載按鈕，全部串接既有的 `server/` API。
   - Vite + React + TypeScript 專案設定、基本元件測試。
2. **尚未對「真正產生出來的專案」做完整建置驗證**：
   - 目前只驗證了檔案內容正確（無殘留佔位字串、套件路徑正確），但尚未透過
     ProjectCreator 的 API 產生一個真實專案後，對其 `backend/` 實際執行
     `mvnw test`、對 Gradle 變體執行 `gradlew test`（可用已下載好的
     Gradle 9.9.3，見下方「暫存資源」）、對 `frontend/` 執行 `npm install && npm test`。
   - 尚未驗證 `database = postgresql` 變體（pom.xml/build.gradle 的資料庫相依套件、
     `application.yml` 的 datasource 區塊）。
3. **ProjectCreator 本身的根目錄 README.md 尚未撰寫**（安裝、啟動、測試、已知限制）。
4. 尚未跑過整體安全性複查（確認沒有遺漏的路徑穿越或指令注入風險）。
5. 尚未清理暫存資源（見下方）。

## 暫存資源（不在版本控制內，僅供本機接續使用）

- `%TEMP%\gradle-dl\gradle-9.9.3\bin\gradle.bat`：已下載並解壓的 Gradle 9.9.3，
  可直接呼叫來驗證產生的 Gradle 後端專案，不需要依賴 `gradlew` 重新下載。
- `%TEMP%\ng-sample\sample-app`：已 `npm install` 過的 Angular 22 參考專案
  （`npm test` 已驗證通過），作為前端範本的比對基準。
- 這些暫存目錄可在任務全部完成後刪除。

## 已知設計取捨（非 bug，供日後參考）

- 後端 `{{pascalName}}ApplicationTests` 刻意排除 DataSource/JPA/Flyway
  自動設定，讓剛產生的專案不需要真的連上 PostgreSQL 就能通過 `mvn test` /
  `gradle test`；真正的資料層整合測試建議另外用 Testcontainers 補上
  （已在 `testing-validation` Skill 中說明）。
- Gradle 的 `gradle-wrapper.jar` 是以本機下載的官方 Gradle 發行版實際產生，
  而非手刻二進位檔；Maven 改用新版「only-script」wrapper（無需 jar）。
