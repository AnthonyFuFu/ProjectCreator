import type { GenerationStep } from '../api/types';
import { StatusBadge } from './StatusBadge';

export function StepList({ steps }: { steps: GenerationStep[] }) {
  return (
    <ol className="step-list" aria-label="生成步驟">
      {steps.map((s) => (
        <li key={s.index} className={`step step-${s.status}`}>
          <StatusBadge status={s.status} />
          <span>{s.title}</span>
          {s.detail && <pre className="step-detail">{s.detail}</pre>}
        </li>
      ))}
    </ol>
  );
}
