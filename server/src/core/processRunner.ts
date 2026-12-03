import { spawn } from 'node:child_process';
import { isWhitelistedCommand } from './commandWhitelist';

export interface ProcessResult {
  exitCode: number | null;
  stdout: string;
  stderr: string;
}

/**
 * Runs a single whitelisted command. Always invoked with an argument array
 * and `shell: false` — user input is never concatenated into a shell string.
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
    const child = spawn(command, args, { cwd, shell: false, windowsHide: true });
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
