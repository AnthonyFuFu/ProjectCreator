import fs from 'node:fs';
import path from 'node:path';
import { GenerationState } from '../types';

const LOGS_DIR = path.join(__dirname, '..', '..', 'logs');

function ensureLogsDir(): void {
  if (!fs.existsSync(LOGS_DIR)) {
    fs.mkdirSync(LOGS_DIR, { recursive: true });
  }
}

/**
 * Persists the full structured state (steps, log entries, verification
 * results, failure reasons) of a generation run to disk, so it is possible
 * to audit what happened even after the server process restarts.
 */
export function persistGenerationState(state: GenerationState): void {
  ensureLogsDir();
  const file = path.join(LOGS_DIR, `${state.id}.json`);
  fs.writeFileSync(file, JSON.stringify(state, null, 2), 'utf-8');
}

export function appendLog(
  state: GenerationState,
  level: 'info' | 'warn' | 'error',
  message: string
): void {
  state.log.push({ timestamp: new Date().toISOString(), level, message });
}
