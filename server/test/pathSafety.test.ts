import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { assertWithinRoot, resolveSafeOutputPath } from '../src/core/pathSafety';
import { ValidationError } from '../src/core/validation';

describe('resolveSafeOutputPath', () => {
  let tmpRoot: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-safety-'));
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it.skipIf(process.platform === 'win32')(
    'rejects an output path that is a symlink, even to an empty directory',
    () => {
      const outside = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-outside-'));
      try {
        fs.symlinkSync(outside, path.join(tmpRoot, 'my-app'));
        expect(() => resolveSafeOutputPath(tmpRoot, 'my-app')).toThrow(ValidationError);
        expect(() => resolveSafeOutputPath(tmpRoot, 'my-app')).toThrow(/符號連結/);
      } finally {
        fs.rmSync(outside, { recursive: true, force: true });
      }
    }
  );

  it('resolves a valid, non-existing project folder under an existing target dir', () => {
    const result = resolveSafeOutputPath(tmpRoot, 'my-app');
    expect(result.outputPath).toBe(path.join(tmpRoot, 'my-app'));
  });

  it('rejects a target directory that does not exist', () => {
    const missing = path.join(tmpRoot, 'does-not-exist');
    expect(() => resolveSafeOutputPath(missing, 'my-app')).toThrow(ValidationError);
  });

  it('rejects traversal attempts via the project name', () => {
    expect(() => resolveSafeOutputPath(tmpRoot, '..')).toThrow(ValidationError);
  });

  it('rejects when the output path already exists and is non-empty', () => {
    const existing = path.join(tmpRoot, 'my-app');
    fs.mkdirSync(existing);
    fs.writeFileSync(path.join(existing, 'file.txt'), 'hello');
    expect(() => resolveSafeOutputPath(tmpRoot, 'my-app')).toThrow(ValidationError);
  });

  it('allows an existing but empty output directory', () => {
    const existing = path.join(tmpRoot, 'my-app');
    fs.mkdirSync(existing);
    expect(() => resolveSafeOutputPath(tmpRoot, 'my-app')).not.toThrow();
  });
});

describe('assertWithinRoot', () => {
  it('passes for a path nested under root', () => {
    expect(() => assertWithinRoot('/a/b', '/a/b/c/d.txt')).not.toThrow();
  });

  it('throws for a path escaping the root', () => {
    expect(() => assertWithinRoot('/a/b', '/a/other/d.txt')).toThrow(ValidationError);
  });
});
