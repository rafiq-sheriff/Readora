# Readora Database Architecture

> **Status:** Implemented in Supabase project `makueyvpaqjzebevwnhd` via versioned SQL migrations in [`supabase/migrations/`](../supabase/migrations/).

---

## 1. Entity-Relationship Diagram

```mermaid
erDiagram
    auth_users ||--|| profiles : "1:1 (id)"
    auth_users ||--o{ documents : "1:N (user_id)"
    auth_users ||--o{ conversations : "1:N (user_id)"
    documents ||--o{ document_versions : "1:N (document_id)"
    documents ||--o| document_versions : "active_version_id"
    document_versions ||--o{ document_chunks : "1:N (version_id)"
    documents ||--o{ document_chunks : "1:N (document_id)"
    conversations ||--o{ messages : "1:N (conversation_id)"

    profiles {
        uuid id PK
        text email
        text full_name
        text avatar_url
        timestamptz created_at
        timestamptz updated_at
    }
    documents {
        uuid id PK
        uuid user_id FK
        text title
        text description
        uuid active_version_id FK
        text processing_status
        timestamptz created_at
        timestamptz updated_at
    }
    document_versions {
        uuid id PK
        uuid document_id FK
        int version_number
        text storage_path
        text original_filename
        bigint file_size
        text mime_type
        text processing_status
        text error_message
        timestamptz created_at
        timestamptz activated_at
    }
    document_chunks {
        uuid id PK
        uuid document_id FK
        uuid version_id FK
        uuid user_id FK
        int chunk_index
        text content
        int page_number
        vector_384 embedding
        jsonb metadata
        timestamptz created_at
    }
    conversations {
        uuid id PK
        uuid user_id FK
        text title
        timestamptz created_at
        timestamptz updated_at
    }
    messages {
        uuid id PK
        uuid conversation_id FK
        uuid user_id FK
        text role
        text content
        jsonb citations
        timestamptz created_at
    }
```

---

## 2. Table Descriptions

### `public.profiles`
Stores public-schema user profile metadata linked 1:1 with `auth.users`.
- **Primary Key:** `id` (`UUID`, references `auth.users(id) ON DELETE CASCADE`).
- **Auto-Creation:** Populated automatically on signup by `public.handle_new_user()` (`SECURITY DEFINER`, `SET search_path = ''`, revoked from `PUBLIC`/`anon`/`authenticated`) triggered `AFTER INSERT ON auth.users`.
- **Timestamps:** `updated_at` is maintained automatically via `public.set_updated_at()`.

### `public.documents`
Represents a logical document owned by a user (e.g., *"Employee Handbook"*).
- **Columns:** `id`, `user_id`, `title`, `description`, `active_version_id`, `processing_status` (`pending | processing | completed | failed`), `created_at`, `updated_at`.
- **Composite Unique Key:** `UNIQUE (id, user_id)` allows `document_chunks` to enforce owner consistency at the database level.

### `public.document_versions`
Tracks immutable uploaded PDF revisions for a logical document.
- **Columns:** `id`, `document_id`, `version_number`, `storage_path`, `original_filename`, `file_size`, `mime_type`, `processing_status`, `error_message`, `created_at`, `activated_at`.
- **Constraints:**
  - `UNIQUE (document_id, version_number)` prevents duplicate version numbers within a document.
  - `UNIQUE (id, document_id)` supports composite foreign keys from `documents` and `document_chunks`.
- **Circular Reference Safety:** `documents.active_version_id` is added after `document_versions` exists as a composite foreign key `(active_version_id, id) REFERENCES public.document_versions(id, document_id) ON DELETE SET NULL (active_version_id)`. This guarantees an active version always belongs to the same document and safely resets only `active_version_id` to `NULL` if that version is deleted.

### `public.document_chunks`
Stores extracted page-level text chunks and their 384-dimensional embeddings.
- **Columns:** `id`, `document_id`, `version_id`, `user_id`, `chunk_index`, `content`, `page_number`, `embedding` (`extensions.vector(384)`), `metadata` (`JSONB`), `created_at`.
- **Constraints:**
  - `UNIQUE (version_id, chunk_index)` prevents duplicate chunks within a version.
  - Composite FK `(version_id, document_id) REFERENCES public.document_versions(id, document_id) ON DELETE CASCADE` guarantees the chunk's version belongs to its document.
  - Composite FK `(document_id, user_id) REFERENCES public.documents(id, user_id) ON DELETE CASCADE` guarantees the chunk's owner matches the document's owner.

