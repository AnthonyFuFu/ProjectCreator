import path from 'node:path';

export class ValidationError extends Error {}

const PROJECT_NAME_RE = /^[a-z][a-z0-9-]{1,63}$/;

/**
 * Validates a project name used both as the output folder name and as the
 * basis for derived identifiers (npm package name, Java artifactId, etc).
 * Rejects anything that is not a plain kebab-case token — in particular this
 * rejects path separators, `..`, and other characters that could be used for
 * path traversal or shell/argument injection.
 */
export function assertValidProjectName(name: string): void {
  if (typeof name !== 'string' || !PROJECT_NAME_RE.test(name)) {
    throw new ValidationError(
      '專案名稱格式不正確：只能使用小寫英文字母開頭，接續小寫英數字與連字號（-），長度 2-64。'
    );
  }
}

const TARGET_DIR_FORBIDDEN_CHARS = /[\0<>"|?*]/;

/**
 * Validates the user-supplied target directory string before it is ever
 * passed to the filesystem. Must be an absolute path and must not contain
 * traversal segments or characters that are invalid on the host filesystem.
 */
export function assertValidTargetDir(targetDir: string): void {
  if (typeof targetDir !== 'string' || targetDir.trim().length === 0) {
    throw new ValidationError('目標資料夾不可為空。');
  }
  if (!path.isAbsolute(targetDir)) {
    throw new ValidationError('目標資料夾必須是絕對路徑。');
  }
  if (TARGET_DIR_FORBIDDEN_CHARS.test(targetDir)) {
    throw new ValidationError('目標資料夾路徑包含不允許的字元。');
  }
  const segments = targetDir.split(/[\\/]+/);
  if (segments.includes('..')) {
    throw new ValidationError('目標資料夾路徑不可包含 ".."。');
  }
}

const GROUP_ID_RE = /^[a-z][a-z0-9]*(\.[a-z][a-z0-9]*)+$/;

export function deriveGroupId(projectName: string): string {
  const slug = projectName.replace(/-/g, '');
  return `com.example.${slug}`;
}

export function assertValidGroupId(groupId: string): void {
  if (!GROUP_ID_RE.test(groupId)) {
    throw new ValidationError('groupId 格式不正確，應為小寫、以點分隔的套件名稱。');
  }
}

export function toJavaPackagePath(groupId: string): string {
  return groupId.split('.').join(path.sep);
}

export function toPascalCase(projectName: string): string {
  return projectName
    .split('-')
    .filter(Boolean)
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join('');
}

/** Ports the generated dev servers may use: unprivileged, valid TCP ports. */
export const MIN_PORT = 1024;
export const MAX_PORT = 65535;

export function assertValidPort(port: unknown, label: string): void {
  if (typeof port !== 'number' || !Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    throw new ValidationError(`${label}連接埠必須是 ${MIN_PORT}–${MAX_PORT} 之間的整數。`);
  }
}

export function assertValidPortPair(frontendPort: number, backendPort: number): void {
  assertValidPort(frontendPort, '前端');
  assertValidPort(backendPort, '後端');
  if (frontendPort === backendPort) {
    throw new ValidationError('前端與後端不能使用同一個連接埠。');
  }
}
