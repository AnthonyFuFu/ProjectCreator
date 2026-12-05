# ProjectCreator

在本機運作的網站專案產生器：透過網頁精靈選擇技術架構、輸入專案名稱與目標資料夾，
預覽將建立的檔案與指令，確認後產生一個「可直接交給 AI Agent 接手開發」的完整專案骨架
（含 `AGENTS.md`、架構與驗收文件、測試設定與 Agent Skills），並可實際執行建置／測試驗證、
下載 ZIP。

- 需求與設計：[`docs/product-requirements.md`](docs/product-requirements.md)、
  [`docs/architecture.md`](docs/architecture.md)
- 開發進度：[`docs/progress-notes.md`](docs/progress-notes.md)

## 目前支援產生的專案

| 維度 | 選項 |
|---|---|
| 前端 | Angular 22、React 19（Vite 8）或 Vue 3.5（Vite 8），皆附 Vitest + jsdom 單元測試 |
| 後端 | 見下表，前端與後端可自由搭配（3 × 5 = 15 種組合） |
| 資料庫 | 不使用，或 PostgreSQL（連線資訊一律走環境變數） |

| 後端 | 建置工具 | 測試 | PostgreSQL 選項 |
|---|---|---|---|
| Java 21 + Spring Boot 3.5 | Maven 或 Gradle（Wrapper） | JUnit 5 | 驅動 + Flyway（JPA／MyBatis 依所選套件） |
| Node.js + NestJS 12（TypeScript、ESM） | npm | Vitest + supertest | TypeORM |
| Node.js + Express 5（TypeScript、ESM） | npm | Vitest + supertest | node-postgres + node-pg-migrate |
| Python 3.11+ + FastAPI | pip + venv | pytest + TestClient | SQLAlchemy 2 + Alembic |
| C# + ASP.NET Core（.NET 10 LTS） | dotnet CLI | xUnit v3 + WebApplicationFactory | EF Core + Npgsql |

Spring Boot 可像 Spring Initializr 一樣勾選常用套件：Validation、Lombok、DevTools、Spring Data JPA、
MyBatis、H2、Spring Data Redis、Spring Security（已預先放行 `/api/health`）、springdoc-openapi（Swagger UI）；
Spring Web 與 Actuator 固定內建。JPA／MyBatis 需要資料庫（選 PostgreSQL 或勾選 H2）。

產生時也可勾選「社群 Agent Skills」（UI 設計與檢查、動畫、設計系統、捲動式 3D 著陸頁等 21 個，
皆為 MIT 授權並固定 commit，清單在 `server/src/stacks/communitySkills.ts`）。ProjectCreator 不會自動下載它們：
產生的專案附 `docs/community-skills.md` 與 `scripts/skills/install-community-skills.sh|ps1`，
使用者檢視後自行執行，才會把選定的 Skill 放進 `.agents/skills/`。

所有後端都提供 `GET /api/health`。產生時可設定前後端連接埠，預設為各框架慣用的埠
（Angular 4200、React／Vue 5173；Spring Boot 8080、NestJS／Express 3000、FastAPI 8000、
ASP.NET Core 8080），前端開發伺服器的 `/api` 代理會自動指向所選的後端埠，前後端可直接互相呼叫
（測試會對每種組合檢查代理目標與後端實際監聽的埠一致）。
可選項目由 `server/src/stacks/frontends.ts`、`server/src/stacks/backends.ts` 定義
（`GET /api/catalog`），範本分層組合（共用文件＋前端層＋後端層），新增框架不需修改 UI。

## 環境需求

| 用途 | 需求 |
|---|---|
| 執行 ProjectCreator 本身 | Node.js ≥ 20.19（npm 隨附） |
| 對產生的專案執行「驗證」— 後端 | Spring Boot：JDK 21（Maven／Gradle 由 wrapper 自動下載）；NestJS／Express：Node.js ≥ 20；FastAPI：Python ≥ 3.11；ASP.NET Core：.NET SDK 10。首次驗證都需要網路下載相依套件 |
| 對產生的專案執行「驗證」— 前端 | Angular：Node.js ≥ 22.22.3 或 ≥ 24.15.0（Angular CLI 22 的要求）；React／Vue：Node.js ≥ 22.12（Vitest 5 的要求） |
| 生成時的 `git init`（可選） | git；未安裝時該步驟會被標記為略過，不影響生成 |

> 驗證指令由生成服務以子行程執行，會沿用啟動 server 時的環境變數與 PATH。
> FastAPI 的虛擬環境預設使用 PATH 上最新的 `python3.x`；可用 `PROJECT_CREATOR_PYTHON`
> 指定其他直譯器（例如 `PROJECT_CREATOR_PYTHON=/opt/homebrew/bin/python3.12`）。若預設 Java 不是 21，
> 請以 `JAVA_HOME` 指向 JDK 21 後再啟動 server：
> - macOS/Linux：`JAVA_HOME=$(/usr/libexec/java_home -v 21) npm run dev:server`
> - Windows PowerShell：`$env:JAVA_HOME = "C:\Path\To\jdk-21"; npm run dev:server`

## 安裝與啟動

