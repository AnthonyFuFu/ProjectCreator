import { GenerateRequestOptions, PackageOption } from '../types';
import { TemplateContext } from '../core/templateEngine';

/**
 * Spring Boot specifics: the selectable starters (like a small Spring
 * Initializr) and the template variables derived from them.
 *
 * Spring Web and Actuator are always included. A selected package may also
 * ship files from templates/backends/spring-boot/pkg-<id>/ (see fileTree.ts).
 *
 * Versions of libraries outside the Spring Boot BOM must stay on the line
 * that supports Spring Boot 3.5 (springdoc 2.8.x, MyBatis starter 3.0.x).
 */
const SPRINGDOC_VERSION = '2.8.17';
const MYBATIS_STARTER_VERSION = '3.0.5';

export const SPRING_PACKAGES: PackageOption[] = [
  {
    id: 'validation',
    label: 'Validation',
    description: 'Bean Validation（@Valid、@NotBlank 等）驗證請求內容',
    group: '常用',
    defaultSelected: true,
  },
  {
    id: 'lombok',
    label: 'Lombok',
    description: '以註解產生 getter／setter／建構子等樣板程式碼',
    group: '常用',
  },
  {
    id: 'devtools',
    label: 'DevTools',
    description: '開發時自動重新啟動與 LiveReload（不會打包進正式版）',
    group: '常用',
  },
  {
    id: 'data-jpa',
    label: 'Spring Data JPA',
    description: 'JPA／Hibernate 與 Repository 介面',
    group: '資料存取',
    requiresDatabase: true,
  },
  {
    id: 'mybatis',
    label: 'MyBatis',
    description: `MyBatis Spring Boot Starter ${MYBATIS_STARTER_VERSION}（SQL 對應 Mapper）`,
    group: '資料存取',
    requiresDatabase: true,
  },
  {
    id: 'h2',
    label: 'H2 Database',
    description: '內嵌記憶體資料庫，未選 PostgreSQL 時可直接搭配 JPA／MyBatis 開發與測試',
    group: '資料存取',
    providesDatabase: true,
  },
  {
    id: 'data-redis',
    label: 'Spring Data Redis',
    description: 'Redis 快取／鍵值存取（Lettuce 用戶端，連線資訊走環境變數）',
    group: '資料存取',
  },
  {
    id: 'security',
    label: 'Spring Security',
    description: '認證與授權；已預先放行 /api/health，其餘 API 預設需要登入',
    group: '安全',
  },
  {
    id: 'springdoc',
    label: 'springdoc-openapi（Swagger UI）',
    description: `自動產生 OpenAPI 文件與 Swagger UI（springdoc ${SPRINGDOC_VERSION}）`,
    group: 'API 文件',
  },
];

/** Extra README / Skill notes for packages that need a hint to be used. */
const PACKAGE_NOTES: Record<string, string> = {
  lombok:
    'IntelliJ IDEA 已內建 Lombok 支援；Eclipse／STS 需另外安裝 Lombok（執行 lombok.jar 安裝到 IDE），否則會顯示找不到 getter 等錯誤。',
  devtools: '在 IDE 中重新編譯（IDEA：Build → Build Project；Eclipse 存檔即編譯）後會自動重啟應用程式。',
  'data-jpa': '實體放在 `domain/`（或 `entity/`）套件，Repository 放在 `repository/`；資料表結構以 Flyway 管理（PostgreSQL）。',
  mybatis: 'Mapper 介面加上 `@Mapper`，XML 放在 `src/main/resources/mapper/`；已開啟底線轉駝峰對應。',
  h2: '未設定 PostgreSQL 時，Spring Boot 會自動建立記憶體資料庫（重啟後資料即消失），僅適合開發與測試。',
  'data-redis': '連線資訊：`SPRING_DATA_REDIS_HOST`、`SPRING_DATA_REDIS_PORT`（預設 localhost:6379）。',
  security:
    '設定在 `config/SecurityConfig.java`：`/api/health` 公開，其餘 API 需 HTTP Basic 登入；帳密以 `SPRING_SECURITY_USER_NAME`／`SPRING_SECURITY_USER_PASSWORD` 設定（未設定時啟動日誌會印出隨機密碼）。正式環境請改為 JWT 或 Session 等正式機制。',
  springdoc: '啟動後開啟 `http://localhost:{{backendDevPort}}/swagger-ui.html` 查看 API 文件（JSON：`/v3/api-docs`）。',
};

const has = (packages: string[], id: string) => packages.includes(id);

