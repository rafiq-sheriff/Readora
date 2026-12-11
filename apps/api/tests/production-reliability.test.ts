import './setup.js';
import type { NextFunction, Request, Response } from 'express';
import { describe, expect, it, vi } from 'vitest';
import { createRateLimiter } from '../src/middleware/rate-limit.middleware.js';
import {
  clearDocumentDeleting,
  isDocumentDeleting,
  markDocumentDeleting,
} from '../src/services/documents/ingestion.service.js';

describe('Production Reliability & Deletion Integrity Tests', () => {
  it('tracks in-flight document deletion flags cleanly', () => {
    const docId = 'doc-inflight-1';
    expect(isDocumentDeleting(docId)).toBe(false);
    markDocumentDeleting(docId);
    expect(isDocumentDeleting(docId)).toBe(true);
    clearDocumentDeleting(docId);
    expect(isDocumentDeleting(docId)).toBe(false);
  });

  it('aborts document deletion before DB delete if storage removal fails after retry', async () => {
    vi.resetModules();

    const dbDeleteMock = vi.fn();
    const storageRemoveMock = vi
      .fn()
      .mockResolvedValue({ data: null, error: { message: 'Storage unavailable' } });

    vi.doMock('../src/config/supabase.js', () => ({
      supabaseAdmin: {
        storage: {
          from: () => ({
            remove: storageRemoveMock,
          }),
        },
      },
      createUserSupabaseClient: () => ({
        from: (table: string) => {
          if (table === 'documents') {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({ data: { id: 'doc-1' }, error: null }),
                  }),
                }),
              }),
              delete: dbDeleteMock,
            };
          }
          if (table === 'document_versions') {
            return {
              select: () => ({
                eq: async () => ({
                  data: [{ storage_path: 'user-1/doc-1/v1/file.pdf' }],
                  error: null,
                }),
              }),
            };
          }
          return {};
        },
      }),
    }));

    const { deleteDocument } = await import('../src/services/document.service.js');

    await expect(deleteDocument('user-1', 'token-1', 'doc-1')).rejects.toMatchObject({
      statusCode: 500,
      code: 'STORAGE_DELETE_FAILED',
    });

    // Storage removal retried once (2 calls total), and DB delete was never called
    expect(storageRemoveMock).toHaveBeenCalledTimes(2);
    expect(dbDeleteMock).not.toHaveBeenCalled();

    vi.doUnmock('../src/config/supabase.js');
  });

  it('completes document deletion when storage retry succeeds and confirms DB row deletion', async () => {
    vi.resetModules();

    const storageRemoveMock = vi
      .fn()
      .mockResolvedValueOnce({ data: null, error: { message: 'Transient error' } })
      .mockResolvedValueOnce({ data: [], error: null });

    const dbDeleteSelectMock = vi.fn(async () => ({ data: { id: 'doc-1' }, error: null }));

    vi.doMock('../src/config/supabase.js', () => ({
      supabaseAdmin: {
        storage: {
          from: () => ({
            remove: storageRemoveMock,
          }),
        },
      },
      createUserSupabaseClient: () => ({
        from: (table: string) => {
          if (table === 'documents') {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({ data: { id: 'doc-1' }, error: null }),
                  }),
                }),
              }),
              delete: () => ({
                eq: () => ({
                  eq: () => ({
                    select: () => ({
                      maybeSingle: dbDeleteSelectMock,
                    }),
                  }),
                }),
              }),
            };
          }
          if (table === 'document_versions') {
            return {
              select: () => ({
                eq: async () => ({
                  data: [
                    { storage_path: 'user-1/doc-1/v1/file.pdf' },
                    { storage_path: 'user-1/doc-1/v2/file.pdf' },
                  ],
                  error: null,
                }),
              }),
            };
          }
          return {};
        },
      }),
    }));

    const { deleteDocument } = await import('../src/services/document.service.js');

    await expect(deleteDocument('user-1', 'token-1', 'doc-1')).resolves.toBeUndefined();
    expect(storageRemoveMock).toHaveBeenCalledTimes(2);
    expect(storageRemoveMock).toHaveBeenCalledWith([
      'user-1/doc-1/v1/file.pdf',
      'user-1/doc-1/v2/file.pdf',
    ]);
    expect(dbDeleteSelectMock).toHaveBeenCalledTimes(1);

    vi.doUnmock('../src/config/supabase.js');
  });

  it('confirms conversation deletion in database', async () => {
    vi.resetModules();

    const dbDeleteMock = vi.fn(async () => ({ data: { id: 'conv-1' }, error: null }));

    vi.doMock('../src/config/supabase.js', () => ({
      supabaseAdmin: {},
      createUserSupabaseClient: () => ({
        from: () => ({
          select: () => ({
            eq: () => ({
              eq: () => ({
                maybeSingle: async () => ({
                  data: {
                    id: 'conv-1',
                    user_id: 'user-1',
                    title: 'Test',
                    created_at: new Date().toISOString(),
                    updated_at: new Date().toISOString(),
                  },
                  error: null,
                }),
              }),
            }),
          }),
          delete: () => ({
            eq: () => ({
              eq: () => ({
                select: () => ({
                  maybeSingle: dbDeleteMock,
                }),
              }),
            }),
          }),
        }),
      }),
    }));

    const { deleteConversation } = await import('../src/services/conversation.service.js');
    await expect(deleteConversation('user-1', 'token-1', 'conv-1')).resolves.toBeUndefined();
    expect(dbDeleteMock).toHaveBeenCalledTimes(1);

    vi.doUnmock('../src/config/supabase.js');
  });

  it('enforces rate limits with Retry-After header', () => {
    const limiter = createRateLimiter({
      windowMs: 60_000,
      maxRequests: 2,
      keyPrefix: 'test-rl',
    });

    const headers: Record<string, string> = {};
    const req = { ip: '127.0.0.1' } as Request;
    const res = {
      setHeader: (k: string, v: string) => {
        headers[k] = v;
      },
    } as unknown as Response;

    const next = vi.fn() as unknown as NextFunction;
    limiter(req, res, next);
    limiter(req, res, next);
    expect(next).toHaveBeenCalledTimes(2);
    expect(next).toHaveBeenNthCalledWith(1);
    expect(next).toHaveBeenNthCalledWith(2);

    limiter(req, res, next);
    expect(next).toHaveBeenCalledTimes(3);
    const errArg = (next as unknown as ReturnType<typeof vi.fn>).mock.calls[2]?.[0];
    expect(errArg).toMatchObject({ statusCode: 429, code: 'RATE_LIMIT_EXCEEDED' });
    expect(Number(headers['Retry-After'])).toBeGreaterThanOrEqual(1);
  });

  it('uses Hugging Face Inference API with L2 normalization when HF_API_TOKEN is set', async () => {
    vi.resetModules();
    const originalToken = process.env.HF_API_TOKEN;
    process.env.HF_API_TOKEN = 'hf_test_token_123';

    const rawVec = new Array(384).fill(2);
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => [rawVec],
    }));
    vi.stubGlobal('fetch', fetchMock);

    const { generateEmbedding, isRemoteEmbeddingEnabled } = await import(
      '../src/services/embeddings/embedding.service.js'
    );

    expect(isRemoteEmbeddingEnabled()).toBe(true);
    const vec = await generateEmbedding('Helix AI project');
    expect(vec).toHaveLength(384);

    // Verify L2 norm is ~1.0
    const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
    expect(norm).toBeCloseTo(1.0, 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
    if (originalToken === undefined) {
      delete process.env.HF_API_TOKEN;
    } else {
      process.env.HF_API_TOKEN = originalToken;
    }
  });

  it('uses Gemini Embedding API with 384-dim L2 normalization when GEMINI_API_KEY is set', async () => {
    vi.resetModules();
    const originalGemini = process.env.GEMINI_API_KEY;
    process.env.GEMINI_API_KEY = 'AIzaTestKey123';

    const rawVec = new Array(384).fill(3);
    const fetchMock = vi.fn(async () => ({
      ok: true,
      status: 200,
      json: async () => ({ embeddings: [{ values: rawVec }] }),
    }));
    vi.stubGlobal('fetch', fetchMock);

    const { generateEmbedding, isGeminiEmbeddingEnabled, isRemoteEmbeddingEnabled } = await import(
      '../src/services/embeddings/embedding.service.js'
    );

    expect(isGeminiEmbeddingEnabled()).toBe(true);
    expect(isRemoteEmbeddingEnabled()).toBe(true);
    const vec = await generateEmbedding('Helix AI project');
    expect(vec).toHaveLength(384);

    const norm = Math.sqrt(vec.reduce((acc, v) => acc + v * v, 0));
    expect(norm).toBeCloseTo(1.0, 5);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    vi.unstubAllGlobals();
    if (originalGemini === undefined) {
      delete process.env.GEMINI_API_KEY;
    } else {
      process.env.GEMINI_API_KEY = originalGemini;
    }
  });
});
