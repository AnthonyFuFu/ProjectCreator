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

- [x] **新增 React 與 Vue 前端選項**（2026-12-04）：
  - 範本改為分層結構：`templates/shared/`（共用文件）、`templates/frontends/<angular|react|vue>/`、
    `templates/backends/spring-boot/`；共用文件改以 `{{frontendXxx}}` 變數描述前端
    （說明定義於 `server/src/stacks/frontends.ts`）。
  - 註冊表新增 `react-spring-boot`（React 19 + Vite 8 + Vitest + Testing Library）與
    `vue-spring-boot`（Vue 3.5 + Vite 8 + Vitest + Vue Test Utils），各附專屬 Skill
    （`react-frontend`、`vue-frontend`）。
  - 新增 `server/test/stacks.test.ts`：對每個組合 × 建置工具 × 資料庫檢查範本無殘留變數、
    Skills 與註冊表一致、不混入其他框架的檔案或說明。Server 測試共 **111 個全數通過**。
  - 透過 API 實際產生並驗證：React + Maven、React + Gradle + PostgreSQL、Vue + Maven、
    Vue + Gradle + PostgreSQL 皆為 **verified**（後端測試、`npm install`、`npm test` 全部成功）；
    另在產生的專案中執行 `npm run build`（含 `tsc`／`vue-tsc` 型別檢查）亦通過。

- [x] **新增 NestJS、Express、FastAPI、ASP.NET Core 後端，前後端改為分開選擇**（2026-12-04）：
  - API：`GET /api/stacks` 改為 `GET /api/catalog`（前端清單＋後端清單）；生成請求改為
    `frontend` + `backend` 欄位；建置工具依後端提供（Spring Boot：Maven/Gradle；NestJS／Express：
    npm；FastAPI：pip + venv；ASP.NET Core：dotnet）。
  - 範本：`templates/backends/<id>/` 含 `common/`、`<buildTool>/`、`db-<database>/`、`root/`
    （後端 Skills 與 `scripts/verify/backend.sh|ps1`）、`fragments/`（共用文件中的後端段落）。
    共用文件、`.env.example`、驗證腳本不再寫死 Spring Boot。
  - 驗證指令：NestJS／Express 為 `npm install` → `npm run build` → `npm test`；FastAPI 為
    建立 `.venv` → `pip install` → `pytest`（Python 可用 `PROJECT_CREATOR_PYTHON` 指定）；
    ASP.NET Core 為 `dotnet test`。白名單新增 `dotnet` 與 `python*`。
  - NestJS 12 套件改為 ESM 發佈，範本依官方 starter 改為 ESM + Vitest（Jest 的 CommonJS 模式無法載入）。
  - 測試：`server/test/catalog.test.ts` 檢查全部 15 種前後端組合 × 建置工具 × 資料庫；
    Server 測試共 **202 個**、Web 測試 **35 個**全數通過。
  - 透過 API 實際產生並驗證（皆為 verified）：React + NestJS、Vue + NestJS + PostgreSQL、
    React + Express + PostgreSQL、Vue + FastAPI、React + FastAPI + PostgreSQL、
    Vue + Spring Boot（Gradle）+ PostgreSQL（重構後回歸）；Angular + Express 的後端通過，
    前端仍受本機 Node 24.14 限制。另實際啟動 NestJS、Express、FastAPI 後端並確認
    `GET /api/health` 回傳 `{"status":"UP"}`。

- [x] **Spring Boot 後端可直接匯入 IntelliJ IDEA／Eclipse／STS**（2026-12-04）：
  - `.gitignore` 補上 STS／Eclipse／NetBeans 產生的檔案（沿用 Spring Initializr 的規則）；
    新增 `backend/.settings/org.eclipse.core.resources.prefs` 將 Eclipse 專案編碼固定為 UTF-8（並保留在版控中）；
    Gradle 編譯明確使用 UTF-8。
  - 產生的 README 依建置工具列出各 IDE 的匯入步驟（匯入 `backend/`）、JDK 21 設定與啟動方式，
    疑難排解補上 IDE 常見問題。
  - 驗證：產生 Maven 與 Gradle（皆含 PostgreSQL）專案並通過驗證；以 Gradle 的 eclipse／idea
    外掛產生 IDE 專案模型（在 JDK 17 上執行 Gradle，toolchain 正確選用 JDK 21，`.classpath` 為
    JavaSE-21 且含 src/main、src/test）；Maven 有效 POM 為 `maven.compiler.release=21`、UTF-8。
    未實際開啟 IDE 圖形介面操作。

