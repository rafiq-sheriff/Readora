# Readora Frontend Architecture (`apps/web`)

> **Status:** Phase 4 Frontend implemented in `apps/web/` using Next.js App Router, TypeScript, Tailwind CSS, shadcn/ui-style Radix primitives, React Hook Form, Zod, and `@supabase/ssr`.

---

## 1. Application Routing

| Route Group | Path | Access | Purpose |
| :--- | :--- | :--- | :--- |
| `(marketing)` | `/` | Public | Product landing page, preview, features, how-it-works, CTAs. |
| `(auth)` | `/login`, `/signup` | Public (redirects to `/dashboard` if signed in) | Supabase Auth sign-in & account registration with email verification support. |
| `(dashboard)` | `/dashboard` | Protected | Workspace overview, document/conversation counts, recent items, quick actions. |
| `(dashboard)` | `/documents` | Protected | Document library with search, status filter, sort, details dialog, and delete confirmation. |
| `(dashboard)` | `/documents/upload` | Protected | Drag-and-drop PDF upload with 20 MB & `.pdf` validation and 5-stage pipeline UI. |
| `(dashboard)` | `/chat` | Protected | Chat workspace with conversation sidebar, document context selector, and clickable citations. |
| `(dashboard)` | `/history` | Protected | Searchable list of past conversations with open and delete confirmation flows. |
| `(dashboard)` | `/settings` | Protected | Profile view/edit (`full_name`, `avatar_url`) and session sign-out. |

---

## 2. Component Architecture

- **`src/components/ui/`**: Reusable design system primitives (`Button`, `Input`, `Label`, `Card`, `Badge`, `Dialog`, `Skeleton`, `Alert`).
- **`src/components/layout/`**: `ReadoraLogo` and `AppShell` (responsive desktop sidebar + mobile drawer, user profile summary, sign-out).
- **`src/components/auth/`**: `LoginForm` and `SignupForm` backed by React Hook Form + Zod (`src/lib/validations/auth.ts`).
- **`src/components/chat/`**: `ChatWorkspace` and `CitationList` (renders source document name, version, page number, and source inspection dialog).

---

## 3. Authentication Flow

1. Browser sign-in/sign-up uses `@supabase/ssr` (`createSupabaseBrowserClient`).
2. `src/middleware.ts` inspects the Supabase session cookie via `supabase.auth.getUser()` on every request:
   - Unauthenticated requests to `/dashboard`, `/documents`, `/chat`, `/history`, or `/settings` redirect to `/login?next=<path>`.
   - Authenticated requests to `/login` or `/signup` redirect to `/dashboard`.
3. `src/app/(dashboard)/layout.tsx` performs a secondary server-side `getUser()` check before rendering `AppShell`.
4. All protected REST requests to Express attach `Authorization: Bearer <access_token>` from the active Supabase session; Express remains the authoritative security boundary.

---

## 4. API Integration & Mock-to-Real Transition

All HTTP calls go through `src/lib/api/client.ts` (`apiRequest`), which handles Bearer tokens, JSON/FormData payloads (leaving `Content-Type` unset for `FormData`), and `ApiClientError` normalization.

### Integrated Live Backend Endpoints
- `GET /api/profile` & `PATCH /api/profile` → `/dashboard`, `/settings`
- `GET /api/documents`, `GET /api/documents/:documentId`, `POST /api/documents/upload`, & `DELETE /api/documents/:documentId` → `/dashboard`, `/documents`, `/documents/upload`, `/chat`
- `GET /api/conversations`, `POST /api/conversations`, `DELETE /api/conversations/:conversationId`, & `GET /api/conversations/:conversationId/messages` → `/dashboard`, `/history`, `/chat`

### Pending Endpoints (Honest Pending State — No Fake AI Answers)
- `POST /api/chat` returns `501 CHAT_NOT_IMPLEMENTED` on the backend → `chat.service.ts` surfaces `{ pendingRag: true }` and `ChatWorkspace` displays an explicit **AI Answer Generation Pending** notice without fabricating AI answers or citations.
- `POST /api/documents/:documentId/versions` and PDF.js text extraction + Transformers.js embeddings are pending the RAG pipeline phase (uploaded PDFs remain in `pending` status in private Storage).

---

## 5. Error & Loading State Strategy

- **Loading States:** `Skeleton` placeholders on Dashboard, Documents, History, and Settings; inline spinner during Chat message submission and history loading.
- **Empty States:** Dedicated empty-state cards with clear next actions (`/documents/upload` or `/chat`).
- **Error States:** `Alert` banners with human-readable messages from `ApiClientError`, plus an inline **Retry** action in Chat on failed message sends.
