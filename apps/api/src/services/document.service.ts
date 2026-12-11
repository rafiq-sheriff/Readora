import { randomUUID } from 'node:crypto';
import path from 'node:path';
import { logger } from '../config/logger.js';
import { createUserSupabaseClient, supabaseAdmin } from '../config/supabase.js';
import type { PaginatedResult } from '../types/api.types.js';
import type {
  DocumentRow,
  DocumentVersionRow,
  DocumentWithActiveVersion,
} from '../types/database.types.js';
import { AppError } from '../utils/app-error.js';
import type { ListDocumentsQuery } from '../validators/document.validator.js';
import {
  clearDocumentDeleting,
  isDocumentProcessing,
  markDocumentDeleting,
  processDocumentVersion,
  type ProcessVersionResult,
} from './documents/ingestion.service.js';

const STORAGE_BUCKET = 'readora-documents';
const PDF_MAGIC_HEADER = '%PDF-';

function sanitizeFilename(originalName: string): string {
  const base = path.basename(originalName).replace(/[^a-zA-Z0-9._-]/g, '_');
  const trimmed = base.replace(/^_+/, '') || 'document.pdf';
  return trimmed.toLowerCase().endsWith('.pdf') ? trimmed : `${trimmed}.pdf`;
}

function assertValidPdfBuffer(file: Express.Multer.File | undefined): asserts file is Express.Multer.File {
  if (!file) {
    throw AppError.badRequest('A PDF file is required in the "file" field', 'MISSING_FILE');
  }

  const hasPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
  const hasPdfMime = file.mimetype === 'application/pdf';
  const header = file.buffer.subarray(0, 5).toString('ascii');

  if (!hasPdfExt || !hasPdfMime || header !== PDF_MAGIC_HEADER) {
    throw new AppError(
      415,
      'UNSUPPORTED_MEDIA_TYPE',
      'Only valid PDF documents (.pdf) are supported',
    );
  }
}

export async function listDocuments(
  userId: string,
  accessToken: string,
  query: ListDocumentsQuery,
): Promise<PaginatedResult<DocumentWithActiveVersion>> {
  const supabase = createUserSupabaseClient(accessToken);
  const { page, limit, status } = query;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let builder = supabase
    .from('documents')
    .select(
      `id, user_id, title, description, active_version_id, processing_status, created_at, updated_at,
       document_versions!document_versions_document_id_fkey(
         id, document_id, version_number, storage_path, original_filename, file_size, mime_type, processing_status, error_message, created_at, activated_at
       )`,
      { count: 'exact' },
    )
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (status) {
    builder = builder.eq('processing_status', status);
  }

  const { data, count, error } = await builder;

  if (error) {
    throw AppError.internal('Failed to fetch documents', 'DATABASE_ERROR');
  }

  type RawDoc = DocumentRow & { document_versions?: DocumentVersionRow[] };
  const items: DocumentWithActiveVersion[] = ((data as RawDoc[]) ?? []).map((row) => {
    const versions = Array.isArray(row.document_versions) ? row.document_versions : [];
    const sorted = [...versions].sort((a, b) => b.version_number - a.version_number);
    const activeVersion =
      (row.active_version_id
        ? sorted.find((v) => v.id === row.active_version_id) ?? null
        : null);
    const latestVersion = sorted[0] ?? null;

    return {
      id: row.id,
      user_id: row.user_id,
      title: row.title,
      description: row.description,
      active_version_id: row.active_version_id,
      processing_status: row.processing_status,
      created_at: row.created_at,
      updated_at: row.updated_at,
      active_version: activeVersion,
      latest_version: latestVersion,
      versions: sorted,
    };
  });

  const total = count ?? 0;

  return {
    items,
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export async function getDocumentById(
  userId: string,
  accessToken: string,
  documentId: string,
): Promise<DocumentWithActiveVersion> {
  const supabase = createUserSupabaseClient(accessToken);

  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select(
      'id, user_id, title, description, active_version_id, processing_status, created_at, updated_at',
    )
    .eq('id', documentId)
    .eq('user_id', userId)
    .maybeSingle<DocumentRow>();

  if (docError) {
    throw AppError.internal('Failed to fetch document', 'DATABASE_ERROR');
  }

  if (!doc) {
    throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
  }

  const { data: versions, error: versionError } = await supabase
    .from('document_versions')
    .select(
      'id, document_id, version_number, storage_path, original_filename, file_size, mime_type, processing_status, error_message, created_at, activated_at',
    )
    .eq('document_id', doc.id)
    .order('version_number', { ascending: false });

  if (versionError) {
    throw AppError.internal('Failed to fetch document versions', 'DATABASE_ERROR');
  }

  const versionList = (versions as DocumentVersionRow[]) ?? [];
  const activeVersion = doc.active_version_id
    ? versionList.find((v) => v.id === doc.active_version_id) ?? null
    : null;

  return {
    ...doc,
    active_version: activeVersion,
    latest_version: versionList[0] ?? null,
    versions: versionList,
  };
}

export async function uploadDocument(
  userId: string,
  accessToken: string,
  file: Express.Multer.File | undefined,
  metadata: { title?: string; description?: string },
): Promise<{
  document: DocumentWithActiveVersion;
  version: DocumentVersionRow;
  processing: ProcessVersionResult;
}> {
  assertValidPdfBuffer(file);

  const safeFilename = sanitizeFilename(file.originalname);
  const documentId = randomUUID();
  const versionId = randomUUID();
  const storagePath = `${userId}/${documentId}/${versionId}/${safeFilename}`;
  const docTitle = metadata.title?.trim() || safeFilename.replace(/\.pdf$/i, '');

  // 1. Upload PDF to private Supabase Storage bucket
  const { error: storageError } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: 'application/pdf',
      upsert: false,
    });

  if (storageError) {
    throw AppError.internal('Failed to store uploaded PDF in private storage', 'STORAGE_UPLOAD_FAILED');
  }

  const supabase = createUserSupabaseClient(accessToken);

  // 2. Create logical document record
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .insert({
      id: documentId,
      user_id: userId,
      title: docTitle,
      description: metadata.description ?? null,
      processing_status: 'pending',
    })
    .select(
      'id, user_id, title, description, active_version_id, processing_status, created_at, updated_at',
    )
    .single<DocumentRow>();

  if (docError || !doc) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([storagePath]);
    throw AppError.internal('Failed to create document record', 'DATABASE_ERROR');
  }

  // 3. Create v1 document_versions record
  const { data: version, error: versionError } = await supabase
    .from('document_versions')
    .insert({
      id: versionId,
      document_id: documentId,
      version_number: 1,
      storage_path: storagePath,
      original_filename: safeFilename,
      file_size: file.size,
      mime_type: file.mimetype,
      processing_status: 'pending',
    })
    .select(
      'id, document_id, version_number, storage_path, original_filename, file_size, mime_type, processing_status, error_message, created_at, activated_at',
    )
    .single<DocumentVersionRow>();

  if (versionError || !version) {
    await supabase.from('documents').delete().eq('id', documentId).eq('user_id', userId);
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([storagePath]);
    throw AppError.internal('Failed to create document version record', 'DATABASE_ERROR');
  }

  // 4. Extract text, chunk, embed locally, and persist vectors in pgvector
  const processing = await processDocumentVersion({
    userId,
    documentId,
    versionId,
    storagePath,
    pdfBuffer: file.buffer,
  });

  const updatedDoc = await getDocumentById(userId, accessToken, documentId);

  return {
    document: updatedDoc,
    version: updatedDoc.active_version ?? version,
    processing,
  };
}

