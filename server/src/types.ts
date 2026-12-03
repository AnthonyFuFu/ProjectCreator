/**
 * Shared type definitions for the ProjectCreator generation service.
 */

export interface StackOption {
  id: string;
  label: string;
  description?: string;
}

/**
 * A pluggable technology-combination definition. Adding a new combination only
 * requires a new entry here plus a matching folder under templates/ — the API
 * and UI read this registry at runtime instead of hard-coding options.
 */
export interface StackDefinition {
  id: string;
  label: string;
  description: string;
  frontend: StackOption;
  backend: StackOption;
  buildTools: StackOption[];
  databases: StackOption[];
  templateRoot: string;
  skills: string[];
}

export interface GenerateRequestOptions {
  stackId: string;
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
