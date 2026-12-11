import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { supabaseAdmin } from '../../config/supabase.js';
import { AppError } from '../../utils/app-error.js';
import { formatPgVector, generateEmbeddings } from '../embeddings/embedding.service.js';
import { chunkExtractedPages } from './chunker.service.js';
import { extractPdfPages } from './pdf-extractor.service.js';

const STORAGE_BUCKET = 'readora-documents';
const CHUNK_INSERT_BATCH_SIZE = 50;

export interface ProcessVersionInput {
  userId: string;
  documentId: string;
  versionId: string;
  storagePath: string;
  pdfBuffer?: Buffer;
}

export interface ProcessVersionResult {
  totalPages: number;
  chunkCount: number;
}

const activeVersionLocks = new Set<string>();
const activeDocumentLocks = new Set<string>();
const deletingDocumentIds = new Set<string>();

export function markDocumentDeleting(documentId: string): void {
  deletingDocumentIds.add(documentId);
}

export function clearDocumentDeleting(documentId: string): void {
  deletingDocumentIds.delete(documentId);
}

export function isDocumentDeleting(documentId: string): boolean {
  return deletingDocumentIds.has(documentId);
}

export function isDocumentProcessing(documentId: string): boolean {
  return activeDocumentLocks.has(documentId);
}

async function assertDocumentStillActive(documentId: string, userId: string): Promise<void> {
  if (isDocumentDeleting(documentId)) {
    throw AppError.notFound('Document was deleted during processing', 'DOCUMENT_DELETED');
  }

  const { data: existingDoc, error } = await supabaseAdmin
    .from('documents')
    .select('id')
    .eq('id', documentId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string }>();

  if (error || !existingDoc) {
    throw AppError.notFound('Document was deleted during processing', 'DOCUMENT_DELETED');
  }
}

