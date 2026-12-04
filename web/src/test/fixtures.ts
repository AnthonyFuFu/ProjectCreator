import type { BackendOption, Catalog, FrontendOption, GenerationState, PreviewResult } from '../api/types';

export const angular: FrontendOption = { id: 'angular', label: 'Angular', description: 'Angular 22', defaultPort: 4200 };
export const react: FrontendOption = { id: 'react', label: 'React', description: 'React 19', defaultPort: 5173 };

export const springBoot: BackendOption = {
  id: 'spring-boot',
  label: 'Java + Spring Boot',
  description: 'Spring Boot 3.5',
  buildTools: [
    { id: 'maven', label: 'Maven' },
    { id: 'gradle', label: 'Gradle' },
  ],
  databases: [
    { id: 'none', label: '不使用資料庫' },
    { id: 'postgresql', label: 'PostgreSQL' },
  ],
  defaultPort: 8080,
  packages: [
    { id: 'validation', label: 'Validation', description: 'Bean Validation', group: '常用', defaultSelected: true },
    { id: 'lombok', label: 'Lombok', description: '樣板程式碼', group: '常用' },
    { id: 'data-jpa', label: 'Spring Data JPA', description: 'JPA', group: '資料存取', requiresDatabase: true },
    { id: 'h2', label: 'H2 Database', description: '記憶體資料庫', group: '資料存取', providesDatabase: true },
  ],
};

export const nestjs: BackendOption = {
  id: 'nestjs',
  label: 'Node.js + NestJS',
  description: 'NestJS 12',
  buildTools: [{ id: 'npm', label: 'npm' }],
  databases: [
    { id: 'none', label: '不使用資料庫' },
    { id: 'postgresql', label: 'PostgreSQL' },
  ],
  defaultPort: 3000,
  packages: [],
};

export const catalog: Catalog = { frontends: [angular, react], backends: [springBoot, nestjs] };

export const preview: PreviewResult = {
  outputPath: '/tmp/work/demo-app',
  files: [
    { path: 'AGENTS.md', type: 'file' },
    { path: 'backend/pom.xml', type: 'file' },
    { path: 'frontend/package.json', type: 'file' },
  ],
  commands: [
    { id: 'git-init', cwd: '/tmp/work/demo-app', command: 'git', args: ['init', '-q'], purpose: '初始化 git' },
  ],
  warnings: ['未啟用資料庫'],
};

export function makeState(overrides: Partial<GenerationState> = {}): GenerationState {
  return {
    id: 'gen-1',
    options: {
      frontend: 'angular',
      backend: 'spring-boot',
      projectName: 'demo-app',
      targetDir: '/tmp/work',
      buildTool: 'maven',
      database: 'none',
    },
    outputPath: '/tmp/work/demo-app',
    phase: 'generated',
    steps: [
      { index: 0, title: '驗證輸入與目標路徑', status: 'done' },
      { index: 1, title: '寫入檔案（共 3 個）', status: 'done' },
    ],
    log: [{ timestamp: '2026-12-04T00:00:00.000Z', level: 'info', message: '專案生成完成。' }],
    createdAt: '2026-12-04T00:00:00.000Z',
    updatedAt: '2026-12-04T00:00:00.000Z',
    ...overrides,
  };
}
