import { describe, expect, it } from 'vitest';
import {
  initialWizardState,
  toRequestOptions,
  communitySkillDependencies,
  validatePackages,
  validatePorts,
  validateProjectName,
  validateTargetDir,
  wizardReducer,
} from '../state/wizard';
import { angular, communitySkills, nestjs, preview, react, springBoot } from './fixtures';

describe('wizardReducer', () => {
  it('selecting a stack moves to settings and defaults build tool / database', () => {
    const s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    expect(s.step).toBe('settings');
    expect(s.settings.buildTool).toBe('maven');
    expect(s.settings.database).toBe('none');
    expect(s.settings.frontendPort).toBe(4200);
    expect(s.settings.backendPort).toBe(8080);
  });

  it('switching frameworks brings their default ports; re-selecting keeps typed ports', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    s = wizardReducer(s, { type: 'updateSettings', settings: { frontendPort: 4300, backendPort: 9090 } });
    s = wizardReducer(s, { type: 'selectStack', frontend: angular, backend: springBoot });
    expect([s.settings.frontendPort, s.settings.backendPort]).toEqual([4300, 9090]);
    s = wizardReducer(s, { type: 'selectStack', frontend: react, backend: springBoot });
    expect([s.settings.frontendPort, s.settings.backendPort]).toEqual([5173, 9090]);
    s = wizardReducer(s, { type: 'selectStack', frontend: react, backend: nestjs });
    expect([s.settings.frontendPort, s.settings.backendPort]).toEqual([5173, 3000]);
  });

  it('keeps a still-valid build tool when re-selecting a stack', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    s = wizardReducer(s, { type: 'updateSettings', settings: { buildTool: 'gradle' } });
    s = wizardReducer(s, { type: 'selectStack', frontend: angular, backend: springBoot });
    expect(s.settings.buildTool).toBe('gradle');
  });

  it('switching to a backend without the current build tool falls back to its first option', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    s = wizardReducer(s, { type: 'updateSettings', settings: { buildTool: 'gradle', database: 'postgresql' } });
    s = wizardReducer(s, { type: 'selectStack', frontend: react, backend: nestjs });
    expect(s.settings.buildTool).toBe('npm');
    expect(s.settings.database).toBe('postgresql');
    expect(s.frontend?.id).toBe('react');
  });

  it('a different backend brings its default packages; the same backend keeps the selection', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    expect(s.settings.packages).toEqual(['validation']);
    s = wizardReducer(s, { type: 'updateSettings', settings: { packages: ['lombok'] } });
    s = wizardReducer(s, { type: 'selectStack', frontend: react, backend: springBoot });
    expect(s.settings.packages).toEqual(['lombok']);
    s = wizardReducer(s, { type: 'selectStack', frontend: react, backend: nestjs });
    expect(s.settings.packages).toEqual([]);
  });

  it('editing settings invalidates an existing preview', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    s = wizardReducer(s, { type: 'showPreview', preview });
    expect(s.step).toBe('preview');
    s = wizardReducer(s, { type: 'updateSettings', settings: { projectName: 'other' } });
    expect(s.preview).toBeUndefined();
  });

  it('builds request options from the selected stack and settings', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    s = wizardReducer(s, { type: 'updateSettings', settings: { projectName: 'demo', targetDir: '/tmp' } });
    expect(toRequestOptions(s)).toEqual({
      frontend: 'angular',
      backend: 'spring-boot',
      projectName: 'demo',
      targetDir: '/tmp',
      buildTool: 'maven',
      database: 'none',
      frontendPort: 4200,
      backendPort: 8080,
      packages: ['validation'],
      communitySkills: [],
    });
  });
});

describe('client-side validation', () => {
  it.each(['demo-app', 'ab', 'a1-b2'])('accepts project name %s', (n) => {
    expect(validateProjectName(n)).toBeUndefined();
  });

  it.each(['', 'a', 'Demo', '1app', '../evil', 'my_app', 'my app', 'a/b'])('rejects project name %j', (n) => {
    expect(validateProjectName(n)).toBeDefined();
  });

  it.each(['/Users/me/work', 'C:\\work', 'D:/work', '\\\\server\\share'])('accepts absolute dir %s', (d) => {
    expect(validateTargetDir(d)).toBeUndefined();
  });

  it.each(['', 'relative/dir', './x', '/tmp/../etc', 'C:\\a\\..\\b'])('rejects dir %j', (d) => {
    expect(validateTargetDir(d)).toBeDefined();
  });
});

describe('validatePorts', () => {
  it('accepts two different unprivileged ports', () => {
    expect(validatePorts(5173, 8000)).toEqual({ frontend: undefined, backend: undefined });
  });
  it('rejects out-of-range, non-integer and missing ports', () => {
    expect(validatePorts(80, 8000).frontend).toMatch(/1024–65535/);
    expect(validatePorts(5173, 70000).backend).toMatch(/1024–65535/);
    expect(validatePorts(5173.5, 8000).frontend).toBeDefined();
    expect(validatePorts(Number.NaN, 8000).frontend).toBeDefined();
  });
  it('rejects the same port for frontend and backend', () => {
    expect(validatePorts(8080, 8080).backend).toBe('前端與後端不能使用同一個連接埠。');
  });
});

describe('validatePackages', () => {
  it('requires a database for JPA unless H2 is selected', () => {
    expect(validatePackages(springBoot, 'none', ['data-jpa'])).toBe(
      'Spring Data JPA 需要資料庫：請選擇資料庫或勾選 H2 Database。'
    );
    expect(validatePackages(springBoot, 'none', ['data-jpa', 'h2'])).toBeUndefined();
    expect(validatePackages(springBoot, 'postgresql', ['data-jpa'])).toBeUndefined();
    expect(validatePackages(springBoot, 'none', ['lombok'])).toBeUndefined();
  });
});

describe('community skills', () => {
  it('keeps the catalog options and the selection across stack changes', () => {
    let s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot, communitySkills });
    s = wizardReducer(s, { type: 'updateSettings', settings: { communitySkills: ['animate'] } });
    s = wizardReducer(s, { type: 'selectStack', frontend: react, backend: nestjs });
    expect(s.communitySkillOptions).toBe(communitySkills);
    expect(toRequestOptions(s)?.communitySkills).toEqual(['animate']);
  });

  it('lists linked skills that will be installed too', () => {
    expect(communitySkillDependencies(communitySkills, ['animate'])).toEqual(['choreograph']);
    expect(communitySkillDependencies(communitySkills, ['animate', 'choreograph'])).toEqual([]);
    expect(communitySkillDependencies(communitySkills, ['better-ui'])).toEqual([]);
  });
});
