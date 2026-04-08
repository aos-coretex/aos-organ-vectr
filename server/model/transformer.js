/**
 * Transformer model loader and inference.
 *
 * Uses @huggingface/transformers to load all-MiniLM-L6-v2 and generate
 * 384-dimensional L2-normalized embeddings natively in Node.js.
 *
 * Model files are cached locally on first load (may take 5-10s to download).
 *
 * Exported as a single mutable object for test mockability (ESM exports are frozen).
 */

import { config } from '../config.js';

function log(event, data = {}) {
  const entry = { timestamp: new Date().toISOString(), event, ...data };
  process.stdout.write(JSON.stringify(entry) + '\n');
}

let _pipeline = null;
let _modelReady = false;
let _requestsServed = 0;

const transformer = {
  /**
   * Load the transformer model. Called during onStartup.
   */
  async loadModel() {
    log('model_loading', { model: config.modelName, cache: config.modelCacheDir });

    process.env.TRANSFORMERS_CACHE = config.modelCacheDir;

    const { pipeline: createPipeline, env } = await import('@huggingface/transformers');
    env.allowLocalModels = true;
    env.cacheDir = config.modelCacheDir;

    _pipeline = await createPipeline('feature-extraction', config.modelName, {
      quantized: true,
    });

    _modelReady = true;
    log('model_loaded', { model: config.modelName });
  },

  /**
   * Generate embedding for a single text.
   * @param {string} text
   * @returns {Promise<{ embedding: number[], dimensions: number, model: string }>}
   */
  async embed(text) {
    if (!_modelReady) throw new Error('Model not loaded');

    const truncated = text.slice(0, config.maxInputChars);
    const output = await _pipeline(truncated, { pooling: 'mean', normalize: true });
    const embedding = Array.from(output.data);
    _requestsServed++;

    return { embedding, dimensions: embedding.length, model: config.modelName };
  },

  /**
   * Generate embeddings for multiple texts.
   * @param {string[]} texts
   * @returns {Promise<{ embeddings: number[][], dimensions: number, model: string }>}
   */
  async embedBatch(texts) {
    if (!_modelReady) throw new Error('Model not loaded');

    const embeddings = [];
    for (const text of texts) {
      const truncated = text.slice(0, config.maxInputChars);
      const output = await _pipeline(truncated, { pooling: 'mean', normalize: true });
      embeddings.push(Array.from(output.data));
    }
    _requestsServed += texts.length;

    return {
      embeddings,
      dimensions: embeddings.length > 0 ? embeddings[0].length : 384,
      model: config.modelName,
    };
  },

  /** Get model status for health/stats. */
  getModelStats() {
    return {
      model_loaded: _modelReady,
      model: config.modelName,
      requests_served: _requestsServed,
    };
  },

  /** Check if model is ready for inference. */
  isReady() {
    return _modelReady;
  },
};

export default transformer;
