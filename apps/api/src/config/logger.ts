import pino from 'pino';
import { env } from './env.js';

export const logger = pino({
  level: env.NODE_ENV === 'test' ? 'silent' : env.NODE_ENV === 'production' ? 'info' : 'debug',
  redact: {
    paths: [
      'req.headers.authorization',
      'req.headers.cookie',
      '*.SUPABASE_SERVICE_ROLE_KEY',
      '*.GROQ_API_KEY',
      '*.accessToken',
      '*.password',
    ],
    remove: true,
  },
  base: {
    service: 'readora-api',
    env: env.NODE_ENV,
  },
});
