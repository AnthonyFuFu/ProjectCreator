import fs from 'node:fs';
import archiver from 'archiver';

/**
 * Directories produced by the optional build/test verification step (or by
 * the user building the project locally). They are not part of the generated
 * source and can be hundreds of MB, so they are never packed into the ZIP —
 * the archive always matches what ProjectCreator itself wrote.
 */
export const ZIP_EXCLUDED_DIRS = [
  'frontend/node_modules',
  'frontend/.angular',
  'frontend/dist',
  'frontend/coverage',
  // Spring Boot
  'backend/target',
  'backend/build',
  'backend/.gradle',
  // Node.js backends
  'backend/node_modules',
  'backend/dist',
  'backend/coverage',
  // Python backend
  'backend/.venv',
  'backend/.pytest_cache',
  'backend/**/__pycache__',
  // .NET backend
  'backend/src/*/bin',
  'backend/src/*/obj',
  'backend/tests/*/bin',
  'backend/tests/*/obj',
  'backend/TestResults',
];

/**
 * Packages a generated project directory into a ZIP stream written to
 * `destZipPath`. Used by the download endpoint so users can obtain the
 * generated project without writing directly to a local folder.
 */
export function zipDirectory(sourceDir: string, destZipPath: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const output = fs.createWriteStream(destZipPath);
    const archive = archiver('zip', { zlib: { level: 9 } });

    output.on('close', () => resolve());
    output.on('error', (err) => reject(err));
    archive.on('error', (err) => reject(err));
    archive.on('warning', (err) => {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        reject(err);
      }
    });

    archive.pipe(output);
    archive.glob('**/*', {
      cwd: sourceDir,
      dot: true,
      nodir: true,
      // `skip` stops traversal into the directory entirely (fast), `ignore`
      // is a second guard in case a file path still matches.
      skip: ZIP_EXCLUDED_DIRS,
      ignore: ZIP_EXCLUDED_DIRS.map((d) => `${d}/**`),
    });
    archive.finalize().catch(reject);
  });
}