function mavenDep(groupId: string, artifactId: string, extra: string[] = []): string[] {
  return [
    '        <dependency>',
    `            <groupId>${groupId}</groupId>`,
    `            <artifactId>${artifactId}</artifactId>`,
    ...extra.map((l) => `            ${l}`),
    '        </dependency>',
  ];
}

const boot = (artifact: string) => ['org.springframework.boot', `spring-boot-starter-${artifact}`] as const;

/** Joins lines as a block that is appended right after an existing line. */
const appendBlock = (lines: string[]) => (lines.length ? '\n' + lines.join('\n') : '');

export function springBootContext(options: GenerateRequestOptions, base: TemplateContext): TemplateContext {
  const packages = (base.packagesCsv ? base.packagesCsv.split(',') : []) as string[];
  const usePostgres = options.database === 'postgresql';
  const jpa = has(packages, 'data-jpa');
  const mybatis = has(packages, 'mybatis');
  const lombok = has(packages, 'lombok');
  const security = has(packages, 'security');
  const springdoc = has(packages, 'springdoc');

  // ---- Dependencies (Maven + Gradle kept in the same order) -------------
  const maven: string[] = [];
  const gradle: string[] = [];
  const mavenTest: string[] = [];
  const gradleTest: string[] = [];

  if (has(packages, 'validation')) {
    maven.push(...mavenDep(...boot('validation')));
    gradle.push("    implementation 'org.springframework.boot:spring-boot-starter-validation'");
  }
  if (jpa) {
    maven.push(...mavenDep(...boot('data-jpa')));
    gradle.push("    implementation 'org.springframework.boot:spring-boot-starter-data-jpa'");
  }
  if (mybatis) {
    maven.push(...mavenDep('org.mybatis.spring.boot', 'mybatis-spring-boot-starter', [`<version>${MYBATIS_STARTER_VERSION}</version>`]));
    gradle.push(`    implementation 'org.mybatis.spring.boot:mybatis-spring-boot-starter:${MYBATIS_STARTER_VERSION}'`);
  }
  if (has(packages, 'data-redis')) {
    maven.push(...mavenDep(...boot('data-redis')));
    gradle.push("    implementation 'org.springframework.boot:spring-boot-starter-data-redis'");
  }
  if (security) {
    maven.push(...mavenDep(...boot('security')));
    gradle.push("    implementation 'org.springframework.boot:spring-boot-starter-security'");
    mavenTest.push(...mavenDep('org.springframework.security', 'spring-security-test', ['<scope>test</scope>']));
    gradleTest.push("    testImplementation 'org.springframework.security:spring-security-test'");
  }
  if (springdoc) {
    maven.push(...mavenDep('org.springdoc', 'springdoc-openapi-starter-webmvc-ui', [`<version>${SPRINGDOC_VERSION}</version>`]));
    gradle.push(`    implementation 'org.springdoc:springdoc-openapi-starter-webmvc-ui:${SPRINGDOC_VERSION}'`);
  }
  if (usePostgres) {
    // Flyway needs a DataSource; JPA and MyBatis already bring spring-jdbc.
    if (!jpa && !mybatis) {
      maven.push(...mavenDep(...boot('jdbc')));
      gradle.push("    implementation 'org.springframework.boot:spring-boot-starter-jdbc'");
    }
    maven.push(
      ...mavenDep('org.postgresql', 'postgresql', ['<scope>runtime</scope>']),
      ...mavenDep('org.flywaydb', 'flyway-core'),
      ...mavenDep('org.flywaydb', 'flyway-database-postgresql')
    );
    gradle.push(
      "    runtimeOnly 'org.postgresql:postgresql'",
      "    implementation 'org.flywaydb:flyway-core'",
      "    implementation 'org.flywaydb:flyway-database-postgresql'"
    );
  }
  if (has(packages, 'h2')) {
    maven.push(...mavenDep('com.h2database', 'h2', ['<scope>runtime</scope>']));
    gradle.push("    runtimeOnly 'com.h2database:h2'");
  }
  if (has(packages, 'devtools')) {
    maven.push(...mavenDep('org.springframework.boot', 'spring-boot-devtools', ['<scope>runtime</scope>', '<optional>true</optional>']));
    gradle.push("    developmentOnly 'org.springframework.boot:spring-boot-devtools'");
  }
  if (lombok) {
    maven.push(...mavenDep('org.projectlombok', 'lombok', ['<optional>true</optional>']));
    gradle.push("    compileOnly 'org.projectlombok:lombok'", "    annotationProcessor 'org.projectlombok:lombok'");
  }

  // Lombok must be on the annotation processor path, and is kept out of the
  // executable jar (same as Spring Initializr generates).
  const mavenCompilerPluginBlock = lombok
    ? appendBlock([
        '            <plugin>',
        '                <groupId>org.apache.maven.plugins</groupId>',
        '                <artifactId>maven-compiler-plugin</artifactId>',
        '                <configuration>',
        '                    <annotationProcessorPaths>',
        '                        <path>',
        '                            <groupId>org.projectlombok</groupId>',
        '                            <artifactId>lombok</artifactId>',
        '                        </path>',
        '                    </annotationProcessorPaths>',
        '                </configuration>',
        '            </plugin>',
      ])
    : '';
  const mavenBootPluginConfig = lombok
    ? appendBlock([
        '                <configuration>',
        '                    <excludes>',
        '                        <exclude>',
        '                            <groupId>org.projectlombok</groupId>',
        '                            <artifactId>lombok</artifactId>',
        '                        </exclude>',
        '                    </excludes>',
        '                </configuration>',
      ])
    : '';
  const gradleConfigurationsBlock = lombok
    ? '\n\nconfigurations {\n    compileOnly {\n        extendsFrom annotationProcessor\n    }\n}'
    : '';

  // ---- application.yml -----------------------------------------------
  const springYaml: string[] = [];
  if (usePostgres) {
    springYaml.push(
      '  datasource:',
      '    url: ${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/' + base.projectDbName + '}',
      '    username: ${SPRING_DATASOURCE_USERNAME:postgres}',
      '    password: ${SPRING_DATASOURCE_PASSWORD:CHANGE_ME}'
    );
  } else if (has(packages, 'h2')) {
    springYaml.push('  # 未設定 datasource：Spring Boot 會自動建立內嵌 H2 記憶體資料庫');
  } else {
    springYaml.push('  # 未啟用資料庫（database = none）');
  }
  if (jpa) {
    springYaml.push('  jpa:');
    if (usePostgres) springYaml.push('    hibernate:', '      ddl-auto: validate');
    springYaml.push('    open-in-view: false');
  }
  const datasourceYamlBlock = springYaml.join('\n');

  const redisYaml = has(packages, 'data-redis')
    ? appendBlock([
        '  data:',
        '    redis:',
        '      host: ${SPRING_DATA_REDIS_HOST:localhost}',
        '      port: ${SPRING_DATA_REDIS_PORT:6379}',
      ])
    : '';
  const topLevelYamlBlock = mybatis
    ? appendBlock([
        '',
        'mybatis:',
        '  mapper-locations: classpath:mapper/**/*.xml',
        '  configuration:',
        '    map-underscore-to-camel-case: true',
      ])
    : '';

  // ---- Tests -----------------------------------------------------------
  // The context-load smoke test must pass right after generation without a
  // reachable PostgreSQL, so external-database auto-configuration is
  // excluded. Only classes whose starters are on the classpath are listed.
  // With H2 (and no PostgreSQL) the real embedded database is used instead.
  const excludes: string[] = [];
  if (usePostgres) {
    if (jpa) excludes.push('org.springframework.boot.autoconfigure.orm.jpa.HibernateJpaAutoConfiguration');
    excludes.push(
      'org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration',
      'org.springframework.boot.autoconfigure.flyway.FlywayAutoConfiguration'
    );
  } else if (!has(packages, 'h2')) {
    excludes.push('org.springframework.boot.autoconfigure.jdbc.DataSourceAutoConfiguration');
  }
  const springBootTestAnnotation = excludes.length
    ? `@SpringBootTest(properties = "spring.autoconfigure.exclude=${excludes.join(',')}")`
    : '@SpringBootTest';

  const securityImport = security
    ? '\nimport org.springframework.context.annotation.Import;\nimport {{groupId}}.config.SecurityConfig;'
    : '';
  const webMvcTestImportAnnotation = security ? '\n@Import(SecurityConfig.class)' : '';
  const securityPublicPaths = springdoc ? ', "/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html"' : '';

  // ---- Docs --------------------------------------------------------------
  const selected = SPRING_PACKAGES.filter((p) => has(packages, p.id));
  const springPackagesList = [
    '- **Spring Web**、**Spring Boot Actuator**（固定內建）',
    ...selected.map((p) => {
      const note = PACKAGE_NOTES[p.id];
      return `- **${p.label}**：${p.description}${note ? `\n  ${note}` : ''}`;
    }),
  ].join('\n');

  const envExtra: string[] = [];
  if (has(packages, 'data-redis')) envExtra.push('', '# Spring Data Redis：', 'SPRING_DATA_REDIS_HOST=localhost', 'SPRING_DATA_REDIS_PORT=6379');
  if (security) envExtra.push('', '# Spring Security（HTTP Basic 登入帳密）：', 'SPRING_SECURITY_USER_NAME=admin', 'SPRING_SECURITY_USER_PASSWORD=CHANGE_ME');

  const apiRows = springdoc
    ? '\n| GET | `/swagger-ui.html` | Swagger UI（springdoc 自動產生的 API 文件） | HTML |'
    : '';

  return {
    springBuildCheck:
      options.buildTool === 'gradle'
        ? './gradlew -v     # Gradle：確認可以啟動（會下載 Gradle 本體至 ~/.gradle/wrapper，需一次網路）'
        : './mvnw -v        # Maven：確認可以啟動（會下載 Maven 本體至 ~/.m2/wrapper，需一次網路）',
    springIdeImport: springIdeImport(options.buildTool),
    mavenDependencyBlock: appendBlock(maven),
    mavenTestDependencyBlock: appendBlock(mavenTest),
    mavenCompilerPluginBlock,
    mavenBootPluginConfig,
    gradleDependencyBlock: appendBlock(gradle),
    gradleTestDependencyBlock: appendBlock(gradleTest),
    gradleConfigurationsBlock,
    datasourceYamlBlock,
    redisYamlBlock: redisYaml,
    topLevelYamlBlock,
    springBootTestAnnotation,
    webMvcTestSecurityImports: securityImport,
    webMvcTestImportAnnotation,
    securityPublicPaths,
    springPackagesList,
    springEnvExtra: envExtra.join('\n'),
    springApiExtraRows: apiRows,
  };
}

