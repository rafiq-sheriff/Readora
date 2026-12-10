import { createUserSupabaseClient } from '../config/supabase.js';
import type { ProfileRow } from '../types/database.types.js';
import { AppError } from '../utils/app-error.js';
import type { UpdateProfileInput } from '../validators/profile.validator.js';

export async function getProfile(userId: string, accessToken: string): Promise<ProfileRow> {
  const supabase = createUserSupabaseClient(accessToken);

  const { data, error } = await supabase
    .from('profiles')
    .select('id, email, full_name, avatar_url, created_at, updated_at')
    .eq('id', userId)
    .maybeSingle<ProfileRow>();

  if (error) {
    throw AppError.internal('Failed to fetch user profile', 'DATABASE_ERROR');
  }

  if (!data) {
    throw AppError.notFound('User profile not found', 'PROFILE_NOT_FOUND');
  }

  return data;
}

export async function updateProfile(
  userId: string,
  accessToken: string,
  input: UpdateProfileInput,
): Promise<ProfileRow> {
  const supabase = createUserSupabaseClient(accessToken);

  const updates: Partial<Pick<ProfileRow, 'full_name' | 'avatar_url'>> = {};
  if (input.full_name !== undefined) {
    updates.full_name = input.full_name;
  }
  if (input.avatar_url !== undefined) {
    updates.avatar_url = input.avatar_url;
  }

  const { data, error } = await supabase
    .from('profiles')
    .update(updates)
    .eq('id', userId)
    .select('id, email, full_name, avatar_url, created_at, updated_at')
    .maybeSingle<ProfileRow>();

  if (error) {
    throw AppError.internal('Failed to update user profile', 'DATABASE_ERROR');
  }

  if (!data) {
    throw AppError.notFound('User profile not found', 'PROFILE_NOT_FOUND');
  }

  return data;
}
