# Readora Security & Testing Report

> **Status:** Audited and verified against live Supabase (`makueyvpaqjzebevwnhd`), Express API (`apps/api`), Next.js frontend (`apps/web`), and Groq (`openai/gpt-oss-20b`).

---

## 1. Security Architecture & User Isolation

- **Authentication (Supabase Auth + Express JWT Verification):** Every protected endpoint runs `requireAuth`, which verifies the `Authorization: Bearer <token>` JWT via `supabaseAdmin.auth.getUser(token)` and attaches `req.user = { id, email }`. Frontend-supplied `user_id` fields are rejected by strict Zod schemas or ignored.
- **Database Isolation (RLS + Composite Foreign Keys):**
  - RLS is enabled on all 6 `public` tables (`profiles`, `documents`, `document_versions`, `document_chunks`, `conversations`, `messages`) using `TO authenticated` and `(SELECT auth.uid())`.
  - Composite foreign keys guarantee `document_chunks.version_id` belongs to `document_chunks.document_id`, `document_chunks.user_id` matches `documents.user_id`, and `messages.user_id` matches `conversations.user_id`.
- **Storage Isolation (`readora-documents`):** Private bucket (`public = false`, 20 MB limit, `application/pdf` only). `storage.objects` policies restrict `SELECT`, `INSERT`, `UPDATE`, and `DELETE` to `(storage.foldername(name))[1] = (SELECT auth.uid())::text`.
- **Vector Search Authorization (`public.match_document_chunks`):** Declared `SECURITY INVOKER` (never `SECURITY DEFINER`), accepts no `target_user_id` parameter, and filters strictly by `(SELECT auth.uid())`, `d.active_version_id = dc.version_id`, and `dv.processing_status = 'completed'`.
- **Rate Limiting & Input Validation:**
  - `createRateLimiter` (`apps/api/src/middleware/rate-limit.middleware.ts`) enforces per-user sliding-window limits (`30 req/min`) on expensive upload, version, retry, and chat endpoints (`429 RATE_LIMIT_EXCEEDED` + `Retry-After`).
  - Zod validates all params, queries, and strict request bodies (`max 4000` chars for chat questions, `limit <= 100` for pagination).
  - Multer + `%PDF-` magic-byte checks reject spoofed MIME types (`415 UNSUPPORTED_MEDIA_TYPE`) and >20 MB payloads (`413`).

---

## 2. Document Version Isolation & Deletion Policy

- **Version Isolation:** Uploading `v2` (`POST /api/documents/:documentId/versions`) processes `v2` independently while `documents.active_version_id` continues pointing to `v1`. Only upon full completion does `documents.active_version_id` promote atomically to `v2`. Failed or corrupted `v2`/`v3` uploads clean up partial chunks and leave the prior active version untouched.
- **Deletion Policy:**
  - `DELETE /api/documents/:documentId` verifies ownership, lists all `storage_path`s across all versions, removes the PDF objects from `readora-documents` Storage **first**, and only then deletes the `documents` row (cascading to `document_versions` and `document_chunks`).
  - **Conversations Policy:** `conversations` and `messages` are user-owned multi-document chat sessions (`citations` are JSONB snapshots). Deleting one document does **not** delete unrelated user conversations, while future retrieval can never return chunks from the deleted document.

---

## 3. Prompt Injection & Unsupported-Question Defenses

- **Prompt Injection Defense:** Retrieved chunks are wrapped inside `<document_context>...</document_context>` and declared as untrusted reference data in the system prompt. Combined with strict backend JWT + RLS + `match_document_chunks` isolation and zero LLM tool access, document text cannot access other users' data or expose server secrets.
  - *Residual Risk:* Prompting reduces but cannot 100% eliminate prompt injection; authorization boundaries remain enforced in Express and PostgreSQL, never in the LLM.
- **Unsupported Questions:** When retrieval returns 0 chunks above `SIMILARITY_THRESHOLD`, `chat.service.ts` returns `"I could not find enough information in your uploaded documents to answer this question."` with `citations: []` without calling Groq. When Groq is called, `validateAndBuildCitations` discards any unverified/hallucinated chunk IDs.

---

## 4. Test Strategy & Verification Summary

- **Test Environment:** Dedicated temporary Supabase Auth test accounts (`User A` and `User B`) created via `auth.admin.createUser` and deleted in `finally` blocks; zero production user data modified.
- **Automated Suites:**
  - `apps/api/tests/api.test.ts` (13 tests): Auth, health/readiness, profile, documents, conversations, CORS, error format.
  - `apps/api/tests/rag.test.ts` (5 tests): Multi-page PDF.js extraction, corrupted/empty PDFs, chunking overlap/ordering, citation deduplication/validation, Groq rate-limit/invalid-JSON handling.
  - `apps/api/tests/security-audit.test.ts` (4 tests): Strict Zod rejection (empty/oversized/extra props, invalid pagination), spoofed PDF magic-byte rejection (`415`), missing file (`400`), rate limiter (`429`).
  - `apps/web/tests/frontend.test.tsx` (10 tests): Landing, signup/login validation, `middleware.ts` redirects, dashboard stats, empty library, PDF validation, chat submit + citations, API error handling.
- **Live End-to-End Verification (`phase7-e2e.mjs`):** Verified live against Supabase + Groq (`openai/gpt-oss-20b`) across two isolated users:
  - Cross-user document/storage/chat/conversation isolation (`404` / Storage error).
  - Version isolation (`v1` 15 days → `v2` 20 days → corrupted `v3` `400` leaving `v2` active).
  - Page-level citation accuracy (Pages `2`, `5`, and `8` cited accurately).
  - Unsupported question declined with `citations: []`.
  - Prompt injection PDF did not leak system prompt or `GROQ_API_KEY`.
  - Secure deletion removed all DB rows, chunks, and Storage objects while leaving other documents intact.

---

## 5. Known Risks & Recommendations

- **Supabase Dashboard Auth Setting:** `get_advisors` (`security`) noted `auth_leaked_password_protection` is disabled by default; enable **Leaked Password Protection** in **Supabase Dashboard → Authentication → Settings** for production.
- **In-Memory Rate Limiter:** `createRateLimiter` stores counters per Node.js process; if scaling `apps/api` horizontally across multiple Render instances, move rate-limit counters to a shared store.
- **Multer 1.x:** Upgrading `multer@1.4.5-lts.2` to Multer 2.x is recommended before production launch.
