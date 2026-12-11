export type ProcessingStatus = 'pending' | 'processing' | 'completed' | 'failed';
export type MessageRole = 'user' | 'assistant';

export interface ProfileRow {
  id: string;
  email: string | null;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface DocumentRow {
  id: string;
  user_id: string;
  title: string;
  description: string | null;
  active_version_id: string | null;
  processing_status: ProcessingStatus;
  created_at: string;
  updated_at: string;
}

export interface DocumentVersionRow {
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

export interface DocumentWithActiveVersion extends DocumentRow {
  active_version: DocumentVersionRow | null;
  latest_version?: DocumentVersionRow | null;
  versions?: DocumentVersionRow[];
}

export interface ConversationRow {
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

export interface MessageRow {
  id: string;
  conversation_id: string;
  user_id: string;
  role: MessageRole;
  content: string;
  citations: MessageCitation[];
  created_at: string;
}
