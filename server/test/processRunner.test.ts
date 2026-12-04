import { describe, expect, it } from 'vitest';
import { runWhitelistedCommand } from '../src/core/processRunner';

describe('runWhitelistedCommand', () => {
  // Regression test for CVE-2024-27980: Node's child_process.spawn() refuses
  // to launch .bat/.cmd files (npm.cmd, mvnw.cmd, gradlew.bat) on Windows
  // when shell is not enabled, failing with "spawn EINVAL". We rely on
  // cross-spawn to detect and correctly invoke these via cmd.exe instead.
  it('runs a real whitelisted command and returns its actual exit code', async () => {
    const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
    const result = await runWhitelistedCommand(npmCommand, ['--version'], process.cwd());

    expect(result.exitCode).toBe(0);
    expect(result.stdout.trim()).toMatch(/^\d+\.\d+\.\d+/);
  });

  it('refuses to run a command that is not on the whitelist', () => {
    expect(() => runWhitelistedCommand('rm', ['-rf', '/'], process.cwd())).toThrow(
      /non-whitelisted/
    );
  });
});
