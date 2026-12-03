/**
 * Minimal, dependency-free template engine for `.tmpl` files.
 *
 * Only supports `{{variableName}}` substitution — intentionally not a full
 * templating language (no includes/exec/eval) to keep the attack surface
 * small. All values placed into the context are themselves validated/derived
 * upstream (see core/validation.ts) from a restricted character set, so no
 * additional escaping is required for the plain-text/JSON/YAML/Java contexts
 * these templates render into.
 */
export type TemplateContext = Record<string, string>;

const PLACEHOLDER_RE = /\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g;

export function renderTemplate(source: string, context: TemplateContext): string {
  return source.replace(PLACEHOLDER_RE, (_match, key: string) => {
    if (!(key in context)) {
      throw new Error(`Template placeholder "${key}" has no value in context`);
    }
    return context[key];
  });
}
