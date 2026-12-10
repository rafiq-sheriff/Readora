import './setup.js';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const USER_A_ID = '11111111-1111-4111-8111-111111111111';
const USER_B_ID = '22222222-2222-4222-8222-222222222222';
const DOC_A_ID = '33333333-3333-4333-8333-333333333333';
const CONV_A_ID = '44444444-4444-4444-8444-444444444444';

const mockState = vi.hoisted(() => ({
  adminHealthError: null as { message: string } | null,
  lastInsertedDocId: null as string | null,
  userProfile: {
    id: '11111111-1111-4111-8111-111111111111',
    email: 'usera@example.com',
    full_name: 'User A',
    avatar_url: null,
    created_at: '2026-12-10T00:00:00.000Z',
    updated_at: '2026-12-10T00:00:00.000Z',
  },
}));

vi.mock('../src/services/documents/ingestion.service.js', () => ({
  processDocumentVersion: vi.fn(async () => ({ totalPages: 1, chunkCount: 2 })),
}));

vi.mock('../src/services/rag/chat.service.js', () => ({
  askQuestion: vi.fn(async () => ({
    conversationId: CONV_A_ID,
    userMessage: {
      id: 'msg-u-1',
      conversation_id: CONV_A_ID,
      user_id: USER_A_ID,
      role: 'user',
      content: 'What is the leave policy?',
      citations: [],
      created_at: '2026-12-10T00:00:00.000Z',
    },
    message: {
      id: 'msg-a-1',
      conversation_id: CONV_A_ID,
      user_id: USER_A_ID,
      role: 'assistant',
      content: 'Annual leave is 20 days.',
      citations: [
        {
          documentId: DOC_A_ID,
          documentTitle: 'Handbook',
          versionId: 'ver-2',
          versionNumber: 2,
          pageNumber: 3,
        },
      ],
      created_at: '2026-12-10T00:00:01.000Z',
    },
  })),
}));

