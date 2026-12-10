# Readora RAG Pipeline Architecture

> **Status:** Implemented in `apps/api/src/services/` (`pdfjs-dist` extraction, text chunking, `@huggingface/transformers` 384-dim embeddings, Supabase `pgvector` HNSW search, `groq-sdk` grounded generation, and version isolation).

---

## 1. Ingestion Pipeline

```mermaid
flowchart TD
    A["POST /api/documents/upload (or /:documentId/versions)"] --> B["Validate JWT, PDF MIME, .pdf ext, %PDF- magic bytes, 20 MB limit"]
    B --> C["Upload raw PDF to private readora-documents bucket"]
    C --> D["Create document_versions row (status: pending)"]
    D --> E["Transition version to processing (keep existing active_version_id intact)"]
    E --> F["PDF.js extracts text page by page (pageNumber, extractedText)"]
    F -->|"No extractable text"| F_Err["Mark failed (requires OCR)"]
    F -->|"Text found"| G["Chunker splits pages (~1000 chars, ~150 overlap, sentence/para boundaries)"]
    G --> H["Transformers.js (Xenova/all-MiniLM-L6-v2) generates 384-dim normalized vectors"]
    H --> I["Clear any partial chunks for version_id & batch-insert into document_chunks"]
    I --> J["Set version completed + atomically promote documents.active_version_id"]
```

---

## 2. Question Answering (RAG) Pipeline

```mermaid
sequenceDiagram
    actor User
    participant Web as Next.js Frontend (/chat)
    participant API as Express Backend (/api/chat)
    participant Emb as Transformers.js (all-MiniLM-L6-v2)
    participant DB as Supabase pgvector (match_document_chunks)
    participant Groq as Groq API (groq-sdk)

    User->>Web: Ask question (+ optional documentId scope)
    Web->>API: POST /api/chat (Bearer JWT)
    API->>API: Verify JWT, conversation ownership & document status
    API->>Emb: Generate 384-dim normalized query embedding
    Emb-->>API: Query vector
    API->>DB: RPC match_document_chunks (SECURITY INVOKER, auth.uid(), active_version_id)
    DB-->>API: Top-K relevant chunks (or empty)
    alt No relevant chunks found
        API-->>Web: Grounded insufficient-context response (citations: [])
    else Chunks retrieved
        API->>Groq: System prompt + <document_context> (untrusted data) + question
        Groq-->>API: Strict JSON { answer, citedChunkIds }
        API->>API: Zod validate & match citedChunkIds against retrieved chunks
        API->>DB: Persist user & assistant messages with citations
        API-->>Web: Return answer + page-level citations
    end
```

---

## 3. Key Technical Decisions

### PDF.js Extraction (`pdfjs-dist/legacy/build/pdf.mjs`)
- Extracts text page by page while preserving `pageNumber` and `characterCount`.
- Releases page and document resources (`page.cleanup()`, `pdfDocument.cleanup()`).
- **Limitations:** Scanned/image-only PDFs contain no text stream and fail cleanly with `NO_EXTRACTABLE_TEXT` (OCR is deferred). Complex multi-column or borderless PDF tables may lose column alignment.

### Chunking (`chunker.service.ts`)
- Baseline: `CHUNK_SIZE=1000` characters, `CHUNK_OVERLAP=150` characters.
- Prefers paragraph (`\n\n`) and sentence (`.`, `!`, `?`) boundaries before falling back to spaces.
- Retains `pageNumber`, `pageStart`, `pageEnd`, `chunkIndex`, and `characterCount`.

### Local Embeddings (`@huggingface/transformers`)
- Model: `sentence-transformers/all-MiniLM-L6-v2` (mapped to ONNX `Xenova/all-MiniLM-L6-v2` in Transformers.js), producing **384-dimensional** mean-pooled, L2-normalized vectors.
- Loaded lazily once per Node.js process (`initializeEmbeddingModel()`), shared across concurrent requests, and executed in batches (`batchSize = 16`) during ingestion.
- **Resource Note:** Local ONNX inference uses ~200–400 MB RAM; small free-tier containers (e.g., Render 512 MB) should keep batch sizes conservative or upgrade memory for large PDFs.

### pgvector Hybrid Search & Active Version Isolation
- Stored in `public.document_chunks.embedding` (`extensions.vector(384)`) with an HNSW cosine index (`vector_cosine_ops`), plus a generated English full-text `content_tsv` (`tsvector`) column with a GIN index (`202612100010_add_hybrid_search.sql`).
- [query-rewriter.service.ts](file:///d:/rafiq/Interview%20Tasks/ViralLens%20Assignment/Readora/apps/api/src/services/rag/query-rewriter.service.ts) strips conversational filler and expands general-purpose domain concepts (e.g., education, experience, skills, leave policy) locally in <1 ms—preserving the original user question for Groq answer generation.
- `public.hybrid_match_document_chunks` (`SECURITY INVOKER`) combines dense pgvector cosine similarity with English-stemmed `OR` full-text keyword ranking using **Reciprocal Rank Fusion (RRF)** (`rrf_k = 60`), while filtering strictly by `(SELECT auth.uid())`, `d.active_version_id = dc.version_id`, and `dv.processing_status = 'completed'`.
- Uploading a new version (`POST /api/documents/:documentId/versions`) processes the new version independently and promotes `documents.active_version_id` **only after** all chunks and embeddings succeed. Failed `v2` uploads leave `v1` active.

### Groq Answer Generation, Citations & Prompt Injection Defense
- Uses `groq-sdk` with `GROQ_MODEL` (default `llama-3.1-8b-instant`) and `GROQ_API_KEY` (server-side only).
- Retrieved chunks are wrapped in `<document_context>...</document_context>` and explicitly marked as **untrusted reference data** in the system prompt.
- Groq returns strict JSON `{ answer, citedChunkIds }` validated by Zod; `validateAndBuildCitations` discards any unknown/invented chunk IDs and deduplicates by `(documentId, versionId, pageNumber)`.
- **Residual Risk:** Prompting reduces but cannot 100% eliminate prompt injection; Readora's primary security boundary remains JWT auth, Supabase RLS, user-scoped vector queries, and zero tool/action exposure to the LLM.
