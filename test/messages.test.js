/**
 * Spine message handler tests for Vectr.
 */

import { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import transformer from '../server/model/transformer.js';
import { handleDirectedMessage } from '../server/handlers/messages.js';

function fakeEmbedding() {
  return Array.from({ length: 384 }, (_, i) => Math.sin(i) * 0.01);
}

function envelope(event_type, payload) {
  return { event_type, payload, from: 'Syntra', id: `test-${Date.now()}` };
}

describe('Vectr Spine message handlers', () => {
  const mocks = [];

  before(() => {
    mocks.push(mock.method(transformer, 'isReady', () => true));
    mocks.push(mock.method(transformer, 'embed', async () => ({
      embedding: fakeEmbedding(),
      dimensions: 384,
      model: 'Xenova/all-MiniLM-L6-v2',
    })));
    mocks.push(mock.method(transformer, 'embedBatch', async (texts) => ({
      embeddings: texts.map(() => fakeEmbedding()),
      dimensions: 384,
      model: 'Xenova/all-MiniLM-L6-v2',
    })));
  });

  after(() => {
    for (const m of mocks) m.mock.restore();
  });

  it('embed — returns 384-dim vector', async () => {
    const res = await handleDirectedMessage(
      envelope('embed', { text: 'hello world' })
    );
    assert.equal(res.event_type, 'embed_result');
    assert.equal(res.dimensions, 384);
    assert.equal(res.embedding.length, 384);
  });

  it('embed — error on empty text', async () => {
    const res = await handleDirectedMessage(
      envelope('embed', { text: '' })
    );
    assert.equal(res.event_type, 'embed_error');
    assert.ok(res.error);
  });

  it('embed — error on missing text', async () => {
    const res = await handleDirectedMessage(
      envelope('embed', {})
    );
    assert.equal(res.event_type, 'embed_error');
  });

  it('batch_embed — returns vectors for array', async () => {
    const res = await handleDirectedMessage(
      envelope('batch_embed', { texts: ['hello', 'world'] })
    );
    assert.equal(res.event_type, 'batch_embed_result');
    assert.equal(res.embeddings.length, 2);
    assert.equal(res.dimensions, 384);
  });

  it('batch_embed — error on empty array', async () => {
    const res = await handleDirectedMessage(
      envelope('batch_embed', { texts: [] })
    );
    assert.equal(res.event_type, 'batch_embed_error');
  });

  it('unknown event_type — returns null', async () => {
    const res = await handleDirectedMessage(
      envelope('bogus', {})
    );
    assert.equal(res, null);
  });
});

describe('Vectr handlers (model not ready)', () => {
  let m;

  before(() => {
    m = mock.method(transformer, 'isReady', () => false);
  });

  after(() => {
    m.mock.restore();
  });

  it('embed — error when model not loaded', async () => {
    const res = await handleDirectedMessage(
      envelope('embed', { text: 'test' })
    );
    assert.equal(res.event_type, 'embed_error');
    assert.ok(res.error.includes('not loaded'));
  });
});
