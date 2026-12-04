import cors from 'cors';
import express from 'express';
import { isLoopbackOrigin, localOnly } from './core/localOnly';
import { catalogRouter } from './routes/catalog';
import { validateTargetRouter } from './routes/validateTarget';
import { previewRouter } from './routes/preview';
import { generateRouter } from './routes/generate';
import { verifyRouter } from './routes/verify';
import { downloadRouter } from './routes/download';

export function createApp() {
  const app = express();
  app.use(localOnly);
  app.use(
    cors({
      origin: (origin, cb) => cb(null, isLoopbackOrigin(origin)),
    })
  );
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/health', (_req, res) => res.json({ ok: true }));
  app.use('/api', catalogRouter);
  app.use('/api', validateTargetRouter);
  app.use('/api', previewRouter);
  app.use('/api', generateRouter);
  app.use('/api', verifyRouter);
  app.use('/api', downloadRouter);

  // Centralized fallback error handler: never leak stack traces, and never
  // let an unexpected exception crash the whole process.
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  app.use((err: unknown, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    // eslint-disable-next-line no-console
    console.error(err);
    res.status(500).json({ error: '發生未預期的伺服器錯誤。' });
  });

  return app;
}
