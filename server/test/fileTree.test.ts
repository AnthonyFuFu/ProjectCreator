import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildGenerationPlan, toFileTreeEntries } from '../src/core/fileTree';
import { resolveSelection } from '../src/stacks/registry';
import { GenerateRequestOptions } from '../src/types';

const templatesDir = path.join(__dirname, '..', '..', 'templates');
const selection = resolveSelection({ frontend: 'angular', backend: 'spring-boot' })!;

function plan(overrides: Partial<GenerateRequestOptions> = {}) {
  const options: GenerateRequestOptions = {
    frontend: 'angular',
    backend: 'spring-boot',
    projectName: 'demo-app',
    targetDir: 'C:/wherever',
    buildTool: 'maven',
    database: 'none',
    ...overrides,
  };
  return buildGenerationPlan(selection, options, templatesDir);
}

describe('buildGenerationPlan', () => {
  it('includes common, frontend, and backend files', () => {
    const { fileOps } = plan();
    const paths = fileOps.map((f) => f.destRelPath);
    expect(paths).toContain('AGENTS.md');
    expect(paths).toContain('project.config.json');
    expect(paths).toContain('docs/architecture.md');
    expect(paths).toContain('.agents/skills/angular-frontend/SKILL.md');
    expect(paths).toContain('frontend/package.json');
    expect(paths).toContain('backend/pom.xml');
  });

  it('expands the Java groupId path placeholder in both directory and file names', () => {
    const { fileOps } = plan();
    const appFile = fileOps.find((f) => f.destRelPath.endsWith('Application.java'));
    expect(appFile?.destRelPath).toBe('backend/src/main/java/com/example/demoapp/DemoAppApplication.java');
  });

  it('switches build files based on the selected build tool', () => {
    const mavenPaths = plan({ buildTool: 'maven' }).fileOps.map((f) => f.destRelPath);
    expect(mavenPaths).toContain('backend/pom.xml');
    expect(mavenPaths).not.toContain('backend/build.gradle');

    const gradlePaths = plan({ buildTool: 'gradle' }).fileOps.map((f) => f.destRelPath);
    expect(gradlePaths).toContain('backend/build.gradle');
    expect(gradlePaths).not.toContain('backend/pom.xml');
  });

  it('renders the database-dependent datasource block only for postgresql', () => {
    const none = plan({ database: 'none' });
    expect(none.context.datasourceYamlBlock).toContain('database = none');

    const pg = plan({ database: 'postgresql' });
    expect(pg.context.datasourceYamlBlock).toContain('jdbc:postgresql://localhost:5432/demo_app');
  });
});

describe('toFileTreeEntries', () => {
  it('includes directory entries for every path segment', () => {
    const { fileOps } = plan();
    const entries = toFileTreeEntries(fileOps);
    const dirPaths = entries.filter((e) => e.type === 'dir').map((e) => e.path);
    expect(dirPaths).toContain('frontend');
    expect(dirPaths).toContain('backend');
    expect(dirPaths).toContain('docs');
  });
});
