# Vectr — Stateless Vector Embedding Organ

## Identity

- **Organ:** Vectr (#30)
- **Profile:** Deterministic
- **Artifact:** logic (stateless)
- **MP-4 deliverable:** Pure Node.js embedding organ replacing Python sidecar

## Current State (MP-4, Relay 6)

Stateless embedding service using `@huggingface/transformers` with all-MiniLM-L6-v2 model. Generates 384-dimensional L2-normalized embeddings. No database, no persistent state.

- organ-boot factory with Spine connectivity
- HTTP + Spine dual-interface (embed, batch_embed)
- Model cached in `data/models/` on first load
- Input truncated to 8192 characters

## Running

```bash
npm start       # Start server (port 4001 AOS / 3901 SAAS)
npm test        # Run unit tests
```

## Ports

| Environment | Port |
|---|---|
| AOS (development) | 4001 |
| SAAS (production) | 3901 |

## Conventions

- ES modules (`import`/`export`)
- Node.js built-in test runner (`node:test`, `node:assert/strict`)
- Structured JSON logging to stdout
