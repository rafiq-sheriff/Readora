-- Enable pgvector extension in the extensions schema for 384-dimensional embeddings
CREATE EXTENSION IF NOT EXISTS vector WITH SCHEMA extensions;

-- Shared trigger function to automatically maintain updated_at timestamps
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;
