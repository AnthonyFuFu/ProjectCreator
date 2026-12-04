// `cross-spawn`'s CommonJS module exports the `spawn` function directly
// (`export = spawn` in its types). Using `import spawn from 'cross-spawn'`
// works when compiled with `tsc`'s esModuleInterop helpers, but esbuild
// (used by `tsx` in dev) interops it differently and calls `.default` on a
// plain function, failing at runtime with "is not a function". The
// `import = require(...)` form compiles to a plain `require()` call under
// both tsc and esbuild, so it behaves identically in dev and in the built
// output.
import spawn = require('cross-spawn');
import { isWhitelistedCommand } from './commandWhitelist';

export interface ProcessResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

/**
 * Runs a single whitelisted command via `cross-spawn` instead of raw
 * `node:child_process.spawn`. This is required on Windows: since Node's
 * CVE-2024-27980 fix, `spawn()` refuses to launch `.bat`/`.cmd` files
 * (e.g. `npm.cmd`, `mvnw.cmd`, `gradlew.bat`) when `shell` is not enabled,
 * failing with `spawn EINVAL`. `cross-spawn` detects batch files and runs
 * them through `cmd.exe` with correct argument escaping; for everything
 * else it behaves like a normal `spawn()` with no shell involved. This is
 * safe here because every command and argument comes from the fixed
 * whitelist in `commandWhitelist.ts` — never from raw user input.
 * Throws if the command is not on the whitelist, as a last line of defense
 * in case a caller forgets to check beforehand.
 */
export function runWhitelistedCommand(
  command: string,
  args: string[],
  cwd: string,
  timeoutMs = 10 * 60 * 1000
): Promise<ProcessResult> {
  if (!isWhitelistedCommand(command)) {
    throw new Error(`Refusing to run non-whitelisted command: ${command}`);
  }

  return new Promise((resolve) => {
    const child = spawn(command, args, { cwd, windowsHide: true });
    let stdout = '';
    let stderr = '';
    let settled = false;

    const timer = setTimeout(() => {
      if (!settled) {
        child.kill();
      }
    }, timeoutMs);

    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
    });
    child.on('error', (err) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ exitCode: null, stdout, stderr: `${stderr}\n${err.message}` });
      }
    });
    child.on('close', (code) => {
      if (!settled) {
        settled = true;
        clearTimeout(timer);
        resolve({ exitCode: code, stdout, stderr });
      }
    });
  });
}
