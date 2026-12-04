# ProjectCreator — 架構文件（產生器本身）

> 這份文件描述 ProjectCreator 產生器自身的系統架構。產生出來的 Angular + Spring Boot
> 專案有自己的 `docs/architecture.md`（由模板產生），兩者不要混淆。

## 1. 整體架構

```
┌──────────────────────────┐        HTTP / SSE        ┌───────────────────────────────┐
│  web/  (React + TS, Vite)│ ───────────────────────▶ │ server/ (Node.js + TypeScript) │
│  技術組合選擇、專案設定、 │ ◀─────────────────────── │  - REST API                    │
│  預覽、進度、結果、下載  │   JSON + text/event-stream│  - 生成引擎 (core/generator)   │
└──────────────────────────┘                           │  - 技術組合註冊表 (stacks)      │
                                                        │  - 範本渲染 (templates)         │
                                                        │  - 路徑/命令安全檢查 (safety)    │
                                                        │  - ZIP 封裝 (archiver)          │
                                                        └───────────────┬────────────────┘
                                                                        │ 檔案系統寫入 /
                                                                        │ 白名單子行程呼叫
                                                                        ▼
                                                        目標資料夾/專案名稱/ （實際生成的專案）
```

- `web/`：React + TypeScript 單頁應用，使用 Vite 建置，透過 `fetch` 呼叫 `server/` 的 REST
  API，並以 SSE（`EventSource`）訂閱生成進度。
- `server/`：Node.js + TypeScript（Express）本機服務，提供：
  - 技術組合查詢 API（由 `stacks/registry.ts` 驅動，可擴充）。
  - 目標路徑驗證 API。
  - 生成預覽 API（純運算，不寫檔）。
  - 生成執行 API（寫檔 + 可選的白名單驗證指令 + 進度事件 + 日誌）。
  - ZIP 下載 API。
- `templates/`：各技術組合的範本檔案（含 `.tmpl` 需變數代換的檔案，以及可直接複製的靜態檔，
  如 Maven/Gradle wrapper 腳本）。第一版僅含 `angular-spring-boot`。

## 2. 模組劃分（server/src）

```
server/src/
├── index.ts                 Express app 進入點
├── stacks/
│   └── registry.ts          技術組合定義（可擴充的資料結構，非寫死在 UI）
├── core/
│   ├── validation.ts        輸入驗證（專案名稱、groupId、路徑格式）
│   ├── pathSafety.ts        路徑穿越防護、非空資料夾／符號連結檢查、覆寫保護
│   ├── localOnly.ts         只允許本機存取（Host / Origin 檢查）
│   ├── templateEngine.ts    簡單安全的 {{變數}} 代換引擎
│   ├── fileTree.ts          依選項計算「將產生的檔案清單」
│   ├── commandWhitelist.ts  允許執行的 scaffold / 驗證指令定義
│   ├── generator.ts         生成流程（步驟化、含進度/日誌事件）
│   ├── verifier.ts          產生後嘗試執行 build/test 並回報實際結果
│   ├── zipper.ts            將輸出目錄打包成 ZIP（排除 node_modules/target 等建置產物）
│   └── logger.ts            結構化生成日誌（寫入 server/logs/*.json）
├── routes/
│   ├── stacks.ts            GET /api/stacks
│   ├── validateTarget.ts    POST /api/validate-target
│   ├── preview.ts           POST /api/preview
│   ├── generate.ts          POST /api/generate, GET /api/generate/:id/events|status（status 內含日誌）
│   ├── verify.ts            GET /api/generate/:id/verify-plan, POST /api/generate/:id/verify
│   └── download.ts          GET /api/generate/:id/zip
└── types.ts                 共用型別
```

## 3. 技術組合註冊表（可擴充設計）

```ts
interface StackOption { id: string; label: string; }
interface StackDefinition {
  id: string;                 // 例如 "angular-spring-boot"
  label: string;
  frontend: StackOption;      // 第一版固定 angular，但資料結構支援未來新增
  backend: StackOption;       // 第一版固定 spring-boot
  buildTools: StackOption[];  // ["maven", "gradle"]
  databases: StackOption[];   // ["none", "postgresql"]
  templateRoot: string;       // 對應 templates/ 下的資料夾
  skills: string[];           // 此組合要產生的 skill 目錄名稱
}
```

新增一種組合（例如未來的 React + Express）只需要：
1. 在 `templates/` 下新增對應資料夾與範本。
2. 在 `registry.ts` 新增一筆 `StackDefinition`。
UI 與 API 皆從註冊表動態讀取，不需修改畫面程式碼。

