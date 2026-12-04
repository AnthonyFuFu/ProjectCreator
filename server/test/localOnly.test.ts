import { describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';
import { isLoopbackHost, isLoopbackOrigin } from '../src/core/localOnly';

describe('loopback helpers', () => {
  it.each(['localhost:4000', '127.0.0.1:4000', '[::1]:4000', 'LOCALHOST', '127.0.0.1'])(
    'accepts host %s',
    (h) => expect(isLoopbackHost(h)).toBe(true)
  );
  it.each([undefined, '', 'evil.com', 'localhost.evil.com:4000', '192.168.1.10:4000', '127.0.0.1.nip.io'])(
    'rejects host %j',
    (h) => expect(isLoopbackHost(h)).toBe(false)
  );
  it.each([undefined, 'http://localhost:5173', 'http://127.0.0.1:4173', 'http://[::1]:5173'])(
    'accepts origin %j',
    (o) => expect(isLoopbackOrigin(o)).toBe(true)
  );
  it.each(['https://evil.com', 'http://localhost.evil.com', 'null', 'file://', 'not a url'])(
    'rejects origin %j',
    (o) => expect(isLoopbackOrigin(o)).toBe(false)
  );
});

describe('local-only API guard', () => {
  const app = createApp();

  it('serves requests from localhost', async () => {
    const res = await request(app).get('/api/health').set('Host', 'localhost:4000');
    expect(res.status).toBe(200);
  });

  it('allows the local dev-server origin via CORS', async () => {
    const res = await request(app)
      .options('/api/generate')
      .set('Host', 'localhost:4000')
      .set('Origin', 'http://localhost:5173')
      .set('Access-Control-Request-Method', 'POST');
    expect(res.status).toBe(204);
    expect(res.headers['access-control-allow-origin']).toBe('http://localhost:5173');
  });

  it('rejects a DNS-rebinding style request with a non-loopback Host', async () => {
    const res = await request(app).get('/api/stacks').set('Host', 'attacker.example:4000');
    expect(res.status).toBe(403);
  });

  it('rejects cross-site requests from other origins (CSRF)', async () => {
    const res = await request(app)
      .post('/api/generate')
      .set('Host', 'localhost:4000')
      .set('Origin', 'https://evil.example')
      .send({});
    expect(res.status).toBe(403);
    expect(res.headers['access-control-allow-origin']).toBeUndefined();
  });
});
