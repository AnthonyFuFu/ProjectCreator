import { Router } from 'express';
import { listStacks } from '../stacks/registry';

export const stacksRouter = Router();

stacksRouter.get('/stacks', (_req, res) => {
  res.json({ stacks: listStacks() });
});
