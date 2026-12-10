import { env } from '../../config/env.js';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { AppError } from '../../utils/app-error.js';
import { formatPgVector, generateEmbedding } from '../embeddings/embedding.service.js';

export interface RetrievedChunk {
  chunkId: string;
  documentId: string;
  documentTitle: string;
  versionId: string;
  versionNumber: number;
  chunkIndex: number;
  content: string;
  pageNumber: number | null;
  metadata: Record<string, unknown>;
  similarity: number;
}

interface RawMatchRow {
  chunk_id: string;
  document_id: string;
  document_title: string;
  version_id: string;
  version_number: number;
  chunk_index: number;
  content: string;
  page_number: number | null;
  metadata: Record<string, unknown> | null;
  similarity: number;
}

export interface RetrieveChunksInput {
  userId: string;
  accessToken: string;
  question: string;
  documentIds?: string[];
  topK?: number;
  similarityThreshold?: number;
}

export async function retrieveRelevantChunks(
  input: RetrieveChunksInput,
): Promise<RetrievedChunk[]> {
  const { userId, accessToken, question, documentIds } = input;
  const supabase = createUserSupabaseClient(accessToken);

  if (documentIds && documentIds.length > 0) {
    const { data: docs, error: docErr } = await supabase
      .from('documents')
      .select('id, processing_status, active_version_id')
      .in('id', documentIds)
      .eq('user_id', userId);

    if (docErr) {
      throw AppError.internal('Failed to verify selected documents', 'DATABASE_ERROR');
    }

    const foundDocs = (docs as Array<{
      id: string;
      processing_status: string;
      active_version_id: string | null;
    }>) ?? [];

    if (foundDocs.length !== documentIds.length) {
      throw AppError.notFound('One or more selected documents were not found', 'DOCUMENT_NOT_FOUND');
    }

    const stillProcessing = foundDocs.some(
      (d) => !d.active_version_id && (d.processing_status === 'pending' || d.processing_status === 'processing'),
    );
    if (stillProcessing) {
      throw AppError.conflict(
        'Selected document is still processing. Please wait until processing completes.',
        'DOCUMENT_STILL_PROCESSING',
      );
    }
  }

  const queryVector = await generateEmbedding(question);

  const { data, error } = await supabase.rpc('match_document_chunks', {
    query_embedding: formatPgVector(queryVector),
    match_count: input.topK ?? env.RETRIEVAL_TOP_K,
    match_threshold: input.similarityThreshold ?? env.SIMILARITY_THRESHOLD,
    filter_document_ids: documentIds && documentIds.length > 0 ? documentIds : null,
  });

  if (error) {
    throw AppError.internal('Failed to search document vectors', 'VECTOR_SEARCH_FAILED');
  }

  const rows = (data as RawMatchRow[]) ?? [];
  const selected: RetrievedChunk[] = [];
  let totalChars = 0;

  for (const row of rows) {
    if (totalChars + row.content.length > env.MAX_CONTEXT_CHARS && selected.length > 0) {
      break;
    }
    selected.push({
      chunkId: row.chunk_id,
      documentId: row.document_id,
      documentTitle: row.document_title,
      versionId: row.version_id,
      versionNumber: row.version_number,
      chunkIndex: row.chunk_index,
      content: row.content,
      pageNumber: row.page_number,
      metadata: row.metadata ?? {},
      similarity: row.similarity,
    });
    totalChars += row.content.length;
  }

  return selected;
}
