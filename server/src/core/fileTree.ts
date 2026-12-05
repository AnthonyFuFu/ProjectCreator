import fs from 'node:fs';
import path from 'node:path';
import { GenerateRequestOptions, FileTreeEntry } from '../types';
import { Selection, resolvePackages, resolvePorts, skillsFor, stackLabel } from '../stacks/registry';
import { resolveCommunitySkills } from '../stacks/communitySkills';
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

/** Folder inside a backend template that holds doc fragments (never copied). */
const FRAGMENTS_DIR = 'fragments';

function toCamelSuffix(kebab: string): string {
  return kebab
    .split(/[-_]/)
    .filter(Boolean)
    .map((p) => p.charAt(0).toUpperCase() + p.slice(1))
    .join('');
}

/**
 * Loads backends/<id>/fragments/*.md as template variables named
 * `backend<PascalName>` (e.g. readme-setup.md → backendReadmeSetup).
 * A fragment named `<name>.db-<database>.md` is only used when that database
 * is selected. Fragments are rendered with the base context first, so they
 * may use any other variable (e.g. {{groupIdPath}}).
 */
function loadFragments(dir: string, database: string, base: TemplateContext): TemplateContext {
  const result: TemplateContext = {};
  if (!fs.existsSync(dir)) return result;
  for (const file of fs.readdirSync(dir).sort()) {
    const match = /^([a-z0-9-]+)(?:\.db-([a-z0-9]+))?\.[a-z]+$/.exec(file);
    if (!match) continue;
    const [, name, onlyFor] = match;
    if (onlyFor && onlyFor !== database) continue;
    const content = fs.readFileSync(path.join(dir, file), 'utf-8').replace(/\r?\n$/, '');
    result[`backend${toCamelSuffix(name)}`] = renderTemplate(content, base);
  }
  return result;
}

/** Shell-safe single-quoted literal (values are catalog constants, but stay strict). */
const shQuote = (s: string) => `'${s.replace(/'/g, `'\\''`)}'`;
const psQuote = (s: string) => `'${s.replace(/'/g, "''")}'`;

function communitySkillsContext(skills: ReturnType<typeof resolveCommunitySkills>): TemplateContext {
  const doc = skills
    .map((s) => {
      const lines = [
        `### ${s.label}`,
        '',
        s.description,
        '',
        `- 來源：[${s.repo}](https://github.com/${s.repo}/tree/${s.commit}/${s.path})（固定於 commit \`${s.commit.slice(0, 12)}\`，授權 ${s.license}）`,
      ];
      if (s.dependsOn?.length) lines.push(`- 會一併安裝它引用的：${s.dependsOn.map((d) => `\`${d}\``).join('、')}`);
      if (s.requirements) lines.push(`- 需要：${s.requirements}`);
      if (s.warning) lines.push(`- ⚠️ 注意：${s.warning}`);
      return lines.join('\n');
    })
    .join('\n\n');
  return {
    communitySkillsJson: JSON.stringify(skills.map((s) => s.id)),
    communitySkillsShCalls: skills
      .map((s) => `install_skill ${[s.id, s.gitUrl, s.commit, s.path].map(shQuote).join(' ')}`)
      .join('\n'),
    communitySkillsPsCalls: skills
      .map((s) => `Install-Skill -Name ${psQuote(s.id)} -Url ${psQuote(s.gitUrl)} -Commit ${psQuote(s.commit)} -SkillPath ${psQuote(s.path)}`)
      .join('\n'),
    communitySkillsDoc: doc,
    communitySkillsAgentsNote: skills.length
      ? '\n4. 本專案另外選用了社群 Agent Skills（見 `docs/community-skills.md`）；若 `.agents/skills/` 中還沒有它們，\n   請提醒使用者先檢視並執行 `scripts/skills/install-community-skills.sh`，不要自行下載安裝。'
      : '',
  };
}

export function buildTemplateContext(
  selection: Selection,
  options: GenerateRequestOptions,
  templatesDir: string
): TemplateContext {
  const { frontend, backend } = selection;
  const groupId = deriveGroupId(options.projectName);
  const pascalName = toPascalCase(options.projectName);
  const ports = resolvePorts(selection, options);
  const packages = resolvePackages(selection, options);
  const community = resolveCommunitySkills(options.communitySkills);

  const base: TemplateContext = {
    projectName: options.projectName,
    pascalName,
    groupId,
    groupIdPath: toJavaPackagePath(groupId).split(path.sep).join('/'),
    projectDbName: options.projectName.replace(/-/g, '_'),
    buildTool: options.buildTool,
    database: options.database,
    usePostgresFlag: String(options.database === 'postgresql'),
    packagesCsv: packages.join(','),
    packagesJson: JSON.stringify(packages),
    ...communitySkillsContext(community),
    stackId: `${frontend.id}-${backend.id}`,
    stackLabel: stackLabel(selection),
    skillsList: skillsFor(selection)
      .map((s) => `- \`.agents/skills/${s}/SKILL.md\``)
      .join('\n'),
    generatorVersion: '0.2.0',
    generatedAt: new Date().toISOString(),

    frontendId: frontend.id,
    frontendLabel: frontend.label,
    frontendSkill: frontend.skill,
    frontendDevPort: String(ports.frontendPort),
    frontendDevServer: frontend.devServer,
    frontendProxyConfig: frontend.proxyConfig,
    frontendSummary: frontend.summary,
    frontendConventions: frontend.conventions,
    frontendStructureBlock: frontend.structure,
    frontendTestStrategy: frontend.testStrategy,
    frontendDocsUrl: frontend.docsUrl,

    backendId: backend.id,
    backendLabel: backend.label,
    backendSkill: backend.skill,
    backendDevPort: String(ports.backendPort),
    backendMigrationTool: backend.migrationTool,
    backendDbEnvVars: backend.dbEnvVars,
    backendRequirements: backend.requirements,
    backendTestStrategy: backend.testStrategy,
    backendDocsUrl: backend.docsUrl,
  };

  // Profile strings may reference base variables (e.g. {{pascalName}}), so
  // they are rendered against the base context before being exposed.
  const rendered = (s: string) => renderTemplate(s, base);
  const profileVars: TemplateContext = {
    backendSummary: rendered(backend.summary),
    backendConventions: rendered(backend.conventions),
    backendTestCommand: rendered(backend.testCommand(options.buildTool)),
    backendRunCommand: rendered(backend.runCommand(options.buildTool)),
  };
  const extra = backend.extraContext(options, base);
  for (const key of Object.keys(extra)) extra[key] = rendered(extra[key]);

  const withProfile = { ...base, ...profileVars, ...extra };
  const fragments = loadFragments(
    path.join(templatesDir, 'backends', backend.id, FRAGMENTS_DIR),
    options.database,
    withProfile
  );
  return { ...withProfile, ...fragments };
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
 * Builds the list of (source -> rendered destination) file operations for
 * the selected frontend + backend + options. Both the preview endpoint and the
 * real generator share this so that what the user is shown always matches
 * what gets written.
 */