```bash
npm install            # 安裝 server/ 與 web/ 兩個 workspace 的相依套件

# 終端機 1：生成服務（預設 http://127.0.0.1:4000）
npm run dev:server

# 終端機 2：網頁介面（預設 http://localhost:4100，/api 會代理到生成服務）
npm run dev:web
```

開啟 <http://localhost:4100>，依序完成：

1. **選擇技術架構**
2. **專案設定**：專案名稱（小寫英文開頭，可含小寫英數字與 `-`）、目標資料夾（已存在的絕對路徑）、
   建置工具、資料庫
3. **預覽並確認**：目標路徑、檔案樹、生成時會執行的指令；勾選確認後才會開始寫入
4. **生成進度**：透過 SSE 即時顯示每個步驟
5. **結果**：列出驗證指令並再次確認後才實際執行 build/test，顯示真實的結束碼與輸出；
   下載 ZIP；複製「交給 AI Agent 的下一步指令」

### 可調整的環境變數

| 變數 | 預設 | 說明 |
|---|---|---|
| `PORT` | `4000` | 生成服務的連接埠 |
| `HOST` | `127.0.0.1` | 生成服務綁定的位址（**不建議**改成對外位址，見下方安全說明） |
| `PROJECT_CREATOR_WEB_PORT` | `4100` | 網頁介面（`web/` 開發伺服器）的連接埠；刻意避開產生專案常用的 4200、5173、3000、8000、8080 |
| `PROJECT_CREATOR_API` | `http://127.0.0.1:4000` | `web/` 開發伺服器代理 `/api` 的目標 |
| `PROJECT_CREATOR_PYTHON` | PATH 上最新的 `python3.x` | 驗證 FastAPI 後端時用來建立 `.venv` 的 Python（需 ≥ 3.11） |

## 測試與建置

```bash
npm test               # server（Vitest + supertest）與 web（Vitest + Testing Library）全部測試
npm run test:server
npm run test:web
npm run lint           # 兩個 workspace 的 TypeScript 型別檢查
npm run build          # server → server/dist，web → web/dist
```

## 安全設計摘要

- **只限本機**：服務預設只綁定 `127.0.0.1`；並檢查 `Host` 標頭（防 DNS rebinding）與 `Origin`
  標頭（僅允許 localhost 網頁，防止其他網站以 CSRF 驅動 API）。
- **路徑安全**：專案名稱白名單格式；目標資料夾必須是已存在的絕對路徑、不可含 `..`；
  輸出路徑必須是目標資料夾的直接子目錄；拒絕寫入系統目錄、拒絕非空資料夾與符號連結；
  寫檔迴圈中逐檔再次確認不超出輸出根目錄。不提供強制覆寫。
- **指令安全**：只執行程式內白名單指令（`git`、`mvnw`、`gradlew`、`npm` …），參數固定，
  以 `spawn(..., { shell: false })` 呼叫，不組裝 shell 字串；執行前一律在 UI 顯示並需確認。
- **機密資訊**：範本不含真實密碼；`.env.example` 與 `application.yml` 只有 `CHANGE_ME` 範例值。
- **可稽核**：每次生成的步驟、日誌與驗證結果寫入 `server/logs/<generationId>.json`。

## 專案結構

```
server/      生成服務（Node.js + TypeScript + Express）
  src/core/    驗證、路徑安全、本機存取限制、範本引擎、檔案樹、生成、驗證、ZIP、日誌
  src/routes/  REST API 與 SSE
  test/        Vitest 測試
web/         網頁介面（React + TypeScript + Vite）
  src/api/     API 呼叫與 SSE 訂閱（含輪詢備援）
  src/pages/   精靈各步驟頁面
  src/state/   精靈狀態（reducer）與生成狀態訂閱
templates/   專案範本（.tmpl 檔會做 {{變數}} 代換，其餘原樣複製）
  shared/            與框架無關的共用文件、Skills、驗證腳本 → 專案根目錄
  frontends/<id>/    app/ → frontend/；root/ → 專案根目錄（該框架的 Skill）
  backends/<id>/     common/、<buildTool>/、db-<database>/ → backend/；root/ → 專案根目錄
                     （該後端的 Skills 與 scripts/verify/backend.*）；fragments/ → 共用文件中的後端段落
docs/        ProjectCreator 本身的需求、架構與進度文件
```

## 已知限制

- ASP.NET Core 範本目前尚未在本機以 .NET SDK 實際建置驗證（其餘 4 種後端皆已透過 ProjectCreator 實際產生並通過建置／測試）。
- 生成記錄存在記憶體中（日誌另存檔案）；server 重新啟動後，舊的生成無法再從 UI 開啟或下載 ZIP。
- 「驗證」會在產生的專案中執行 `npm install` 與 Maven/Gradle 建置，首次需要網路下載相依套件，
  可能需要數分鐘；本機工具版本不符（例如 Node 或 JDK 太舊）時會如實顯示為失敗並附上輸出。
- ZIP 不包含驗證時產生的 `node_modules/`、`target/`、`build/`、`.gradle/`、`.angular/`、`dist/`。
- PostgreSQL 選項產生的資料存取設定需要實際資料庫才能啟動應用程式；產生的預設測試刻意排除
  DataSource／JPA／Flyway 自動設定，因此不需資料庫即可通過 `test`。
