import './setup.js';
import { describe, expect, it, vi } from 'vitest';
import { isInsufficientAnswer, validateAndBuildCitations } from '../src/services/ai/groq.service.js';
import { buildConversationalReply, classifyMessageIntent } from '../src/services/rag/intent.service.js';
import {
  extractContextAnchor,
  needsContextualResolution,
  rewriteRetrievalQuery,
} from '../src/services/rag/query-rewriter.service.js';
import type { RetrievedChunk } from '../src/services/rag/retrieval.service.js';

describe('Conversational Intent & RAG Regression Suite', () => {
  describe('1. Conversational intent detection (no retrieval)', () => {
    const conversationalInputs = [
      'Hi',
      'Hii',
      'Hello',
      'Thank you',
      'Can you help me?',
      'What can you do?',
    ];

    it.each(conversationalInputs)(
      'classifies "%s" as conversational without triggering retrieval',
      (input) => {
        const result = classifyMessageIntent(input, []);
        expect(result.requiresRetrieval).toBe(false);
        expect(result.isConversational).toBe(true);

        const reply = buildConversationalReply(result.intent);
        expect(reply.length).toBeGreaterThan(10);
        expect(reply).not.toContain('could not find enough information');
      },
    );

    it('still triggers retrieval when a greeting prefixes a real document question', () => {
      const result = classifyMessageIntent('Hi, what projects has he worked on?', []);
      expect(result.requiresRetrieval).toBe(true);
      expect(result.intent).toBe('document_question');
    });
  });

  describe('2. Document retrieval query rewriting', () => {
    it('routes "What projects has he worked on?" to projects without experience noise', () => {
      const rw = rewriteRetrievalQuery('What projects has he worked on?');
      expect(rw.matchedIntentLabels).toContain('projects');
      expect(rw.matchedIntentLabels).not.toContain('experience');
      expect(rw.keywordQuery).toContain('projects');
      expect(rw.keywordQuery).toContain('portfolio');
      expect(rw.keywordQuery).not.toContain('employment');
      expect(rw.keywordQuery).not.toContain('career');
    });

    it('handles informal/ungrammatical project queries like "What project have he done?"', () => {
      const rw = rewriteRetrievalQuery('What project have he done?');
      expect(rw.matchedIntentLabels).toContain('projects');
      expect(rw.keywordQuery).toContain('project');
      expect(rw.keywordQuery).toContain('projects');
      expect(rw.keywordQuery).toContain('built');
    });

    it('rewrites "List all his projects." cleanly', () => {
      const rw = rewriteRetrievalQuery('List all his projects.');
      expect(rw.matchedIntentLabels).toContain('projects');
      expect(rw.keywordQuery).toContain('projects');
    });

    it('rewrites "What technologies has he used?" to skills', () => {
      const rw = rewriteRetrievalQuery('What technologies has he used?');
      expect(rw.matchedIntentLabels).toContain('skills');
      expect(rw.keywordQuery).toContain('technologies');
      expect(rw.keywordQuery).toContain('frameworks');
    });

    it('rewrites "What is his educational qualification?" to education', () => {
      const rw = rewriteRetrievalQuery('What is his educational qualification?');
      expect(rw.matchedIntentLabels).toContain('education');
      expect(rw.keywordQuery).toContain('education');
      expect(rw.keywordQuery).toContain('degree');
    });

    it('rewrites "Where is he currently located?" to location', () => {
      const rw = rewriteRetrievalQuery('Where is he currently located?');
      expect(rw.matchedIntentLabels).toContain('location');
      expect(rw.keywordQuery).toContain('location');
      expect(rw.keywordQuery).toContain('city');
    });
  });

  describe('3. Contextual follow-up understanding', () => {
    const history = [
      { role: 'user' as const, content: 'What projects has he worked on?' },
      {
        role: 'assistant' as const,
        content: [
          'He has worked on the following projects:',
          '1. Helix AI: An LLM-powered document assistant built with TypeScript and pgvector.',
          '2. PulseOps: A real-time monitoring dashboard.',
        ].join('\n'),
      },
    ];

    it('detects follow-up pronouns and ordinals when history is present', () => {
      expect(classifyMessageIntent('Tell me more about the first project.', history).intent).toBe(
        'follow_up',
      );
      expect(classifyMessageIntent('What technologies were used in it?', history).intent).toBe(
        'follow_up',
      );
      expect(
        classifyMessageIntent('Which of his projects is most relevant to AI engineering?', history)
          .intent,
      ).toBe('follow_up');

      expect(needsContextualResolution('Tell me more about the first project.', history)).toBe(true);
      expect(needsContextualResolution('What technologies were used in it?', history)).toBe(true);
    });

    it('resolves ordinal and pronoun context anchors deterministically as a fallback', () => {
      const anchor1 = extractContextAnchor('Tell me more about the first project.', history);
      expect(anchor1).toBe('Helix AI');

      const anchor2 = extractContextAnchor('What technologies were used in it?', history);
      expect(anchor2).toBeTruthy();
    });

    it('preserves explicit technical terms like RAG', () => {
      const rw = rewriteRetrievalQuery('Does his resume mention RAG?');
      expect(rw.coreTerms).toContain('RAG');
      expect(rw.keywordQuery).toContain('RAG');
    });
  });

  describe('4. Unsupported questions & citation integrity', () => {
    it('recognizes insufficient-context responses and strips citations', () => {
      expect(
        isInsufficientAnswer(
          'I could not find enough information in your uploaded documents to answer this question.',
        ),
      ).toBe(true);
      expect(
        isInsufficientAnswer('The uploaded documents do not mention his current salary.'),
      ).toBe(true);
      expect(
        isInsufficientAnswer('He built Helix AI using TypeScript and Groq.'),
      ).toBe(false);
    });

    it('never fabricates citations for unknown chunk IDs', () => {
      const retrieved: RetrievedChunk[] = [
        {
          chunkId: 'real-chunk-1',
          documentId: 'doc-1',
          documentTitle: 'Resume.pdf',
          versionId: 'ver-1',
          versionNumber: 1,
          chunkIndex: 0,
          content: 'Helix AI is an LLM-powered document assistant.',
          pageNumber: 1,
          metadata: {},
          similarity: 0.82,
        },
      ];

      const citations = validateAndBuildCitations(['fake-chunk-99', 'real-chunk-1'], retrieved);
      expect(citations).toHaveLength(1);
      expect(citations[0]?.pageNumber).toBe(1);
      expect(citations[0]?.chunkId).toBe('real-chunk-1');
    });
  });

  describe('5. End-to-end chat.service routing (mocked Supabase & Groq)', () => {
    it('skips retrieval for "Hii" and performs contextual retrieval for follow-ups', async () => {
      vi.resetModules();

      const insertedMessages: Array<{ role: string; content: string; citations: unknown[] }> = [];
      const mockRetrieve = vi.fn(async () => []);
      const mockGenerate = vi.fn(async () => ({
        answer: 'Helix AI uses TypeScript, Supabase, and Groq.',
        citations: [],
      }));
      const mockResolveFollowUp = vi.fn(async () => 'What technologies were used in Helix AI?');

      vi.doMock('../src/config/supabase.js', () => ({
        createUserSupabaseClient: () => ({
          from: (table: string) => {
            if (table === 'messages') {
              return {
                select: () => ({
                  eq: () => ({
                    eq: () => ({
                      order: () => ({
                        limit: async () => ({
                          data: [
                            {
                              role: 'assistant',
                              content: '1. Helix AI: An LLM assistant.',
                            },
                            {
                              role: 'user',
                              content: 'What projects has he worked on?',
                            },
                          ],
                          error: null,
                        }),
                      }),
                    }),
                  }),
                }),
                insert: (payload: { role: string; content: string; citations: unknown[] }) => {
                  insertedMessages.push(payload);
                  return {
                    select: () => ({
                      single: async () => ({
                        data: {
                          id: `msg-${insertedMessages.length}`,
                          conversation_id: 'conv-1',
                          user_id: 'user-1',
                          ...payload,
                          created_at: new Date().toISOString(),
                        },
                        error: null,
                      }),
                    }),
                  };
                },
              };
            }
            return {
              update: () => ({
                eq: () => ({
                  eq: async () => ({ error: null }),
                }),
              }),
            };
          },
        }),
      }));

      vi.doMock('../src/services/conversation.service.js', () => ({
        getConversationById: vi.fn(async () => ({ id: 'conv-1' })),
        createConversation: vi.fn(async () => ({ id: 'conv-1' })),
      }));

      vi.doMock('../src/services/rag/retrieval.service.js', () => ({
        retrieveRelevantChunks: mockRetrieve,
      }));

      vi.doMock('../src/services/ai/groq.service.js', () => ({
        generateGroundedAnswer: mockGenerate,
        resolveFollowUpWithGroq: mockResolveFollowUp,
      }));

      const { askQuestion } = await import('../src/services/rag/chat.service.js');

      // 1. Greeting: should NOT call retrieval
      const hiRes = await askQuestion({
        userId: 'user-1',
        accessToken: 'token-1',
        question: 'Hii',
      });
      expect(mockRetrieve).not.toHaveBeenCalled();
      expect(hiRes.message.citations).toEqual([]);
      expect(hiRes.message.content).toContain('Readora');

      // 2. Follow-up with conversationId: should resolve context & pass resolvedQuestion
      mockRetrieve.mockResolvedValueOnce([
        {
          chunkId: 'chunk-helix',
          documentId: 'doc-1',
          documentTitle: 'Resume.pdf',
          versionId: 'ver-1',
          versionNumber: 1,
          chunkIndex: 0,
          content: 'Helix AI built with TypeScript, Supabase, Groq.',
          pageNumber: 1,
          metadata: {},
          similarity: 0.85,
        },
      ] as never);

      const followUpRes = await askQuestion({
        userId: 'user-1',
        accessToken: 'token-1',
        conversationId: 'conv-1',
        question: 'What technologies were used in it?',
      });
      expect(mockResolveFollowUp).toHaveBeenCalledTimes(1);
      expect(mockRetrieve).toHaveBeenCalledWith(
        expect.objectContaining({
          question: 'What technologies were used in it?',
          resolvedQuestion: 'What technologies were used in Helix AI?',
        }),
      );
      expect(followUpRes.message.content).toContain('Helix AI');

      // 3. Unsupported question with no retrieved chunks: returns honest insufficient answer
      mockRetrieve.mockResolvedValueOnce([]);
      const salaryRes = await askQuestion({
        userId: 'user-1',
        accessToken: 'token-1',
        conversationId: 'conv-1',
        question: 'What is his current salary?',
      });
      expect(salaryRes.message.content).toBe(
        'I could not find enough information in your uploaded documents to answer this question.',
      );
      expect(salaryRes.message.citations).toEqual([]);

      vi.doUnmock('../src/config/supabase.js');
      vi.doUnmock('../src/services/conversation.service.js');
      vi.doUnmock('../src/services/rag/retrieval.service.js');
      vi.doUnmock('../src/services/ai/groq.service.js');
    });
  });
});
