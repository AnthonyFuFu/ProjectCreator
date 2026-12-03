import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../src/app';

describe('HTTP API', () => {
  const app = createApp();
  let tmpRoot: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-api-'));
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  it('GET /api/health returns ok', async () => {
    const res = await request(app).get('/api/health');
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
  });

  it('GET /api/stacks returns the stack registry', async () => {
    const res = await request(app).get('/api/stacks');
    expect(res.status).toBe(200);
    expect(res.body.stacks[0].id).toBe('angular-spring-boot');
  });

  it('POST /api/validate-target rejects path traversal in projectName', async () => {
    const res = await request(app)
      .post('/api/validate-target')
      .send({ targetDir: tmpRoot, projectName: '../evil' });
    expect(res.status).toBe(400);
    expect(res.body.ok).toBe(false);
  });

  it('POST /api/validate-target accepts a safe request', async () => {
    const res = await request(app)
      .post('/api/validate-target')
      .send({ targetDir: tmpRoot, projectName: 'safe-app' });
    expect(res.status).toBe(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.outputPath).toBe(path.join(tmpRoot, 'safe-app'));
  });

  it('POST /api/preview returns files and commands without writing anything', async () => {
    const res = await request(app)
      .post('/api/preview')
      .send({
        stackId: 'angular-spring-boot',
        projectName: 'safe-app',
        targetDir: tmpRoot,
        buildTool: 'maven',
        database: 'none',
      });
    expect(res.status).toBe(200);
    expect(res.body.files.length).toBeGreaterThan(0);
    expect(res.body.commands.length).toBeGreaterThan(0);
    expect(fs.existsSync(path.join(tmpRoot, 'safe-app'))).toBe(false);
  });

  it('POST /api/generate rejects an invalid project name', async () => {
    const res = await request(app)
      .post('/api/generate')
      .send({
        stackId: 'angular-spring-boot',
        projectName: 'Invalid Name!',
        targetDir: tmpRoot,
        buildTool: 'maven',
        database: 'none',
      });
    expect(res.status).toBe(400);
  });
});