export function buildGenerationPlan(
  selection: Selection,
  options: GenerateRequestOptions,
  templatesDir: string
): GenerationPlan {
  const context = buildTemplateContext(selection, options, templatesDir);
  const frontendRoot = path.join(templatesDir, 'frontends', selection.frontend.id);
  const backendRoot = path.join(templatesDir, 'backends', selection.backend.id);

  const required: { abs: string; destPrefix: string }[] = [
    { abs: path.join(templatesDir, 'shared'), destPrefix: '' },
    { abs: path.join(frontendRoot, 'app'), destPrefix: 'frontend' },
    { abs: path.join(backendRoot, 'common'), destPrefix: 'backend' },
    { abs: path.join(backendRoot, 'root'), destPrefix: '' },
  ];
  for (const root of required) {
    if (!fs.existsSync(root.abs)) {
      throw new Error(`Missing template layer: ${root.abs}`);
    }
  }
  // Optional layers: only present when the frontend/backend needs them.
  const sourceRoots = [
    ...required,
    { abs: path.join(frontendRoot, 'root'), destPrefix: '' },
    { abs: path.join(backendRoot, options.buildTool), destPrefix: 'backend' },
    { abs: path.join(backendRoot, `db-${options.database}`), destPrefix: 'backend' },
    ...resolvePackages(selection, options).map((p) => ({ abs: path.join(backendRoot, `pkg-${p}`), destPrefix: 'backend' })),
    // Install script + docs, only when community skills were selected.
    ...(resolveCommunitySkills(options.communitySkills).length
      ? [{ abs: path.join(templatesDir, 'addons', 'community-skills'), destPrefix: '' }]
      : []),
  ];

  const fileOps: PlanFileOp[] = [];
  for (const root of sourceRoots) {
    for (const abs of walkTemplateDir(root.abs)) {
      const relFromRoot = path.relative(root.abs, abs).split(path.sep).join('/');
      const isTemplate = abs.endsWith('.tmpl');
      const strippedRel = isTemplate ? relFromRoot.slice(0, -'.tmpl'.length) : relFromRoot;
      const renderedRel = isTemplate ? renderTemplate(strippedRel, context) : strippedRel;
      const destRelPath = root.destPrefix ? `${root.destPrefix}/${renderedRel}` : renderedRel;
      const ext = path.extname(destRelPath).toLowerCase();
      fileOps.push({
        sourceAbsPath: abs,
        destRelPath,
        isTemplate: isTemplate && !BINARY_EXTENSIONS.has(ext),
      });
    }
  }

  // Layers must never produce the same destination path.
  const seen = new Set<string>();
  for (const op of fileOps) {
    if (seen.has(op.destRelPath)) {
      throw new Error(`Template layers conflict on ${op.destRelPath}`);
    }
    seen.add(op.destRelPath);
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