/**
 * README steps for importing the backend into IntelliJ IDEA, Eclipse and STS.
 * The backend/ folder is a standalone Maven/Gradle project, so it is always
 * the folder to import (the project root holds the frontend too).
 */
function springIdeImport(buildTool: string): string {
  const gradle = buildTool === 'gradle';
  const lines = gradle
    ? [
        '- **IntelliJ IDEA**：File → Open → 選擇 `backend/build.gradle` → Open as Project。',
        '  到 Settings → Build Tools → Gradle 確認「Distribution」為 Wrapper、「Gradle JVM」為 JDK 17 以上',
        '  （Gradle 9 本身需要 17+；編譯會依 toolchain 使用 JDK 21）。',
        '- **Eclipse**（需含 Buildship，Eclipse IDE for Java Developers 已內建）：',
        '  File → Import → Gradle → Existing Gradle Project → Project root directory 選 `backend/`，',
        '  其餘維持預設（Gradle Wrapper）→ Finish。',
        '- **Spring Tools (STS)**：同 Eclipse 的匯入方式；匯入後可在 Boot Dashboard 看到並啟動應用程式。',
        '- 修改 `build.gradle` 後：IDEA 按 Gradle 工具視窗的 Reload；Eclipse／STS 在專案上右鍵 → Gradle → Refresh Gradle Project。',
      ]
    : [
        '- **IntelliJ IDEA**：File → Open → 選擇 `backend/pom.xml` → Open as Project。',
        '- **Eclipse**（需含 m2e，Eclipse IDE for Java Developers 已內建）：',
        '  File → Import → Maven → Existing Maven Projects → Root Directory 選 `backend/` → 勾選 `pom.xml` → Finish。',
        '- **Spring Tools (STS)**：同 Eclipse 的匯入方式；匯入後可在 Boot Dashboard 看到並啟動應用程式。',
        '- 修改 `pom.xml` 後：IDEA 按 Maven 工具視窗的 Reload；Eclipse／STS 在專案上右鍵 → Maven → Update Project（Alt+F5）。',
      ];
  return [
    '請匯入 `backend/` 資料夾（它是獨立的 ' + (gradle ? 'Gradle' : 'Maven') + ' 專案；專案根目錄另含前端，不是建置專案）。',
    '',
    ...lines,
    '- 專案 JDK 請設為 **JDK 21**：IDEA 在 File → Project Structure → SDK；Eclipse／STS 在',
    '  Preferences → Java → Installed JREs 加入 JDK 21（STS 已內建 JDK 21）。',
    '- 啟動：執行 `{{pascalName}}Application` 的 `main`（IDEA 點行號旁的綠色箭頭；Eclipse 右鍵 →',
    '  Run As → Java Application 或 Spring Boot App），測試可直接在 IDE 中執行 JUnit 5。',
    '- 原始碼編碼為 UTF-8（Eclipse 由 `backend/.settings/org.eclipse.core.resources.prefs` 設定）。',
  ].join('\n');
}
