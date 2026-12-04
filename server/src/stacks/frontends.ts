/**
 * Per-frontend metadata used to render the shared, framework-neutral project
 * documents (AGENTS.md, README.md, docs/architecture.md, Skills) and to locate
 * the frontend's template layer under templates/frontends/<id>/.
 *
 * Adding a new frontend framework means: one entry here, a matching
 * templates/frontends/<id>/ folder (app/ → frontend/, root/ → project root),
 * and a registry entry in stacks/registry.ts that uses it.
 */
export interface FrontendProfile {
  id: string;
  label: string;
  /** One-line description shown in the ProjectCreator UI. */
  description: string;
  /** Name of the framework-specific Skill folder under .agents/skills/. */
  skill: string;
  /** Conventional dev-server port, pre-filled in the UI (user may change it). */
  defaultPort: number;
  /** Short description of the dev server, used in the architecture diagram. */
  devServer: string;
  /** Where the dev-time /api proxy is configured (relative to project root). */
  proxyConfig: string;
  /** One-line description for README / AGENTS. */
  summary: string;
  /** Coding conventions bullet for AGENTS.md. */
  conventions: string;
  /** Code block describing frontend/src for docs/architecture.md. */
  structure: string;
  /** Frontend test-strategy bullet for docs/architecture.md and Skills. */
  testStrategy: string;
  /** Official docs URL. */
  docsUrl: string;
}

const FRONTENDS: Record<string, FrontendProfile> = {
  angular: {
    id: 'angular',
    label: 'Angular',
    description: 'Angular 22（standalone components、Signals），Vitest 單元測試。',
    skill: 'angular-frontend',
    defaultPort: 4200,
    devServer: 'ng serve',
    proxyConfig: 'frontend/proxy.conf.json',
    summary: 'Angular 前端（standalone components、Signals，Vitest 單元測試）',
    conventions:
      'Angular standalone components（無 NgModule），狀態使用 Signals；\n  新頁面/元件請遵循 `frontend/src/app/` 既有的檔案與命名慣例。',
    structure: [
      'frontend/src/app/',
      '├── app.ts / app.html / app.css   根元件，顯示專案名稱與後端健康狀態',
      '├── app.config.ts                 DI 設定（router、HttpClient）',
      '├── app.routes.ts                 路由表（目前為空，待擴充）',
      '└── health.service.ts             呼叫 GET /api/health 的範例服務',
    ].join('\n'),
    testStrategy:
      '前端：Vitest + jsdom（`ng test`，由 `@angular/build:unit-test` 驅動，不需要瀏覽器）。',
    docsUrl: 'https://angular.dev',
  },
  react: {
    id: 'react',
    label: 'React',
    description: 'React 19 + Vite 8 + TypeScript（函式元件與 Hooks），Vitest + Testing Library。',
    skill: 'react-frontend',
    defaultPort: 5173,
    devServer: 'Vite dev server',
    proxyConfig: 'frontend/vite.config.ts',
    summary: 'React 前端（Vite + TypeScript、函式元件與 Hooks，Vitest + Testing Library 單元測試）',
    conventions:
      'React 函式元件 + Hooks（不使用 class component），TypeScript strict；\n  呼叫後端的邏輯集中在 `frontend/src/api/`，新元件請遵循 `frontend/src/` 既有的檔案與命名慣例。',
    structure: [
      'frontend/src/',
      '├── main.tsx              進入點，掛載 <App />',
      '├── App.tsx / App.css     根元件，顯示專案名稱與後端健康狀態',
      '├── api/health.ts         呼叫 GET /api/health 的範例 API 函式',
      '└── test/setup.ts         Vitest 設定（jest-dom matchers）',
    ].join('\n'),
    testStrategy:
      '前端：Vitest + jsdom + React Testing Library（`npm test`，不需要瀏覽器）。',
    docsUrl: 'https://react.dev',
  },
  vue: {
    id: 'vue',
    label: 'Vue',
    description: 'Vue 3.5 + Vite 8 + TypeScript（`<script setup>`、Composition API），Vitest + Vue Test Utils。',
    skill: 'vue-frontend',
    defaultPort: 5173,
    devServer: 'Vite dev server',
    proxyConfig: 'frontend/vite.config.ts',
    summary: 'Vue 3 前端（Vite + TypeScript、`<script setup>` 與 Composition API，Vitest + Vue Test Utils 單元測試）',
    conventions:
      'Vue 3 單檔元件（SFC）搭配 `<script setup lang="ts">` 與 Composition API（不使用 Options API）；\n  呼叫後端的邏輯集中在 `frontend/src/api/`，新元件請遵循 `frontend/src/` 既有的檔案與命名慣例。',
    structure: [
      'frontend/src/',
      '├── main.ts               進入點，建立並掛載 Vue app',
      '├── App.vue               根元件，顯示專案名稱與後端健康狀態',
      '├── api/health.ts         呼叫 GET /api/health 的範例 API 函式',
      '└── style.css             全域樣式',
    ].join('\n'),
    testStrategy: '前端：Vitest + jsdom + Vue Test Utils（`npm test`，不需要瀏覽器）。',
    docsUrl: 'https://vuejs.org',
  },
};

export function getFrontendProfile(id: string): FrontendProfile | undefined {
  return FRONTENDS[id];
}

export function listFrontendProfiles(): FrontendProfile[] {
  return Object.values(FRONTENDS);
}
