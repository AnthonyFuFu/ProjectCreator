import type {
  BackendOption,
  CommunitySkillOption,
  FrontendOption,
  GenerateRequestOptions,
  PreviewResult,
} from '../api/types';

/**
 * Wizard flow (mirrors the state machine in docs/architecture.md §4):
 *   stack (frontend + backend) → settings → preview (requires explicit confirmation) → generation
 * The generation screen covers progress, verification and results, all
 * driven by the server's live GenerationState.
 */
export type WizardStep = 'stack' | 'settings' | 'preview' | 'generation';

export interface ProjectSettings {
  projectName: string;
  targetDir: string;
  buildTool: string;
  database: string;
  /** Dev-server port of the generated frontend; its /api proxy targets backendPort. */
  frontendPort: number;
  backendPort: number;
  /** Selected backend package ids (e.g. Spring Boot starters). */
  packages: string[];
  /** Selected community Agent Skills (installed later by a generated script). */
  communitySkills: string[];
}

export interface WizardState {
  step: WizardStep;
  frontend?: FrontendOption;
  backend?: BackendOption;
  /** Community Agent Skills offered by the catalog. */
  communitySkillOptions: CommunitySkillOption[];
  settings: ProjectSettings;
  preview?: PreviewResult;
  generationId?: string;
}

export type WizardAction =
  | {
      type: 'selectStack';
      frontend: FrontendOption;
      backend: BackendOption;
      communitySkills?: CommunitySkillOption[];
    }
  | { type: 'updateSettings'; settings: Partial<ProjectSettings> }
  | { type: 'showPreview'; preview: PreviewResult }
  | { type: 'startedGeneration'; id: string }
  | { type: 'goTo'; step: Exclude<WizardStep, 'generation'> }
  | { type: 'reset' };

export const initialWizardState: WizardState = {
  step: 'stack',
  communitySkillOptions: [],
  settings: { projectName: '', targetDir: '', buildTool: '', database: '', frontendPort: 0, backendPort: 0, packages: [], communitySkills: [] },
};

export function wizardReducer(state: WizardState, action: WizardAction): WizardState {
  switch (action.type) {
    case 'selectStack': {
      const { frontend, backend } = action;
      // Keep the user's typed name/path, but make sure build tool and database
      // are valid options of the newly selected backend.
      const keep = (current: string, options: { id: string }[]) =>
        options.some((o) => o.id === current) ? current : (options[0]?.id ?? '');
      return {
        ...state,
        frontend,
        backend,
        communitySkillOptions: action.communitySkills ?? state.communitySkillOptions,
        step: 'settings',
        preview: undefined,
        settings: {
          ...state.settings,
          buildTool: keep(state.settings.buildTool, backend.buildTools),
          database: keep(state.settings.database, backend.databases),
          // A different framework brings its own conventional port; re-selecting
          // the same one keeps whatever port the user typed.
          frontendPort:
            state.frontend?.id === frontend.id ? state.settings.frontendPort : frontend.defaultPort,
          backendPort: state.backend?.id === backend.id ? state.settings.backendPort : backend.defaultPort,
          packages:
            state.backend?.id === backend.id
              ? state.settings.packages
              : backend.packages.filter((p) => p.defaultSelected).map((p) => p.id),
        },
      };
    }
    case 'updateSettings':
      // Any edit invalidates a previously computed preview.
      return { ...state, settings: { ...state.settings, ...action.settings }, preview: undefined };
    case 'showPreview':
      return { ...state, preview: action.preview, step: 'preview' };
    case 'startedGeneration':
      return { ...state, generationId: action.id, step: 'generation' };
    case 'goTo':
      return { ...state, step: action.step };
    case 'reset':
      return initialWizardState;
    default:
      return state;
  }
}

export function toRequestOptions(state: WizardState): GenerateRequestOptions | undefined {
  if (!state.frontend || !state.backend) return undefined;
  return { frontend: state.frontend.id, backend: state.backend.id, ...state.settings };
}

const PROJECT_NAME_RE = /^[a-z][a-z0-9-]{1,63}$/;

/** Client-side mirror of server/src/core/validation.ts (server re-validates). */
export function validateProjectName(name: string): string | undefined {
  if (!name) return '請輸入專案名稱。';
  if (!PROJECT_NAME_RE.test(name)) {
    return '只能使用小寫英文字母開頭，接續小寫英數字與連字號（-），長度 2-64。';
  }
  return undefined;
}

export const MIN_PORT = 1024;
export const MAX_PORT = 65535;

function validatePort(port: number): string | undefined {
  if (!Number.isInteger(port) || port < MIN_PORT || port > MAX_PORT) {
    return `請輸入 ${MIN_PORT}–${MAX_PORT} 之間的整數。`;
  }
  return undefined;
}

/** Client-side mirror of assertValidPortPair in server/src/core/validation.ts. */
export function validatePorts(
  frontendPort: number,
  backendPort: number
): { frontend?: string; backend?: string } {
  const frontend = validatePort(frontendPort);
  const backend = validatePort(backendPort);
  if (!frontend && !backend && frontendPort === backendPort) {
    return { backend: '前端與後端不能使用同一個連接埠。' };
  }
  return { frontend, backend };
}

/** Client-side mirror of server/src/stacks/packages.ts (server re-validates). */
export function validatePackages(backend: BackendOption, database: string, packages: string[]): string | undefined {
  const chosen = backend.packages.filter((p) => packages.includes(p.id));
  const hasDatabase = database !== 'none' || chosen.some((p) => p.providesDatabase);
  const needing = chosen.filter((p) => p.requiresDatabase);
  if (needing.length && !hasDatabase) {
    const provider = backend.packages.find((p) => p.providesDatabase);
    return `${needing.map((p) => p.label).join('、')} 需要資料庫：請選擇資料庫${provider ? `或勾選 ${provider.label}` : ''}。`;
  }
  return undefined;
}

/** Skills installed in addition because a selected skill links to them. */
export function communitySkillDependencies(options: CommunitySkillOption[], selected: string[]): string[] {
  const byId = new Map(options.map((o) => [o.id, o]));
  const extra = new Set<string>();
  const visit = (id: string) => {
    for (const dep of byId.get(id)?.dependsOn ?? []) {
      if (!selected.includes(dep) && !extra.has(dep)) {
        extra.add(dep);
        visit(dep);
      }
    }
  };
  selected.forEach(visit);
  return options.filter((o) => extra.has(o.id)).map((o) => o.id);
}

export function validateTargetDir(dir: string): string | undefined {
  if (!dir.trim()) return '請輸入目標資料夾。';
  const isAbsolute = dir.startsWith('/') || /^[a-zA-Z]:[\\/]/.test(dir) || dir.startsWith('\\\\');
  if (!isAbsolute) return '目標資料夾必須是絕對路徑。';
  if (dir.split(/[\\/]+/).includes('..')) return '目標資料夾路徑不可包含 ".."。';
  return undefined;
}
