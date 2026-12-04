import { GenerateRequestOptions, StackOption } from '../types';
import { TemplateContext } from '../core/templateEngine';

/**
 * Per-backend metadata. Each backend owns a template folder
 * templates/backends/<id>/ with these layers:
 *
 *   common/            → backend/          always
 *   <buildTool>/       → backend/          when present for the chosen build tool
 *   db-<database>/     → backend/          when present for the chosen database
 *   root/              → project root      backend-specific Skills, verify script
 *   fragments/*.md     → template variables `backend<Name>` used by shared docs
 *                        (`name.db-<database>.md` is only used for that database)
 *
 * Every backend listens on port 8080 so all frontends can share one /api proxy.
 */
export interface BackendProfile {
  id: string;
  label: string;
  description: string;
  buildTools: StackOption[];
  databases: StackOption[];
  /** Backend-specific Skill folders shipped in root/.agents/skills/. */
  skills: string[];
  /** Main Skill an agent should read for backend work. */
  skill: string;
  summary: string;
  conventions: string;
  requirements: string;
  testStrategy: string;
  migrationTool: string;
  dbEnvVars: string;
  docsUrl: string;
  testCommand(buildTool: string): string;
  runCommand(buildTool: string): string;
  /** Extra template variables (dependency blocks, derived names, …). */
  extraContext(options: GenerateRequestOptions, base: TemplateContext): TemplateContext;
}

const NONE_DB: StackOption = { id: 'none', label: '不使用資料庫' };
const POSTGRES: StackOption = { id: 'postgresql', label: 'PostgreSQL' };

function springBootContext(options: GenerateRequestOptions, base: TemplateContext): TemplateContext {
  const usePostgres = options.database === 'postgresql';
  const projectDbName = base.projectDbName;

  const datasourceYamlBlock = usePostgres
    ? [
        '  datasource:',
        '    url: ${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/' + projectDbName + '}',
        '    username: ${SPRING_DATASOURCE_USERNAME:postgres}',
        '    password: ${SPRING_DATASOURCE_PASSWORD:CHANGE_ME}',
        '  jpa:',
        '    hibernate:',
        '      ddl-auto: validate',
        '    open-in-view: false',
      ].join('\n')
    : '  # 未啟用資料庫（database = none）';

  const mavenDbDependencyBlock = usePostgres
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

  const gradleDbDependencyBlock = usePostgres
    ? [
        "    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'",
        "    runtimeOnly 'org.postgresql:postgresql'",
        "    implementation 'org.flywaydb:flyway-core'",
        "    implementation 'org.flywaydb:flyway-database-postgresql'",
      ].join('\n')
    : '    // database = none：未加入資料庫相依套件';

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
    datasourceYamlBlock,
    mavenDbDependencyBlock,
    gradleDbDependencyBlock,
    applicationTestsExcludeProperty,
  };
}

/** JSON dependency lines appended inside a package.json "dependencies" block. */
function npmDeps(entries: [string, string][]): string {
  return entries.map(([name, version]) => `,\n    "${name}": "${version}"`).join('');
}