### `public.conversations`
Stores isolated user chat sessions (`id`, `user_id`, `title`, `created_at`, `updated_at`) with `UNIQUE (id, user_id)`.

### `public.messages`
Stores conversation messages and structured source citations (`id`, `conversation_id`, `user_id`, `role` in `('user', 'assistant')`, `content`, `citations` JSONB, `created_at`).
- **Consistency:** Composite FK `(conversation_id, user_id) REFERENCES public.conversations(id, user_id) ON DELETE CASCADE` ensures every message's `user_id` matches its conversation's owner.

---

## 3. Row Level Security (RLS) Strategy

RLS is enabled on all 6 tables in `public` (`profiles`, `documents`, `document_versions`, `document_chunks`, `conversations`, `messages`) and on `storage.objects`:
- All policies target `TO authenticated` explicitly (never deprecated `auth.role()`).
- Ownership checks wrap `auth.uid()` in `(SELECT auth.uid())` for PostgreSQL initPlan caching.
- `UPDATE` policies include both `USING` and `WITH CHECK` clauses to prevent row reassignment across users.
- `document_versions` and `messages` verify ownership against their parent `documents` and `conversations` tables via `EXISTS` subqueries.
- **Backend Service-Role Rule:** When the Express backend uses `SUPABASE_SERVICE_ROLE_KEY` (which bypasses RLS), it must still verify the user's Supabase JWT and filter every query by the verified `user_id`.

---

## 4. Vector Search Design

- **Extension:** `vector` (`pgvector` v0.8.2) installed in the `extensions` schema.
- **Model & Dimensions:** `sentence-transformers/all-MiniLM-L6-v2` producing **384-dimensional** embeddings (`extensions.vector(384)`).
- **Index:** HNSW index `document_chunks_embedding_hnsw_idx` using `extensions.vector_cosine_ops`.
- **Secure Retrieval RPC (`public.match_document_chunks`):**
  - Declared `SECURITY INVOKER` with `SET search_path = public, extensions` (respects RLS).
  - Never accepts an arbitrary `user_id` parameter; filters strictly by `(SELECT auth.uid())`.
  - Joins `documents` on `d.active_version_id = dc.version_id` and requires `dv.processing_status = 'completed'`.
  - Returns `chunk_id`, `document_id`, `document_title`, `version_id`, `version_number`, `chunk_index`, `content`, `page_number`, `metadata`, and cosine `similarity`.
  - Granted only to `authenticated` (revoked from `PUBLIC` and `anon`).

---

## 5. Document Versioning Strategy

1. Initial upload creates `documents` (`active_version_id = NULL`, `processing_status = 'pending'`) and `document_versions` (`version_number = 1`).
2. Only after chunking and embedding succeed does the backend update `document_versions.processing_status = 'completed'`, `activated_at = NOW()`, and `documents.active_version_id = new_version.id`.
3. Uploading a newer version (`version_number = N + 1`) processes independently while `active_version_id` continues pointing to the previous completed version.
4. If the new version fails, `error_message` is recorded, partial chunks for the failed `version_id` are deleted, and the previous active version remains untouched.

---

## 6. Storage & Deletion Strategy

- **Bucket:** `readora-documents` (private, `public = false`, 20 MB `file_size_limit`, `allowed_mime_types = ['application/pdf']`).
- **Path Convention:** `{user_id}/{document_id}/{version_id}/{original_filename}.pdf`.
- **Storage RLS:** `storage.objects` policies restrict `SELECT`, `INSERT`, `UPDATE`, and `DELETE` to `authenticated` users whose `auth.uid()` matches `(storage.foldername(name))[1]`.
- **Deletion Sequence:** Because PostgreSQL `ON DELETE CASCADE` does **not** remove files from Supabase Storage, the Express backend must:
  1. Verify document ownership for the authenticated user.
  2. Query all `storage_path` values from `document_versions` for that `document_id`.
  3. Delete all corresponding objects from the `readora-documents` Storage bucket.
  4. Only after Storage deletion succeeds, delete the `documents` row (which cascades to `document_versions` and `document_chunks`).
  5. If Storage deletion fails, abort and return an error so orphaned files are never left behind silently.
