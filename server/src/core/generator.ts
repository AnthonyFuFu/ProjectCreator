import fs from 'node:fs';
import path from 'node:path';
import { v4 as uuidv4 } from 'uuid';
import { Selection, resolvePorts, resolveSelection } from '../stacks/registry';
import { assertValidPackages } from '../stacks/packages';
import { assertValidCommunitySkills, resolveCommunitySkills } from '../stacks/communitySkills';
import { ValidationError, assertValidPortPair, assertValidProjectName } from './validation';
import { resolveSafeOutputPath, assertWithinRoot } from './pathSafety';
import { buildGenerationPlan, toFileTreeEntries } from './fileTree';
import {
  GenerateRequestOptions,
  GenerationState,
  PreviewResult,
} from '../types';
import { generationStore } from './store';
import { appendLog, persistGenerationState } from './logger';
import { buildGenerationTimeCommands, isWhitelistedCommand } from './commandWhitelist';
import { runWhitelistedCommand } from './processRunner';
import { renderTemplate } from './templateEngine';

const TEMPLATES_DIR = path.join(__dirname, '..', '..', '..', 'templates');

export function getTemplatesDir(): string {
  return TEMPLATES_DIR;
}

function validateOptions(options: GenerateRequestOptions): Selection {
  if (!options || typeof options !== 'object') {
    throw new ValidationError('請求內容格式不正確。');
  }
  const selection = resolveSelection(options);
  if (!selection) {
    throw new ValidationError(`未知的前端或後端選項：${String(options.frontend)} / ${String(options.backend)}`);
  }
  assertValidProjectName(options.projectName);
  const { backend } = selection;
  if (!backend.buildTools.some((b) => b.id === options.buildTool)) {
    throw new ValidationError(`後端 ${backend.label} 不支援建置工具：${options.buildTool}`);
  }
  if (!backend.databases.some((d) => d.id === options.database)) {
    throw new ValidationError(`後端 ${backend.label} 不支援資料庫選項：${options.database}`);
  }
  const ports = resolvePorts(selection, options);
  assertValidPortPair(ports.frontendPort, ports.backendPort);
  assertValidPackages(selection, options);
  assertValidCommunitySkills(options.communitySkills);
  return selection;
}

/**
 * Pure, read-only computation of what a generation request *would* produce —
 * no files are written and no commands are executed. Backs the
 * POST /api/preview endpoint that the UI must show before the user confirms.
 */
export function previewGeneration(options: GenerateRequestOptions): PreviewResult {
  const selection = validateOptions(options);
  const { outputPath } = resolveSafeOutputPath(options.targetDir, options.projectName);
  const plan = buildGenerationPlan(selection, options, TEMPLATES_DIR);
  const files = toFileTreeEntries(plan.fileOps);
  const commands = buildGenerationTimeCommands(outputPath);

  const warnings: string[] = [];
  if (options.database === 'none') {
    warnings.push('未啟用資料庫：後端僅提供健康檢查端點，無資料存取程式碼。');
  }
  warnings.push(
    `建置／測試驗證需要本機環境：後端 ${selection.backend.requirements}；前端 ${
      selection.frontend.id === 'angular' ? 'Node.js ≥ 22.22.3 或 ≥ 24.15.0' : 'Node.js ≥ 22.12'
    }。`
  );
  const ports = resolvePorts(selection, options);
  warnings.push(
    `前後端串接：前端開發伺服器 http://localhost:${ports.frontendPort} 會把 /api/* 代理到後端 http://localhost:${ports.backendPort}，前端程式一律呼叫相對路徑 /api/…。`
  );
  const community = resolveCommunitySkills(options.communitySkills);
  if (community.length) {
    warnings.push(
      `已選 ${community.length} 個社群 Agent Skills（含相依）：ProjectCreator 不會自動下載。產生後請先閱讀 docs/community-skills.md，再執行 scripts/skills/install-community-skills.sh（Windows：.ps1）安裝到 .agents/skills/。`
    );
  }
  if (options.buildTool === 'gradle') {
    warnings.push('Gradle 選項內含 Gradle Wrapper，首次建置仍需要網路下載 Gradle 發行版快取。');
  }
  return { outputPath, files, commands, warnings };
}

/**
 * Starts a real generation run: re-validates everything previewGeneration
 * validated (never trust that preview and generate are called with the same
 * in-memory data), writes files to disk, and runs the small set of
 * whitelisted generation-time commands. Returns immediately with the new
 * generation id; progress is reported asynchronously through the store's
 * event emitter and can be read via GET /api/generate/:id/status or SSE.
 */
