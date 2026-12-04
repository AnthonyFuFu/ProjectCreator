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

  it('GET /api/catalog returns selectable frontends and backends', async () => {
    const res = await request(app).get('/api/catalog');
    expect(res.status).toBe(200);
    expect(res.body.frontends.map((f: { id: string }) => f.id)).toEqual(['angular', 'react', 'vue']);
    expect(res.body.backends.map((b: { id: string }) => b.id)).toEqual([
      'spring-boot',
      'nestjs',
      'express',
      'fastapi',
      'aspnetcore',
    ]);
    const ports = (list: { id: string; defaultPort: number }[]) => Object.fromEntries(list.map((x) => [x.id, x.defaultPort]));
    expect(ports(res.body.frontends)).toEqual({ angular: 4200, react: 5173, vue: 5173 });
    expect(ports(res.body.backends)).toEqual({
      'spring-boot': 8080,
      nestjs: 3000,
      express: 3000,
      fastapi: 8000,
      aspnetcore: 8080,
    });
  });

  it('POST /api/preview rejects a build tool the backend does not offer', async () => {
    const res = await request(app).post('/api/preview').send({
      frontend: 'react',
      backend: 'nestjs',
      projectName: 'safe-app',
      targetDir: tmpRoot,
      buildTool: 'maven',
      database: 'none',
    });
    expect(res.status).toBe(400);
    expect(res.body.error).toContain('maven');
  });

  it('POST /api/preview rejects an unknown backend', async () => {
    const res = await request(app).post('/api/preview').send({
      frontend: 'react',
      backend: 'rails',
      projectName: 'safe-app',
      targetDir: tmpRoot,
      buildTool: 'npm',
      database: 'none',
    });
    expect(res.status).toBe(400);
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
        frontend: 'angular',
        backend: 'spring-boot',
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
        frontend: 'angular',
        backend: 'spring-boot',
        projectName: 'Invalid Name!',
        targetDir: tmpRoot,
        buildTool: 'maven',
        database: 'none',
      });
    expect(res.status).toBe(400);
  });
});
