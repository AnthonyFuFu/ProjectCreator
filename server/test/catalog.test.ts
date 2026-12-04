import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildGenerationPlan } from '../src/core/fileTree';
import { renderTemplate } from '../src/core/templateEngine';
import { listBackendProfiles } from '../src/stacks/backends';
import { listFrontendProfiles } from '../src/stacks/frontends';
import { resolveSelection, skillsFor } from '../src/stacks/registry';
import { GenerateRequestOptions } from '../src/types';

const templatesDir = path.join(__dirname, '..', '..', 'templates');
const PLACEHOLDER = /\{\{\s*[a-zA-Z0-9_]+\s*\}\}/;

/** Framework-specific marker files that must only appear for their framework. */
const FRONTEND_MARKERS: Record<string, string[]> = {
  angular: ['frontend/angular.json', 'frontend/src/app/app.ts', 'frontend/proxy.conf.json'],
  react: ['frontend/src/App.tsx', 'frontend/src/main.tsx'],
  vue: ['frontend/src/App.vue', 'frontend/src/env.d.ts'],
};
const BACKEND_MARKERS: Record<string, string[]> = {
  'spring-boot': ['backend/src/main/resources/application.yml', 'backend/.settings/org.eclipse.core.resources.prefs'],
  nestjs: ['backend/nest-cli.json', 'backend/src/app.module.ts'],
  express: ['backend/src/app.ts', 'backend/src/server.ts'],
  fastapi: ['backend/app/main.py', 'backend/requirements.txt'],
  aspnetcore: ['backend/global.json'],
};
/** Files that only exist when database = postgresql. */
const POSTGRES_MARKERS: Record<string, string> = {
  'spring-boot': '',
  nestjs: 'backend/src/database/database.module.ts',
  express: 'backend/src/db.ts',
  fastapi: 'backend/alembic.ini',
  aspnetcore: 'backend/src/DemoApp.Api/Data/AppDbContext.cs',
};
/** Words that identify a framework in prose; must not leak into other projects' docs. */
const BACKEND_WORDS: Record<string, string> = {
  'spring-boot': 'Spring Boot',
  nestjs: 'NestJS',
  express: 'Express',
  fastapi: 'FastAPI',
  aspnetcore: 'ASP.NET Core',
};

/** Where each frontend's dev server listens and where its /api proxy points. */
function frontendPorts(fe: string, doc: (dest: string) => string): { listen: number; proxyTarget: string } {
  if (fe === 'angular') {
    const serve = JSON.parse(doc('frontend/angular.json')).projects['demo-app-frontend'].architect.serve;
    expect(serve.options.proxyConfig).toBe('proxy.conf.json');
    return { listen: serve.options.port, proxyTarget: JSON.parse(doc('frontend/proxy.conf.json'))['/api'].target };
  }
  const vite = doc('frontend/vite.config.ts');
  expect(vite).toContain('strictPort: true');
  return {
    listen: Number(/\bport: (\d+)/.exec(vite)![1]),
    proxyTarget: /'\/api': \{ target: '([^']+)'/.exec(vite)![1],
  };
}

/** Port each backend listens on when started with its documented run command. */
function backendListenPorts(be: string, doc: (dest: string) => string, runCommand: string): number[] {
  switch (be) {
    case 'spring-boot':
      return [Number(/^server:\n {2}port: (\d+)/m.exec(doc('backend/src/main/resources/application.yml'))![1])];
    case 'nestjs':
      return [Number(/process\.env\.PORT \?\? (\d+)/.exec(doc('backend/src/main.ts'))![1])];
    case 'express':
      return [Number(/process\.env\.PORT \?\? (\d+)/.exec(doc('backend/src/server.ts'))![1])];
    case 'fastapi':
      return [Number(/--port (\d+)/.exec(runCommand)![1])];
    case 'aspnetcore': {
      const api = 'backend/src/DemoApp.Api';
      return [
        Number(/localhost:(\d+)/.exec(JSON.parse(doc(`${api}/appsettings.json`)).Urls)![1]),
        Number(/localhost:(\d+)/.exec(JSON.parse(doc(`${api}/Properties/launchSettings.json`)).profiles['DemoApp.Api'].applicationUrl)![1]),
      ];
    }
    default:
      throw new Error(`no port check for backend ${be}`);
  }
}

const frontends = listFrontendProfiles();
const backends = listBackendProfiles();
const combos = frontends.flatMap((f) => backends.map((b) => [`${f.id} + ${b.id}`, f.id, b.id] as const));

function options(frontend: string, backend: string, overrides: Partial<GenerateRequestOptions> = {}) {
  const profile = backends.find((b) => b.id === backend)!;
  return {
    frontend,
    backend,
    projectName: 'demo-app',
    targetDir: '/tmp/unused',
    buildTool: profile.buildTools[0].id,
    database: 'none',
    ...overrides,
  };
}

function plan(frontend: string, backend: string, overrides: Partial<GenerateRequestOptions> = {}) {
  const opts = options(frontend, backend, overrides);
  return buildGenerationPlan(resolveSelection(opts)!, opts, templatesDir);
}

function renderedDoc(p: ReturnType<typeof plan>, dest: string): string {
  const op = p.fileOps.find((o) => o.destRelPath === dest);
  if (!op) throw new Error(`missing ${dest}`);
  return renderTemplate(fs.readFileSync(op.sourceAbsPath, 'utf-8'), p.context);
}

