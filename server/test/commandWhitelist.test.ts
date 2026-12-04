import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
  resolvePythonExecutable,
  buildBackendVerifyCommands,
  buildFrontendVerifyCommands,
  buildGenerationTimeCommands,
  isWhitelistedCommand,
} from '../src/core/commandWhitelist';

describe('isWhitelistedCommand', () => {
  it.each(['npm', 'npm.cmd', 'mvn', 'mvnw', 'mvnw.cmd', 'gradlew', 'gradlew.bat', 'git'])(
    'allows %s',
    (cmd) => {
      expect(isWhitelistedCommand(cmd)).toBe(true);
    }
  );

  it.each(['dotnet', 'dotnet.exe', 'python', 'python3', 'python3.12', 'python.exe', '/p/backend/.venv/bin/python'])(
    'allows %s',
    (cmd) => {
      expect(isWhitelistedCommand(cmd)).toBe(true);
    }
  );

  it.each(['rm', 'bash', 'powershell', 'cmd.exe', 'sh', 'pythonw', 'python3-evil', 'pip', 'node'])('rejects %s', (cmd) => {
    expect(isWhitelistedCommand(cmd)).toBe(false);
  });

  it('checks by basename, ignoring the directory of an absolute path', () => {
    const abs = path.join('C:', 'some', 'project', 'backend', 'mvnw.cmd');
    expect(isWhitelistedCommand(abs)).toBe(true);
  });
});

describe('buildBackendVerifyCommands', () => {
  it('returns a maven test command rooted at backend/ for maven', () => {
    const [cmd] = buildBackendVerifyCommands('/out/my-app', 'spring-boot', 'maven');
    expect(cmd.cwd).toBe(path.join('/out/my-app', 'backend'));
    expect(path.basename(cmd.command)).toMatch(/^mvnw/);
    expect(isWhitelistedCommand(cmd.command)).toBe(true);
  });

  it('returns a gradle test command rooted at backend/ for gradle', () => {
    const [cmd] = buildBackendVerifyCommands('/out/my-app', 'spring-boot', 'gradle');
    expect(cmd.cwd).toBe(path.join('/out/my-app', 'backend'));
    expect(path.basename(cmd.command)).toMatch(/^gradlew/);
  });

  it('returns no commands for an unknown build tool', () => {
    expect(buildBackendVerifyCommands('/out/my-app', 'spring-boot', 'unknown')).toEqual([]);
  });
});

describe('buildBackendVerifyCommands for non-JVM backends', () => {
  it.each(['nestjs', 'express'])('%s: npm install, build and test in backend/', (backend) => {
    const commands = buildBackendVerifyCommands('/out/my-app', backend, 'npm');
    expect(commands.map((c) => c.args.join(' '))).toEqual(['install', 'run build', 'test']);
    for (const c of commands) {
      expect(c.cwd).toBe(path.join('/out/my-app', 'backend'));
      expect(isWhitelistedCommand(c.command)).toBe(true);
    }
  });

  it('fastapi: creates a venv, installs and runs pytest with the venv python', () => {
    const commands = buildBackendVerifyCommands('/out/my-app', 'fastapi', 'pip');
    expect(commands.map((c) => c.id)).toEqual(['backend-venv', 'backend-install', 'backend-test']);
    expect(commands[0].args).toEqual(['-m', 'venv', '.venv']);
    expect(commands[1].command).toContain('.venv');
    expect(commands[2].args).toEqual(['-m', 'pytest', '-q']);
    for (const c of commands) expect(isWhitelistedCommand(c.command)).toBe(true);
  });

  it('aspnetcore: runs dotnet test', () => {
    const [cmd] = buildBackendVerifyCommands('/out/my-app', 'aspnetcore', 'dotnet');
    expect(path.basename(cmd.command)).toMatch(/^dotnet/);
    expect(cmd.args).toEqual(['test']);
  });

  it('returns nothing for an unknown backend', () => {
    expect(buildBackendVerifyCommands('/out/my-app', 'rails', 'bundler')).toEqual([]);
  });
});

describe('resolvePythonExecutable', () => {
  it('honours PROJECT_CREATOR_PYTHON when it names a python executable', () => {
    expect(resolvePythonExecutable({ PROJECT_CREATOR_PYTHON: '/opt/py/bin/python3.12', PATH: '' })).toBe(
      '/opt/py/bin/python3.12'
    );
  });

  it('ignores an override that is not a python executable', () => {
    const resolved = resolvePythonExecutable({ PROJECT_CREATOR_PYTHON: '/bin/sh', PATH: '' });
    expect(isWhitelistedCommand(resolved)).toBe(true);
    expect(resolved).not.toBe('/bin/sh');
  });
});

describe('buildFrontendVerifyCommands', () => {
  it('returns install + test commands rooted at frontend/', () => {
    const commands = buildFrontendVerifyCommands('/out/my-app');
    expect(commands).toHaveLength(2);
    for (const cmd of commands) {
      expect(cmd.cwd).toBe(path.join('/out/my-app', 'frontend'));
      expect(isWhitelistedCommand(cmd.command)).toBe(true);
    }
  });
});

describe('buildGenerationTimeCommands', () => {
  it('only proposes the whitelisted git init command', () => {
    const commands = buildGenerationTimeCommands('/out/my-app');
    expect(commands).toHaveLength(1);
    expect(isWhitelistedCommand(commands[0].command)).toBe(true);
    expect(commands[0].args).toEqual(['init', '-q']);
  });
});
