import { EventEmitter } from 'node:events';
import { GenerationState } from '../types';

/**
 * In-memory store of generation runs plus a per-run event emitter used to
 * push live progress to SSE subscribers. State is also persisted to a JSON
 * log file on disk by core/logger.ts so a generation's history survives a
 * server restart for auditing purposes.
 */
class GenerationStore {
  private states = new Map<string, GenerationState>();
  private emitters = new Map<string, EventEmitter>();

  create(state: GenerationState): void {
    this.states.set(state.id, state);
    this.emitters.set(state.id, new EventEmitter());
  }

  get(id: string): GenerationState | undefined {
    return this.states.get(id);
  }

  update(id: string, mutator: (state: GenerationState) => void): GenerationState {
    const state = this.states.get(id);
    if (!state) {
      throw new Error(`Unknown generation id: ${id}`);
    }
    mutator(state);
    state.updatedAt = new Date().toISOString();
    this.emitters.get(id)?.emit('update', state);
    return state;
  }

  onUpdate(id: string, listener: (state: GenerationState) => void): () => void {
    const emitter = this.emitters.get(id);
    if (!emitter) {
      throw new Error(`Unknown generation id: ${id}`);
    }
    emitter.on('update', listener);
    return () => emitter.off('update', listener);
  }
}

export const generationStore = new GenerationStore();
