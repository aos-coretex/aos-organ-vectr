/**
 * Spine directed message handler for Vectr.
 *
 * Handles:
 * - embed: Generate embedding for single text
 * - batch_embed: Generate embeddings for array of texts
 */

import transformer from '../model/transformer.js';

function log(event, data = {}) {
  const entry = { timestamp: new Date().toISOString(), event, ...data };
  process.stdout.write(JSON.stringify(entry) + '\n');
}

/**
 * Handle a directed OTM message.
 * @param {object} envelope - Spine message { event_type, payload, from, id }
 * @returns {Promise<object|null>}
 */
export async function handleDirectedMessage(envelope) {
  const { event_type, payload } = envelope;

  if (!transformer.isReady()) {
    return { event_type: `${event_type}_error`, error: 'Model not loaded yet' };
  }

  try {
    switch (event_type) {
      case 'embed': {
        const { text } = payload;
        if (!text || typeof text !== 'string' || text.trim().length === 0) {
          return { event_type: 'embed_error', error: 'Missing or empty "text" field' };
        }
        const result = await transformer.embed(text);
        return { event_type: 'embed_result', ...result };
      }

      case 'batch_embed': {
        const { texts } = payload;
        if (!Array.isArray(texts) || texts.length === 0) {
          return { event_type: 'batch_embed_error', error: 'Missing or empty "texts" array' };
        }
        const result = await transformer.embedBatch(texts);
        return { event_type: 'batch_embed_result', ...result };
      }

      default:
        log('unknown_message_type', { event_type });
        return null;
    }
  } catch (err) {
    log('message_handler_error', { event_type, error: err.message });
    return { event_type: `${event_type}_error`, error: err.message };
  }
}
