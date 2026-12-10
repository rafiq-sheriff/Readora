import type { CorsOptions } from 'cors';
import { env } from './env.js';
import { AppError } from '../utils/app-error.js';

export const corsOptions: CorsOptions = {
  origin(origin, callback) {
    // Allow non-browser requests with no Origin header (e.g., health probes, curl, server-to-server)
    if (!origin) {
      return callback(null, true);
    }

    if (env.allowedOrigins.includes(origin)) {
      return callback(null, true);
    }

    return callback(AppError.forbidden(`Origin ${origin} is not allowed by CORS`, 'CORS_ORIGIN_DENIED'));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Request-Id'],
  exposedHeaders: ['X-Request-Id'],
  maxAge: 600,
};
