import './setup.js';
import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import { createRateLimiter } from '../src/middleware/rate-limit.middleware.js';

vi.mock('../src/config/supabase.js', () => ({
  supabaseAdmin: {
    auth: {
      getUser: vi.fn(async (token: string) => {
        if (token === 'valid-token-a') {
          return {
            data: { user: { id: '11111111-1111-4111-8111-111111111111', email: 'a@test.com' } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid JWT' } };
      }),
    },
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(),
        remove: vi.fn(),
      })),
    },
  },
  createUserSupabaseClient: vi.fn(() => ({})),
}));

import { createApp } from '../src/app.js';

describe('API Security & Input Validation Audit', () => {
  const app = createApp();

  it('rejects empty, oversized, and extra-property payloads on POST /api/chat', async () => {
    const emptyRes = await request(app)
      .post('/api/chat')
      .set('Authorization', 'Bearer valid-token-a')
      .send({ question: '   ' });
    expect(emptyRes.status).toBe(400);
    expect(emptyRes.body.error.code).toBe('VALIDATION_ERROR');

    const tooLongRes = await request(app)
      .post('/api/chat')
      .set('Authorization', 'Bearer valid-token-a')
      .send({ question: 'a'.repeat(4001) });
    expect(tooLongRes.status).toBe(400);
    expect(tooLongRes.body.error.code).toBe('VALIDATION_ERROR');

    const extraPropRes = await request(app)
      .post('/api/chat')
      .set('Authorization', 'Bearer valid-token-a')
      .send({ question: 'Hello', user_id: '22222222-2222-4222-8222-222222222222' });
    expect(extraPropRes.status).toBe(400);
    expect(extraPropRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects invalid pagination parameters on GET /api/documents and GET /api/conversations', async () => {
    const badPage = await request(app)
      .get('/api/documents?page=0&limit=10')
      .set('Authorization', 'Bearer valid-token-a');
    expect(badPage.status).toBe(400);
    expect(badPage.body.error.code).toBe('VALIDATION_ERROR');

    const badLimit = await request(app)
      .get('/api/conversations?page=1&limit=500')
      .set('Authorization', 'Bearer valid-token-a');
    expect(badLimit.status).toBe(400);
    expect(badLimit.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects missing files and spoofed PDF MIME headers on POST /api/documents/upload', async () => {
    const missingFile = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', 'Bearer valid-token-a');
    expect(missingFile.status).toBe(400);
    expect(missingFile.body.error.code).toBe('MISSING_FILE');

    // Spoofed application/pdf with executable MZ header instead of %PDF-
    const spoofedPdf = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', 'Bearer valid-token-a')
      .attach('file', Buffer.from('MZ\x90\x00not-a-pdf'), {
        filename: 'spoofed.pdf',
        contentType: 'application/pdf',
      });
    expect(spoofedPdf.status).toBe(415);
    expect(spoofedPdf.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('enforces sliding-window rate limits with 429 and Retry-After', async () => {
    const testApp = express();
    testApp.get(
      '/limited',
      createRateLimiter({ windowMs: 60_000, maxRequests: 2, keyPrefix: 'test' }),
      (_req, res) => res.status(200).json({ ok: true }),
    );
    testApp.use(
      (
        err: { statusCode?: number; code?: string },
        _req: express.Request,
        res: express.Response,
        _next: express.NextFunction,
      ) => {
        res.status(err.statusCode ?? 500).json({ code: err.code });
      },
    );

    expect((await request(testApp).get('/limited')).status).toBe(200);
    expect((await request(testApp).get('/limited')).status).toBe(200);
    const blocked = await request(testApp).get('/limited');
    expect(blocked.status).toBe(429);
    expect(blocked.headers['retry-after']).toBeTruthy();
    expect(blocked.body.code).toBe('RATE_LIMIT_EXCEEDED');
  });
});