vi.mock('../src/config/supabase.js', () => {
  const supabaseAdmin = {
    auth: {
      getUser: vi.fn(async (token: string) => {
        if (token === 'valid-token-user-a') {
          return {
            data: { user: { id: USER_A_ID, email: 'usera@example.com' } },
            error: null,
          };
        }
        if (token === 'valid-token-user-b') {
          return {
            data: { user: { id: USER_B_ID, email: 'userb@example.com' } },
            error: null,
          };
        }
        return { data: { user: null }, error: { message: 'Invalid token' } };
      }),
    },
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        limit: vi.fn(async () => ({
          data: mockState.adminHealthError ? null : [],
          error: mockState.adminHealthError,
        })),
      })),
    })),
    storage: {
      from: vi.fn(() => ({
        upload: vi.fn(async () => ({ data: { path: 'mock/path.pdf' }, error: null })),
        remove: vi.fn(async () => ({ data: [], error: null })),
      })),
    },
  };

  function createUserSupabaseClient(accessToken: string) {
    const callerId = accessToken === 'valid-token-user-a' ? USER_A_ID : USER_B_ID;

    return {
      from: vi.fn((table: string) => {
        if (table === 'profiles') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn((_col: string, id: string) => ({
                maybeSingle: vi.fn(async () => ({
                  data: id === USER_A_ID ? mockState.userProfile : null,
                  error: null,
                })),
              })),
            })),
            update: vi.fn((updates: Record<string, unknown>) => ({
              eq: vi.fn((_col: string, id: string) => ({
                select: vi.fn(() => ({
                  maybeSingle: vi.fn(async () => ({
                    data:
                      id === USER_A_ID
                        ? { ...mockState.userProfile, ...updates }
                        : null,
                    error: null,
                  })),
                })),
              })),
            })),
          };
        }

        if (table === 'documents') {
          const filters: Record<string, string> = {};
          const docBuilder = {
            select: vi.fn(() => docBuilder),
            insert: vi.fn((payload: Record<string, unknown>) => {
              mockState.lastInsertedDocId = String(payload.id ?? DOC_A_ID);
              return {
                select: vi.fn(() => ({
                  single: vi.fn(async () => ({
                    data: {
                      ...payload,
                      active_version_id: null,
                      created_at: '2026-12-10T00:00:00.000Z',
                      updated_at: '2026-12-10T00:00:00.000Z',
                    },
                    error: null,
                  })),
                })),
              };
            }),
            delete: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(async () => ({ error: null })),
              })),
            })),
            eq: vi.fn((col: string, val: string) => {
              filters[col] = val;
              return docBuilder;
            }),
            order: vi.fn(() => docBuilder),
            range: vi.fn(async () => ({
              data:
                callerId === USER_A_ID
                  ? [
                      {
                        id: DOC_A_ID,
                        user_id: USER_A_ID,
                        title: 'Handbook',
                        description: null,
                        active_version_id: null,
                        processing_status: 'completed',
                        created_at: '2026-12-10T00:00:00.000Z',
                        updated_at: '2026-12-10T00:00:00.000Z',
                      },
                    ]
                  : [],
              count: callerId === USER_A_ID ? 1 : 0,
              error: null,
            })),
            maybeSingle: vi.fn(async () => {
              const isOwner =
                callerId === USER_A_ID &&
                (filters.id === DOC_A_ID || filters.id === mockState.lastInsertedDocId) &&
                filters.user_id === USER_A_ID;
              return {
                data: isOwner
                  ? {
                      id: DOC_A_ID,
                      user_id: USER_A_ID,
                      title: 'Handbook',
                      description: null,
                      active_version_id: null,
                      processing_status: 'completed',
                      created_at: '2026-12-10T00:00:00.000Z',
                      updated_at: '2026-12-10T00:00:00.000Z',
                    }
                  : null,
                error: null,
              };
            }),
          };
          return docBuilder;
        }

        if (table === 'document_versions') {
          return {
            select: vi.fn(() => ({
              eq: vi.fn(() => ({
                order: vi.fn(async () => ({ data: [], error: null })),
                then: undefined,
                data: [],
                error: null,
              })),
            })),
            insert: vi.fn((payload: Record<string, unknown>) => ({
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: {
                    ...payload,
                    error_message: null,
                    created_at: '2026-12-10T00:00:00.000Z',
                    activated_at: null,
                  },
                  error: null,
                })),
              })),
            })),
          };
        }

        if (table === 'conversations') {
          const filters: Record<string, string> = {};
          const convBuilder = {
            select: vi.fn(() => convBuilder),
            insert: vi.fn((payload: Record<string, unknown>) => ({
              select: vi.fn(() => ({
                single: vi.fn(async () => ({
                  data: {
                    id: CONV_A_ID,
                    ...payload,
                    created_at: '2026-12-10T00:00:00.000Z',
                    updated_at: '2026-12-10T00:00:00.000Z',
                  },
                  error: null,
                })),
              })),
            })),
            delete: vi.fn(() => ({
              eq: vi.fn(() => ({
                eq: vi.fn(async () => ({ error: null })),
              })),
            })),
            eq: vi.fn((col: string, val: string) => {
              filters[col] = val;
              return convBuilder;
            }),
            order: vi.fn(() => convBuilder),
            range: vi.fn(async () => ({
              data: [],
              count: 0,
              error: null,
            })),
            maybeSingle: vi.fn(async () => {
              const isOwner =
                callerId === USER_A_ID &&
                filters.id === CONV_A_ID &&
                filters.user_id === USER_A_ID;
              return {
                data: isOwner
                  ? {
                      id: CONV_A_ID,
                      user_id: USER_A_ID,
                      title: 'Policy Q&A',
                      created_at: '2026-12-10T00:00:00.000Z',
                      updated_at: '2026-12-10T00:00:00.000Z',
                    }
                  : null,
                error: null,
              };
            }),
          };
          return convBuilder;
        }

        if (table === 'messages') {
          const msgBuilder = {
            select: vi.fn(() => msgBuilder),
            eq: vi.fn(() => msgBuilder),
            order: vi.fn(() => msgBuilder),
            range: vi.fn(async () => ({
              data: [],
              count: 0,
              error: null,
            })),
          };
          return msgBuilder;
        }

        return {};
      }),
    };
  }

  return { supabaseAdmin, createUserSupabaseClient };
});

import { createApp } from '../src/app.js';

