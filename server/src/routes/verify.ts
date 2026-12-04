import { Router } from 'express';
import { generationStore } from '../core/store';
import { appendLog, persistGenerationState } from '../core/logger';
import { planVerificationCommands, runVerification } from '../core/verifier';

export const verifyRouter = Router();

verifyRouter.get('/generate/:id/verify-plan', (req, res) => {
  const state = generationStore.get(req.params.id);
  if (!state) {
    res.status(404).json({ error: '找不到此生成紀錄。' });
    return;
  }
  res.json({ commands: planVerificationCommands(state) });
});

verifyRouter.post('/generate/:id/verify', async (req, res) => {
  const state = generationStore.get(req.params.id);
  if (!state) {
    res.status(404).json({ error: '找不到此生成紀錄。' });
    return;
  }
  if (state.phase !== 'generated' && state.phase !== 'verified' && state.phase !== 'failed') {
    res.status(409).json({ error: '生成尚未完成，無法執行驗證。' });
    return;
  }
  // Respond immediately; the caller subscribes to /events or polls /status
  // for live progress, matching the "show progress" requirement for
  // potentially long-running build/test commands.
  res.status(202).json({ id: state.id, phase: 'verifying' });
  // Fire-and-forget: errors are recorded on the generation state instead of
  // becoming an unhandled rejection that could take down the whole service.
  runVerification(state.id).catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    generationStore.update(state.id, (s) => {
      s.phase = 'failed';
      s.error = `驗證過程發生未預期錯誤：${message}`;
      appendLog(s, 'error', s.error);
    });
    persistGenerationState(generationStore.get(state.id)!);
  });
});
