import fs from 'node:fs';
import path from 'node:path';
import { GenerationState, VerificationCommandResult, PlannedCommand } from '../types';
import { generationStore } from './store';
import { appendLog, persistGenerationState } from './logger';
import {
  buildBackendVerifyCommands,
  buildFrontendVerifyCommands,
  isWhitelistedCommand,
} from './commandWhitelist';
import { runWhitelistedCommand } from './processRunner';

/**
 * Returns the whitelisted build/test verification commands that *would* run
 * for a given generation, without executing them — used so the UI can show
 * command + purpose and require confirmation before step 8 runs for real.
 */
export function planVerificationCommands(state: GenerationState): PlannedCommand[] {
  return [
    ...buildBackendVerifyCommands(state.outputPath, state.options.backend, state.options.buildTool),
    ...buildFrontendVerifyCommands(state.outputPath),
  ];
}

/**
 * Executes the real build/test verification commands for a completed
 * generation and records actual pass/fail results — never assumes success.
 * A command whose working directory does not exist, or whose executable is
 * missing, is recorded as skipped with the reason instead of silently
 * passing or crashing the whole run.
 */
export async function runVerification(id: string): Promise<GenerationState> {
  const state = generationStore.get(id);
  if (!state) {
    throw new Error(`Unknown generation id: ${id}`);
  }

  generationStore.update(id, (s) => {
    s.phase = 'verifying';
    appendLog(s, 'info', '開始執行建置／測試驗證。');
  });
  persistGenerationState(state);

  const commands = planVerificationCommands(state);
  const results: VerificationCommandResult[] = [];

  for (const cmd of commands) {
    if (!fs.existsSync(cmd.cwd)) {
      results.push({
        ...cmd,
        exitCode: null,
        success: false,
        stdout: '',
        stderr: '',
        skippedReason: `工作目錄不存在：${cmd.cwd}`,
      });
      continue;
    }
    if (!fs.existsSync(cmd.command) && !isWhitelistedCommand(cmd.command)) {
      results.push({
        ...cmd,
        exitCode: null,
        success: false,
        stdout: '',
        stderr: '',
        skippedReason: '指令不在白名單中，已拒絕執行。',
      });
      continue;
    }
    if (path.isAbsolute(cmd.command) && !fs.existsSync(cmd.command)) {
      results.push({
        ...cmd,
        exitCode: null,
        success: false,
        stdout: '',
        stderr: '',
        skippedReason: `找不到可執行檔（可能尚未安裝相依工具）：${cmd.command}`,
      });
      continue;
    }

    generationStore.update(id, (s) => {
      appendLog(s, 'info', `執行驗證指令：${cmd.command} ${cmd.args.join(' ')}`);
    });

    const result = await runWhitelistedCommand(cmd.command, cmd.args, cmd.cwd, 20 * 60 * 1000);
    results.push({
      ...cmd,
      exitCode: result.exitCode,
      success: result.exitCode === 0,
      stdout: result.stdout.slice(-8000),
      stderr: result.stderr.slice(-8000),
    });

    generationStore.update(id, (s) => {
      appendLog(
        s,
        result.exitCode === 0 ? 'info' : 'error',
        `驗證指令結束，exit code=${result.exitCode}：${cmd.command} ${cmd.args.join(' ')}`
      );
    });
    persistGenerationState(state);
  }

  const allSuccess = results.every((r) => r.success || r.skippedReason);
  const anyRan = results.some((r) => !r.skippedReason);
  generationStore.update(id, (s) => {
    s.verification = results;
    s.phase = anyRan && allSuccess ? 'verified' : anyRan ? 'failed' : 'generated';
    appendLog(
      s,
      'info',
      `驗證完成：${results.filter((r) => r.success).length}/${results.length} 成功。`
    );
  });
  persistGenerationState(state);

  return generationStore.get(id)!;
}
