import { StackDefinition } from '../types';

/**
 * Registry of supported technology combinations.
 *
 * This is the single source of truth consumed by both the API (GET /api/stacks)
 * and the generation engine. Adding a new combination (e.g. a future
 * React + Express stack) means adding one entry here and a matching folder
 * under templates/ — no UI or core-logic changes required.
 */
const STACKS: StackDefinition[] = [
  {
    id: 'angular-spring-boot',
    label: 'Angular + Java Spring Boot',
    description:
      '第一版支援的架構：Angular 前端、Java + Spring Boot 後端，建置工具與資料庫可選。',
    frontend: { id: 'angular', label: 'Angular' },
    backend: { id: 'spring-boot', label: 'Java + Spring Boot' },
    buildTools: [
      { id: 'maven', label: 'Maven', description: '使用 Maven Wrapper (mvnw)' },
      { id: 'gradle', label: 'Gradle', description: '使用 Gradle Wrapper (gradlew)' },
    ],
    databases: [
      { id: 'none', label: '不使用資料庫' },
      { id: 'postgresql', label: 'PostgreSQL' },
    ],
    templateRoot: 'angular-spring-boot',
    skills: [
      'angular-frontend',
      'spring-boot-backend',
      'api-contracts',
      'database-migrations',
      'testing-validation',
    ],
  },
];

export function listStacks(): StackDefinition[] {
  return STACKS;
}

export function getStack(stackId: string): StackDefinition | undefined {
  return STACKS.find((s) => s.id === stackId);
}

export function getBuildTool(stack: StackDefinition, buildToolId: string) {
  return stack.buildTools.find((b) => b.id === buildToolId);
}

export function getDatabase(stack: StackDefinition, databaseId: string) {
  return stack.databases.find((d) => d.id === databaseId);
}
