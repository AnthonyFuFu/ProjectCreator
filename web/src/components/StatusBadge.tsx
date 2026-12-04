import type { GenerationPhase, StepStatus } from '../api/types';

const LABELS: Record<StepStatus | GenerationPhase, string> = {
  pending: '等待中',
  running: '執行中',
  done: '完成',
  failed: '失敗',
  skipped: '略過',
  generating: '生成中',
  generated: '已生成',
  verifying: '驗證中',
  verified: '驗證通過',
};

const TONE: Record<StepStatus | GenerationPhase, string> = {
  pending: 'neutral',
  running: 'info',
  done: 'ok',
  failed: 'error',
  skipped: 'warn',
  generating: 'info',
  generated: 'ok',
  verifying: 'info',
  verified: 'ok',
};

export function StatusBadge({ status }: { status: StepStatus | GenerationPhase }) {
  return <span className={`badge badge-${TONE[status]}`}>{LABELS[status]}</span>;
}
