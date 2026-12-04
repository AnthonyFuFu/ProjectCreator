/**
 * API contract types, mirrored from server/src/types.ts.
 * Keep these in sync when the server's response shapes change.
 */

export interface StackOption {
  id: string;
  label: string;
  description?: string;
}

export interface FrontendOption {
  id: string;
  label: string;
  description: string;
}

/** Build tools and databases depend on the backend (e.g. only Spring Boot has Maven/Gradle). */
export interface BackendOption {
  id: string;
  label: string;
  description: string;
  buildTools: StackOption[];
  databases: StackOption[];
}

export interface Catalog {
  frontends: FrontendOption[];
  backends: BackendOption[];
}

export interface GenerateRequestOptions {
  frontend: string;
  backend: string;
  projectName: string;
  targetDir: string;
  buildTool: string;
  database: string;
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

export type GenerationPhase = 'generating' | 'generated' | 'verifying' | 'verified' | 'failed';

export interface GenerationLogEntry {
  timestamp: string;
  level: 'info' | 'warn' | 'error';
  message: string;
}

export interface VerificationCommandResult extends PlannedCommand {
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
