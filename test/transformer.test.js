/**
 * Transformer module tests (pre-load state).
 *
 * Full inference tests require model download — run manually with:
 *   VECTR_RUN_INFERENCE_TESTS=1 npm test
 */

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import transformer from '../server/model/transformer.js';

describe('Transformer module (pre-load)', () => {
  it('isReady returns false before loadModel', () => {
    assert.equal(transformer.isReady(), false);
  });

  it('getModelStats returns initial state', () => {
    const stats = transformer.getModelStats();
    assert.equal(stats.model_loaded, false);
    assert.equal(stats.requests_served, 0);
    assert.equal(typeof stats.model, 'string');
  });
});
