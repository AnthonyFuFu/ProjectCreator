import fs from 'node:fs';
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
  'dotnet',
  'dotnet.exe',
]);

/** python, python3, python3.12, python.exe … (a project's .venv python included). */
const PYTHON_BASENAME = /^python(3(\.\d+)?)?(\.exe)?$/;

export function isWhitelistedCommand(command: string): boolean {
  const base = path.basename(command).toLowerCase();
  return ALLOWED_EXECUTABLE_BASENAMES.has(base) || PYTHON_BASENAME.test(base);
}

const isWindows = () => process.platform === 'win32';

function mvnw(backendDir: string): string {
  return path.join(backendDir, isWindows() ? 'mvnw.cmd' : 'mvnw');
}

function gradlew(backendDir: string): string {
  return path.join(backendDir, isWindows() ? 'gradlew.bat' : 'gradlew');
}

function npmExe(): string {
  return isWindows() ? 'npm.cmd' : 'npm';
}

function venvPython(backendDir: string): string {
  return isWindows()
    ? path.join(backendDir, '.venv', 'Scripts', 'python.exe')
    : path.join(backendDir, '.venv', 'bin', 'python');
}

/**
 * Picks the Python used to create the generated project's virtualenv:
 * PROJECT_CREATOR_PYTHON (set by whoever starts the server — never taken
 * from a request) if it is a python executable, otherwise the newest
 * python3.x found on PATH, falling back to `python3` / `python`.
 * FastAPI requires Python 3.11+; an older interpreter makes the install step
 * fail, and that failure is reported as-is.
 */
export function resolvePythonExecutable(env: NodeJS.ProcessEnv = process.env): string {
  const override = env.PROJECT_CREATOR_PYTHON;
  if (override && PYTHON_BASENAME.test(path.basename(override).toLowerCase())) {
    return override;
  }
  const exts = isWindows() ? ['.exe'] : [''];
  const candidates = isWindows()
    ? ['python', 'python3']
    : ['python3.14', 'python3.13', 'python3.12', 'python3.11', 'python3', 'python'];
  const dirs = (env.PATH ?? '').split(path.delimiter).filter(Boolean);
  for (const name of candidates) {
    for (const dir of dirs) {
      for (const ext of exts) {
        const full = path.join(dir, name + ext);
        try {
          fs.accessSync(full, fs.constants.X_OK);
          return full;
        } catch {
          // not here
        }
      }
    }
  }
  return isWindows() ? 'python.exe' : 'python3';
}

/**
 * Whitelisted build/test commands for the generated backend, keyed by backend
 * id. Arguments are fixed; only the already-validated output path varies.
 */
export function buildBackendVerifyCommands(
  outputPath: string,
  backend: string,
  buildTool: string
): PlannedCommand[] {
  const backendDir = path.join(outputPath, 'backend');
  switch (backend) {
    case 'spring-boot':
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
    case 'nestjs':
    case 'express':
      return [
        {
          id: 'backend-install',
          cwd: backendDir,
          command: npmExe(),
          args: ['install'],
          purpose: '安裝後端相依套件',
        },
        {
          id: 'backend-build',
          cwd: backendDir,
          command: npmExe(),
          args: ['run', 'build'],
          purpose: '以 TypeScript 編譯後端（型別檢查）',
        },
        {
          id: 'backend-test',
          cwd: backendDir,
          command: npmExe(),
          args: ['test'],
          purpose: '執行後端測試（Vitest）',
        },
      ];
    case 'fastapi':
      return [
        {
          id: 'backend-venv',
          cwd: backendDir,
          command: resolvePythonExecutable(),
          args: ['-m', 'venv', '.venv'],
          purpose: '建立後端的 Python 虛擬環境（.venv，需要 Python 3.11+）',
        },
        {
          id: 'backend-install',
          cwd: backendDir,
          command: venvPython(backendDir),
          args: ['-m', 'pip', 'install', '--disable-pip-version-check', '-q', '-r', 'requirements-dev.txt'],
          purpose: '在虛擬環境中安裝後端相依套件',
        },
        {
          id: 'backend-test',
          cwd: backendDir,
          command: venvPython(backendDir),
          args: ['-m', 'pytest', '-q'],
          purpose: '執行後端測試（pytest + TestClient）',
        },
      ];
    case 'aspnetcore':
      return [
        {
          id: 'backend-test',
          cwd: backendDir,
          command: isWindows() ? 'dotnet.exe' : 'dotnet',
          args: ['test'],
          purpose: '以 .NET SDK 還原套件、編譯後端並執行 xUnit 測試',
        },
      ];
    default:
      return [];
  }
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
