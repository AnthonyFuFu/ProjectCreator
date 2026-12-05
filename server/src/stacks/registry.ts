import { BackendOption, Catalog, FrontendOption, GenerateRequestOptions } from '../types';
import { BackendProfile, getBackendProfile, listBackendProfiles } from './backends';
import { FrontendProfile, getFrontendProfile, listFrontendProfiles } from './frontends';
import { listCommunitySkills } from './communitySkills';

/**
 * Catalog of selectable frontends and backends — the single source of truth
 * for GET /api/catalog and the generation engine. Any frontend combines with
 * any backend. Templates are composed from layers:
 *
 *   templates/shared/                         framework-neutral docs & scripts
 *   templates/frontends/<frontend>/app|root/  see stacks/frontends.ts
 *   templates/backends/<backend>/...          see stacks/backends.ts
 */

/** Skills that every generated project gets regardless of frameworks. */
const SHARED_SKILLS = ['api-contracts', 'testing-validation'];

export interface Selection {
  frontend: FrontendProfile;
  backend: BackendProfile;
}

export function getCatalog(): Catalog {
  const frontends: FrontendOption[] = listFrontendProfiles().map((f) => ({
    id: f.id,
    label: f.label,
    description: f.description,
    defaultPort: f.defaultPort,
  }));
  const backends: BackendOption[] = listBackendProfiles().map((b) => ({
    id: b.id,
    label: b.label,
    description: b.description,
    buildTools: b.buildTools,
    databases: b.databases,
    defaultPort: b.defaultPort,
    packages: b.packages,
  }));
  return { frontends, backends, communitySkills: listCommunitySkills() };
}

/** Returns undefined when either id is unknown (callers report the error). */
export function resolveSelection(options: Pick<GenerateRequestOptions, 'frontend' | 'backend'>): Selection | undefined {
  const frontend = getFrontendProfile(options.frontend);
  const backend = getBackendProfile(options.backend);
  return frontend && backend ? { frontend, backend } : undefined;
}

/** Ports actually used for a request: explicit values or the catalog defaults. */
export function resolvePorts(
  selection: Selection,
  options: Pick<GenerateRequestOptions, 'frontendPort' | 'backendPort'>
): { frontendPort: number; backendPort: number } {
  return {
    frontendPort: options.frontendPort ?? selection.frontend.defaultPort,
    backendPort: options.backendPort ?? selection.backend.defaultPort,
  };
}

/** Packages actually used for a request: the explicit list or the backend's defaults, in catalog order. */
export function resolvePackages(selection: Selection, options: Pick<GenerateRequestOptions, 'packages'>): string[] {
  const wanted = options.packages ?? selection.backend.packages.filter((p) => p.defaultSelected).map((p) => p.id);
  return selection.backend.packages.filter((p) => wanted.includes(p.id)).map((p) => p.id);
}

export function skillsFor(selection: Selection): string[] {
  return [selection.frontend.skill, ...selection.backend.skills, ...SHARED_SKILLS];
}

export function stackLabel(selection: Selection): string {
  return `${selection.frontend.label} + ${selection.backend.label}`;
}
