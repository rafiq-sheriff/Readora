import { apiRequest, ApiClientError } from '@/lib/api/client';
import type { DocumentItem, PaginatedResult, ProcessingStatus } from '@/types/api';

export interface FetchDocumentsParams {
  page?: number;
  limit?: number;
  status?: ProcessingStatus;
}

export async function fetchDocuments(
  params: FetchDocumentsParams = {},
): Promise<PaginatedResult<DocumentItem>> {
  const search = new URLSearchParams();
  if (params.page) search.set('page', String(params.page));
  if (params.limit) search.set('limit', String(params.limit));
  if (params.status) search.set('status', params.status);

  const qs = search.toString();
  return apiRequest<PaginatedResult<DocumentItem>>(`/api/documents${qs ? `?${qs}` : ''}`);
}

export async function fetchDocumentById(documentId: string): Promise<DocumentItem> {
  const data = await apiRequest<{ document: DocumentItem }>(`/api/documents/${documentId}`);
  return data.document;
}

/**
 * Calls POST /api/documents/upload.
 * Currently returns 501 UPLOAD_NOT_IMPLEMENTED from the Phase 3 backend;
 * callers should surface this honestly instead of faking a successful upload.
 */
export async function uploadDocumentFile(
  file: File,
  metadata?: { title?: string; description?: string },
): Promise<{ supported: boolean; message: string; document?: DocumentItem }> {
  const formData = new FormData();
  formData.append('file', file);
  if (metadata?.title) formData.append('title', metadata.title);
  if (metadata?.description) formData.append('description', metadata.description);

  try {
    const data = await apiRequest<{ document: DocumentItem }>('/api/documents/upload', {
      method: 'POST',
      body: formData,
    });
    return { supported: true, message: 'Document uploaded successfully', document: data.document };
  } catch (err) {
    if (err instanceof ApiClientError && err.isNotImplemented) {
      return {
        supported: false,
        message: err.message,
      };
    }
    throw err;
  }
}

/**
 * DELETE /api/documents/:documentId is not yet implemented on the backend.
 * Throws a clear ApiClientError so UI never fakes deletion.
 */
export async function deleteDocumentById(documentId: string): Promise<void> {
  await apiRequest<unknown>(`/api/documents/${documentId}`, {
    method: 'DELETE',
  });
}
