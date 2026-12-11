import './setup.js';
import { describe, expect, it, vi } from 'vitest';

const USER_ID = '11111111-1111-4111-8111-111111111111';
const DOC_ID = '33333333-3333-4333-8333-333333333333';
const VER_1_ID = 'aaaa1111-1111-4111-8111-111111111111';
const VER_2_ID = 'bbbb2222-2222-4222-8222-222222222222';
const CONV_ID = '44444444-4444-4444-8444-444444444444';

interface MockChunkRecord {
  chunk_id: string;
  document_id: string;
  document_title: string;
  version_id: string;
  version_number: number;
  chunk_index: number;
  content: string;
  page_number: number;
  metadata: Record<string, unknown>;
  similarity: number;
  keyword_rank: number;
  rrf_score: number;
}

const NEXORA_CHUNKS: MockChunkRecord[] = [
  // Version 1 chunks
  {
    chunk_id: 'v1-chunk-1',
    document_id: DOC_ID,
    document_title: 'Nexora Technologies Corporate Document Pack',
    version_id: VER_1_ID,
    version_number: 1,
    chunk_index: 0,
    content:
      'Monthly basic salary is INR 1,00,000. Annual casual leave entitlement is 12 days per year. Legacy V1 Onboarding Bonus: INR 25,000.',
    page_number: 1,
    metadata: {},
    similarity: 0.88,
    keyword_rank: 0.5,
    rrf_score: 0.032,
  },
  {
    chunk_id: 'v1-chunk-2',
    document_id: DOC_ID,
    document_title: 'Nexora Technologies Corporate Document Pack',
    version_id: VER_1_ID,
    version_number: 1,
    chunk_index: 1,
    content:
      'Production database RTO is 30 minutes. FinBridge contract budget is INR 620 lakhs. Veloce project delay is 32 days.',
    page_number: 2,
    metadata: {},
    similarity: 0.86,
    keyword_rank: 0.5,
    rrf_score: 0.031,
  },
  // Version 2 chunks (active version)
  {
    chunk_id: 'v2-chunk-1',
    document_id: DOC_ID,
    document_title: 'Nexora Technologies Corporate Document Pack',
    version_id: VER_2_ID,
    version_number: 2,
    chunk_index: 0,
    content:
      'Monthly basic salary is INR 1,10,000. Annual casual leave entitlement is 14 days per year. New V2 Hybrid Stipend: INR 5,000 per month.',
    page_number: 1,
    metadata: {},
    similarity: 0.89,
    keyword_rank: 0.5,
    rrf_score: 0.033,
  },
  {
    chunk_id: 'v2-chunk-2',
    document_id: DOC_ID,
    document_title: 'Nexora Technologies Corporate Document Pack',
    version_id: VER_2_ID,
    version_number: 2,
    chunk_index: 1,
    content:
      'Production database RTO is 20 minutes. FinBridge contract budget is INR 680 lakhs. Veloce project delay is 12 days.',
    page_number: 2,
    metadata: {},
    similarity: 0.87,
    keyword_rank: 0.5,
    rrf_score: 0.031,
  },
];

