import { apiRequest } from '@/lib/api/client';
import type { Profile } from '@/types/api';
import type { ProfileFormInput } from '@/lib/validations/profile';

export async function fetchMyProfile(): Promise<Profile> {
  const data = await apiRequest<{ profile: Profile }>('/api/profile');
  return data.profile;
}

export async function updateMyProfile(input: ProfileFormInput): Promise<Profile> {
  const payload: { full_name?: string; avatar_url?: string | null } = {
    full_name: input.full_name,
  };

  if (input.avatar_url !== undefined) {
    payload.avatar_url = input.avatar_url === '' ? null : input.avatar_url;
  }

  const data = await apiRequest<{ profile: Profile }>('/api/profile', {
    method: 'PATCH',
    body: payload,
  });
  return data.profile;
}
