/**
 * Embedding route tests.
 *
 * Tests HTTP endpoints with mocked transformer model.
 */

import { describe, it, before, after, mock } from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import transformer from '../server/model/transformer.js';
import { embedRoutes } from '../server/routes/embed.js';

function fakeEmbedding() {
  return Array.from({ length: 384 }, (_, i) => Math.sin(i) * 0.01);
}

async function request(app, method, path, body) {
  const { default: http } = await import('node:http');
  const server = app.listen(0);
  const port = server.address().port;

  return new Promise((resolve, reject) => {
    const opts = {
      hostname: '127.0.0.1',
      port,
      path,
      method,
      headers: { 'Content-Type': 'application/json' },
    };
    const req = http.request(opts, (res) => {
      let data = '';
      res.on('data', (chunk) => { data += chunk; });
      res.on('end', () => {
        server.close();
        resolve({ status: res.statusCode, body: JSON.parse(data) });
      });
    });
    req.on('error', (err) => { server.close(); reject(err); });
    if (body) req.write(JSON.stringify(body));
    req.end();
  });
}

describe('Embed routes (mocked model)', () => {
  let app;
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

    app = express();
    app.use(express.json());
    app.use(embedRoutes());
  });

  after(() => {
    for (const m of mocks) m.mock.restore();
  });

  it('POST /embed — returns 384-dim vector for valid text', async () => {
    const res = await request(app, 'POST', '/embed', { text: 'hello world' });
    assert.equal(res.status, 200);
    assert.equal(res.body.dimensions, 384);
    assert.equal(res.body.embedding.length, 384);
    assert.equal(res.body.model, 'Xenova/all-MiniLM-L6-v2');
  });

  it('POST /embed — 400 on missing text', async () => {
    const res = await request(app, 'POST', '/embed', {});
    assert.equal(res.status, 400);
    assert.ok(res.body.error.includes('text'));
  });

  it('POST /embed — 400 on empty text', async () => {
    const res = await request(app, 'POST', '/embed', { text: '   ' });
    assert.equal(res.status, 400);
    assert.ok(res.body.error.includes('empty'));
  });

  it('POST /embed — 400 on non-string text', async () => {
    const res = await request(app, 'POST', '/embed', { text: 42 });
    assert.equal(res.status, 400);
  });

  it('POST /embed-batch — returns vectors for array', async () => {
    const res = await request(app, 'POST', '/embed-batch', {
      texts: ['hello', 'world'],
    });
    assert.equal(res.status, 200);
    assert.equal(res.body.embeddings.length, 2);
    assert.equal(res.body.dimensions, 384);
  });

  it('POST /embed-batch — 400 on empty array', async () => {
    const res = await request(app, 'POST', '/embed-batch', { texts: [] });
    assert.equal(res.status, 400);
  });

  it('POST /embed-batch — 400 on non-array', async () => {
    const res = await request(app, 'POST', '/embed-batch', { texts: 'not-array' });
    assert.equal(res.status, 400);
  });

  it('POST /embed-batch — 400 on empty string in array', async () => {
    const res = await request(app, 'POST', '/embed-batch', { texts: ['hello', ''] });
    assert.equal(res.status, 400);
  });
});

describe('Embed routes (model not ready)', () => {
  let app;
  let m;

  before(() => {
    m = mock.method(transformer, 'isReady', () => false);
    app = express();
    app.use(express.json());
    app.use(embedRoutes());
  });

  after(() => {
    m.mock.restore();
  });

  it('POST /embed — 503 when model not loaded', async () => {
    const res = await request(app, 'POST', '/embed', { text: 'test' });
    assert.equal(res.status, 503);
  });
});
