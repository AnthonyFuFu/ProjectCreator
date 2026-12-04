import { ValidationError } from '../core/validation';
import { GenerateRequestOptions } from '../types';
import type { Selection } from './registry';

/**
 * Validates the requested backend packages: known ids, no duplicates, and a
 * database for packages that need one (database ≠ none, or a package such as
 * H2 that provides an embedded database). Mirrored in web/src/state/wizard.ts.
 */
export function assertValidPackages(selection: Selection, options: GenerateRequestOptions): void {
  const { backend } = selection;
  if (options.packages === undefined) return;
  if (!Array.isArray(options.packages) || options.packages.some((p) => typeof p !== 'string')) {
    throw new ValidationError('套件清單格式不正確。');
  }
  if (new Set(options.packages).size !== options.packages.length) {
    throw new ValidationError('套件清單不可重複。');
  }
  const byId = new Map(backend.packages.map((p) => [p.id, p]));
  const unknown = options.packages.filter((id) => !byId.has(id));
  if (unknown.length) {
    throw new ValidationError(`後端 ${backend.label} 不支援套件：${unknown.join(', ')}`);
  }
  const chosen = options.packages.map((id) => byId.get(id)!);
  const hasDatabase = options.database !== 'none' || chosen.some((p) => p.providesDatabase);
  // Reported in catalog order, independent of the request's order.
  const needing = backend.packages.filter((p) => p.requiresDatabase && chosen.includes(p));
  if (needing.length && !hasDatabase) {
    const provider = backend.packages.find((p) => p.providesDatabase);
    throw new ValidationError(
      `${needing.map((p) => p.label).join('、')} 需要資料庫：請選擇資料庫${provider ? `或勾選 ${provider.label}` : ''}。`
    );
  }
}