## 4. 生成流程狀態機

```
idle → previewing → confirmed → generating(逐步驟) → generated → (verifying) → verified/failed
```

- `generating` 每個步驟都會送出一則進度事件：
  `{ step, total, title, status: 'running'|'done'|'failed', detail? }`。
- 任何步驟失敗會停止後續寫入並標記整體狀態為 `failed`，同時保留已產生的日誌，
  不會靜默忽略錯誤。

## 5. 安全設計

### 5.1 路徑安全
- 專案名稱必須符合 `^[a-z][a-z0-9-]*$`（長度限制），禁止 `..`、`/`、`\`、null byte。
- 目標資料夾必須是存在的絕對路徑目錄。
- 最終輸出路徑 = `path.resolve(targetDir, projectName)`；程式會再次確認
  `outputPath.startsWith(path.resolve(targetDir) + path.sep)`，否則直接拒絕（防止專案名稱
  或符號連結造成的路徑穿越）。
- 若 `outputPath` 已存在且是符號連結（即使指向空資料夾），一律拒絕，避免寫入目標資料夾以外。
- 若 `outputPath` 已存在且非空，預設拒絕生成並清楚回報；需要使用者明確選擇
  其他資料夾或名稱，程式不提供「強制覆寫」選項。

### 5.2 指令執行安全
- 絕不把使用者輸入字串串接成 shell 指令執行；一律使用 `child_process.spawn(cmd, argsArray,
  { shell: false })`。
- 可執行的指令僅限 `core/commandWhitelist.ts` 中列舉的固定命令（如 `mvn`, `mvnw`, `npm`,
  `gradlew`），且參數也來自固定列表，不接受任意使用者字串作為參數。
- 每個指令執行前，UI 會先顯示「指令內容＋用途說明」，使用者需個別或整批確認才會執行。

### 5.3 只限本機存取
- 服務預設只綁定 `127.0.0.1`（可用 `HOST` 環境變數調整，但不建議對外）。
- `core/localOnly.ts` 對所有請求檢查 `Host` 標頭必須是 loopback 名稱（防 DNS rebinding），
  且若帶有 `Origin` 標頭則必須是 localhost 網頁（防止使用者瀏覽的其他網站以 CSRF 觸發生成或驗證指令）。
- CORS 只對 loopback origin 放行；`web/` 開發時透過 Vite 代理以同源方式呼叫 `/api`。

### 5.4 機密資訊
- 範本中不得出現真實密碼/Token；資料庫連線預設透過環境變數，`.env.example` 只放欄位名稱
  與假範例值（如 `CHANGE_ME`）。

## 6. 記錄與可觀測性

- 每次生成會建立 `generationId`（UUID），對應：
  - `server/logs/<id>.json`：結構化步驟日誌（含失敗原因）。
  - 記憶體中的進度狀態（供 SSE / 輪詢查詢）。
- 驗證（build/test）結果會附加在同一份日誌中，包含實際 stdout/stderr 摘要與結束碼。

## 7. 前端（web/）結構

```
web/src/
├── api/            封裝對 server 的呼叫（含 SSE 訂閱）
├── pages/
│   ├── StackSelect.tsx
│   ├── ProjectSettings.tsx
│   ├── Preview.tsx
│   ├── Progress.tsx
│   └── Results.tsx
├── state/          精簡的精靈（wizard）狀態管理
└── components/      共用元件（檔案樹顯示、指令清單、日誌檢視）
```

## 8. 測試策略（ProjectCreator 本身）

- `server`：Vitest/Jest 單元測試覆蓋路徑安全、指令白名單、範本渲染、檔案樹計算。
- 整合驗證：以暫存目錄實際執行一次生成，再呼叫真實 `mvn`/`npm` 指令驗證輸出可建置
  （詳見 `docs/acceptance-criteria.md` 對應章節與 `scripts/` 下的驗證腳本）。
- `web`：Vitest + Testing Library，涵蓋精靈狀態、檔案樹、預覽確認流程、SSE 進度與結果／驗證／錯誤顯示（以 mock API）。

## 9. 已知限制

- 第一版僅支援 Angular + Spring Boot 這一種前後端組合；其餘欄位（建置工具、資料庫）可選。
- Gradle 選項內含以官方 Gradle 發行版實際產生的 `gradle-wrapper.jar`；Maven 使用
  「only-script」wrapper（無 jar）。兩者首次建置都需要網路下載建置工具與相依套件。
- 生成狀態保存在記憶體中（日誌另寫入檔案），server 重新啟動後舊的生成無法再從 UI 開啟或下載。
