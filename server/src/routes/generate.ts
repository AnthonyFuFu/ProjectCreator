import { Router } from 'express';
import { startGeneration } from '../core/generator';
import { generationStore } from '../core/store';
import { ValidationError } from '../core/validation';
import { GenerateRequestOptions } from '../types';

export const generateRouter = Router();

generateRouter.post('/generate', (req, res) => {
  const options = req.body as GenerateRequestOptions;
  try {
    const state = startGeneration(options);
    res.status(202).json({ id: state.id, phase: state.phase, outputPath: state.outputPath });
  } catch (err) {
    if (err instanceof ValidationError) {
      res.status(400).json({ error: err.message });
      return;
    }
    res.status(500).json({ error: '開始生成時發生未預期的錯誤。' });
  }
});

generateRouter.get('/generate/:id/status', (req, res) => {
  const state = generationStore.get(req.params.id);
  if (!state) {
    res.status(404).json({ error: '找不到此生成紀錄。' });
    return;
  }
  res.json(state);
});

generateRouter.get('/generate/:id/events', (req, res) => {
  const state = generationStore.get(req.params.id);
  if (!state) {
    res.status(404).json({ error: '找不到此生成紀錄。' });
    return;
  }

  res.writeHead(200, {
    'Content-Type': 'text/event-stream',
    'Cache-Control': 'no-cache',
    Connection: 'keep-alive',
  });

  const send = (s: typeof state) => {
    res.write(`data: ${JSON.stringify(s)}\n\n`);
  };
  send(state);

  const unsubscribe = generationStore.onUpdate(req.params.id, send);
  req.on('close', () => {
    unsubscribe();
    res.end();
  });
});
