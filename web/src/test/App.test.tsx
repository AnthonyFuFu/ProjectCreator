import { act, render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { GenerationState } from '../api/types';
import { catalog, makeState, preview } from './fixtures';

const mocks = vi.hoisted(() => ({
  getCatalog: vi.fn(),
  validateTarget: vi.fn(),
  preview: vi.fn(),
  startGeneration: vi.fn(),
  getStatus: vi.fn(),
  getVerifyPlan: vi.fn(),
  startVerify: vi.fn(),
  zipUrl: vi.fn((id: string) => `/api/generate/${id}/zip`),
  subscribe: vi.fn(),
}));

vi.mock('../api/client', () => ({
  api: mocks,
  ApiError: class extends Error {},
}));

import { App } from '../App';

let push: (s: GenerationState) => void = () => undefined;

beforeEach(() => {
  vi.clearAllMocks();
  mocks.getCatalog.mockResolvedValue(catalog);
  mocks.validateTarget.mockResolvedValue({ ok: true, outputPath: '/tmp/work/demo-app' });
  mocks.preview.mockResolvedValue(preview);
  mocks.startGeneration.mockResolvedValue({ id: 'gen-1', phase: 'generating', outputPath: '/tmp/work/demo-app' });
  mocks.getVerifyPlan.mockResolvedValue([
    { id: 'backend-test', cwd: '/tmp/work/demo-app/backend', command: 'mvnw', args: ['-B', 'test'], purpose: '後端測試' },
  ]);
  mocks.startVerify.mockResolvedValue({ id: 'gen-1', phase: 'verifying' });
  mocks.subscribe.mockImplementation((_id: string, onState: (s: GenerationState) => void) => {
    push = (s) => act(() => onState(s));
    return () => undefined;
  });
});

async function goToPreview(user: ReturnType<typeof userEvent.setup>) {
  render(<App />);
  await user.click(await screen.findByRole('button', { name: '下一步：專案設定' }));
  await user.type(screen.getByLabelText('專案名稱'), 'demo-app');
  await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), '/tmp/work');
  await user.click(screen.getByLabelText('Gradle'));
  await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
  await screen.findByRole('heading', { name: '3. 預覽並確認' });
}

