import { z } from 'zod';

export const conversationIdParamsSchema = z.object({
  conversationId: z.string().uuid('conversationId must be a valid UUID'),
});

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
});

export const createConversationBodySchema = z
  .object({
    title: z.string().trim().min(1, 'title cannot be empty').max(200).optional(),
  })
  .strict();

// Reserved for Phase 5 (RAG chat endpoint)
export const chatRequestBodySchema = z
  .object({
    question: z.string().trim().min(1).max(4000),
    conversationId: z.string().uuid().optional(),
    documentIds: z.array(z.string().uuid()).max(20).optional(),
    versionId: z.string().uuid().optional(),
  })
  .strict();

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;
