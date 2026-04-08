/**
 * Stats route — GET /stats.
 */

import { Router } from 'express';
import transformer from '../model/transformer.js';

export function statsRoutes() {
  const router = Router();

  router.get('/stats', (_req, res) => {
    res.json(transformer.getModelStats());
  });

  return router;
}
