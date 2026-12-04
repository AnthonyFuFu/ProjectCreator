import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { zipDirectory } from '../src/core/zipper';

/** Lists entry names (and unix mode) from a ZIP's central directory. */
function listZipEntries(zipPath: string): { name: string; mode: number }[] {
  const buf = fs.readFileSync(zipPath);
  const entries: { name: string; mode: number }[] = [];
  for (let i = 0; i + 46 <= buf.length; i++) {
    if (buf.readUInt32LE(i) !== 0x02014b50) continue;
    const nameLen = buf.readUInt16LE(i + 28);
    const extraLen = buf.readUInt16LE(i + 30);
    const commentLen = buf.readUInt16LE(i + 32);
    const externalAttrs = buf.readUInt32LE(i + 38);
    entries.push({
      name: buf.toString('utf-8', i + 46, i + 46 + nameLen),
      mode: (externalAttrs >>> 16) & 0o777,
    });
    i += 46 + nameLen + extraLen + commentLen - 1;
  }
  return entries;
}

function write(root: string, rel: string, content = 'x', mode?: number) {
  const abs = path.join(root, ...rel.split('/'));
  fs.mkdirSync(path.dirname(abs), { recursive: true });
  fs.writeFileSync(abs, content);
  if (mode !== undefined) fs.chmodSync(abs, mode);
}

describe('zipDirectory', () => {
  let tmp: string;
  let src: string;

  beforeEach(() => {
    tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-zip-'));
    src = path.join(tmp, 'demo');
    fs.mkdirSync(src);
  });

  afterEach(() => {
    fs.rmSync(tmp, { recursive: true, force: true });
  });

  it('includes generated sources and dotfiles but excludes build/install artifacts', async () => {
    write(src, 'AGENTS.md');
    write(src, '.env.example');
    write(src, '.agents/skills/a/SKILL.md');
    write(src, 'frontend/package.json');
    write(src, 'frontend/node_modules/left-pad/index.js');
    write(src, 'frontend/.angular/cache/x');
    write(src, 'frontend/dist/app/main.js');
    write(src, 'backend/pom.xml');
    write(src, 'backend/target/classes/App.class');
    write(src, 'backend/build/libs/app.jar');
    write(src, 'backend/.gradle/cache.bin');
    write(src, 'backend/node_modules/express/index.js');
    write(src, 'backend/dist/app.js');
    write(src, 'backend/.venv/bin/python');
    write(src, 'backend/.pytest_cache/v/cache');
    write(src, 'backend/app/__pycache__/main.cpython-312.pyc');
    write(src, 'backend/app/main.py');
    write(src, 'backend/src/Demo.Api/bin/Debug/Demo.Api.dll');
    write(src, 'backend/src/Demo.Api/obj/project.assets.json');
    write(src, 'backend/src/Demo.Api/Program.cs');
    write(src, 'backend/tests/Demo.Api.Tests/bin/x.dll');

    const zipPath = path.join(tmp, 'out.zip');
    await zipDirectory(src, zipPath);
    const names = listZipEntries(zipPath).map((e) => e.name).sort();

    expect(names).toEqual([
      '.agents/skills/a/SKILL.md',
      '.env.example',
      'AGENTS.md',
      'backend/app/main.py',
      'backend/pom.xml',
      'backend/src/Demo.Api/Program.cs',
      'frontend/package.json',
    ]);
  });

  it.skipIf(process.platform === 'win32')('preserves the executable bit of wrapper scripts', async () => {
    write(src, 'backend/mvnw', '#!/bin/sh', 0o755);
    const zipPath = path.join(tmp, 'out.zip');
    await zipDirectory(src, zipPath);
    const mvnw = listZipEntries(zipPath).find((e) => e.name === 'backend/mvnw');
    expect(mvnw?.mode).toBe(0o755);
  });
});
