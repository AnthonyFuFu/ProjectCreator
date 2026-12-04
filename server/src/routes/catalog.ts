import { Router } from 'express';
import { getCatalog } from '../stacks/registry';

export const catalogRouter = Router();

catalogRouter.get('/catalog', (_req, res) => {
  res.json(getCatalog());
});
