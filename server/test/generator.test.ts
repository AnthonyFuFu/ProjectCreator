import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { startGeneration, previewGeneration } from '../src/core/generator';
import { generationStore } from '../src/core/store';
import { GenerateRequestOptions } from '../src/types';

async function waitForPhase(id: string, phases: string[], timeoutMs = 15000): Promise<void> {
  const start = Date.now();
  while (Date.now() - start < timeoutMs) {
    const state = generationStore.get(id);
    if (state && phases.includes(state.phase)) return;
    await new Promise((r) => setTimeout(r, 25));
  }
  throw new Error(`Timed out waiting for phases: ${phases.join(', ')}`);
}

describe('generator end-to-end (file system)', () => {
  let tmpRoot: string;

  beforeEach(() => {
    tmpRoot = fs.mkdtempSync(path.join(os.tmpdir(), 'pc-gen-'));
  });

  afterEach(() => {
    fs.rmSync(tmpRoot, { recursive: true, force: true });
  });

  const baseOptions = (overrides: Partial<GenerateRequestOptions> = {}): GenerateRequestOptions => ({
    frontend: 'angular',
    backend: 'spring-boot',
    projectName: 'demo-app',
    targetDir: '',
    buildTool: 'maven',
    database: 'none',
    ...overrides,
  });

  it('preview explains how the frontend reaches the backend, using the default ports', () => {
    const result = previewGeneration(baseOptions({ targetDir: tmpRoot, frontend: 'react', backend: 'fastapi', buildTool: 'pip' }));
    expect(result.warnings.join('\n')).toContain('http://localhost:5173 會把 /api/* 代理到後端 http://localhost:8000');
  });

  it.each([
    [{ frontendPort: 8080, backendPort: 8080 }, '同一個連接埠'],
    [{ backendPort: 80 }, '後端連接埠必須是 1024–65535'],
    [{ frontendPort: 70000 }, '前端連接埠必須是 1024–65535'],
    [{ backendPort: 3000.5 }, '後端連接埠'],
    [{ frontendPort: '5173' as unknown as number }, '前端連接埠'],
  ])('rejects invalid ports %o', (ports, message) => {
    expect(() => previewGeneration(baseOptions({ targetDir: tmpRoot, ...ports }))).toThrow(message);
  });

  it.each([
    [{ packages: ['data-jpa'] }, 'Spring Data JPA 需要資料庫：請選擇資料庫或勾選 H2 Database'],
    [{ packages: ['mybatis', 'data-jpa'] }, 'Spring Data JPA、MyBatis 需要資料庫'],
    [{ packages: ['kafka'] }, '不支援套件：kafka'],
    [{ packages: ['lombok', 'lombok'] }, '不可重複'],
    [{ packages: 'lombok' as unknown as string[] }, '格式不正確'],
    [{ backend: 'nestjs', buildTool: 'npm', packages: ['lombok'] }, '不支援套件：lombok'],
  ])('rejects invalid packages %o', (overrides, message) => {
    expect(() => previewGeneration(baseOptions({ targetDir: tmpRoot, ...overrides }))).toThrow(message);
  });

  it.each([
    [{ packages: ['data-jpa', 'h2'] }],
    [{ packages: ['data-jpa', 'mybatis'], database: 'postgresql' }],
    [{ packages: [] }],
  ])('accepts valid package selections %o', (overrides) => {
    expect(() => previewGeneration(baseOptions({ targetDir: tmpRoot, ...overrides }))).not.toThrow();
  });

  it('preview does not write any files', () => {
    const options = baseOptions({ targetDir: tmpRoot });
    const result = previewGeneration(options);
    expect(result.files.length).toBeGreaterThan(0);
    expect(fs.existsSync(result.outputPath)).toBe(false);
  });

  it('writes a fully rendered project with no leftover template placeholders', async () => {
    const options = baseOptions({ targetDir: tmpRoot });
    const state = startGeneration(options);
    await waitForPhase(state.id, ['generated', 'failed']);

    const finalState = generationStore.get(state.id)!;
    expect(finalState.phase).toBe('generated');

    const pomPath = path.join(finalState.outputPath, 'backend', 'pom.xml');
    expect(fs.existsSync(pomPath)).toBe(true);
    const pom = fs.readFileSync(pomPath, 'utf-8');
    expect(pom).toContain('<groupId>com.example.demoapp</groupId>');
    expect(pom).not.toMatch(/\{\{[a-zA-Z0-9_]+\}\}/);

    const appJavaPath = path.join(
      finalState.outputPath,
      'backend',
      'src',
      'main',
      'java',
      'com',
      'example',
      'demoapp',
      'DemoAppApplication.java'
    );
    expect(fs.existsSync(appJavaPath)).toBe(true);

    const agentsMd = fs.readFileSync(path.join(finalState.outputPath, 'AGENTS.md'), 'utf-8');
    expect(agentsMd).not.toMatch(/\{\{[a-zA-Z0-9_]+\}\}/);
  });

  it('refuses to generate into an existing non-empty output directory', () => {
    const outputPath = path.join(tmpRoot, 'demo-app');
    fs.mkdirSync(outputPath);
    fs.writeFileSync(path.join(outputPath, 'existing.txt'), 'hi');

    expect(() => startGeneration(baseOptions({ targetDir: tmpRoot }))).toThrow();
  });
});
