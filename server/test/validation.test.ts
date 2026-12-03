import { describe, expect, it } from 'vitest';
import path from 'node:path';
import {
  assertValidProjectName,
  assertValidTargetDir,
  deriveGroupId,
  toJavaPackagePath,
  toPascalCase,
  ValidationError,
} from '../src/core/validation';

describe('assertValidProjectName', () => {
  it('accepts simple kebab-case names', () => {
    expect(() => assertValidProjectName('my-app')).not.toThrow();
  });

  it.each(['../evil', 'My-App', 'app/../../etc', 'a', '', 'app name', 'app_name'])(
    'rejects invalid name: %s',
    (name) => {
      expect(() => assertValidProjectName(name)).toThrow(ValidationError);
    }
  );
});

describe('assertValidTargetDir', () => {
  it('accepts an absolute path', () => {
    const abs = process.platform === 'win32' ? 'C:\\Users\\someone\\projects' : '/home/someone/projects';
    expect(() => assertValidTargetDir(abs)).not.toThrow();
  });

  it('rejects relative paths', () => {
    expect(() => assertValidTargetDir('relative/path')).toThrow(ValidationError);
  });

  it('rejects paths containing ".."', () => {
    const abs =
      process.platform === 'win32' ? 'C:\\Users\\someone\\..\\projects' : '/home/someone/../projects';
    expect(() => assertValidTargetDir(abs)).toThrow(ValidationError);
  });

  it('rejects empty input', () => {
    expect(() => assertValidTargetDir('')).toThrow(ValidationError);
  });
});

describe('deriveGroupId / toJavaPackagePath / toPascalCase', () => {
  it('derives a dotted groupId from a kebab-case project name', () => {
    expect(deriveGroupId('my-app')).toBe('com.example.myapp');
  });

  it('converts a groupId into an OS-specific package path', () => {
    expect(toJavaPackagePath('com.example.myapp')).toBe(['com', 'example', 'myapp'].join(path.sep));
  });

  it('converts kebab-case project names into PascalCase', () => {
    expect(toPascalCase('my-cool-app')).toBe('MyCoolApp');
  });
});