const BACKENDS: Record<string, BackendProfile> = {
  'spring-boot': {
    id: 'spring-boot',
    label: 'Java + Spring Boot',
    description: 'Java 21 + Spring Boot 3.5（REST Controller、JUnit 5），建置工具可選 Maven 或 Gradle。',
    buildTools: [
      { id: 'maven', label: 'Maven', description: '使用 Maven Wrapper (mvnw)' },
      { id: 'gradle', label: 'Gradle', description: '使用 Gradle Wrapper (gradlew)' },
    ],
    databases: [NONE_DB, POSTGRES],
    skills: ['spring-boot-backend', 'database-migrations'],
    skill: 'spring-boot-backend',
    summary: 'Spring Boot 後端（Java 21，JUnit 5 單元測試）',
    conventions:
      'Spring Boot 分層慣例（`web` 層放 Controller，未來新增 `service`／`repository`\n  套件時請遵循相同的套件根 `{{groupId}}`）。',
    requirements: 'JDK 21+（Maven／Gradle 由 wrapper 自動下載，首次需網路）',
    testStrategy: '後端：Controller 切片測試（`@WebMvcTest`）+ 應用程式 context 啟動測試（JUnit 5）。',
    migrationTool: 'Flyway',
    dbEnvVars: '`SPRING_DATASOURCE_URL`、`SPRING_DATASOURCE_USERNAME`、`SPRING_DATASOURCE_PASSWORD`',
    docsUrl: 'https://spring.io/projects/spring-boot',
    testCommand: (bt) => (bt === 'gradle' ? './gradlew test' : './mvnw test'),
    runCommand: (bt) => (bt === 'gradle' ? './gradlew bootRun' : './mvnw spring-boot:run'),
    extraContext: springBootContext,
  },

  nestjs: {
    id: 'nestjs',
    label: 'Node.js + NestJS',
    description: 'TypeScript + NestJS 12（ESM、Module／Controller／Provider、Vitest 單元測試），PostgreSQL 使用 TypeORM。',
    buildTools: [{ id: 'npm', label: 'npm', description: 'Node.js 套件管理（npm scripts）' }],
    databases: [NONE_DB, POSTGRES],
    skills: ['nestjs-backend', 'database-migrations'],
    skill: 'nestjs-backend',
    summary: 'NestJS 後端（TypeScript、ESM，Vitest 單元測試）',
    conventions:
      'NestJS 模組化慣例：每個功能一個 Module（Controller + Service），透過 DI 注入相依；\n  請遵循 `backend/src/` 既有的檔案與命名慣例（`xxx.module.ts`、`xxx.controller.ts`、`xxx.service.ts`）。',
    requirements: 'Node.js ≥ 20',
    testStrategy: '後端：Vitest + `@nestjs/testing`（`Test.createTestingModule`）測試 Controller／Service，不需要資料庫。',
    migrationTool: 'TypeORM migrations',
    dbEnvVars: '`DATABASE_URL`',
    docsUrl: 'https://docs.nestjs.com',
    testCommand: () => 'npm install && npm test',
    runCommand: () => 'npm install && npm run start:dev',
    extraContext: (options) => ({
      nestDbDependencies:
        options.database === 'postgresql'
          ? npmDeps([
              ['@nestjs/typeorm', '^12.0.3'],
              ['pg', '^8.23.1'],
              ['typeorm', '^1.1.4'],
            ])
          : '',
      nestDbImport:
        options.database === 'postgresql' ? "\nimport { DatabaseModule } from './database/database.module.js';" : '',
      nestDbModule: options.database === 'postgresql' ? ', DatabaseModule' : '',
      nestDbScripts:
        options.database === 'postgresql'
          ? ',\n    "migration:run": "typeorm migration:run -d dist/database/data-source.js"'
          : '',
    }),
  },

  express: {
    id: 'express',
    label: 'Node.js + Express',
    description: 'TypeScript + Express 5（Router 分層、Vitest + supertest 測試），PostgreSQL 使用 node-postgres 與 node-pg-migrate。',
    buildTools: [{ id: 'npm', label: 'npm', description: 'Node.js 套件管理（npm scripts）' }],
    databases: [NONE_DB, POSTGRES],
    skills: ['express-backend', 'database-migrations'],
    skill: 'express-backend',
    summary: 'Express 後端（TypeScript，Vitest + supertest 測試）',
    conventions:
      'Express 分層慣例：路由放 `src/routes/`（每個資源一個 Router），商業邏輯放 `src/services/`；\n  `createApp()` 只組裝 middleware 與路由，`server.ts` 才負責 listen，方便以 supertest 測試。',
    requirements: 'Node.js ≥ 20',
    testStrategy: '後端：Vitest + supertest 直接對 `createApp()` 發送 HTTP 請求，不需要啟動伺服器或資料庫。',
    migrationTool: 'node-pg-migrate',
    dbEnvVars: '`DATABASE_URL`',
    docsUrl: 'https://expressjs.com',
    testCommand: () => 'npm install && npm test',
    runCommand: () => 'npm install && npm run dev',
    extraContext: (options) => ({
      expressDbDependencies:
        options.database === 'postgresql' ? npmDeps([['pg', '^8.23.1']]) : '',
      expressDbDevDependencies:
        options.database === 'postgresql'
          ? npmDeps([
              ['@types/pg', '^8.23.1'],
              ['node-pg-migrate', '^9.0.1'],
            ])
          : '',
      expressDbScripts:
        options.database === 'postgresql'
          ? ',\n    "migrate": "node-pg-migrate -m migrations -j sql"'
          : '',
    }),
  },

  fastapi: {
    id: 'fastapi',
    label: 'Python + FastAPI',
    description: 'Python 3.11+ + FastAPI（APIRouter、pytest + TestClient），PostgreSQL 使用 SQLAlchemy 2 + Alembic。',
    buildTools: [{ id: 'pip', label: 'pip + venv', description: '以 Python 虛擬環境（.venv）與 pip 安裝相依套件' }],
    databases: [NONE_DB, POSTGRES],
    skills: ['fastapi-backend', 'database-migrations'],
    skill: 'fastapi-backend',
    summary: 'FastAPI 後端（Python 3.11+，pytest 單元測試）',
    conventions:
      'FastAPI 慣例：每個資源一個 `APIRouter`（`app/routers/`），請求／回應以 Pydantic model 定義；\n  `create_app()` 負責組裝，測試以 `TestClient` 呼叫，所有程式碼需有型別標註。',
    requirements: 'Python ≥ 3.11',
    testStrategy: '後端：pytest + FastAPI `TestClient`，直接呼叫 `create_app()`，不需要啟動伺服器或資料庫。',
    migrationTool: 'Alembic',
    dbEnvVars: '`DATABASE_URL`',
    docsUrl: 'https://fastapi.tiangolo.com',
    testCommand: () =>
      'python3 -m venv .venv && .venv/bin/python -m pip install -r requirements-dev.txt && .venv/bin/python -m pytest',
    runCommand: () => '.venv/bin/python -m uvicorn app.main:app --reload --port 8080',
    extraContext: (options) => ({
      fastapiDbRequirements:
        options.database === 'postgresql'
          ? '\nsqlalchemy>=2.1,<3\npsycopg[binary]>=3.3,<4\nalembic>=1.20,<2'
          : '',
    }),
  },

  aspnetcore: {
    id: 'aspnetcore',
    label: '.NET (ASP.NET Core)',
    description: 'C# + ASP.NET Core Web API（.NET 10 LTS、xUnit + WebApplicationFactory），PostgreSQL 使用 EF Core + Npgsql。',
    buildTools: [{ id: 'dotnet', label: 'dotnet CLI', description: '.NET SDK 內建的建置與測試工具' }],
    databases: [NONE_DB, POSTGRES],
    skills: ['aspnetcore-backend', 'database-migrations'],
    skill: 'aspnetcore-backend',
    summary: 'ASP.NET Core 後端（C#、.NET 10，xUnit 測試）',
    conventions:
      'ASP.NET Core 慣例：API 以 Controller（`Controllers/`）實作，相依透過內建 DI 註冊於 `Program.cs`；\n  命名空間根為 `{{pascalName}}.Api`，測試專案放在 `backend/tests/`。',
    requirements: '.NET SDK 10',
    testStrategy: '後端：xUnit + `WebApplicationFactory` 以記憶體內 TestServer 呼叫 API，不需要啟動伺服器或資料庫。',
    migrationTool: 'EF Core migrations',
    dbEnvVars: '`ConnectionStrings__Default`',
    docsUrl: 'https://learn.microsoft.com/aspnet/core',
    testCommand: () => 'dotnet test',
    runCommand: () => 'dotnet run --project src/{{pascalName}}.Api',
    extraContext: (options) => ({
      dotnetDbPackages:
        options.database === 'postgresql'
          ? '\n    <PackageReference Include="Npgsql.EntityFrameworkCore.PostgreSQL" Version="10.0.4" />\n    <PackageReference Include="Microsoft.EntityFrameworkCore.Design" Version="10.0.15">\n      <PrivateAssets>all</PrivateAssets>\n    </PackageReference>'
          : '',
      dotnetDbUsing: options.database === 'postgresql' ? '\nusing {{pascalName}}.Api.Data;\nusing Microsoft.EntityFrameworkCore;' : '',
      dotnetAppSettingsDb:
        options.database === 'postgresql'
          ? ',\n  "ConnectionStrings": {\n    "Default": "Host=localhost;Port=5432;Database={{projectDbName}};Username=postgres;Password=CHANGE_ME"\n  }'
          : '',
      dotnetDbRegistration:
        options.database === 'postgresql'
          ? '\nbuilder.Services.AddDbContext<AppDbContext>(options =>\n    options.UseNpgsql(builder.Configuration.GetConnectionString("Default")));\n'
          : '',
    }),
  },
};

export function getBackendProfile(id: string): BackendProfile | undefined {
  return BACKENDS[id];
}

export function listBackendProfiles(): BackendProfile[] {
  return Object.values(BACKENDS);
}
