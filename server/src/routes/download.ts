import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Router } from 'express';
import { generationStore } from '../core/store';
import { zipDirectory } from '../core/zipper';

export const downloadRouter = Router();

downloadRouter.get('/generate/:id/zip', async (req, res) => {
  const state = generationStore.get(req.params.id);
  if (!state) {
    res.status(404).json({ error: '找不到此生成紀錄。' });
    return;
  }
  if (state.phase === 'generating') {
    res.status(409).json({ error: '生成尚未完成，暫時無法下載。' });
    return;
  }
  if (state.phase === 'verifying') {
    res.status(409).json({ error: '驗證指令執行中（檔案仍在變動），請待驗證結束後再下載。' });
    return;
  }
  if (!fs.existsSync(state.outputPath)) {
    res.status(410).json({ error: '找不到已生成的專案目錄，可能已被移動或刪除。' });
    return;
  }

  const zipPath = path.join(os.tmpdir(), `project-creator-${state.id}.zip`);
  try {
    await zipDirectory(state.outputPath, zipPath);
    res.download(zipPath, `${state.options.projectName}.zip`, (err) => {
      fs.unlink(zipPath, () => undefined);
      if (err && !res.headersSent) {
        res.status(500).json({ error: '下載壓縮檔時發生錯誤。' });
      }
    });
  } catch {
    res.status(500).json({ error: '建立壓縮檔時發生錯誤。' });
  }
});
