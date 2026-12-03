import { Router } from 'express';
import { resolveSafeOutputPath } from '../core/pathSafety';
import { ValidationError } from '../core/validation';

export const validateTargetRouter = Router();

validateTargetRouter.post('/validate-target', (req, res) => {
  const { targetDir, projectName } = req.body ?? {};
  try {
    const { outputPath } = resolveSafeOutputPath(targetDir, projectName);
    res.json({ ok: true, outputPath });
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ ok: false, error: err.message });
      return;
    }
    res.status(500).json({ ok: false, error: '驗證目標路徑時發生未預期的錯誤。' });
  }
});
