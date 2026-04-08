/**
 * Vectr organ configuration.
 */

const isProduction = process.env.NODE_ENV === 'production';

export const config = {
  port: parseInt(process.env.VECTR_PORT || (isProduction ? '3901' : '4001'), 10),
  binding: '127.0.0.1',
  spineUrl: process.env.SPINE_URL || (isProduction ? 'http://127.0.0.1:3900' : 'http://127.0.0.1:4000'),
  modelName: process.env.VECTR_MODEL || 'Xenova/all-MiniLM-L6-v2',
  modelCacheDir: process.env.VECTR_MODEL_CACHE || './data/models',
  maxInputChars: 8192,
};
