import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { createUserSupabaseClient } from '../../config/supabase.js';
import { AppError } from '../../utils/app-error.js';
import { formatPgVector, generateEmbedding } from '../embeddings/embedding.service.js';
import { rewriteRetrievalQuery } from './query-rewriter.service.js';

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
  keywordRank?: number;
  rrfScore?: number;
}

interface RawHybridMatchRow {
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
  keyword_rank: number;
  rrf_score: number;
}

export interface RetrieveChunksInput {
  userId: string;
  accessToken: string;
  question: string;
  resolvedQuestion?: string;
  documentIds?: string[];
  versionId?: string;
  topK?: number;
  similarityThreshold?: number;
}

// Minimum semantic floor even when a keyword match exists, to prevent off-topic keyword noise
const MIN_HYBRID_SEMANTIC_FLOOR = 0.12;

function computeCoreTermOverlapRatio(content: string, coreTerms: string[]): number {
  const meaningful = coreTerms
    .map((t) => t.toLowerCase())
    .filter((t) => t.length >= 2);
  if (meaningful.length === 0) return 0;

  const lower = content.toLowerCase();
  let hits = 0;
  for (const term of meaningful) {
    if (lower.includes(term)) hits += 1;
  }
  return hits / meaningful.length;
}

export async function retrieveRelevantChunks(
  input: RetrieveChunksInput,
): Promise<RetrievedChunk[]> {
  const { userId, accessToken, question, documentIds, versionId } = input;
  const supabase = createUserSupabaseClient(accessToken);
  let effectiveDocumentIds = documentIds;

  if (versionId) {
    if (documentIds && documentIds.length > 1) {
      throw AppError.badRequest(
        'versionId can only be used with a single document',
        'INVALID_VERSION_SCOPE',
      );
    }

    const { data: ver, error: verErr } = await supabase
      .from('document_versions')
      .select('id, document_id, processing_status, documents!inner(id, user_id)')
      .eq('id', versionId)
      .eq('documents.user_id', userId)
      .maybeSingle<{
        id: string;
        document_id: string;
        processing_status: string;
      }>();

    if (verErr) {
      throw AppError.internal('Failed to verify selected document version', 'DATABASE_ERROR');
    }

    if (!ver || (documentIds && documentIds.length === 1 && ver.document_id !== documentIds[0])) {
      throw AppError.notFound('Selected document version was not found', 'VERSION_NOT_FOUND');
    }

    if (ver.processing_status === 'pending' || ver.processing_status === 'processing') {
      throw AppError.conflict(
        'Selected document version is still processing. Please wait until processing completes.',
        'DOCUMENT_STILL_PROCESSING',
      );
    }

    if (ver.processing_status !== 'completed') {
      throw AppError.badRequest(
        'Selected document version failed processing and cannot be queried.',
        'VERSION_NOT_READY',
      );
    }

    effectiveDocumentIds = [ver.document_id];
  } else if (documentIds && documentIds.length > 0) {
    const { data: docs, error: docErr } = await supabase
      .from('documents')
      .select('id, processing_status, active_version_id')
      .in('id', documentIds)
      .eq('user_id', userId);

    if (docErr) {
      throw AppError.internal('Failed to verify selected documents', 'DATABASE_ERROR');
    }

    const foundDocs =
      (docs as Array<{
        id: string;
        processing_status: string;
        active_version_id: string | null;
      }>) ?? [];

    if (foundDocs.length !== documentIds.length) {
      throw AppError.notFound('One or more selected documents were not found', 'DOCUMENT_NOT_FOUND');
    }

    const stillProcessing = foundDocs.some(
      (d) =>
        !d.active_version_id &&
        (d.processing_status === 'pending' || d.processing_status === 'processing'),
    );
    if (stillProcessing) {
      throw AppError.conflict(
        'Selected document is still processing. Please wait until processing completes.',
        'DOCUMENT_STILL_PROCESSING',
      );
    }
  }

  const rewritten = rewriteRetrievalQuery(question, input.resolvedQuestion);
  const queryVector = await generateEmbedding(rewritten.embeddingQuery);
  const similarityThreshold = input.similarityThreshold ?? env.SIMILARITY_THRESHOLD;
  const matchCount = input.topK ?? env.RETRIEVAL_TOP_K;

  const { data, error } = await supabase.rpc('hybrid_match_document_chunks', {
    query_embedding: formatPgVector(queryVector),
    query_text: rewritten.keywordQuery,
    match_count: matchCount,
    similarity_threshold: similarityThreshold,
    filter_document_ids:
      effectiveDocumentIds && effectiveDocumentIds.length > 0 ? effectiveDocumentIds : null,
    rrf_k: 60,
    filter_version_id: versionId ?? null,
  });

  if (error) {
    throw AppError.internal('Failed to search document vectors', 'VECTOR_SEARCH_FAILED');
  }

  const rows = (data as RawHybridMatchRow[]) ?? [];
  const filteredRows = rows
    .filter((row) => {
      if (versionId && row.version_id !== versionId) {
        return false;
      }
      if (
        effectiveDocumentIds &&
        effectiveDocumentIds.length > 0 &&
        !effectiveDocumentIds.includes(row.document_id)
      ) {
        return false;
      }
      const passesVector = row.similarity >= similarityThreshold;
      const passesHybridKeyword =
        row.keyword_rank > 0 && row.similarity >= MIN_HYBRID_SEMANTIC_FLOOR;
      return passesVector || passesHybridKeyword;
    })
    .sort((a, b) => {
      const aOverlap = computeCoreTermOverlapRatio(
        `${a.document_title} ${a.content}`,
        rewritten.coreTerms,
      );
      const bOverlap = computeCoreTermOverlapRatio(
        `${b.document_title} ${b.content}`,
        rewritten.coreTerms,
      );
      const aScore = (a.rrf_score ?? 0) + aOverlap * 0.015;
      const bScore = (b.rrf_score ?? 0) + bOverlap * 0.015;
      if (bScore !== aScore) return bScore - aScore;
      return b.similarity - a.similarity;
    });

  const selected: RetrievedChunk[] = [];
  let totalChars = 0;

  for (const row of filteredRows) {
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
      keywordRank: row.keyword_rank,
      rrfScore: row.rrf_score,
    });
    totalChars += row.content.length;
  }

  logger.info(
    {
      originalQuestionLength: question.length,
      resolvedQuestionLength: rewritten.resolvedQuestion.length,
      matchedIntents: rewritten.matchedIntentLabels,
      rewrittenKeywordQuery: rewritten.keywordQuery,
      retrievedCount: selected.length,
      chunks: selected.map((c) => ({
        chunkId: c.chunkId,
        versionId: c.versionId,
        pageNumber: c.pageNumber,
        similarity: Number(c.similarity.toFixed(4)),
        keywordRank: Number((c.keywordRank ?? 0).toFixed(4)),
        rrfScore: Number((c.rrfScore ?? 0).toFixed(5)),
      })),
    },
    'Hybrid RAG retrieval completed',
  );

  return selected;
}
