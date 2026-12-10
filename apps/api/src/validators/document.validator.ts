import { z } from 'zod';

export const documentIdParamsSchema = z.object({
  documentId: z.string().uuid('documentId must be a valid UUID'),
});

export const listDocumentsQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  status: z.enum(['pending', 'processing', 'completed', 'failed']).optional(),
});

// Reserved for Phase 4 (PDF upload & ingestion)
export const uploadDocumentBodySchema = z
  .object({
    title: z.string().trim().min(1).max(200).optional(),
    description: z.string().trim().max(1000).optional(),
  })
  .strict();

export type ListDocumentsQuery = z.infer<typeof listDocumentsQuerySchema>;
