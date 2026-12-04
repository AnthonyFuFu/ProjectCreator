import { useEffect, useState } from 'react';
import { api } from '../api/client';
import type { GenerationState, PlannedCommand, VerificationCommandResult } from '../api/types';
import { CommandList, formatCommand } from '../components/CommandList';
import { ErrorMessage } from '../components/ErrorMessage';
import { LogView } from '../components/LogView';
import { StatusBadge } from '../components/StatusBadge';
import { StepList } from '../components/StepList';

interface Props {
  state: GenerationState;
  onRestart: () => void;
}

export function buildAgentInstructions(state: GenerationState): string {
  const verifyScript = state.options.targetDir.includes('\\')
    ? 'scripts\\verify\\verify.ps1'
    : 'scripts/verify/verify.sh';
  return [
    `請在專案根目錄 ${state.outputPath} 中工作：`,
    '1. 先閱讀 AGENTS.md，了解專案規範、目錄結構與 .agents/skills/ 下可用的 Agent Skills。',
    '2. 閱讀 docs/architecture.md 了解前後端架構，以及 docs/acceptance-criteria.md 的驗收條件。',
    '3. 依 docs/acceptance-criteria.md 實作下一個功能，前後端都要補上對應的測試。',
    `4. 完成後執行 ${verifyScript}，確認後端與前端的建置與測試全部通過，並回報實際結果。`,
  ].join('\n');
}

function VerificationResult({ r }: { r: VerificationCommandResult }) {
  const status = r.skippedReason ? 'skipped' : r.success ? 'done' : 'failed';
  return (
    <li className={`verify-result verify-${status}`}>
      <div>
        <StatusBadge status={status} /> <code>{formatCommand(r)}</code>
        {!r.skippedReason && <span className="muted small">　exit code：{String(r.exitCode)}</span>}
      </div>
      <div className="muted small">{r.purpose}</div>
      {r.skippedReason && <div className="warn">略過原因：{r.skippedReason}</div>}
      {(r.stdout || r.stderr) && (
        <details open={!r.success && !r.skippedReason}>
          <summary>輸出（末段）</summary>
          {r.stderr && <pre className="output output-stderr">{r.stderr}</pre>}
          {r.stdout && <pre className="output">{r.stdout}</pre>}
        </details>
      )}
    </li>
  );
}

/**
 * Step 5 — result summary, optional build/test verification (shown and
 * confirmed before it runs), ZIP download and next-step instructions for an
 * AI agent.
 */
export function Results({ state, onRestart }: Props) {
  const [plan, setPlan] = useState<PlannedCommand[]>();
  const [confirmed, setConfirmed] = useState(false);
  const [requesting, setRequesting] = useState(false);
  const [error, setError] = useState<string>();
  const [copied, setCopied] = useState(false);

  const generationFailed = state.phase === 'failed' && !state.verification;
  const verifying = state.phase === 'verifying' || requesting;
  const results = state.verification;

  useEffect(() => {
    if (generationFailed) return;
    let active = true;
    api
      .getVerifyPlan(state.id)
      .then((p) => active && setPlan(p))
      .catch((e: Error) => active && setError(e.message));
    return () => {
      active = false;
    };
  }, [state.id, generationFailed]);

  const runVerify = async () => {
    setRequesting(true);
    setError(undefined);
    try {
      await api.startVerify(state.id);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setRequesting(false);
    }
  };

  const instructions = buildAgentInstructions(state);
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(instructions);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('無法存取剪貼簿，請手動選取文字複製。');
    }
  };

  const passed = results?.filter((r) => r.success).length ?? 0;
  const failed = results?.filter((r) => !r.success && !r.skippedReason).length ?? 0;
  const skipped = results?.filter((r) => r.skippedReason).length ?? 0;

  return (
    <section>
      <h2>
        5. 結果 <StatusBadge status={state.phase} />
      </h2>

      {generationFailed ? (
        <div className="alert alert-error" role="alert">
          <strong>生成失敗：</strong>
          {state.error ?? '未知錯誤，請查看下方日誌。'}
        </div>
      ) : (
        <div className="alert alert-ok">
          專案已產生於 <code>{state.outputPath}</code>
        </div>
      )}

      <details open={generationFailed}>
        <summary>生成步驟</summary>
        <StepList steps={state.steps} />
      </details>

      {!generationFailed && (
        <>
          <h3>建置／測試驗證</h3>
          {results && (
            <div className={`alert ${failed > 0 ? 'alert-error' : passed > 0 ? 'alert-ok' : 'alert-warn'}`}>
              驗證結果：{passed} 成功、{failed} 失敗、{skipped} 略過（共 {results.length} 項，皆為實際執行結果）
            </div>
          )}
          {results && (
            <ul className="verify-results" aria-label="驗證結果">
              {results.map((r) => (
                <VerificationResult key={r.id} r={r} />
              ))}
            </ul>
          )}

          {verifying ? (
            <p className="info" role="status">
              驗證指令執行中…首次建置需要下載相依套件，可能需要數分鐘。
            </p>
          ) : (
            plan && (
              <div className="verify-plan">
                <p>{results ? '可以重新執行驗證：' : '將執行以下指令，以實際建置並測試產生出來的專案：'}</p>
                <CommandList commands={plan} />
                <label className="confirm">
                  <input
                    type="checkbox"
                    checked={confirmed}
                    onChange={(e) => setConfirmed(e.target.checked)}
                  />
                  我已確認以上驗證指令（會下載相依套件並執行測試）。
                </label>
                <div className="actions">
                  <button type="button" disabled={!confirmed} onClick={runVerify}>
                    {results ? '重新執行驗證' : '執行驗證'}
                  </button>
                </div>
              </div>
            )
          )}

          <h3>下載</h3>
          {verifying ? (
            <p className="muted">驗證進行中，完成後即可下載 ZIP。</p>
          ) : (
            <p>
              <a className="button" href={api.zipUrl(state.id)} download>
                下載 ZIP（{state.options.projectName}.zip）
              </a>
              <span className="muted small">　不含 node_modules、target、build 等建置產物。</span>
            </p>
          )}

          <h3>交給 AI Agent 的下一步指令</h3>
          <pre className="agent-instructions">{instructions}</pre>
          <div className="actions">
            <button type="button" className="secondary" onClick={copy}>
              {copied ? '已複製' : '複製指令'}
            </button>
          </div>
        </>
      )}

      <ErrorMessage message={error} />

      <details>
        <summary>生成日誌（{state.log.length}）</summary>
        <LogView entries={state.log} />
      </details>

      <div className="actions">
        <button type="button" className="secondary" onClick={onRestart}>
          建立另一個專案
        </button>
      </div>
    </section>
  );
}
