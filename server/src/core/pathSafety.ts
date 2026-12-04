import fs from 'node:fs';
import path from 'node:path';
import { ValidationError, assertValidProjectName, assertValidTargetDir } from './validation';

export interface SafeOutputPath {
  targetDir: string;
  outputPath: string;
}

/**
 * Resolves and validates the final output directory for a generation request.
 *
 * Guarantees enforced here:
 *  - `targetDir` must already exist and be a directory (we never silently
 *    create arbitrary ancestor directories outside of what the user picked).
 *  - The resolved output path must be a direct child of the resolved
 *    `targetDir` — this blocks traversal via the project name (e.g. `..`)
 *    even if earlier validation were ever bypassed.
 *  - The output path must not already exist, OR must exist as an empty
 *    directory. We never overwrite existing files/non-empty folders.
 */
export function resolveSafeOutputPath(targetDir: string, projectName: string): SafeOutputPath {
  assertValidTargetDir(targetDir);
  assertValidProjectName(projectName);

  const resolvedTargetDir = path.resolve(targetDir);

  if (!fs.existsSync(resolvedTargetDir)) {
    throw new ValidationError(`目標資料夾不存在：${resolvedTargetDir}`);
  }
  const targetStat = fs.statSync(resolvedTargetDir);
  if (!targetStat.isDirectory()) {
    throw new ValidationError(`目標路徑不是資料夾：${resolvedTargetDir}`);
  }

  const outputPath = path.resolve(resolvedTargetDir, projectName);

  const relative = path.relative(resolvedTargetDir, outputPath);
  const escapesTarget =
    relative === '' || relative.startsWith('..') || path.isAbsolute(relative);
  if (escapesTarget) {
    throw new ValidationError('偵測到不安全的路徑穿越，已拒絕產生專案。');
  }

  assertNotSystemSensitivePath(outputPath);

  // lstat (not stat): an existing symlink at the output path — even one that
  // points at an empty directory — would make every write land outside
  // targetDir, so it is always rejected.
  const outputLstat = fs.lstatSync(outputPath, { throwIfNoEntry: false });
  if (outputLstat?.isSymbolicLink()) {
    throw new ValidationError(`目標路徑是符號連結，為避免寫入目標資料夾以外的位置已拒絕：${outputPath}`);
  }

  if (fs.existsSync(outputPath)) {
    const stat = fs.statSync(outputPath);
    if (!stat.isDirectory()) {
      throw new ValidationError(`目標路徑已存在同名檔案，無法產生專案：${outputPath}`);
    }
    const entries = fs.readdirSync(outputPath);
    if (entries.length > 0) {
      throw new ValidationError(
        `目標資料夾已存在且非空，為避免覆寫既有內容已停止產生：${outputPath}`
      );
    }
  }

  return { targetDir: resolvedTargetDir, outputPath };
}

const SENSITIVE_WINDOWS_ROOTS = [
  'C:\\Windows',
  'C:\\Program Files',
  'C:\\Program Files (x86)',
];

/**
 * Extra guardrail: refuse to write into well-known OS/system directories
 * even if the user somehow pointed `targetDir` there.
 */
function assertNotSystemSensitivePath(outputPath: string): void {
  const normalized = outputPath.toLowerCase();
  if (process.platform === 'win32') {
    for (const root of SENSITIVE_WINDOWS_ROOTS) {
      if (normalized.startsWith(root.toLowerCase())) {
        throw new ValidationError(`不允許在系統目錄下產生專案：${root}`);
      }
    }
  } else {
    const SENSITIVE_POSIX_ROOTS = ['/bin', '/boot', '/etc', '/lib', '/sbin', '/usr', '/sys', '/proc'];
    for (const root of SENSITIVE_POSIX_ROOTS) {
      if (normalized === root || normalized.startsWith(root + '/')) {
        throw new ValidationError(`不允許在系統目錄下產生專案：${root}`);
      }
    }
  }
}

/**
 * Ensures a path that is about to be written to during generation actually
 * stays within the generation's output root. Used defensively inside the
 * file-writing loop in addition to the upfront check above.
 */
export function assertWithinRoot(root: string, candidate: string): void {
  const resolvedRoot = path.resolve(root);
  const resolvedCandidate = path.resolve(candidate);
  const relative = path.relative(resolvedRoot, resolvedCandidate);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new ValidationError(`拒絕寫入目標資料夾以外的路徑：${resolvedCandidate}`);
  }
}
