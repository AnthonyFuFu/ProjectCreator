/**
 * Shared type definitions for the ProjectCreator generation service.
 */

export interface StackOption {
  id: string;
  label: string;
  description?: string;
}

/**
 * An optional library of a backend (e.g. Spring Data JPA for Spring Boot).
 * requiresDatabase: only valid with database ≠ none or a package that
 * providesDatabase (e.g. H2) selected.
 */
export interface PackageOption {
  id: string;
  label: string;
  description: string;
  /** Heading the UI groups the package under. */
  group: string;
  defaultSelected?: boolean;
  requiresDatabase?: boolean;
  providesDatabase?: boolean;
}

/** A frontend framework the user can pick (GET /api/catalog). */
export interface FrontendOption {
  id: string;
  label: string;
  description: string;
  /** Conventional dev-server port of the framework (e.g. 4200 for Angular). */
  defaultPort: number;
}

/**
 * A backend framework the user can pick (GET /api/catalog). Build tools and
 * databases depend on the backend (e.g. only Spring Boot offers Maven/Gradle).
 * Frontends and backends combine freely; adding either only requires a
 * profile in stacks/frontends.ts or stacks/backends.ts plus its template
 * folder — the API and UI read the catalog at runtime.
 */
export interface BackendOption {
  id: string;
  label: string;
  description: string;
  buildTools: StackOption[];
  databases: StackOption[];
  /** Conventional HTTP port of the framework (e.g. 8000 for FastAPI). */
  defaultPort: number;
  /** Optional libraries the user can tick (empty when the backend has none). */
  packages: PackageOption[];
}

/**
 * An optional third-party Agent Skill. The generated project gets an install
 * script for the selected ones; ProjectCreator never downloads them itself.
 */
export interface CommunitySkillOption {
  id: string;
  label: string;
  description: string;
  /** Heading the UI groups the skill under. */
  group: string;
  /** GitHub "owner/name" of the source repository. */
  repo: string;
  license: string;
  /** Tools the skill's own scripts need (shown in the UI and docs). */
  requirements?: string;
  /** Costs or external services to be aware of. */
  warning?: string;
  /** Skills it links to; installed together with it. */
  dependsOn?: string[];
}

export interface Catalog {
  frontends: FrontendOption[];
  backends: BackendOption[];
  communitySkills: CommunitySkillOption[];
}

export interface GenerateRequestOptions {
  frontend: string;
  backend: string;
  projectName: string;
  targetDir: string;
  buildTool: string;
  database: string;
  /**
   * Dev-server port of the generated frontend and listen port of the
   * generated backend. The frontend's /api proxy always targets backendPort.
   * Optional in the API: omitted values fall back to the catalog defaults.
   */
  frontendPort?: number;
  backendPort?: number;
  /** Selected backend package ids; omitted → the backend's default selection. */
  packages?: string[];
  /** Selected community Agent Skills (ids from the catalog); omitted → none. */
  communitySkills?: string[];
}

export interface FileTreeEntry {
  path: string;
  type: 'file' | 'dir';
}

export interface PlannedCommand {
  id: string;
  cwd: string;
  command: string;
  args: string[];
  purpose: string;
}

export interface PreviewResult {
  outputPath: string;
  files: FileTreeEntry[];
  commands: PlannedCommand[];
  warnings: string[];
}

export type StepStatus = 'pending' | 'running' | 'done' | 'failed' | 'skipped';

export interface GenerationStep {
  index: number;
  title: string;
  status: StepStatus;
  detail?: string;
  startedAt?: string;
  finishedAt?: string;
}

export type GenerationPhase =
  | 'generating'
  | 'generated'
  | 'verifying'
  | 'verified'
  | 'failed';

export interface GenerationLogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export interface VerificationCommandResult {
  id: string;
  cwd: string;
  command: string;
  args: string[];
  purpose: string;
  exitCode: number | null;
  success: boolean;
  stdout: string;
  stderr: string;
  skippedReason?: string;
}

export interface GenerationState {
  id: string;
  options: GenerateRequestOptions;
  outputPath: string;
  phase: GenerationPhase;
  steps: GenerationStep[];
  log: GenerationLogEntry[];
  createdAt: string;
  updatedAt: string;
  verification?: VerificationCommandResult[];
  error?: string;
}
