export interface HealthStatus {
  status: string;
}

/**
 * Thin client for the backend's health check endpoint
 * (`GET /api/health`, see docs/architecture.md for the full API contract).
 * Intended as the starting point for adding real API calls: keep all HTTP
 * calls in src/api/ so components stay easy to test.
 */
export async function checkHealth(signal?: AbortSignal): Promise<HealthStatus> {
  const res = await fetch('/api/health', { signal, headers: { Accept: 'application/json' } });
  if (!res.ok) {
    throw new Error(`Health check failed: HTTP ${res.status}`);
  }
  return (await res.json()) as HealthStatus;
}
