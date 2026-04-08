/**
 * Embedding routes — POST /embed and POST /embed-batch.
 */

import { Router } from 'express';
import transformer from '../model/transformer.js';

export function embedRoutes() {
  const router = Router();

  router.post('/embed', async (req, res) => {
    if (!transformer.isReady()) {
      return res.status(503).json({ error: 'Model not loaded yet' });
    }

    const { text } = req.body || {};
    if (!text || typeof text !== 'string') {
      return res.status(400).json({ error: 'Missing or invalid "text" field' });
    }
    if (text.trim().length === 0) {
      return res.status(400).json({ error: 'Text must not be empty' });
    }

    try {
      const result = await transformer.embed(text);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  router.post('/embed-batch', async (req, res) => {
    if (!transformer.isReady()) {
      return res.status(503).json({ error: 'Model not loaded yet' });
    }

    const { texts } = req.body || {};
    if (!Array.isArray(texts) || texts.length === 0) {
      return res.status(400).json({ error: 'Missing or invalid "texts" array' });
    }

    for (const t of texts) {
      if (typeof t !== 'string' || t.trim().length === 0) {
        return res.status(400).json({ error: 'All entries in "texts" must be non-empty strings' });
      }
    }

    try {
      const result = await transformer.embedBatch(texts);
      res.json(result);
    } catch (err) {
      res.status(500).json({ error: err.message });
    }
  });

  return router;
}
