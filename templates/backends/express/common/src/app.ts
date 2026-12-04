import express, { type ErrorRequestHandler } from 'express';
import { healthRouter } from './routes/health.js';

/**
 * Builds the Express application without listening on a port, so tests can
 * drive it directly with supertest. Add new routers under /api here.
 */
export function createApp(): express.Express {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '1mb' }));

  app.use('/api/health', healthRouter);

  app.use('/api', (_req, res) => {
    res.status(404).json({ error: 'Not found' });
  });

  // Never leak stack traces to clients.
  const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
    console.error(err);
    res.status(500).json({ error: 'Internal server error' });
  };
  app.use(errorHandler);

  return app;
}