export function startGeneration(options: GenerateRequestOptions): GenerationState {
  const selection = validateOptions(options);
  const { outputPath } = resolveSafeOutputPath(options.targetDir, options.projectName);
  const plan = buildGenerationPlan(selection, options, TEMPLATES_DIR);
  const commands = buildGenerationTimeCommands(outputPath);

  const id = uuidv4();
  const now = new Date().toISOString();
  const state: GenerationState = {
    id,
    options,
    outputPath,
    phase: 'generating',
    steps: [
      { index: 0, title: '驗證輸入與目標路徑', status: 'done' },
      { index: 1, title: `寫入檔案（共 ${plan.fileOps.length} 個）`, status: 'pending' },
      ...commands.map((c, i) => ({
        index: 2 + i,
        title: `執行指令：${c.command} ${c.args.join(' ')}`,
        status: 'pending' as const,
      })),
    ],
    log: [],
    createdAt: now,
    updatedAt: now,
  };
  generationStore.create(state);
  appendLog(state, 'info', `開始產生專案於 ${outputPath}`);
  persistGenerationState(state);

  // Run asynchronously so the HTTP handler can return the generation id
  // immediately and the UI can subscribe to progress events.
  void runGenerationSteps(state, plan, commands);

  return state;
}

async function runGenerationSteps(
  state: GenerationState,
  plan: ReturnType<typeof buildGenerationPlan>,
  commands: ReturnType<typeof buildGenerationTimeCommands>
): Promise<void> {
  try {
    const writeStep = state.steps[1];
    generationStore.update(state.id, (s) => {
      s.steps[1] = { ...writeStep, status: 'running', startedAt: new Date().toISOString() };
    });

    fs.mkdirSync(state.outputPath, { recursive: true });
    for (const op of plan.fileOps) {
      const destAbs = path.join(state.outputPath, ...op.destRelPath.split('/'));
      assertWithinRoot(state.outputPath, destAbs);
      fs.mkdirSync(path.dirname(destAbs), { recursive: true });
      if (op.isTemplate) {
        const content = fs.readFileSync(op.sourceAbsPath, 'utf-8');
        fs.writeFileSync(destAbs, renderTemplate(content, plan.context), 'utf-8');
      } else {
        fs.copyFileSync(op.sourceAbsPath, destAbs);
      }
    }
    // Wrapper scripts must stay executable on POSIX hosts.
    makeExecutableIfPresent(state.outputPath, 'backend/mvnw');
    makeExecutableIfPresent(state.outputPath, 'backend/gradlew');
    makeExecutableIfPresent(state.outputPath, 'scripts/skills/install-community-skills.sh');

    generationStore.update(state.id, (s) => {
      s.steps[1] = {
        ...s.steps[1],
        status: 'done',
        finishedAt: new Date().toISOString(),
      };
      appendLog(s, 'info', `已寫入 ${plan.fileOps.length} 個檔案。`);
    });
    persistGenerationState(state);

    for (let i = 0; i < commands.length; i++) {
      const cmd = commands[i];
      const stepIndex = 2 + i;
      generationStore.update(state.id, (s) => {
        s.steps[stepIndex] = {
          ...s.steps[stepIndex],
          status: 'running',
          startedAt: new Date().toISOString(),
        };
      });

      if (!isWhitelistedCommand(cmd.command)) {
        generationStore.update(state.id, (s) => {
          s.steps[stepIndex] = { ...s.steps[stepIndex], status: 'skipped', detail: '非白名單指令' };
          appendLog(s, 'warn', `略過非白名單指令：${cmd.command}`);
        });
        continue;
      }

      const result = await runWhitelistedCommand(cmd.command, cmd.args, cmd.cwd);
      generationStore.update(state.id, (s) => {
        if (result.exitCode === 0) {
          s.steps[stepIndex] = {
            ...s.steps[stepIndex],
            status: 'done',
            finishedAt: new Date().toISOString(),
          };
          appendLog(s, 'info', `指令成功：${cmd.command} ${cmd.args.join(' ')}`);
        } else {
          // Generation-time commands (currently just `git init`) are
          // best-effort: failure is logged and surfaced but does not fail
          // the whole generation, since the project files themselves are
          // already valid and usable without git.
          s.steps[stepIndex] = {
            ...s.steps[stepIndex],
            status: 'skipped',
            detail: result.stderr.slice(0, 500) || `exit code ${result.exitCode}`,
            finishedAt: new Date().toISOString(),
          };
          appendLog(
            s,
            'warn',
            `指令未成功（已略過，不影響生成結果）：${cmd.command} ${cmd.args.join(' ')} — ${result.stderr.slice(0, 200)}`
          );
        }
      });
      persistGenerationState(state);
    }

    generationStore.update(state.id, (s) => {
      s.phase = 'generated';
      appendLog(s, 'info', '專案生成完成。');
    });
    persistGenerationState(state);
  } catch (err) {
    const message = err instanceof Error ? err.message : String(err);
    generationStore.update(state.id, (s) => {
      s.phase = 'failed';
      s.error = message;
      appendLog(s, 'error', `生成失敗：${message}`);
    });
    persistGenerationState(state);
  }
}

function makeExecutableIfPresent(outputPath: string, relPath: string): void {
  if (process.platform === 'win32') return;
  const abs = path.join(outputPath, ...relPath.split('/'));
  if (fs.existsSync(abs)) {
    fs.chmodSync(abs, 0o755);
  }
}
