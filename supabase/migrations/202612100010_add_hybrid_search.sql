-- Add generated English full-text search tsvector column and GIN index on document_chunks
ALTER TABLE public.document_chunks
  ADD COLUMN IF NOT EXISTS content_tsv tsvector
  GENERATED ALWAYS AS (to_tsvector('english', COALESCE(content, ''))) STORED;

CREATE INDEX IF NOT EXISTS document_chunks_content_tsv_gin_idx
  ON public.document_chunks
  USING gin (content_tsv);

-- Hybrid vector + keyword search RPC using Reciprocal Rank Fusion (RRF):
-- - SECURITY INVOKER so RLS is enforced
-- - Scopes strictly to (SELECT auth.uid()), active_version_id, and completed versions
-- - Combines pgvector cosine similarity with English-stemmed OR full-text ranking
CREATE OR REPLACE FUNCTION public.hybrid_match_document_chunks(
  query_embedding extensions.vector(384),
  query_text TEXT,
  match_count INTEGER DEFAULT 5,
  similarity_threshold FLOAT DEFAULT 0.20,
  filter_document_ids UUID[] DEFAULT NULL,
  rrf_k INTEGER DEFAULT 60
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
  similarity FLOAT,
  keyword_rank FLOAT,
  rrf_score FLOAT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public, extensions
AS $$
  WITH sanitized_limit AS (
    SELECT LEAST(GREATEST(match_count, 1), 20) AS lim
  ),
  raw_lexemes AS (
    SELECT DISTINCT lexeme
    FROM unnest(tsvector_to_array(to_tsvector('english', COALESCE(query_text, '')))) AS lexeme
    WHERE length(lexeme) > 1
  ),
  or_tsquery AS (
    SELECT CASE
      WHEN count(*) = 0 THEN NULL::tsquery
      ELSE to_tsquery('simple', string_agg(quote_literal(lexeme), ' | '))
    END AS q
    FROM raw_lexemes
  ),
  eligible_chunks AS (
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
      1 - (dc.embedding <=> query_embedding) AS similarity,
      dc.embedding <=> query_embedding AS cosine_dist,
      dc.content_tsv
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
  ),
  vector_ranked AS (
    SELECT
      ec.*,
      row_number() OVER (ORDER BY ec.cosine_dist ASC) AS v_rank
    FROM eligible_chunks ec
    WHERE ec.similarity >= similarity_threshold
    ORDER BY ec.cosine_dist ASC
    LIMIT (SELECT lim * 3 FROM sanitized_limit)
  ),
  keyword_ranked AS (
    SELECT
      ec.*,
      ts_rank_cd(ec.content_tsv, oq.q)::FLOAT AS kw_score,
      row_number() OVER (ORDER BY ts_rank_cd(ec.content_tsv, oq.q) DESC, ec.cosine_dist ASC) AS k_rank
    FROM eligible_chunks ec
    CROSS JOIN or_tsquery oq
    WHERE oq.q IS NOT NULL
      AND ec.content_tsv @@ oq.q
    ORDER BY kw_score DESC, ec.cosine_dist ASC
    LIMIT (SELECT lim * 3 FROM sanitized_limit)
  ),
  combined AS (
    SELECT
      COALESCE(v.chunk_id, k.chunk_id) AS chunk_id,
      COALESCE(v.document_id, k.document_id) AS document_id,
      COALESCE(v.document_title, k.document_title) AS document_title,
      COALESCE(v.version_id, k.version_id) AS version_id,
      COALESCE(v.version_number, k.version_number) AS version_number,
      COALESCE(v.chunk_index, k.chunk_index) AS chunk_index,
      COALESCE(v.content, k.content) AS content,
      COALESCE(v.page_number, k.page_number) AS page_number,
      COALESCE(v.metadata, k.metadata) AS metadata,
      COALESCE(v.similarity, k.similarity) AS similarity,
      COALESCE(k.kw_score, 0.0)::FLOAT AS keyword_rank,
      (
        COALESCE(1.0 / (rrf_k + v.v_rank), 0.0) +
        COALESCE(1.0 / (rrf_k + k.k_rank), 0.0)
      )::FLOAT AS rrf_score
    FROM vector_ranked v
    FULL OUTER JOIN keyword_ranked k
      ON v.chunk_id = k.chunk_id
  )
  SELECT
    c.chunk_id,
    c.document_id,
    c.document_title,
    c.version_id,
    c.version_number,
    c.chunk_index,
    c.content,
    c.page_number,
    c.metadata,
    c.similarity,
    c.keyword_rank,
    c.rrf_score
  FROM combined c
  ORDER BY c.rrf_score DESC, c.similarity DESC
  LIMIT (SELECT lim FROM sanitized_limit);
$$;

REVOKE ALL ON FUNCTION public.hybrid_match_document_chunks(extensions.vector(384), TEXT, INTEGER, FLOAT, UUID[], INTEGER) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.hybrid_match_document_chunks(extensions.vector(384), TEXT, INTEGER, FLOAT, UUID[], INTEGER) TO authenticated;
