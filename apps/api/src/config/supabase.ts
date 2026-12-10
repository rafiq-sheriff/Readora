import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { env } from './env.js';

/**
 * User-scoped Supabase client:
 * Uses the public anon key + the authenticated user's verified Bearer JWT.
 * All queries executed through this client respect Supabase Row Level Security (RLS).
 * Prefer this client for all standard user-facing CRUD operations.
 */
export function createUserSupabaseClient(accessToken: string): SupabaseClient {
  return createClient(env.SUPABASE_URL, env.SUPABASE_ANON_KEY, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
    global: {
      headers: {
        Authorization: `Bearer ${accessToken}`,
      },
    },
  });
}

/**
 * Admin Supabase client:
 * Uses the server-only service-role key, which bypasses RLS.
 * Use ONLY for trusted backend operations such as:
 * - Verifying user JWTs via `supabaseAdmin.auth.getUser(token)`
 * - Checking database/auth connectivity in `/api/health/ready`
 * - Future background ingestion/storage operations after explicit ownership verification
 */
export const supabaseAdmin: SupabaseClient = createClient(
  env.SUPABASE_URL,
  env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  },
);
