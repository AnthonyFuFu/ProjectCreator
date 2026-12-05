import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { describe, expect, it } from 'vitest';
import { buildGenerationPlan } from '../src/core/fileTree';
import { previewGeneration } from '../src/core/generator';
import { renderTemplate } from '../src/core/templateEngine';
import { listCommunitySkills, resolveCommunitySkills } from '../src/stacks/communitySkills';
import { getCatalog, resolveSelection } from '../src/stacks/registry';
import { GenerateRequestOptions } from '../src/types';

const templatesDir = path.join(__dirname, '..', '..', 'templates');
const PLACEHOLDER = /\{\{\s*[a-zA-Z0-9_]+\s*\}\}/;
const SCRIPT = 'scripts/skills/install-community-skills.sh';

function options(overrides: Partial<GenerateRequestOptions> = {}): GenerateRequestOptions {
  return {
    frontend: 'react',
    backend: 'nestjs',
    projectName: 'demo-app',
    targetDir: os.tmpdir(),
    buildTool: 'npm',
    database: 'none',
    ...overrides,
  };
}

function plan(communitySkills?: string[]) {
  const opts = options({ communitySkills });
  return buildGenerationPlan(resolveSelection(opts)!, opts, templatesDir);
}

function rendered(p: ReturnType<typeof plan>, dest: string): string {
  const op = p.fileOps.find((o) => o.destRelPath === dest);
  if (!op) throw new Error(`missing ${dest}`);
  return renderTemplate(fs.readFileSync(op.sourceAbsPath, 'utf-8'), p.context);
}

describe('community skills catalog', () => {
  it('is served without git internals and every entry is complete', () => {
    const skills = getCatalog().communitySkills;
    expect(skills.length).toBe(listCommunitySkills().length);
    for (const s of skills) {
      expect(Object.keys(s)).not.toEqual(expect.arrayContaining(['gitUrl']));
      expect(s).not.toHaveProperty('commit');
      expect(s.license).toBe('MIT');
      expect(s.repo).toMatch(/^[\w.-]+\/[\w.-]+$/);
      expect(s.description.length).toBeGreaterThan(5);
    }
  });

  it('pins every source to a full commit and only depends on known skills', () => {
    const ids = new Set(listCommunitySkills().map((s) => s.id));
    for (const s of resolveCommunitySkills([...ids])) {
      expect(s.commit, s.id).toMatch(/^[0-9a-f]{40}$/);
      expect(s.gitUrl, s.id).toBe(`https://github.com/${s.repo}.git`);
      for (const dep of s.dependsOn ?? []) expect(ids.has(dep), `${s.id} → ${dep}`).toBe(true);
    }
  });

  it('adds linked skills automatically, in catalog order', () => {
    expect(resolveCommunitySkills(['animate']).map((s) => s.id)).toEqual(['animate', 'choreograph', 'pick-ui-library']);
    expect(resolveCommunitySkills([]).length).toBe(0);
  });
});

describe('community skills in generated projects', () => {
  it('adds nothing when none are selected', () => {
    const p = plan();
    expect(p.fileOps.some((o) => o.destRelPath.startsWith('scripts/skills/'))).toBe(false);
    expect(p.fileOps.some((o) => o.destRelPath === 'docs/community-skills.md')).toBe(false);
    expect(rendered(p, 'AGENTS.md')).not.toContain('community-skills');
    expect(JSON.parse(rendered(p, 'project.config.json')).communitySkills).toEqual([]);
  });

  it('ships a pinned install script, docs and an AGENTS.md note when selected', () => {
    const p = plan(['animate', 'ui-ux-pro-max']);
    for (const dest of [SCRIPT, 'scripts/skills/install-community-skills.ps1', 'docs/community-skills.md']) {
      expect(rendered(p, dest), dest).not.toMatch(PLACEHOLDER);
    }
    const sh = rendered(p, SCRIPT);
    const ps = rendered(p, 'scripts/skills/install-community-skills.ps1');
    const doc = rendered(p, 'docs/community-skills.md');
    for (const s of resolveCommunitySkills(['animate', 'ui-ux-pro-max'])) {
      expect(sh).toContain(`install_skill '${s.id}' '${s.gitUrl}' '${s.commit}' '${s.path}'`);
      expect(ps).toContain(`Install-Skill -Name '${s.id}' -Url '${s.gitUrl}' -Commit '${s.commit}' -SkillPath '${s.path}'`);
      expect(doc).toContain(`https://github.com/${s.repo}/tree/${s.commit}/${s.path}`);
    }
    expect(sh).not.toContain('better-ui');
    expect(doc).toContain('需要：搜尋腳本需要 Python 3');
    expect(rendered(p, 'AGENTS.md')).toContain('docs/community-skills.md');
    expect(JSON.parse(rendered(p, 'project.config.json')).communitySkills).toEqual([
      'animate',
      'choreograph',
      'pick-ui-library',
      'ui-ux-pro-max',
    ]);
  });

  it('renders a syntactically valid bash script for every skill', () => {
    const p = plan(listCommunitySkills().map((s) => s.id));
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'cs-')), 'install.sh');
    fs.writeFileSync(file, rendered(p, SCRIPT));
    expect(() => execFileSync('bash', ['-n', file])).not.toThrow();
  });

  it('skips skills that are already installed (no network, any locale)', () => {
    const ids = ['better-ui', 'animate'];
    const p = plan(ids);
    const root = fs.mkdtempSync(path.join(os.tmpdir(), 'cs-skip-'));
    const script = path.join(root, SCRIPT);
    fs.mkdirSync(path.dirname(script), { recursive: true });
    fs.writeFileSync(script, rendered(p, SCRIPT));
    const installed = resolveCommunitySkills(ids).map((s) => s.id);
    for (const id of installed) fs.mkdirSync(path.join(root, '.agents', 'skills', id), { recursive: true });

    // LC_ALL=C: a variable followed by full-width punctuation once broke `set -u`.
    const out = execFileSync('bash', [script], { env: { ...process.env, LC_ALL: 'C' }, encoding: 'utf-8' });
    for (const id of installed) expect(out).toContain(`略過 ${id}（.agents/skills/${id} 已存在`);
    expect(out).toContain('完成。');
  });

  it('warns in the preview and validates the selection', () => {
    expect(previewGeneration(options({ communitySkills: ['animate'] })).warnings.join('\n')).toContain(
      '已選 3 個社群 Agent Skills'
    );
    expect(() => previewGeneration(options({ communitySkills: ['nope'] }))).toThrow('未知的社群 Skill：nope');
    expect(() => previewGeneration(options({ communitySkills: ['animate', 'animate'] }))).toThrow('不可重複');
    expect(() => previewGeneration(options({ communitySkills: 'animate' as unknown as string[] }))).toThrow('格式不正確');
  });
});
