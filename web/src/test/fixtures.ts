import type { GenerationState, PreviewResult, StackDefinition } from '../api/types';

export const stack: StackDefinition = {
  id: 'angular-spring-boot',
  label: 'Angular + Java Spring Boot',
  description: '第一版支援的架構',
  frontend: { id: 'angular', label: 'Angular' },
  backend: { id: 'spring-boot', label: 'Java + Spring Boot' },
  buildTools: [
    { id: 'maven', label: 'Maven' },
    { id: 'gradle', label: 'Gradle' },
  ],
  databases: [
    { id: 'none', label: '不使用資料庫' },
    { id: 'postgresql', label: 'PostgreSQL' },
  ],
  templateRoot: 'angular-spring-boot',
  skills: [],
};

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
      stackId: 'angular-spring-boot',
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
