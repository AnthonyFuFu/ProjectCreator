import { describe, expect, it } from 'vitest';
import {
  initialWizardState,
  toRequestOptions,
  validateProjectName,
  validateTargetDir,
  wizardReducer,
} from '../state/wizard';
import { angular, nestjs, preview, react, springBoot } from './fixtures';

describe('wizardReducer', () => {
  it('selecting a stack moves to settings and defaults build tool / database', () => {
    const s = wizardReducer(initialWizardState, { type: 'selectStack', frontend: angular, backend: springBoot });
    expect(s.step).toBe('settings');
    expect(s.settings.buildTool).toBe('maven');
    expect(s.settings.database).toBe('none');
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
