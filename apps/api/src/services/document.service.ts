import { createUserSupabaseClient } from '../config/supabase.js';
import type { PaginatedResult } from '../types/api.types.js';
import type {
  DocumentRow,
  DocumentVersionRow,
  DocumentWithActiveVersion,
} from '../types/database.types.js';
import { AppError } from '../utils/app-error.js';
import type { ListDocumentsQuery } from '../validators/document.validator.js';

export async function listDocuments(
  userId: string,
  accessToken: string,
  query: ListDocumentsQuery,
): Promise<PaginatedResult<DocumentRow>> {
  const supabase = createUserSupabaseClient(accessToken);
  const { page, limit, status } = query;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  let builder = supabase
    .from('documents')
    .select(
      'id, user_id, title, description, active_version_id, processing_status, created_at, updated_at',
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

  const total = count ?? 0;

  return {
    items: (data as DocumentRow[]) ?? [],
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

  let activeVersion: DocumentVersionRow | null = null;

  if (doc.active_version_id) {
    const { data: version, error: versionError } = await supabase
      .from('document_versions')
      .select(
        'id, document_id, version_number, storage_path, original_filename, file_size, mime_type, processing_status, error_message, created_at, activated_at',
      )
      .eq('id', doc.active_version_id)
      .eq('document_id', doc.id)
      .maybeSingle<DocumentVersionRow>();

    if (versionError) {
      throw AppError.internal('Failed to fetch active document version', 'DATABASE_ERROR');
    }

    activeVersion = version;
  }

  return {
    ...doc,
    active_version: activeVersion,
  };
}
