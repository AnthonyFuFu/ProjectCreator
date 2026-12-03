import fs from 'node:fs';
import archiver from 'archiver';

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
    archive.on('error', (err) => reject(err));
    archive.on('warning', (err) => {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') {
        reject(err);
      }
    });

    archive.pipe(output);
    archive.directory(sourceDir, false);
    archive.finalize().catch(reject);
  });
}
