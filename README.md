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
| 前端 | Angular 22（Vitest + jsdom 單元測試） |
| 後端 | Java 21 + Spring Boot 3.5 |
| 建置工具 | Maven（Maven Wrapper）或 Gradle（Gradle Wrapper） |
| 資料庫 | 不使用，或 PostgreSQL（JPA + Flyway，連線資訊走環境變數） |

技術組合由 `server/src/stacks/registry.ts` 驅動，新增組合只需加一筆定義與對應的
`templates/<id>/` 範本，不需修改 UI。

## 環境需求

| 用途 | 需求 |
|---|---|
| 執行 ProjectCreator 本身 | Node.js ≥ 20.19（npm 隨附） |
| 對產生的專案執行「驗證」— 後端 | JDK 21（Maven／Gradle 由 wrapper 自動下載，首次需網路） |
| 對產生的專案執行「驗證」— 前端 | Node.js ≥ 22.22.3 或 ≥ 24.15.0（Angular CLI 22 的要求） |
| 生成時的 `git init`（可選） | git；未安裝時該步驟會被標記為略過，不影響生成 |

> 驗證指令由生成服務以子行程執行，會沿用啟動 server 時的環境變數。若預設 Java 不是 21，
> 請以 `JAVA_HOME` 指向 JDK 21 後再啟動 server：
> - macOS/Linux：`JAVA_HOME=$(/usr/libexec/java_home -v 21) npm run dev:server`
> - Windows PowerShell：`$env:JAVA_HOME = "C:\Path\To\jdk-21"; npm run dev:server`

## 安裝與啟動

```bash
npm install            # 安裝 server/ 與 web/ 兩個 workspace 的相依套件

# 終端機 1：生成服務（預設 http://127.0.0.1:4000）
npm run dev:server

# 終端機 2：網頁介面（預設 http://localhost:5173，/api 會代理到生成服務）
npm run dev:web
```

開啟 <http://localhost:5173>，依序完成：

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
| `PROJECT_CREATOR_API` | `http://127.0.0.1:4000` | `web/` 開發伺服器代理 `/api` 的目標 |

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
templates/   各技術組合的專案範本（.tmpl 檔會做 {{變數}} 代換，其餘原樣複製）
docs/        ProjectCreator 本身的需求、架構與進度文件
```

## 已知限制

- 第一版只有 Angular + Spring Boot 一種前後端組合。
- 生成記錄存在記憶體中（日誌另存檔案）；server 重新啟動後，舊的生成無法再從 UI 開啟或下載 ZIP。
- 「驗證」會在產生的專案中執行 `npm install` 與 Maven/Gradle 建置，首次需要網路下載相依套件，
  可能需要數分鐘；本機工具版本不符（例如 Node 或 JDK 太舊）時會如實顯示為失敗並附上輸出。
- ZIP 不包含驗證時產生的 `node_modules/`、`target/`、`build/`、`.gradle/`、`.angular/`、`dist/`。
- PostgreSQL 選項產生的資料存取設定需要實際資料庫才能啟動應用程式；產生的預設測試刻意排除
  DataSource／JPA／Flyway 自動設定，因此不需資料庫即可通過 `test`。
