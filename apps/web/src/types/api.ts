export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type MessageRole = 'user' | 'assistant';

export interface ApiSuccessResponse<T> {
  success: true;
  message: string;
  data: T;
  requestId: string;
}

export interface ApiErrorDetail {
  field?: string;
  message: string;
}

export interface ApiErrorResponse {
  success: false;
  message: string;
  error: {
    code: string;
    details?: ApiErrorDetail[];
  };
  requestId: string;
}

export interface PaginationMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResult<T> {
  items: T[];
  pagination: PaginationMeta;
}

export interface Profile {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentVersion {
  id: string;
  document_id: string;
  version_number: number;
  storage_path: string;
  original_filename: string;
  file_size: number | null;
  mime_type: string | null;
  processing_status: ProcessingStatus;
  error_message: string | null;
  created_at: string;
  activated_at: string | null;
}

export interface DocumentItem {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  active_version_id: string | null;
  processing_status: ProcessingStatus;
  created_at: string;
  updated_at: string;
  active_version?: DocumentVersion | null;
  latest_version?: DocumentVersion | null;
  versions?: DocumentVersion[];
}

export interface Conversation {
  id: string;
  user_id: string;
  title: string | null;
  created_at: string;
  updated_at: string;
}

export interface MessageCitation {
  documentId: string;
  documentTitle?: string;
  versionId: string;
  versionNumber?: number;
  pageNumber: number | null;
  chunkId?: string;
  chunkIndex?: number;
  excerpt?: string;
}

export interface ChatMessage {
  id: string;
  conversation_id: string;
  user_id: string;
  role: MessageRole;
  content: string;
  citations: MessageCitation[];
  created_at: string;
  isDemo?: boolean;
}