describe('Readora API Foundation', () => {
  const app = createApp();

  beforeEach(() => {
    mockState.adminHealthError = null;
  });

  it('1 & 2. starts Express app and returns healthy on GET /api/health', async () => {
    const res = await request(app).get('/api/health');

    expect(res.status).toBe(200);
    expect(res.headers['x-request-id']).toBeTruthy();
    expect(res.body).toMatchObject({
      success: true,
      message: 'Readora API is running',
      data: {
        status: 'healthy',
        environment: 'test',
      },
    });
    expect(res.body.requestId).toBe(res.headers['x-request-id']);
  });

  it('3. returns 200 on GET /api/health/ready when Supabase is reachable and 503 when unavailable', async () => {
    const okRes = await request(app).get('/api/health/ready');
    expect(okRes.status).toBe(200);
    expect(okRes.body.data.dependencies.supabase).toBe('connected');

    mockState.adminHealthError = { message: 'Connection refused' };
    const failRes = await request(app).get('/api/health/ready');
    expect(failRes.status).toBe(503);
    expect(failRes.body).toMatchObject({
      success: false,
      error: { code: 'DEPENDENCY_UNAVAILABLE' },
    });
  });

  it('4. returns 401 when authorization token is missing', async () => {
    const res = await request(app).get('/api/profile');
    expect(res.status).toBe(401);
    expect(res.body).toMatchObject({
      success: false,
      error: { code: 'MISSING_AUTH_TOKEN' },
    });
  });

  it('5. returns 401 when authorization token is invalid or malformed', async () => {
    const malformed = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Token abc');
    expect(malformed.status).toBe(401);
    expect(malformed.body.error.code).toBe('INVALID_AUTH_HEADER');

    const invalid = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer expired-or-bad-token');
    expect(invalid.status).toBe(401);
    expect(invalid.body.error.code).toBe('INVALID_AUTH_TOKEN');
  });

  it('6 & 7. accepts valid auth on GET /api/profile and validates PATCH /api/profile', async () => {
    const getRes = await request(app)
      .get('/api/profile')
      .set('Authorization', 'Bearer valid-token-user-a');

    expect(getRes.status).toBe(200);
    expect(getRes.body.data.profile.id).toBe(USER_A_ID);

    const patchRes = await request(app)
      .patch('/api/profile')
      .set('Authorization', 'Bearer valid-token-user-a')
      .send({ full_name: 'Updated Name' });

    expect(patchRes.status).toBe(200);
    expect(patchRes.body.data.profile.full_name).toBe('Updated Name');

    // Disallowed fields (e.g., id / user_id) are rejected by strict Zod schema
    const badPatch = await request(app)
      .patch('/api/profile')
      .set('Authorization', 'Bearer valid-token-user-a')
      .send({ id: USER_B_ID, full_name: 'Hack' });

    expect(badPatch.status).toBe(400);
    expect(badPatch.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('8. returns 400 validation error for invalid UUID parameters', async () => {
    const docRes = await request(app)
      .get('/api/documents/not-a-uuid')
      .set('Authorization', 'Bearer valid-token-user-a');

    expect(docRes.status).toBe(400);
    expect(docRes.body.error.code).toBe('VALIDATION_ERROR');

    const convRes = await request(app)
      .get('/api/conversations/invalid-id/messages')
      .set('Authorization', 'Bearer valid-token-user-a');

    expect(convRes.status).toBe(400);
    expect(convRes.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('9. prevents User B from accessing User A document', async () => {
    const ownerRes = await request(app)
      .get(`/api/documents/${DOC_A_ID}`)
      .set('Authorization', 'Bearer valid-token-user-a');
    expect(ownerRes.status).toBe(200);

    const otherRes = await request(app)
      .get(`/api/documents/${DOC_A_ID}`)
      .set('Authorization', 'Bearer valid-token-user-b');
    expect(otherRes.status).toBe(404);
    expect(otherRes.body.error.code).toBe('DOCUMENT_NOT_FOUND');
  });

  it('10. prevents User B from accessing User A conversation and messages', async () => {
    const ownerRes = await request(app)
      .get(`/api/conversations/${CONV_A_ID}`)
      .set('Authorization', 'Bearer valid-token-user-a');
    expect(ownerRes.status).toBe(200);

    const otherConvRes = await request(app)
      .get(`/api/conversations/${CONV_A_ID}`)
      .set('Authorization', 'Bearer valid-token-user-b');
    expect(otherConvRes.status).toBe(404);
    expect(otherConvRes.body.error.code).toBe('CONVERSATION_NOT_FOUND');

    const otherMsgRes = await request(app)
      .get(`/api/conversations/${CONV_A_ID}/messages`)
      .set('Authorization', 'Bearer valid-token-user-b');
    expect(otherMsgRes.status).toBe(404);
    expect(otherMsgRes.body.error.code).toBe('CONVERSATION_NOT_FOUND');
  });

  it('11. error middleware returns standard error response format without stack traces', async () => {
    const notFoundRes = await request(app).get('/api/does-not-exist');
    expect(notFoundRes.status).toBe(404);
    expect(notFoundRes.body).toMatchObject({
      success: false,
      error: { code: 'ROUTE_NOT_FOUND' },
    });
    expect(notFoundRes.body.requestId).toBeTruthy();
    expect(notFoundRes.body.stack).toBeUndefined();

    const badJsonRes = await request(app)
      .post('/api/chat')
      .set('Authorization', 'Bearer valid-token-user-a')
      .set('Content-Type', 'application/json')
      .send('{bad-json');
    expect(badJsonRes.status).toBe(400);
    expect(badJsonRes.body.error.code).toBe('INVALID_JSON');
  });

  it('12. CORS allows configured origin and rejects unauthorized origins', async () => {
    const allowedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'http://localhost:3000');
    expect(allowedRes.status).toBe(200);
    expect(allowedRes.headers['access-control-allow-origin']).toBe('http://localhost:3000');

    const blockedRes = await request(app)
      .get('/api/health')
      .set('Origin', 'https://unauthorized-site.example.com');
    expect(blockedRes.status).toBe(403);
    expect(blockedRes.body).toMatchObject({
      success: false,
      error: { code: 'CORS_ORIGIN_DENIED' },
    });
  });

  it('uploads a valid PDF and rejects invalid file types on POST /api/documents/upload', async () => {
    const validRes = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', 'Bearer valid-token-user-a')
      .attach('file', Buffer.from('%PDF-1.4\n%test'), {
        filename: 'handbook.pdf',
        contentType: 'application/pdf',
      })
      .field('title', 'Employee Handbook');

    expect(validRes.status).toBe(201);
    expect(validRes.body.data.document.title).toBe('Handbook');
    expect(validRes.body.data.processing).toEqual({ totalPages: 1, chunkCount: 2 });

    const badTypeRes = await request(app)
      .post('/api/documents/upload')
      .set('Authorization', 'Bearer valid-token-user-a')
      .attach('file', Buffer.from('not a pdf'), {
        filename: 'notes.txt',
        contentType: 'text/plain',
      });

    expect(badTypeRes.status).toBe(415);
    expect(badTypeRes.body.error.code).toBe('UNSUPPORTED_MEDIA_TYPE');
  });

  it('creates and deletes conversations for the authenticated owner', async () => {
    const createRes = await request(app)
      .post('/api/conversations')
      .set('Authorization', 'Bearer valid-token-user-a')
      .send({ title: 'Handbook Q&A' });
    expect(createRes.status).toBe(201);
    expect(createRes.body.data.conversation.title).toBe('Handbook Q&A');

    const otherDel = await request(app)
      .delete(`/api/conversations/${CONV_A_ID}`)
      .set('Authorization', 'Bearer valid-token-user-b');
    expect(otherDel.status).toBe(404);
  });

  it('returns grounded answer and citations from POST /api/chat', async () => {
    const chatRes = await request(app)
      .post('/api/chat')
      .set('Authorization', 'Bearer valid-token-user-a')
      .send({ question: 'What is the leave policy?' });
    expect(chatRes.status).toBe(200);
    expect(chatRes.body.data.message.content).toBe('Annual leave is 20 days.');
    expect(chatRes.body.data.message.citations[0].pageNumber).toBe(3);
  });
});