describe('Document Versioning, Upload Workflows & Version-Scoped Retrieval', () => {
  it('enforces Version 1, Version 2, and All Active Documents isolation in retrieval & chat', async () => {
    vi.resetModules();

    const rpcSpy = vi.fn(
      async (
        _fn: string,
        params: {
          filter_document_ids: string[] | null;
          filter_version_id: string | null;
        },
      ) => {
        // Simulate exact SQL filter_version_id vs active_version_id (VER_2_ID) behavior
        const targetVersionId = params.filter_version_id ?? VER_2_ID;
        const rows = NEXORA_CHUNKS.filter((c) => {
          if (params.filter_document_ids && !params.filter_document_ids.includes(c.document_id)) {
            return false;
          }
          return c.version_id === targetVersionId;
        });
        return { data: rows, error: null };
      },
    );

    vi.doMock('../src/config/supabase.js', () => ({
      supabaseAdmin: {},
      createUserSupabaseClient: () => ({
        rpc: rpcSpy,
        from: (table: string) => {
          if (table === 'document_versions') {
            return {
              select: () => ({
                eq: (_col: string, verId: string) => ({
                  eq: () => ({
                    maybeSingle: async () => ({
                      data:
                        verId === VER_1_ID || verId === VER_2_ID
                          ? { id: verId, document_id: DOC_ID, processing_status: 'completed' }
                          : null,
                      error: null,
                    }),
                  }),
                }),
              }),
            };
          }
          if (table === 'documents') {
            return {
              select: () => ({
                in: () => ({
                  eq: async () => ({
                    data: [
                      {
                        id: DOC_ID,
                        processing_status: 'completed',
                        active_version_id: VER_2_ID,
                      },
                    ],
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'messages') {
            return {
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    order: () => ({
                      limit: async () => ({ data: [], error: null }),
                    }),
                  }),
                }),
              }),
              insert: (payload: Record<string, unknown>) => ({
                select: () => ({
                  single: async () => ({
                    data: {
                      id: `msg-${Math.random().toString(36).slice(2, 7)}`,
                      ...payload,
                      created_at: new Date().toISOString(),
                    },
                    error: null,
                  }),
                }),
              }),
            };
          }
          if (table === 'conversations') {
            return {
              update: () => ({
                eq: () => ({
                  eq: async () => ({ error: null }),
                }),
              }),
            };
          }
          return {};
        },
      }),
    }));

    vi.doMock('../src/services/conversation.service.js', () => ({
      getConversationById: vi.fn(async () => ({ id: CONV_ID })),
      createConversation: vi.fn(async () => ({ id: CONV_ID })),
    }));

    vi.doMock('../src/services/embeddings/embedding.service.js', () => ({
      generateEmbedding: vi.fn(async () => new Array(384).fill(0.05)),
      formatPgVector: (v: number[]) => `[${v.join(',')}]`,
    }));

    // Mock Groq to answer strictly from the chunks passed to it (proving retrieval scope controls the answer)
    vi.doMock('groq-sdk', () => ({
      default: class MockGroq {
        chat = {
          completions: {
            create: vi.fn(async (req: { messages: Array<{ role: string; content: string }> }) => {
              const userContent = req.messages.at(-1)?.content ?? '';
              const docContext = userContent.split('</document_context>')[0] ?? '';
              const qMatch = userContent.match(/User Question:\s*(.+)$/s);
              const q = (qMatch?.[1] ?? '').toLowerCase();

              const chunkBlocks = docContext.split('---');
              const findChunkId = (needle: string): string | null => {
                const block = chunkBlocks.find((b) => b.toLowerCase().includes(needle.toLowerCase()));
                const idMatch = block?.match(/\[Chunk ID:\s*([^|\s]+)/);
                return idMatch?.[1] ?? null;
              };

              let answer =
                'I could not find enough information in your uploaded documents to answer this question.';
              const citedChunkIds: string[] = [];

              if (q.includes('salary')) {
                const isV1 = userContent.includes('INR 1,00,000');
                const isV2 = userContent.includes('INR 1,10,000');
                if (isV1) {
                  answer = 'Monthly basic salary is INR 1,00,000.';
                  const id = findChunkId('INR 1,00,000');
                  if (id) citedChunkIds.push(id);
                } else if (isV2) {
                  answer = 'Monthly basic salary is INR 1,10,000.';
                  const id = findChunkId('INR 1,10,000');
                  if (id) citedChunkIds.push(id);
                }
              } else if (q.includes('casual leave')) {
                const isV1 = userContent.includes('leave entitlement is 12 days');
                const isV2 = userContent.includes('leave entitlement is 14 days');
                if (isV1) {
                  answer = 'Annual casual leave is 12 days.';
                  const id = findChunkId('leave entitlement is 12 days');
                  if (id) citedChunkIds.push(id);
                } else if (isV2) {
                  answer = 'Annual casual leave is 14 days.';
                  const id = findChunkId('leave entitlement is 14 days');
                  if (id) citedChunkIds.push(id);
                }
              } else if (q.includes('rto')) {
                const isV1 = userContent.includes('30 minutes');
                const isV2 = userContent.includes('20 minutes');
                if (isV1) {
                  answer = 'Production database RTO is 30 minutes.';
                  const id = findChunkId('30 minutes');
                  if (id) citedChunkIds.push(id);
                } else if (isV2) {
                  answer = 'Production database RTO is 20 minutes.';
                  const id = findChunkId('20 minutes');
                  if (id) citedChunkIds.push(id);
                }
              } else if (q.includes('finbridge')) {
                const isV1 = userContent.includes('INR 620 lakhs');
                const isV2 = userContent.includes('INR 680 lakhs');
                if (isV1) {
                  answer = 'FinBridge contract budget is INR 620 lakhs.';
                  const id = findChunkId('INR 620 lakhs');
                  if (id) citedChunkIds.push(id);
                } else if (isV2) {
                  answer = 'FinBridge contract budget is INR 680 lakhs.';
                  const id = findChunkId('INR 680 lakhs');
                  if (id) citedChunkIds.push(id);
                }
              } else if (q.includes('veloce')) {
                const isV1 = userContent.includes('32 days');
                const isV2 = userContent.includes('12 days.');
                if (isV1) {
                  answer = 'Veloce project delay is 32 days.';
                  const id = findChunkId('32 days');
                  if (id) citedChunkIds.push(id);
                } else if (isV2) {
                  answer = 'Veloce project delay is 12 days.';
                  const id = findChunkId('12 days.');
                  if (id) citedChunkIds.push(id);
                }
              } else if (q.includes('onboarding bonus')) {
                const id = findChunkId('Legacy V1 Onboarding Bonus');
                if (id) {
                  answer = 'Legacy V1 Onboarding Bonus is INR 25,000.';
                  citedChunkIds.push(id);
                }
              } else if (q.includes('hybrid stipend')) {
                const id = findChunkId('New V2 Hybrid Stipend');
                if (id) {
                  answer = 'New V2 Hybrid Stipend is INR 5,000 per month.';
                  citedChunkIds.push(id);
                }
              }

              return {
                choices: [{ message: { content: JSON.stringify({ answer, citedChunkIds }) } }],
              };
            }),
          },
        };
      },
    }));

    process.env.GROQ_API_KEY = 'gsk_test_mock_key';

    const { askQuestion } = await import('../src/services/rag/chat.service.js');

    const scenarios = [
      { q: 'What is the monthly basic salary?', v1: 'INR 1,00,000', v2: 'INR 1,10,000', page: 1 },
      { q: 'What is the annual casual leave?', v1: '12 days', v2: '14 days', page: 1 },
      { q: 'What is the production database RTO?', v1: '30 minutes', v2: '20 minutes', page: 2 },
      { q: 'What is the FinBridge contract budget?', v1: 'INR 620 lakhs', v2: 'INR 680 lakhs', page: 2 },
      { q: 'What is the Veloce project delay?', v1: '32 days', v2: '12 days', page: 2 },
    ];

    for (const s of scenarios) {
      // 1. Version 1 selected
      const r1 = await askQuestion({
        userId: USER_ID,
        accessToken: 'token-a',
        conversationId: CONV_ID,
        question: s.q,
        documentIds: [DOC_ID],
        versionId: VER_1_ID,
      });
      expect(r1.message.content).toContain(s.v1);
      expect(r1.message.content).not.toContain(s.v2);
      expect(r1.message.citations[0]?.versionNumber).toBe(1);
      expect(r1.message.citations[0]?.versionId).toBe(VER_1_ID);
      expect(r1.message.citations[0]?.pageNumber).toBe(s.page);

      // 2. Version 2 selected
      const r2 = await askQuestion({
        userId: USER_ID,
        accessToken: 'token-a',
        conversationId: CONV_ID,
        question: s.q,
        documentIds: [DOC_ID],
        versionId: VER_2_ID,
      });
      expect(r2.message.content).toContain(s.v2);
      expect(r2.message.citations[0]?.versionNumber).toBe(2);
      expect(r2.message.citations[0]?.versionId).toBe(VER_2_ID);
      expect(r2.message.citations[0]?.pageNumber).toBe(s.page);

      // 3. All Active Documents selected (returns active v2)
      const rAll = await askQuestion({
        userId: USER_ID,
        accessToken: 'token-a',
        conversationId: CONV_ID,
        question: s.q,
      });
      expect(rAll.message.content).toContain(s.v2);
      expect(rAll.message.citations[0]?.versionNumber).toBe(2);
      expect(rAll.message.citations[0]?.versionId).toBe(VER_2_ID);
    }

    // V1-only fact: available in V1, unavailable in V2 and All Active Documents
    const v1OnlyInV1 = await askQuestion({
      userId: USER_ID,
      accessToken: 'token-a',
      conversationId: CONV_ID,
      question: 'What is the Legacy V1 Onboarding Bonus?',
      documentIds: [DOC_ID],
      versionId: VER_1_ID,
    });
    expect(v1OnlyInV1.message.content).toContain('INR 25,000');
    expect(v1OnlyInV1.message.citations[0]?.versionNumber).toBe(1);

    const v1OnlyInV2 = await askQuestion({
      userId: USER_ID,
      accessToken: 'token-a',
      conversationId: CONV_ID,
      question: 'What is the Legacy V1 Onboarding Bonus?',
      documentIds: [DOC_ID],
      versionId: VER_2_ID,
    });
    expect(v1OnlyInV2.message.content).toContain('could not find enough information');
    expect(v1OnlyInV2.message.citations).toEqual([]);

    // V2-only fact: unavailable in V1, available in V2
    const v2OnlyInV1 = await askQuestion({
      userId: USER_ID,
      accessToken: 'token-a',
      conversationId: CONV_ID,
      question: 'What is the New V2 Hybrid Stipend?',
      documentIds: [DOC_ID],
      versionId: VER_1_ID,
    });
    expect(v2OnlyInV1.message.content).toContain('could not find enough information');
    expect(v2OnlyInV1.message.citations).toEqual([]);

    const v2OnlyInV2 = await askQuestion({
      userId: USER_ID,
      accessToken: 'token-a',
      conversationId: CONV_ID,
      question: 'What is the New V2 Hybrid Stipend?',
      documentIds: [DOC_ID],
      versionId: VER_2_ID,
    });
    expect(v2OnlyInV2.message.content).toContain('INR 5,000');
    expect(v2OnlyInV2.message.citations[0]?.versionNumber).toBe(2);

    vi.doUnmock('groq-sdk');
    vi.doUnmock('../src/config/supabase.js');
    vi.doUnmock('../src/services/conversation.service.js');
    vi.doUnmock('../src/services/embeddings/embedding.service.js');
  });

  it('creates independent documents for normal upload and reuses documentId for Upload New Version', async () => {
    vi.resetModules();

    const createdDocIds: string[] = [];
    const createdVersionDocIds: string[] = [];

    vi.doMock('../src/config/supabase.js', () => ({
      supabaseAdmin: {
        storage: {
          from: () => ({
            upload: vi.fn(async () => ({ data: { path: 'ok' }, error: null })),
            remove: vi.fn(async () => ({ data: [], error: null })),
          }),
        },
      },
      createUserSupabaseClient: () => ({
        from: (table: string) => {
          if (table === 'documents') {
            return {
              insert: (payload: { id: string }) => {
                createdDocIds.push(payload.id);
                return {
                  select: () => ({
                    single: async () => ({
                      data: {
                        ...payload,
                        active_version_id: null,
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                      },
                      error: null,
                    }),
                  }),
                };
              },
              select: () => ({
                eq: () => ({
                  eq: () => ({
                    maybeSingle: async () => ({
                      data: {
                        id: DOC_ID,
                        user_id: USER_ID,
                        title: 'Nexora.pdf',
                        description: null,
                        active_version_id: VER_2_ID,
                        processing_status: 'completed',
                        created_at: new Date().toISOString(),
                        updated_at: new Date().toISOString(),
                      },
                      error: null,
                    }),
                  }),
                }),
              }),
            };
          }
          if (table === 'document_versions') {
            return {
              select: () => ({
                eq: () => ({
                  order: () => ({
                    limit: async () => ({ data: [{ version_number: 1 }], error: null }),
                  }),
                }),
              }),
              insert: (payload: { document_id: string; version_number: number }) => {
                createdVersionDocIds.push(payload.document_id);
                return {
                  select: () => ({
                    single: async () => ({
                      data: {
                        id: VER_2_ID,
                        ...payload,
                        created_at: new Date().toISOString(),
                        activated_at: null,
                      },
                      error: null,
                    }),
                  }),
                };
              },
            };
          }
          return {};
        },
      }),
    }));

    vi.doMock('../src/services/documents/ingestion.service.js', () => ({
      clearDocumentDeleting: vi.fn(),
      isDocumentProcessing: vi.fn(() => false),
      markDocumentDeleting: vi.fn(),
      processDocumentVersion: vi.fn(async () => ({ totalPages: 2, chunkCount: 2 })),
    }));

    const { uploadDocument, uploadDocumentVersion } = await import(
      '../src/services/document.service.js'
    );

    const fakePdf = {
      originalname: 'Nexora.pdf',
      mimetype: 'application/pdf',
      size: 100,
      buffer: Buffer.from('%PDF-1.4\n...'),
    } as Express.Multer.File;

    await uploadDocument(USER_ID, 'token-a', fakePdf, {});
    await uploadDocument(USER_ID, 'token-a', fakePdf, {});
    // Two normal uploads with identical filename produce two distinct document IDs
    expect(createdDocIds).toHaveLength(2);
    expect(createdDocIds[0]).not.toBe(createdDocIds[1]);

    // Upload New Version reuses the existing DOC_ID
    await uploadDocumentVersion(USER_ID, 'token-a', DOC_ID, fakePdf);
    expect(createdVersionDocIds.at(-1)).toBe(DOC_ID);

    vi.doUnmock('../src/config/supabase.js');
    vi.doUnmock('../src/services/documents/ingestion.service.js');
  });
});
