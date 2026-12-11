import { apiRequest } from '@/lib/api/client';
import type {
  DocumentItem,
  DocumentVersion,
  PaginatedResult,
  ProcessingStatus,
} from '@/types/api';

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

export async function uploadDocumentFile(
  file: File,
  metadata?: { title?: string; description?: string },
): Promise<{
  document: DocumentItem;
  version: DocumentVersion;
  processing?: { totalPages: number; chunkCount: number };
}> {
  const formData = new FormData();
  formData.append('file', file);
  if (metadata?.title) formData.append('title', metadata.title);
  if (metadata?.description) formData.append('description', metadata.description);

  return apiRequest<{
    document: DocumentItem;
    version: DocumentVersion;
    processing?: { totalPages: number; chunkCount: number };
  }>(
    '/api/documents/upload',
    {
      method: 'POST',
      body: formData,
    },
  );
}

export async function deleteDocumentById(documentId: string): Promise<void> {
  await apiRequest<{ deleted: boolean; documentId: string }>(`/api/documents/${documentId}`, {
    method: 'DELETE',
  });
}

export async function retryDocumentById(documentId: string): Promise<DocumentItem> {
  const data = await apiRequest<{ document: DocumentItem }>(`/api/documents/${documentId}/retry`, {
    method: 'POST',
  });
  return data.document;
}

export async function uploadDocumentVersion(
  documentId: string,
  file: File,
): Promise<{
  document: DocumentItem;
  version: DocumentVersion;
  processing?: { totalPages: number; chunkCount: number };
}> {
  const formData = new FormData();
  formData.append('file', file);

  return apiRequest<{
    document: DocumentItem;
    version: DocumentVersion;
    processing?: { totalPages: number; chunkCount: number };
  }>(`/api/documents/${documentId}/versions`, {
    method: 'POST',
    body: formData,
  });
}
