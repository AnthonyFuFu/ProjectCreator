import { afterEach, describe, expect, it, vi } from 'vitest';
import { checkHealth } from './health';

describe('checkHealth', () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('calls GET /api/health and returns the response body', async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(JSON.stringify({ status: 'UP' }), { status: 200 })
    );
    vi.stubGlobal('fetch', fetchMock);

    await expect(checkHealth()).resolves.toEqual({ status: 'UP' });
    expect(fetchMock).toHaveBeenCalledWith('/api/health', expect.objectContaining({}));
  });

  it('rejects when the backend responds with an error status', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue(new Response('', { status: 503 })));
    await expect(checkHealth()).rejects.toThrow('HTTP 503');
  });
});
