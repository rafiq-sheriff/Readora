-- Relational B-tree indexes for common access paths
CREATE INDEX IF NOT EXISTS documents_user_id_idx
  ON public.documents (user_id);

CREATE INDEX IF NOT EXISTS documents_processing_status_idx
  ON public.documents (processing_status);

CREATE INDEX IF NOT EXISTS documents_active_version_id_idx
  ON public.documents (active_version_id);

CREATE INDEX IF NOT EXISTS document_versions_document_id_idx
  ON public.document_versions (document_id);

CREATE INDEX IF NOT EXISTS document_chunks_user_id_idx
  ON public.document_chunks (user_id);

CREATE INDEX IF NOT EXISTS document_chunks_document_id_idx
  ON public.document_chunks (document_id);

CREATE INDEX IF NOT EXISTS document_chunks_version_id_idx
  ON public.document_chunks (version_id);

CREATE INDEX IF NOT EXISTS conversations_user_id_idx
  ON public.conversations (user_id);

CREATE INDEX IF NOT EXISTS messages_conversation_id_idx
  ON public.messages (conversation_id);

CREATE INDEX IF NOT EXISTS messages_user_id_idx
  ON public.messages (user_id);

-- HNSW cosine similarity index for 384-dimensional embeddings
CREATE INDEX IF NOT EXISTS document_chunks_embedding_hnsw_idx
  ON public.document_chunks
  USING hnsw (embedding extensions.vector_cosine_ops);

-- Secure similarity search RPC:
-- - SECURITY INVOKER so RLS is enforced
-- - Always scopes to (SELECT auth.uid()) — never accepts an arbitrary user_id
-- - Restricts retrieval to active, completed document versions only
CREATE OR REPLACE FUNCTION public.match_document_chunks(
  query_embedding extensions.vector(384),
  match_count INTEGER DEFAULT 5,
  match_threshold FLOAT DEFAULT 0.3,
  filter_document_ids UUID[] DEFAULT NULL
)
RETURNS TABLE (
  chunk_id UUID,
  document_id UUID,
  document_title TEXT,
  version_id UUID,
  version_number INTEGER,
  chunk_index INTEGER,
  content TEXT,
  page_number INTEGER,
  metadata JSONB,
  similarity FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
  SELECT
    dc.id AS chunk_id,
    dc.document_id,
    d.title AS document_title,
    dc.version_id,
    dv.version_number,
    dc.chunk_index,
    dc.content,
    dc.page_number,
    dc.metadata,
    1 - (dc.embedding <=> query_embedding) AS similarity
  FROM public.document_chunks dc
  INNER JOIN public.documents d
    ON d.id = dc.document_id
   AND d.active_version_id = dc.version_id
  INNER JOIN public.document_versions dv
    ON dv.id = dc.version_id
  WHERE dc.user_id = (SELECT auth.uid())
    AND d.user_id = (SELECT auth.uid())
    AND dv.processing_status = 'completed'
    AND (filter_document_ids IS NULL OR dc.document_id = ANY(filter_document_ids))
    AND (1 - (dc.embedding <=> query_embedding)) >= match_threshold
  ORDER BY dc.embedding <=> query_embedding ASC
  LIMIT LEAST(GREATEST(match_count, 1), 20);
$$;

REVOKE ALL ON FUNCTION public.match_document_chunks(extensions.vector(384), INTEGER, FLOAT, UUID[]) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.match_document_chunks(extensions.vector(384), INTEGER, FLOAT, UUID[]) TO authenticated;
