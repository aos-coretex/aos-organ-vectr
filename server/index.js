/**
 * Vectr organ — main entry point.
 *
 * Stateless vector embedding service.
 * MP-4 deliverable: pure Node.js embedding organ with Spine connectivity.
 */

import { createOrgan } from '@coretex/organ-boot';
import { config } from './config.js';
import { embedRoutes } from './routes/embed.js';
import { statsRoutes } from './routes/stats.js';
import { handleDirectedMessage } from './handlers/messages.js';
import transformer from './model/transformer.js';

const organ = await createOrgan({
  name: 'Vectr',
  port: config.port,
  binding: config.binding,
  spineUrl: config.spineUrl,

  routes: (app) => {
    app.use(embedRoutes());
    app.use(statsRoutes());
  },

  onMessage: (envelope) => handleDirectedMessage(envelope),

  dependencies: [],

  onStartup: async () => {
    await transformer.loadModel();
  },

  healthCheck: async () => {
    const stats = transformer.getModelStats();
    return {
      model_loaded: stats.model_loaded ? 'ok' : 'down',
      model: stats.model,
    };
  },

  introspectCheck: async () => ({
    ...transformer.getModelStats(),
    max_input_chars: config.maxInputChars,
  }),
});

export { organ };
