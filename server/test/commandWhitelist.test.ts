import path from 'node:path';
import { describe, expect, it } from 'vitest';
import {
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

  it.each(['rm', 'bash', 'powershell', 'cmd.exe', 'sh'])('rejects %s', (cmd) => {
    expect(isWhitelistedCommand(cmd)).toBe(false);
  });

  it('checks by basename, ignoring the directory of an absolute path', () => {
    const abs = path.join('C:', 'some', 'project', 'backend', 'mvnw.cmd');
    expect(isWhitelistedCommand(abs)).toBe(true);
  });
});

describe('buildBackendVerifyCommands', () => {
  it('returns a maven test command rooted at backend/ for maven', () => {
    const [cmd] = buildBackendVerifyCommands('/out/my-app', 'maven');
    expect(cmd.cwd).toBe(path.join('/out/my-app', 'backend'));
    expect(path.basename(cmd.command)).toMatch(/^mvnw/);
    expect(isWhitelistedCommand(cmd.command)).toBe(true);
  });

  it('returns a gradle test command rooted at backend/ for gradle', () => {
    const [cmd] = buildBackendVerifyCommands('/out/my-app', 'gradle');
    expect(cmd.cwd).toBe(path.join('/out/my-app', 'backend'));
    expect(path.basename(cmd.command)).toMatch(/^gradlew/);
  });

  it('returns no commands for an unknown build tool', () => {
    expect(buildBackendVerifyCommands('/out/my-app', 'unknown')).toEqual([]);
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