export async function processDocumentVersion(
  input: ProcessVersionInput,
): Promise<ProcessVersionResult> {
  const { userId, documentId, versionId, storagePath } = input;

  if (isDocumentDeleting(documentId)) {
    throw AppError.notFound('Document is being deleted', 'DOCUMENT_DELETED');
  }

  if (activeVersionLocks.has(versionId)) {
    throw AppError.conflict(
      'This document version is already being processed',
      'PROCESSING_IN_PROGRESS',
    );
  }

  activeVersionLocks.add(versionId);
  activeDocumentLocks.add(documentId);

  try {
    // 1. Verify ownership and current document state
    const { data: doc, error: docErr } = await supabaseAdmin
      .from('documents')
      .select('id, user_id, active_version_id')
      .eq('id', documentId)
      .eq('user_id', userId)
      .maybeSingle<{ id: string; user_id: string; active_version_id: string | null }>();

    if (docErr || !doc) {
      throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
    }

    const { data: version, error: verErr } = await supabaseAdmin
      .from('document_versions')
      .select('id, document_id, processing_status')
      .eq('id', versionId)
      .eq('document_id', documentId)
      .maybeSingle<{ id: string; document_id: string; processing_status: string }>();

    if (verErr || !version) {
      throw AppError.notFound('Document version not found', 'VERSION_NOT_FOUND');
    }

    if (version.processing_status === 'processing') {
      throw AppError.conflict(
        'This document version is already being processed',
        'PROCESSING_IN_PROGRESS',
      );
    }

    // 2. Transition version to processing (keep existing active_version_id untouched!)
    await supabaseAdmin
      .from('document_versions')
      .update({ processing_status: 'processing', error_message: null })
      .eq('id', versionId)
      .eq('document_id', documentId);

    if (!doc.active_version_id) {
      await supabaseAdmin
        .from('documents')
        .update({ processing_status: 'processing' })
        .eq('id', documentId)
        .eq('user_id', userId);
    }

    // 3. Load PDF buffer from private Storage if not already in memory
    let buffer = input.pdfBuffer;
    if (!buffer) {
      const { data: fileBlob, error: downloadError } = await supabaseAdmin.storage
        .from(STORAGE_BUCKET)
        .download(storagePath);

      if (downloadError || !fileBlob) {
        throw AppError.internal(
          'Failed to download PDF from private storage for processing',
          'STORAGE_DOWNLOAD_FAILED',
        );
      }

      const arrayBuf = await fileBlob.arrayBuffer();
      buffer = Buffer.from(arrayBuf);
    }

    // 4. Extract text page by page using PDF.js
    const extraction = await extractPdfPages(buffer);
    buffer = undefined;

    // 5. Split pages into overlapping chunks with page metadata
    const chunks = chunkExtractedPages(extraction.pages, {
      chunkSize: env.CHUNK_SIZE,
      overlap: env.CHUNK_OVERLAP,
    });

    if (chunks.length === 0) {
      throw new AppError(
        422,
        'EMPTY_CHUNKS',
        'No meaningful text chunks could be created from this PDF',
      );
    }

    // 6. Generate 384-dim embeddings locally in small memory-safe batches
    const embeddings = await generateEmbeddings(
      chunks.map((c) => c.content),
      4,
    );

    // 7. Verify document was not deleted mid-flight, clear prior chunks, and insert new chunks
    await assertDocumentStillActive(documentId, userId);

    const { error: cleanupErr } = await supabaseAdmin
      .from('document_chunks')
      .delete()
      .eq('version_id', versionId)
      .eq('document_id', documentId)
      .eq('user_id', userId);

    if (cleanupErr) {
      throw AppError.internal('Failed to clear previous chunks before re-indexing', 'DATABASE_ERROR');
    }

    const rowsToInsert = chunks.map((chunk, idx) => ({
      document_id: documentId,
      version_id: versionId,
      user_id: userId,
      chunk_index: chunk.chunkIndex,
      content: chunk.content,
      page_number: chunk.pageNumber,
      embedding: formatPgVector(embeddings[idx]!),
      metadata: {
        pageStart: chunk.pageStart,
        pageEnd: chunk.pageEnd,
        characterCount: chunk.characterCount,
      },
    }));

    for (let i = 0; i < rowsToInsert.length; i += CHUNK_INSERT_BATCH_SIZE) {
      await assertDocumentStillActive(documentId, userId);
      const batch = rowsToInsert.slice(i, i + CHUNK_INSERT_BATCH_SIZE);
      const { error: insertErr } = await supabaseAdmin
        .from('document_chunks')
        .insert(batch);

      if (insertErr) {
        throw AppError.internal('Failed to persist document chunks and embeddings', 'DATABASE_ERROR');
      }
    }

    // 8. Final deletion check before activating version
    await assertDocumentStillActive(documentId, userId);

    const nowIso = new Date().toISOString();
    const { error: verCompleteErr } = await supabaseAdmin
      .from('document_versions')
      .update({
        processing_status: 'completed',
        activated_at: nowIso,
        error_message: null,
      })
      .eq('id', versionId)
      .eq('document_id', documentId);

    if (verCompleteErr) {
      throw AppError.internal('Failed to mark version as completed', 'DATABASE_ERROR');
    }

    const { error: docActivateErr } = await supabaseAdmin
      .from('documents')
      .update({
        active_version_id: versionId,
        processing_status: 'completed',
      })
      .eq('id', documentId)
      .eq('user_id', userId);

    if (docActivateErr) {
      throw AppError.internal('Failed to activate new document version', 'DATABASE_ERROR');
    }

    logger.info(
      { documentId, versionId, totalPages: extraction.totalPages, chunkCount: chunks.length },
      'Document version processed and activated',
    );

    return {
      totalPages: extraction.totalPages,
      chunkCount: chunks.length,
    };
  } catch (err) {
    const isDeletedMidFlight =
      isDocumentDeleting(documentId) ||
      (err instanceof AppError && err.code === 'DOCUMENT_DELETED');

    if (isDeletedMidFlight) {
      logger.info(
        { documentId, versionId },
        'Aborted document processing because document was deleted',
      );
      await supabaseAdmin
        .from('document_chunks')
        .delete()
        .eq('version_id', versionId)
        .eq('document_id', documentId);
      throw err;
    }

    const safeMsg =
      err instanceof AppError
        ? err.message
        : 'Document processing failed due to an internal error';

    logger.error(
      { documentId, versionId, err: err instanceof Error ? err.message : String(err) },
      'Document version processing failed',
    );

    // Clean up any partial chunks inserted for the failed version
    await supabaseAdmin
      .from('document_chunks')
      .delete()
      .eq('version_id', versionId)
      .eq('document_id', documentId);

    await supabaseAdmin
      .from('document_versions')
      .update({ processing_status: 'failed', error_message: safeMsg })
      .eq('id', versionId)
      .eq('document_id', documentId);

    // Only mark parent document failed if it has NO active version yet
    const { data: currentDoc } = await supabaseAdmin
      .from('documents')
      .select('active_version_id')
      .eq('id', documentId)
      .eq('user_id', userId)
      .maybeSingle<{ active_version_id: string | null }>();

    if (currentDoc && !currentDoc.active_version_id) {
      await supabaseAdmin
        .from('documents')
        .update({ processing_status: 'failed' })
        .eq('id', documentId)
        .eq('user_id', userId);
    }

    throw err;
  } finally {
    activeVersionLocks.delete(versionId);
    activeDocumentLocks.delete(documentId);
  }
}