export async function uploadDocumentVersion(
  userId: string,
  accessToken: string,
  documentId: string,
  file: Express.Multer.File | undefined,
): Promise<{
  document: DocumentWithActiveVersion;
  version: DocumentVersionRow;
  processing: ProcessVersionResult;
}> {
  assertValidPdfBuffer(file);

  const supabase = createUserSupabaseClient(accessToken);

  // 1. Verify ownership
  const { data: doc, error: docErr } = await supabase
    .from('documents')
    .select('id')
    .eq('id', documentId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string }>();

  if (docErr) {
    throw AppError.internal('Failed to verify document ownership', 'DATABASE_ERROR');
  }
  if (!doc) {
    throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
  }

  // 2. Determine next version number
  const { data: existingVersions, error: verListErr } = await supabase
    .from('document_versions')
    .select('version_number')
    .eq('document_id', documentId)
    .order('version_number', { ascending: false })
    .limit(1);

  if (verListErr) {
    throw AppError.internal('Failed to inspect existing document versions', 'DATABASE_ERROR');
  }

  const nextVersionNumber = ((existingVersions?.[0] as { version_number: number } | undefined)?.version_number ?? 0) + 1;
  const safeFilename = sanitizeFilename(file.originalname);
  const versionId = randomUUID();
  const storagePath = `${userId}/${documentId}/${versionId}/${safeFilename}`;

  // 3. Store new version PDF privately
  const { error: storageError } = await supabaseAdmin.storage
    .from(STORAGE_BUCKET)
    .upload(storagePath, file.buffer, {
      contentType: 'application/pdf',
      upsert: false,
    });

  if (storageError) {
    throw AppError.internal('Failed to store new document version', 'STORAGE_UPLOAD_FAILED');
  }

  // 4. Create new document_versions row
  const { data: version, error: insertVerErr } = await supabase
    .from('document_versions')
    .insert({
      id: versionId,
      document_id: documentId,
      version_number: nextVersionNumber,
      storage_path: storagePath,
      original_filename: safeFilename,
      file_size: file.size,
      mime_type: file.mimetype,
      processing_status: 'pending',
    })
    .select(
      'id, document_id, version_number, storage_path, original_filename, file_size, mime_type, processing_status, error_message, created_at, activated_at',
    )
    .single<DocumentVersionRow>();

  if (insertVerErr || !version) {
    await supabaseAdmin.storage.from(STORAGE_BUCKET).remove([storagePath]);
    throw AppError.internal('Failed to create document version record', 'DATABASE_ERROR');
  }

  // 5. Process & activate only if all steps succeed
  const processing = await processDocumentVersion({
    userId,
    documentId,
    versionId,
    storagePath,
    pdfBuffer: file.buffer,
  });

  const updatedDoc = await getDocumentById(userId, accessToken, documentId);

  return {
    document: updatedDoc,
    version: updatedDoc.active_version ?? version,
    processing,
  };
}

