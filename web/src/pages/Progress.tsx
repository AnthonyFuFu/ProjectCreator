import type { GenerationState } from '../api/types';
import { LogView } from '../components/LogView';
import { StatusBadge } from '../components/StatusBadge';
import { StepList } from '../components/StepList';

/** Step 4 — live, step-by-step generation progress. */
export function Progress({ state }: { state: GenerationState }) {
  const done = state.steps.filter((s) => s.status !== 'pending' && s.status !== 'running').length;
  return (
    <section>
      <h2>
        4. 生成進度 <StatusBadge status={state.phase} />
      </h2>
      <p className="muted">
        輸出位置：<code>{state.outputPath}</code>
      </p>
      <progress max={state.steps.length} value={done} aria-label="生成進度">
        {done}/{state.steps.length}
      </progress>
      <StepList steps={state.steps} />
      <details>
        <summary>生成日誌（{state.log.length}）</summary>
        <LogView entries={state.log} />
      </details>
    </section>
  );
}
