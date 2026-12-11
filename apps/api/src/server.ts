import dns from 'node:dns';
import { env } from './config/env.js';
import { logger } from './config/logger.js';
import { createApp } from './app.js';
import {
  initializeEmbeddingModel,
  isRemoteEmbeddingEnabled,
} from './services/embeddings/embedding.service.js';

// Prefer IPv4 first to avoid Node.js undici "TypeError: fetch failed" on hosts without IPv6 egress
dns.setDefaultResultOrder('ipv4first');

const app = createApp();

const server = app.listen(env.PORT, () => {
  logger.info({ port: env.PORT, environment: env.NODE_ENV }, 'Readora API server listening');
  if (isRemoteEmbeddingEnabled()) {
    logger.info('Remote Hugging Face Inference API embeddings enabled (skipping local ONNX load)');
  } else {
    // Pre-warm the local embedding model in the background so the first upload/chat doesn't stall
    void initializeEmbeddingModel().catch(() => undefined);
  }
});

function shutdown(signal: string) {
  logger.info({ signal }, 'Graceful shutdown initiated');
  server.close((err) => {
    if (err) {
      logger.error({ err: err.message }, 'Error during server close');
      process.exit(1);
    }
    logger.info('HTTP server closed cleanly');
    process.exit(0);
  });

  setTimeout(() => {
    logger.error('Forced shutdown after timeout');
    process.exit(1);
  }, 10_000).unref();
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('unhandledRejection', (reason) => {
  logger.error(
    { err: reason instanceof Error ? reason.message : String(reason) },
    'Unhandled promise rejection',
  );
});