export async function retryDocumentProcessing(
  userId: string,
  accessToken: string,
  documentId: string,
): Promise<{
  document: DocumentWithActiveVersion;
  processing: ProcessVersionResult;
}> {
  const supabase = createUserSupabaseClient(accessToken);

  const { data: doc, error: docErr } = await supabase
    .from('documents')
    .select('id')
    .eq('id', documentId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string }>();

  if (docErr) {
    throw AppError.internal('Failed to verify document ownership', 'DATABASE_ERROR');
  }
  if (!doc) {
    throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
  }

  if (isDocumentProcessing(documentId)) {
    throw AppError.conflict(
      'This document is already being processed. Please wait until processing finishes.',
      'PROCESSING_IN_PROGRESS',
    );
  }

  const { data: failedVersion, error: verErr } = await supabase
    .from('document_versions')
    .select('id, storage_path, processing_status')
    .eq('document_id', documentId)
    .eq('processing_status', 'failed')
    .order('version_number', { ascending: false })
    .limit(1)
    .maybeSingle<{ id: string; storage_path: string; processing_status: string }>();

  if (verErr) {
    throw AppError.internal('Failed to locate failed document version', 'DATABASE_ERROR');
  }
  if (!failedVersion) {
    throw AppError.badRequest('No failed version available to retry', 'NO_FAILED_VERSION');
  }

  const processing = await processDocumentVersion({
    userId,
    documentId,
    versionId: failedVersion.id,
    storagePath: failedVersion.storage_path,
  });

  const updatedDoc = await getDocumentById(userId, accessToken, documentId);
  return { document: updatedDoc, processing };
}

async function removeStoragePathsWithRetry(paths: string[]): Promise<{ error: Error | null }> {
  if (paths.length === 0) return { error: null };

  const firstAttempt = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove(paths);
  if (!firstAttempt.error) return { error: null };

  // One brief retry for transient Supabase Storage errors
  const secondAttempt = await supabaseAdmin.storage.from(STORAGE_BUCKET).remove(paths);
  return { error: secondAttempt.error ? new Error(secondAttempt.error.message) : null };
}

export async function deleteDocument(
  userId: string,
  accessToken: string,
  documentId: string,
): Promise<void> {
  const supabase = createUserSupabaseClient(accessToken);

  // 1. Verify document ownership
  const { data: doc, error: docError } = await supabase
    .from('documents')
    .select('id')
    .eq('id', documentId)
    .eq('user_id', userId)
    .maybeSingle<{ id: string }>();

  if (docError) {
    throw AppError.internal('Failed to verify document ownership', 'DATABASE_ERROR');
  }

  if (!doc) {
    throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
  }

  markDocumentDeleting(documentId);

  try {
    // 2. Collect all storage paths across all versions of this document
    const { data: versions, error: versionsError } = await supabase
      .from('document_versions')
      .select('storage_path')
      .eq('document_id', documentId);

    if (versionsError) {
      throw AppError.internal('Failed to inspect document versions for deletion', 'DATABASE_ERROR');
    }

    const paths = Array.from(
      new Set(
        ((versions as Array<{ storage_path: string }>) ?? [])
          .map((v) => v.storage_path)
          .filter(Boolean),
      ),
    );

    // 3. Remove Storage objects first so DB deletion never leaves orphaned files
    if (paths.length > 0) {
      const { error: removeError } = await removeStoragePathsWithRetry(paths);

      if (removeError) {
        logger.error(
          { documentId, userId, pathCount: paths.length, err: removeError.message },
          'Failed to remove document storage objects during deletion',
        );
        throw AppError.internal(
          'Failed to remove document files from private storage. Please retry deletion.',
          'STORAGE_DELETE_FAILED',
        );
      }
    }

    // 4. Delete logical document (cascades to document_versions & document_chunks)
    const { data: deletedRow, error: deleteError } = await supabase
      .from('documents')
      .delete()
      .eq('id', documentId)
      .eq('user_id', userId)
      .select('id')
      .maybeSingle<{ id: string }>();

    if (deleteError) {
      logger.error(
        { documentId, userId, err: deleteError.message },
        'Failed to delete document record from database',
      );
      throw AppError.internal('Failed to delete document record', 'DATABASE_ERROR');
    }

    if (!deletedRow) {
      throw AppError.notFound('Document not found', 'DOCUMENT_NOT_FOUND');
    }

    logger.info(
      { documentId, userId, removedStorageFiles: paths.length },
      'Document permanently deleted from database and storage',
    );
  } finally {
    clearDocumentDeleting(documentId);
  }
}
