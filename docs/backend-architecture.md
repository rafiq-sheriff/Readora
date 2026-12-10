# Readora Backend Architecture (`apps/api`)

> **Status:** Phase 3 Backend Foundation implemented in `apps/api/`. PDF ingestion (Phase 4) and Groq RAG chat (Phase 5) are reserved.

---

## 1. Architecture Overview

```mermaid
flowchart LR
    Client["Next.js Frontend / API Client"] -->|"HTTPS + Bearer JWT"| Express["Express App (apps/api)"]

    subgraph Middleware Pipeline
        ReqId["requestIdMiddleware"]
        Hel["Helmet Security Headers"]
        Cors["Strict CORS Allowlist"]
        Body["JSON / URL-Encoded Limits (1 MB)"]
        Auth["requireAuth (Supabase getUser)"]
        Val["Zod validate()"]
    end

    Express --> ReqId --> Hel --> Cors --> Body --> Auth --> Val

    Val -->|"User-Scoped Client (RLS)"| SupaUser["Supabase PostgreSQL + RLS"]
    Auth -->|"Verify JWT (Admin Client)"| SupaAuth["Supabase Auth"]
    Express -->|"Global 404 & Error Handler"| Err["Standard JSON Error Response"]
```

---

## 2. Request Lifecycle

1. **Request ID (`request-id.middleware.ts`)**: Reads a safe `X-Request-Id` header or generates a UUID, attaches `req.requestId`, and echoes `X-Request-Id` on the response.
2. **Security & Parsing (`app.ts`)**: `helmet()` sets HTTP security headers, `cors(corsOptions)` enforces the `FRONTEND_URL` allowlist, and body parsers enforce a `1mb` JSON/form limit.
3. **Structured Logging (`config/logger.ts`)**: Pino logs method, path, status code, duration, and `requestId` while redacting `authorization`, `cookie`, and secret keys.
4. **Authentication (`auth.middleware.ts`)**: Protected routes run `requireAuth`, which extracts the `Bearer` token and verifies it via `supabaseAdmin.auth.getUser(token)`. Unverified or missing tokens fail with HTTP `401`.
5. **Validation (`validate.middleware.ts`)**: Zod schemas validate `params`, `query`, and `body` before controllers execute. Invalid inputs return HTTP `400` (`VALIDATION_ERROR`).
6. **Controller → Service (`controllers/`, `services/`)**: Controllers extract `req.user.id` and `req.accessToken` and delegate to services. Services query Supabase using `createUserSupabaseClient(accessToken)` and explicit `.eq('user_id', userId)` filters.
7. **Error Handling (`not-found.middleware.ts`, `error.middleware.ts`)**: Unmatched routes pass `404` to the global error handler, which formats all `AppError`, `MulterError`, `SyntaxError`, and unexpected `500` errors into `{ success: false, message, error: { code, details? }, requestId }` without leaking stack traces in production.

---

## 3. Supabase Client Strategy

| Client | Key Used | RLS Behavior | Approved Usage |
| :--- | :--- | :--- | :--- |
| `createUserSupabaseClient(accessToken)` | `SUPABASE_ANON_KEY` + user's Bearer JWT | **Enforced** (`auth.uid()` = verified user) | All standard user CRUD (`profile`, `documents`, `conversations`, `messages`). |
| `supabaseAdmin` | `SUPABASE_SERVICE_ROLE_KEY` | **Bypasses RLS** | Server-only `auth.getUser(token)` verification, `/api/health/ready` connectivity check, and future background ingestion/storage cleanup after explicit ownership checks. |

---

## 4. API Endpoints Summary

### Implemented (Phase 3 & Phase 5)

| Method | Path | Auth | Purpose |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Liveness probe (`status: "healthy"`, `timestamp`, `environment`). |
| `GET` | `/api/health/ready` | Public | Readiness probe verifying Supabase connectivity (`200` ready / `503` unavailable). |
| `GET` | `/api/profile` | Required | Returns the authenticated user's profile from `public.profiles`. |
| `PATCH` | `/api/profile` | Required | Updates allowed fields (`full_name`, `avatar_url`) on the user's own profile. |
| `GET` | `/api/documents` | Required | Paginated list of the user's documents (`page`, `limit`, optional `status`) with version metadata. |
| `GET` | `/api/documents/:documentId` | Required | Returns a single owned document with its `active_version` and `latest_version` metadata. |
| `POST` | `/api/documents/upload` | Required | Validates PDF MIME/magic bytes/size (20 MB), uploads to private `readora-documents` bucket, creates `documents` + `document_versions` (`v1`, `pending`), and cleans up on failure. |
| `DELETE` | `/api/documents/:documentId` | Required | Verifies ownership, removes all version objects from `readora-documents` Storage, and deletes the document cascade. |
| `GET` | `/api/conversations` | Required | Paginated list of the user's conversations. |
| `POST` | `/api/conversations` | Required | Creates a new conversation owned by the authenticated user. |
| `GET` | `/api/conversations/:conversationId` | Required | Returns a single owned conversation. |
| `DELETE` | `/api/conversations/:conversationId` | Required | Deletes an owned conversation and its cascading messages. |
| `GET` | `/api/conversations/:conversationId/messages` | Required | Paginated messages for an owned conversation ordered chronologically. |

### Reserved for Future Phases (Returns `501 Not Implemented` / Planned)

| Method | Path | Auth | Planned Phase |
| :--- | :--- | :--- | :--- |
| `POST` | `/api/documents/:documentId/versions` | Required | Document version replacement + PDF.js extraction & local embeddings. |
| `POST` | `/api/chat` | Required | Query embedding, `match_document_chunks` retrieval, Groq grounded generation & citation persistence. |