describe('ProjectCreator wizard', () => {
  it('loads frontends and backends from the catalog API', async () => {
    render(<App />);
    expect(await screen.findByRole('radio', { name: /Angular/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Java \+ Spring Boot/ })).toBeChecked();
    expect(screen.getByRole('radio', { name: /Node\.js \+ NestJS/ })).toBeInTheDocument();
    expect(mocks.getCatalog).toHaveBeenCalledOnce();
  });

  it('offers the build tools of the selected backend and sends both selections', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('radio', { name: /React/ }));
    await user.click(screen.getByRole('radio', { name: /Node\.js \+ NestJS/ }));
    expect(screen.getByText(/將產生：/)).toHaveTextContent('React 前端 + Node.js + NestJS 後端');
    await user.click(screen.getByRole('button', { name: '下一步：專案設定' }));

    expect(screen.getByLabelText('npm')).toBeChecked();
    expect(screen.queryByLabelText('Maven')).not.toBeInTheDocument();

    await user.type(screen.getByLabelText('專案名稱'), 'demo-app');
    await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), '/tmp/work');
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    await screen.findByRole('heading', { name: '3. 預覽並確認' });
    expect(mocks.preview).toHaveBeenCalledWith({
      frontend: 'react',
      backend: 'nestjs',
      projectName: 'demo-app',
      targetDir: '/tmp/work',
      buildTool: 'npm',
      database: 'none',
      frontendPort: 5173,
      backendPort: 3000,
      packages: [],
      communitySkills: [],
    });
    expect(screen.queryByRole('group', { name: '套件' })).not.toBeInTheDocument();
  });

  it('lets Spring Boot users pick packages and explains when JPA needs a database', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '下一步：專案設定' }));
    expect(screen.getByRole('group', { name: '套件' })).toBeInTheDocument();
    expect(screen.getByRole('checkbox', { name: /Validation/ })).toBeChecked();

    await user.type(screen.getByLabelText('專案名稱'), 'demo-app');
    await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), '/tmp/work');
    await user.click(screen.getByRole('checkbox', { name: /Spring Data JPA/ }));
    expect(screen.getByRole('alert')).toHaveTextContent('Spring Data JPA 需要資料庫');
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    expect(mocks.preview).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText('PostgreSQL'));
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    await user.click(screen.getByRole('checkbox', { name: /Lombok/ }));
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    await screen.findByRole('heading', { name: '3. 預覽並確認' });
    expect(mocks.preview).toHaveBeenCalledWith(
      expect.objectContaining({ database: 'postgresql', packages: ['validation', 'data-jpa', 'lombok'] })
    );
  });

  it('offers community skills, shows linked skills and warnings, and sends the selection', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '下一步：專案設定' }));
    const group = screen.getByRole('group', { name: '社群 Agent Skills（選用）' });
    expect(group).toHaveTextContent('ProjectCreator 不會自動下載');
    expect(group).toHaveTextContent('⚠️ 可選用付費服務');
    expect(group).toHaveTextContent('需要：需要 Node.js、ffmpeg');

    await user.click(screen.getByRole('checkbox', { name: /^animate/ }));
    expect(screen.getByText('將一併安裝')).toBeInTheDocument();
    expect(group).toHaveTextContent('另會一併安裝它們引用的 choreograph');

    await user.type(screen.getByLabelText('專案名稱'), 'demo-app');
    await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), '/tmp/work');
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    await screen.findByRole('heading', { name: '3. 預覽並確認' });
    expect(mocks.preview).toHaveBeenCalledWith(expect.objectContaining({ communitySkills: ['animate'] }));
  });

  it('pre-fills the default ports, sends custom ports and blocks a port clash', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '下一步：專案設定' }));
    const fePort = screen.getByLabelText('前端（Angular）');
    const bePort = screen.getByLabelText('後端（Java + Spring Boot）');
    expect(fePort).toHaveValue(4200);
    expect(bePort).toHaveValue(8080);
    expect(screen.getByRole('note')).toHaveTextContent('http://localhost:4200 會把 /api/* 代理到後端 http://localhost:8080');

    await user.type(screen.getByLabelText('專案名稱'), 'demo-app');
    await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), '/tmp/work');
    await user.clear(bePort);
    await user.type(bePort, '4200');
    expect(screen.getByText('前端與後端不能使用同一個連接埠。')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    expect(mocks.preview).not.toHaveBeenCalled();

    await user.clear(bePort);
    await user.type(bePort, '9090');
    expect(screen.getByRole('note')).toHaveTextContent('代理到後端 http://localhost:9090');
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    await screen.findByRole('heading', { name: '3. 預覽並確認' });
    expect(mocks.preview).toHaveBeenCalledWith(expect.objectContaining({ frontendPort: 4200, backendPort: 9090 }));
  });

  it('blocks preview while settings are invalid and shows the reason', async () => {
    const user = userEvent.setup();
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '下一步：專案設定' }));
    await user.type(screen.getByLabelText('專案名稱'), 'Bad_Name');
    await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), 'relative');
    await user.click(screen.getByRole('button', { name: '下一步：預覽' }));
    expect(screen.getByText(/只能使用小寫英文字母開頭/)).toBeInTheDocument();
    expect(screen.getByText('目標資料夾必須是絕對路徑。')).toBeInTheDocument();
    expect(mocks.preview).not.toHaveBeenCalled();
  });

  it('shows server-side target validation errors', async () => {
    const user = userEvent.setup();
    mocks.validateTarget.mockRejectedValue(new Error('目標資料夾已存在且非空'));
    render(<App />);
    await user.click(await screen.findByRole('button', { name: '下一步：專案設定' }));
    await user.type(screen.getByLabelText('專案名稱'), 'demo-app');
    await user.type(screen.getByLabelText('目標資料夾（絕對路徑）'), '/tmp/work');
    await user.tab();
    expect(await screen.findByText('目標資料夾已存在且非空')).toBeInTheDocument();
  });

  it('requires explicit confirmation before generating', async () => {
    const user = userEvent.setup();
    await goToPreview(user);

    expect(mocks.preview).toHaveBeenCalledWith({
      frontend: 'angular',
      backend: 'spring-boot',
      projectName: 'demo-app',
      targetDir: '/tmp/work',
      buildTool: 'gradle',
      database: 'none',
      frontendPort: 4200,
      backendPort: 8080,
      packages: ['validation'],
      communitySkills: [],
    });
    expect(document.querySelector('code.path')).toHaveTextContent('/tmp/work/demo-app');
    expect(screen.getByText('git init -q')).toBeInTheDocument();
    expect(screen.getByText('未啟用資料庫')).toBeInTheDocument();

    const start = screen.getByRole('button', { name: '開始產生專案' });
    expect(start).toBeDisabled();
    await user.click(start);
    expect(mocks.startGeneration).not.toHaveBeenCalled();

    await user.click(screen.getByLabelText(/我已確認上述目標路徑/));
    await user.click(start);
    expect(mocks.startGeneration).toHaveBeenCalledOnce();
  });

  it('streams progress, then shows results, verification and download', async () => {
    const user = userEvent.setup();
    await goToPreview(user);
    await user.click(screen.getByLabelText(/我已確認上述目標路徑/));
    await user.click(screen.getByRole('button', { name: '開始產生專案' }));

    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalledWith('gen-1', expect.any(Function), expect.any(Function)));
    push(
      makeState({
        phase: 'generating',
        steps: [
          { index: 0, title: '驗證輸入與目標路徑', status: 'done' },
          { index: 1, title: '寫入檔案（共 3 個）', status: 'running' },
        ],
      })
    );
    expect(await screen.findByRole('heading', { name: /4. 生成進度/ })).toBeInTheDocument();
    expect(screen.getByText('執行中')).toBeInTheDocument();

    push(makeState({ phase: 'generated' }));
    expect(await screen.findByRole('heading', { name: /5. 結果/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /下載 ZIP/ })).toHaveAttribute('href', '/api/generate/gen-1/zip');
    expect(screen.getByText(/先閱讀 AGENTS.md/)).toBeInTheDocument();

    // Verification commands are listed and need their own confirmation.
    expect(await screen.findByText('mvnw -B test')).toBeInTheDocument();
    const verify = screen.getByRole('button', { name: '執行驗證' });
    expect(verify).toBeDisabled();
    await user.click(screen.getByLabelText(/我已確認以上驗證指令/));
    await user.click(verify);
    expect(mocks.startVerify).toHaveBeenCalledWith('gen-1');

    push(makeState({ phase: 'verifying' }));
    expect(await screen.findByText(/驗證指令執行中/)).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /下載 ZIP/ })).not.toBeInTheDocument();

    push(
      makeState({
        phase: 'failed',
        verification: [
          { id: 'backend-test', cwd: '/x/backend', command: 'mvnw', args: ['-B', 'test'], purpose: '後端測試', exitCode: 1, success: false, stdout: '', stderr: 'BUILD FAILURE' },
          { id: 'frontend-test', cwd: '/x/frontend', command: 'npm', args: ['test'], purpose: '前端測試', exitCode: 0, success: true, stdout: 'ok', stderr: '' },
          { id: 'frontend-install', cwd: '/x/frontend', command: 'npm', args: ['install'], purpose: '安裝', exitCode: null, success: false, stdout: '', stderr: '', skippedReason: '找不到可執行檔' },
        ],
      })
    );
    expect(await screen.findByText(/1 成功、1 失敗、1 略過/)).toBeInTheDocument();
    expect(screen.getByText('BUILD FAILURE')).toBeInTheDocument();
    expect(screen.getByText('略過原因：找不到可執行檔')).toBeInTheDocument();
    // A verification failure is not reported as a generation failure.
    expect(screen.getByText(/專案已產生於/)).toBeInTheDocument();
  });

  it('reports generation failures with the server error and no verify/download', async () => {
    const user = userEvent.setup();
    await goToPreview(user);
    await user.click(screen.getByLabelText(/我已確認上述目標路徑/));
    await user.click(screen.getByRole('button', { name: '開始產生專案' }));
    await waitFor(() => expect(mocks.subscribe).toHaveBeenCalled());

    push(makeState({ phase: 'failed', error: 'EACCES: permission denied' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('EACCES: permission denied');
    expect(screen.queryByRole('link', { name: /下載 ZIP/ })).not.toBeInTheDocument();
    expect(mocks.getVerifyPlan).not.toHaveBeenCalled();

    await user.click(screen.getByRole('button', { name: '建立另一個專案' }));
    expect(await screen.findByRole('heading', { name: '1. 選擇技術架構' })).toBeInTheDocument();
  });
});
