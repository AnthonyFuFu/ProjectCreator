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

- [x] React 前端介面（`web/`，Vite 8 + React 19 + TypeScript）：技術組合選擇（讀取註冊表）、
      專案設定表單（前端即時檢查＋呼叫 `/api/validate-target`）、預覽（檔案樹、指令清單、
      警告）、**勾選確認後才可生成**、SSE 即時進度（失敗時退回輪詢 `/status`）、結果摘要、
      驗證指令清單＋再次確認後執行並顯示實際結束碼／輸出、ZIP 下載、複製「交給 AI Agent 的
      下一步指令」。Web 測試 **33 個全數通過**，`tsc` 與 `vite build` 皆通過。
- [x] **透過 ProjectCreator API 實際產生專案並建置驗證**（2026-12-04，macOS、JDK 21）：
  | 變體 | `backend` 測試 | `npm install` | `npm test`（前端） |
  |---|---|---|---|
  | Maven + 無資料庫 | ✅ `mvnw -B -q test` | ✅ | ✅（Node 24.15）|
  | Gradle + PostgreSQL | ✅ `gradlew test` | ✅ | ✅（同上）|
  | Maven + PostgreSQL | ✅ `mvnw -B -q test` | ✅ | ✅（同上）|
  - 前端 `ng test` 在 Node 24.14.1 上會被 Angular CLI 22 拒絕（需 ≥ 22.22.3 / ≥ 24.15.0），
    ProjectCreator 會如實顯示為失敗；改用 Node 24.15.0 執行即通過（2 個測試檔、3 個測試）。
  - PostgreSQL 變體已確認 pom.xml / build.gradle 含 JPA、PostgreSQL driver、Flyway，
    `application.yml` 的 datasource 以環境變數設定、預設密碼為 `CHANGE_ME`。
- [x] 根目錄 `README.md`（安裝、啟動、測試、環境需求、安全設計、已知限制）。
- [x] 安全性複查與修正：
  - 生成服務原本綁定所有網路介面且 CORS 全開 → 改為預設只綁定 `127.0.0.1`，並新增
    `core/localOnly.ts` 檢查 `Host`（防 DNS rebinding）與 `Origin`（防 CSRF）。
  - 輸出路徑若為符號連結（即使指向空資料夾）會導致寫到目標資料夾以外 → 改為一律拒絕。
  - `POST /verify` 的背景驗證加上錯誤處理，避免未處理的 Promise rejection 讓服務崩潰。
- [x] ZIP 下載排除驗證時產生的 `node_modules/`、`target/`、`build/`、`.gradle/`、
      `.angular/`、`dist/`（否則可達數百 MB），驗證進行中下載回傳 409。
- [x] `package-lock.json` 的 `resolved` 網址由公司內部 registry 改為 `https://registry.npmjs.org/`
      並重新產生（含 `web/`）；npm 預設的 `replace-registry-host=npmjs` 會在設定了公司
      registry 的機器上自動改走公司 registry。已用 `npm ci` 驗證可乾淨安裝。
- [x] Server 測試增加到 **82 個全數通過**（新增 ZIP、本機存取限制、符號連結測試）。

## 尚未完成（下一步）

1. 尚未在真實瀏覽器中手動走過整個 UI 流程（已有元件／流程測試與 dev server + 代理 + SSE 的
   API 層級冒煙測試）。
2. 可考慮的改進：驗證前先檢查本機 Node／JDK 版本並提早提示；生成紀錄持久化以便重啟後仍可下載。
3. 清理暫存資源（見下方，位於先前的 Windows 開發機）。

## 暫存資源（不在版本控制內，位於先前的 Windows 開發機）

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
