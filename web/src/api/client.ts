import type {
  GenerateRequestOptions,
  GenerationState,
  PlannedCommand,
  PreviewResult,
  StackDefinition,
} from './types';

const BASE = '/api';

export class ApiError extends Error {
  constructor(
    message: string,
    public readonly status: number
  ) {
    super(message);
    this.name = 'ApiError';
  }
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`${BASE}${path}`, {
      ...init,
      headers: { 'Content-Type': 'application/json', ...(init?.headers ?? {}) },
    });
  } catch {
    throw new ApiError('無法連線到 ProjectCreator 生成服務，請確認 server 已啟動（npm run dev:server）。', 0);
  }
  let body: unknown;
  try {
    body = await res.json();
  } catch {
    body = undefined;
  }
  if (!res.ok) {
    const message =
      body && typeof body === 'object' && 'error' in body && typeof body.error === 'string'
        ? body.error
        : `伺服器回應錯誤（HTTP ${res.status}）`;
    throw new ApiError(message, res.status);
  }
  return body as T;
}

function post<T>(path: string, payload?: unknown): Promise<T> {
  return request<T>(path, {
    method: 'POST',
    body: payload === undefined ? undefined : JSON.stringify(payload),
  });
}

export const api = {
  async listStacks(): Promise<StackDefinition[]> {
    const { stacks } = await request<{ stacks: StackDefinition[] }>('/stacks');
    return stacks;
  },

  validateTarget(targetDir: string, projectName: string): Promise<{ ok: true; outputPath: string }> {
    return post('/validate-target', { targetDir, projectName });
  },

  preview(options: GenerateRequestOptions): Promise<PreviewResult> {
    return post('/preview', options);
  },

  startGeneration(
    options: GenerateRequestOptions
  ): Promise<{ id: string; phase: string; outputPath: string }> {
    return post('/generate', options);
  },

  getStatus(id: string): Promise<GenerationState> {
    return request(`/generate/${encodeURIComponent(id)}/status`);
  },

  async getVerifyPlan(id: string): Promise<PlannedCommand[]> {
    const { commands } = await request<{ commands: PlannedCommand[] }>(
      `/generate/${encodeURIComponent(id)}/verify-plan`
    );
    return commands;
  },

  startVerify(id: string): Promise<{ id: string; phase: string }> {
    return post(`/generate/${encodeURIComponent(id)}/verify`);
  },

  zipUrl(id: string): string {
    return `${BASE}/generate/${encodeURIComponent(id)}/zip`;
  },

  /**
   * Subscribes to live generation/verification state over SSE. Falls back to
   * polling /status when EventSource is unavailable or the stream errors
   * repeatedly. Returns an unsubscribe function.
   */
  subscribe(
    id: string,
    onState: (state: GenerationState) => void,
    onError?: (err: Error) => void
  ): () => void {
    let closed = false;
    let pollTimer: ReturnType<typeof setInterval> | undefined;
    let source: EventSource | undefined;

    const startPolling = () => {
      if (pollTimer || closed) return;
      const tick = () =>
        api
          .getStatus(id)
          .then((s) => !closed && onState(s))
          .catch((e: Error) => !closed && onError?.(e));
      void tick();
      pollTimer = setInterval(tick, 1500);
    };

    if (typeof EventSource === 'undefined') {
      startPolling();
    } else {
      let errors = 0;
      source = new EventSource(`${BASE}/generate/${encodeURIComponent(id)}/events`);
      source.onmessage = (ev) => {
        errors = 0;
        try {
          onState(JSON.parse(ev.data) as GenerationState);
        } catch {
          // Ignore malformed frames; the next update carries the full state.
        }
      };
      source.onerror = () => {
        errors += 1;
        if (errors >= 3) {
          source?.close();
          startPolling();
        }
      };
    }

    return () => {
      closed = true;
      source?.close();
      if (pollTimer) clearInterval(pollTimer);
    };
  },
};

export type Api = typeof api;
