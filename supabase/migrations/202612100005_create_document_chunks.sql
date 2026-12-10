-- Create public.document_chunks table storing extracted text and 384-dim embeddings
CREATE TABLE IF NOT EXISTS public.document_chunks (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  document_id UUID NOT NULL REFERENCES public.documents(id) ON DELETE CASCADE,
  version_id UUID NOT NULL REFERENCES public.document_versions(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  chunk_index INTEGER NOT NULL CHECK (chunk_index >= 0),
  content TEXT NOT NULL,
  page_number INTEGER CHECK (page_number IS NULL OR page_number > 0),
  embedding extensions.vector(384) NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::JSONB,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  CONSTRAINT document_chunks_version_chunk_unique UNIQUE (version_id, chunk_index),
  -- Guarantee version_id belongs to document_id
  CONSTRAINT document_chunks_version_document_fkey
    FOREIGN KEY (version_id, document_id)
    REFERENCES public.document_versions(id, document_id)
    ON DELETE CASCADE,
  -- Guarantee user_id matches the owning document's user_id
  CONSTRAINT document_chunks_document_user_fkey
    FOREIGN KEY (document_id, user_id)
    REFERENCES public.documents(id, user_id)
    ON DELETE CASCADE
);
