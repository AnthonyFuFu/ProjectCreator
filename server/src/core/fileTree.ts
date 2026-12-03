import fs from 'node:fs';
import path from 'node:path';
import { StackDefinition, GenerateRequestOptions, FileTreeEntry } from '../types';
import { TemplateContext, renderTemplate } from './templateEngine';
import { deriveGroupId, toJavaPackagePath, toPascalCase } from './validation';

export interface PlanFileOp {
  /** Absolute path of the source template file on disk. */
  sourceAbsPath: string;
  /** Rendered, POSIX-style relative path within the generated project. */
  destRelPath: string;
  /** Whether the file content should be run through the template engine. */
  isTemplate: boolean;
}

export interface GenerationPlan {
  context: TemplateContext;
  fileOps: PlanFileOp[];
}

/** Binary (non-template) files are copied byte-for-byte, never rendered. */
const BINARY_EXTENSIONS = new Set(['.jar', '.png', '.ico', '.jpg', '.jpeg', '.gif']);

export function buildTemplateContext(
  options: GenerateRequestOptions
): TemplateContext {
  const groupId = deriveGroupId(options.projectName);
  const pascalName = toPascalCase(options.projectName);
  const usePostgres = options.database === 'postgresql';
  const projectDbName = options.projectName.replace(/-/g, '_');

  const datasourceYaml = usePostgres
    ? [
        '  datasource:',
        '    url: ${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/' +
          projectDbName +
          '}',
        '    username: ${SPRING_DATASOURCE_USERNAME:postgres}',
        '    password: ${SPRING_DATASOURCE_PASSWORD:CHANGE_ME}',
        '  jpa:',
        '    hibernate:',
        '      ddl-auto: validate',
        '    open-in-view: false',
      ].join('\n')
    : '  # 未啟用資料庫（database = none）';

  const mavenDbDependency = usePostgres
    ? [
        '        <dependency>',
        '            <groupId>org.springframework.boot</groupId>',
        '            <artifactId>spring-boot-starter-data-jpa</artifactId>',
        '        </dependency>',
        '        <dependency>',
        '            <groupId>org.postgresql</groupId>',
        '            <artifactId>postgresql</artifactId>',
        '            <scope>runtime</scope>',
        '        </dependency>',
        '        <dependency>',
        '            <groupId>org.flywaydb</groupId>',
        '            <artifactId>flyway-core</artifactId>',
        '        </dependency>',
        '        <dependency>',
        '            <groupId>org.flywaydb</groupId>',
        '            <artifactId>flyway-database-postgresql</artifactId>',
        '        </dependency>',
      ].join('\n')
    : '        <!-- database = none：未加入資料庫相依套件 -->';

  const gradleDbDependency = usePostgres
    ? [
        "    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'",
        "    runtimeOnly 'org.postgresql:postgresql'",
        "    implementation 'org.flywaydb:flyway-core'",
        "    implementation 'org.flywaydb:flyway-database-postgresql'",
      ].join('\n')
    : '    // database = none：未加入資料庫相依套件'

  // The baked-in context-load smoke test excludes datasource related
  // auto-configuration so `mvn test` / `gradle test` pass immediately after
  // generation, without requiring a reachable PostgreSQL instance. Only
  // exclude JPA/Flyway classes when they are actually on the classpath
  // (i.e. database = postgresql), otherwise Spring Boot fails to start
  // because the excluded class name cannot be resolved.
  const applicationTestsExcludeProperty = usePostgres
    ? 'org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration,org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration,org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration'
    : 'org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration';

  return {
    projectName: options.projectName,
    pascalName,
    groupId,
    groupIdPath: toJavaPackagePath(groupId).split(path.sep).join('/'),
    buildTool: options.buildTool,
    database: options.database,
    usePostgresFlag: String(usePostgres),
    projectDbName,
    datasourceYamlBlock: datasourceYaml,
    mavenDbDependencyBlock: mavenDbDependency,
    gradleDbDependencyBlock: gradleDbDependency,
    applicationTestsExcludeProperty,
    generatorVersion: '0.1.0',
    generatedAt: new Date().toISOString(),
  };
}

function walkTemplateDir(rootDir: string): string[] {
  const results: string[] = [];
  function walk(dir: string) {
    for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        walk(abs);
      } else {
        results.push(abs);
      }
    }
  }
  if (fs.existsSync(rootDir)) {
    walk(rootDir);
  }
  return results;
}

/**
 * Builds the list of (source -> rendered destination) file operations for a
 * given stack + selected options. Both the preview endpoint and the real
 * generator share this so that what the user is shown always matches what
 * gets written.
 */
export function buildGenerationPlan(
  stack: StackDefinition,
  options: GenerateRequestOptions,
  templatesDir: string
): GenerationPlan {
  const context = buildTemplateContext(options);
  const stackRoot = path.join(templatesDir, stack.templateRoot);

  const sourceRoots: { abs: string; destPrefix: string }[] = [
    { abs: path.join(stackRoot, 'common'), destPrefix: '' },
    { abs: path.join(stackRoot, 'frontend'), destPrefix: 'frontend' },
    { abs: path.join(stackRoot, 'backend', 'common'), destPrefix: 'backend' },
    { abs: path.join(stackRoot, 'backend', options.buildTool), destPrefix: 'backend' },
  ];

  const fileOps: PlanFileOp[] = [];
  for (const root of sourceRoots) {
    for (const abs of walkTemplateDir(root.abs)) {
      const relFromRoot = path.relative(root.abs, abs).split(path.sep).join('/');
      const isTemplate = abs.endsWith('.tmpl');
      const strippedRel = isTemplate ? relFromRoot.slice(0, -'.tmpl'.length) : relFromRoot;
      const renderedRel = isTemplate ? renderTemplate(strippedRel, context) : strippedRel;
      const destRelPath = root.destPrefix
        ? `${root.destPrefix}/${renderedRel}`
        : renderedRel;
      const ext = path.extname(destRelPath).toLowerCase();
      fileOps.push({
        sourceAbsPath: abs,
        destRelPath,
        isTemplate: isTemplate && !BINARY_EXTENSIONS.has(ext),
      });
    }
  }

  fileOps.sort((a, b) => a.destRelPath.localeCompare(b.destRelPath));
  return { context, fileOps };
}

export function toFileTreeEntries(fileOps: PlanFileOp[]): FileTreeEntry[] {
  const dirs = new Set<string>();
  const files: FileTreeEntry[] = [];
  for (const op of fileOps) {
    files.push({ path: op.destRelPath, type: 'file' });
    const parts = op.destRelPath.split('/');
    for (let i = 1; i < parts.length; i++) {
      dirs.add(parts.slice(0, i).join('/'));
    }
  }
  const dirEntries: FileTreeEntry[] = Array.from(dirs).map((d) => ({
    path: d,
    type: 'dir' as const,
  }));
  return [...dirEntries, ...files].sort((a, b) => a.path.localeCompare(b.path));
}
