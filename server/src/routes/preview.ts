import { Router } from 'express';
import { previewGeneration } from '../core/generator';
import { ValidationError } from '../core/validation';
import { GenerateRequestOptions } from '../types';

export const previewRouter = Router();

previewRouter.post('/preview', (req, res) => {
  const options = req.body as GenerateRequestOptions;
  try {
    const result = previewGeneration(options);
    res.json(result);
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: '計算預覽內容時發生未預期的錯誤。' });
  }
});