- [x] **前後端連接埠可設定，並保證前端 `/api` 代理對到後端**（2026-12-04）：
  - 目錄提供各框架預設埠（Angular 4200、React／Vue 5173；Spring Boot 8080、NestJS／Express 3000、
    FastAPI 8000、ASP.NET Core 8080，避開 macOS AirPlay 使用的 5000），UI 的專案設定頁可修改並即時顯示
    「前端 → /api → 後端」對應；前後端驗證埠範圍與不可相同。
  - 修正：Angular 範本原本沒有在 `angular.json` 引用 `proxy.conf.json`，`ng serve` 不會代理 `/api`。
  - Vite 設定 `strictPort: true`，埠被占用時直接失敗，避免默默換埠導致對不上。
  - 實際啟動前後端並經由前端開發伺服器呼叫 `/api/health`（皆回傳 UP）：React → NestJS（5173→3000）、
    Vue → Express + PostgreSQL（自訂 5280→3100）、React → FastAPI（5173→8000）、Vue → Spring Boot Maven
    （5173→8080）、React → Spring Boot Gradle（自訂 5300→9090）。Angular 後來改用 nvm 的 Node 24.21.0 補測：
    Angular + Spring Boot 通過驗證，`ng serve` 經代理呼叫 `/api/health` 回傳 UP（2026-12-05）；ASP.NET Core 仍未實際執行（無 .NET SDK）。

- [x] **Spring Boot 可選常用套件**（2026-12-04）：
  - 可勾選 Validation（預設）、Lombok、DevTools、Spring Data JPA、MyBatis（3.0.5）、H2、Spring Data Redis、
    Spring Security、springdoc-openapi（2.8.17，Swagger UI）；Spring Web 與 Actuator 固定內建。
  - 資料庫選項改為只負責驅動、連線設定與 Flyway；JPA／MyBatis 改為套件，需要 PostgreSQL 或 H2
    （伺服器與 UI 都會檢查）。
  - Security 附 `SecurityConfig`（`/api/health`、Swagger 公開，其餘需 HTTP Basic）與測試，確保前端仍可呼叫健康檢查。
  - 驗證：Maven／Gradle × 多種套件組合（全選 + PostgreSQL、JPA + H2、MyBatis + PostgreSQL、MyBatis + H2 + Redis、
    Security + springdoc）皆通過建置與測試；另加入使用 Lombok 的類別確認註解處理器在兩種建置工具都生效；
    實際啟動 Security + springdoc（經前端代理 `/api/health` 為 UP、其他 API 401、Swagger UI 200）與 JPA + H2。

- [x] **生成專案時可勾選社群 Agent Skills**（2026-12-05）：
  - 來源：社群整理的 30 個 UI／3D Skills 清單中，只有 7 個 repo 真的存在；逐一檢視後收錄 19 個適合網頁專案的
    Skills（jakubkrehel 的 better-* 系列與 interface-review、emilkowalski 的動畫與 UI 測試、ui-ux-pro-max、
    scroll-world、scroll-craft、build-threejs-scroll-worlds），外加被引用而自動帶入的 choreograph、pick-ui-library。
    未收錄：與網頁無關（Swift、Expo、簡報、橫幅）、過大（taste-skill 35MB）、會自主行動或改動 Agent 設定（afk、upskill）。
  - 檢視方式：鎖定 commit；掃描 SKILL.md 是否有全域安裝、讀取憑證、外傳資料或覆寫指令的內容；檢查附帶腳本的
    外部連線與指令執行（只呼叫 ffmpeg／Chrome；scroll-world、scroll-craft 會用到付費 AI 服務，已在 UI 與文件標示）。
  - 產生的專案附 `docs/community-skills.md`（來源連結指向固定 commit、需求、注意事項、授權）與
    `scripts/skills/install-community-skills.sh|ps1`；ProjectCreator 不自動下載。
  - 驗證：實際產生勾選全部 Skills 的專案並執行安裝腳本，21 個 Skill 與檢視過的版本逐檔比對完全相同（約 2 分鐘、8.5MB）；
    重跑會略過、`--force` 會重裝。修正了 bash 在 C locale 下把全形括號當成變數名稱一部分的問題並加上測試。
    PowerShell 版本因本機沒有 PowerShell 未實際執行。

## 尚未完成（下一步）

1. **ASP.NET Core 範本尚未實際建置驗證**：本機沒有 .NET SDK，範本只通過了結構與變數檢查；
   需在有 .NET 10 SDK 的環境透過 ProjectCreator 產生後執行驗證（`dotnet test`）。
2. 尚未在真實瀏覽器中手動走過整個 UI 流程（已有元件／流程測試與 dev server + 代理 + SSE 的
   API 層級冒煙測試）。
3. 可考慮的改進：驗證前先檢查本機 Node／JDK 版本並提早提示；生成紀錄持久化以便重啟後仍可下載。
4. 清理暫存資源（見下方，位於先前的 Windows 開發機）。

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
