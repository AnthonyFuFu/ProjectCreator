import path from 'node:path';
import { PlannedCommand } from '../types';

/**
 * Whitelisted, parameterized scaffold/verification commands.
 *
 * Nothing here ever accepts raw user input as a command or argument string —
 * all values are derived from fixed template literals plus the already
 * validated `outputPath`. Commands always run via `child_process.spawn`
 * with an argument array and `shell: false` (see core/processRunner.ts),
 * so there is no shell interpretation of any string.
 */

const ALLOWED_EXECUTABLE_BASENAMES = new Set([
  'npm',
  'npm.cmd',
  'mvn',
  'mvn.cmd',
  'mvnw',
  'mvnw.cmd',
  'gradlew',
  'gradlew.bat',
  'git',
  'git.exe',
]);

export function isWhitelistedCommand(command: string): boolean {
  return ALLOWED_EXECUTABLE_BASENAMES.has(path.basename(command).toLowerCase());
}

function mvnw(backendDir: string): string {
  return process.platform === 'win32'
    ? path.join(backendDir, 'mvnw.cmd')
    : path.join(backendDir, 'mvnw');
}

function gradlew(backendDir: string): string {
  return process.platform === 'win32'
    ? path.join(backendDir, 'gradlew.bat')
    : path.join(backendDir, 'gradlew');
}

function npmExe(): string {
  return process.platform === 'win32' ? 'npm.cmd' : 'npm';
}

export function buildBackendVerifyCommands(
  outputPath: string,
  buildTool: string
): PlannedCommand[] {
  const backendDir = path.join(outputPath, 'backend');
  if (buildTool === 'maven') {
    return [
      {
        id: 'backend-test',
        cwd: backendDir,
        command: mvnw(backendDir),
        args: ['-B', '-q', 'test'],
        purpose: '以 Maven Wrapper 編譯後端並執行單元測試',
      },
    ];
  }
  if (buildTool === 'gradle') {
    return [
      {
        id: 'backend-test',
        cwd: backendDir,
        command: gradlew(backendDir),
        args: ['test', '--console=plain'],
        purpose: '以 Gradle Wrapper 編譯後端並執行單元測試',
      },
    ];
  }
  return [];
}

/**
 * Commands offered during the generation step itself (shown in the preview
 * before the user confirms). Currently just an optional, idempotent
 * `git init` so the generated project starts life as a git repository —
 * failure (e.g. git not installed) is treated as a non-fatal, logged skip.
 */
export function buildGenerationTimeCommands(outputPath: string): PlannedCommand[] {
  return [
    {
      id: 'git-init',
      cwd: outputPath,
      command: process.platform === 'win32' ? 'git.exe' : 'git',
      args: ['init', '-q'],
      purpose: '初始化 git 版本控制（若本機未安裝 git，將略過且不會中止生成）',
    },
  ];
}

export function buildFrontendVerifyCommands(outputPath: string): PlannedCommand[] {
  const frontendDir = path.join(outputPath, 'frontend');
  return [
    {
      id: 'frontend-install',
      cwd: frontendDir,
      command: npmExe(),
      args: ['install'],
      purpose: '安裝前端相依套件',
    },
    {
      id: 'frontend-test',
      cwd: frontendDir,
      command: npmExe(),
      args: ['test'],
      purpose: '執行前端單元測試（Vitest + jsdom，不需要瀏覽器）',
    },
  ];
}