describe('catalog', () => {
  it('every backend ships the required template layers and its Skills', () => {
    for (const b of backends) {
      const root = path.join(templatesDir, 'backends', b.id);
      expect(fs.existsSync(path.join(root, 'common')), b.id).toBe(true);
      for (const s of b.skills) {
        expect(fs.existsSync(path.join(root, 'root', '.agents', 'skills', s, 'SKILL.md.tmpl')), `${b.id}/${s}`).toBe(true);
      }
      for (const f of ['backend.sh', 'backend.ps1']) {
        expect(fs.existsSync(path.join(root, 'root', 'scripts', 'verify', f)), `${b.id}/${f}`).toBe(true);
      }
    }
  });

  it('every backend provides the same set of doc fragments', () => {
    const names = (id: string) =>
      fs
        .readdirSync(path.join(templatesDir, 'backends', id, 'fragments'))
        .map((f) => f.replace(/\.db-[a-z]+(?=\.)/, ''))
        .filter((v, i, a) => a.indexOf(v) === i)
        .sort();
    const reference = names('spring-boot');
    for (const b of backends) expect(names(b.id), b.id).toEqual(reference);
  });
});

describe.each(combos)('%s', (_label, fe, be) => {
  const backend = backends.find((b) => b.id === be)!;

  it('generates exactly the expected Skills', () => {
    const paths = plan(fe, be).fileOps.map((f) => f.destRelPath);
    const skills = paths
      .filter((p) => p.startsWith('.agents/skills/') && p.endsWith('/SKILL.md'))
      .map((p) => p.split('/')[2])
      .sort();
    expect(skills).toEqual([...skillsFor(resolveSelection({ frontend: fe, backend: be })!)].sort());
  });

  it('contains its own framework files and none of the others', () => {
    const paths = new Set(plan(fe, be).fileOps.map((f) => f.destRelPath));
    for (const [id, files] of Object.entries(FRONTEND_MARKERS)) {
      for (const f of files) expect(paths.has(f), `${f} (${id})`).toBe(id === fe);
    }
    for (const [id, files] of Object.entries(BACKEND_MARKERS)) {
      for (const f of files) expect(paths.has(f), `${f} (${id})`).toBe(id === be);
    }
  });

  it.each(
    backend.buildTools.flatMap((bt) => backend.databases.map((db) => [bt.id, db.id] as const))
  )('renders every template without leftovers (%s / %s)', (buildTool, database) => {
    const p = plan(fe, be, { buildTool, database });
    for (const op of p.fileOps.filter((o) => o.isTemplate)) {
      const rendered = renderTemplate(fs.readFileSync(op.sourceAbsPath, 'utf-8'), p.context);
      expect(rendered, op.destRelPath).not.toMatch(PLACEHOLDER);
    }
    for (const [key, value] of Object.entries(p.context)) {
      expect(value, `context.${key}`).not.toMatch(PLACEHOLDER);
    }
    const pgFile = POSTGRES_MARKERS[be];
    if (pgFile) {
      expect(p.fileOps.some((o) => o.destRelPath === pgFile), pgFile).toBe(database === 'postgresql');
    }
  });

  it('describes the selected frameworks in the shared docs and never the others', () => {
    const p = plan(fe, be);
    const otherFrontends = frontends.filter((f) => f.id !== fe).map((f) => f.label);
    const otherBackends = Object.entries(BACKEND_WORDS)
      .filter(([id]) => id !== be)
      .map(([, w]) => w);
    for (const doc of ['AGENTS.md', 'README.md', 'docs/architecture.md', 'docs/acceptance-criteria.md',
      '.agents/skills/api-contracts/SKILL.md', '.agents/skills/testing-validation/SKILL.md', '.env.example']) {
      const text = renderedDoc(p, doc);
      for (const word of [...otherFrontends, ...otherBackends]) {
        expect(text, `${doc} mentions ${word}`).not.toContain(word);
      }
    }
    expect(renderedDoc(p, 'AGENTS.md')).toContain(BACKEND_WORDS[be]);
    expect(renderedDoc(p, 'docs/architecture.md')).toContain(frontends.find((f) => f.id === fe)!.label);
  });

  it.each([
    ['default ports', {}],
    ['custom ports', { frontendPort: 4321, backendPort: 9123 }],
  ] as const)('wires the frontend /api proxy to the port the backend listens on (%s)', (_name, ports) => {
    const frontend = frontends.find((f) => f.id === fe)!;
    const expected = {
      frontend: (ports as Partial<GenerateRequestOptions>).frontendPort ?? frontend.defaultPort,
      backend: (ports as Partial<GenerateRequestOptions>).backendPort ?? backend.defaultPort,
    };
    for (const buildTool of backend.buildTools.map((b) => b.id)) {
      const p = plan(fe, be, { ...ports, buildTool });
      const doc = (dest: string) => renderedDoc(p, dest);
      const fePorts = frontendPorts(fe, doc);
      expect(fePorts.listen).toBe(expected.frontend);
      expect(fePorts.proxyTarget).toBe(`http://localhost:${expected.backend}`);
      for (const port of backendListenPorts(be, doc, p.context.backendRunCommand)) {
        expect(port, `${be}/${buildTool}`).toBe(expected.backend);
      }
      expect(JSON.parse(doc('project.config.json')).ports).toEqual(expected);
    }
  });

  it('records the selection in project.config.json', () => {
    const json = JSON.parse(renderedDoc(plan(fe, be), 'project.config.json'));
    expect(json.stack).toEqual({
      id: `${fe}-${be}`,
      frontend: fe,
      backend: be,
      buildTool: backend.buildTools[0].id,
      database: 'none',
    });
  });
});
