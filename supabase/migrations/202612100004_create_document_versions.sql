-- Create public.document_versions table tracking immutable uploaded PDF versions
CREATE TABLE IF NOT EXISTS public.document_versions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  version_number INTEGER NOT NULL CHECK (version_number > 0),
  storage_path TEXT NOT NULL,
  original_filename TEXT NOT NULL,
  file_size BIGINT CHECK (file_size IS NULL OR file_size > 0),
  mime_type TEXT,
  processing_status TEXT NOT NULL DEFAULT 'pending'
    CHECK (processing_status IN ('pending', 'processing', 'completed', 'failed')),
  error_message TEXT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  activated_at TIMESTAMPTZ NULL,
  CONSTRAINT document_versions_doc_version_unique UNIQUE (document_id, version_number),
  -- Supports composite FKs from documents and document_chunks
  CONSTRAINT document_versions_id_document_id_key UNIQUE (id, document_id)
);

-- Enforce that documents.active_version_id always references a version of the SAME document
ALTER TABLE public.documents
  ADD CONSTRAINT documents_active_version_same_doc_fkey
  FOREIGN KEY (active_version_id, id)
  REFERENCES public.document_versions(id, document_id)
  ON DELETE SET NULL (active_version_id);
