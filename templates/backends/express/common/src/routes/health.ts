import { Router } from 'express';

export interface HealthStatus {
  status: string;
}

/** GET /api/health — consumed by the frontend starter page (see docs/architecture.md). */
export const healthRouter = Router();

healthRouter.get('/', (_req, res) => {
  const body: HealthStatus = { status: 'UP' };
  res.json(body);
});
