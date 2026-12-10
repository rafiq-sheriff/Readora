import { z } from 'zod';

export const profileFormSchema = z.object({
  full_name: z
    .string()
    .trim()
    .min(1, 'Full name cannot be empty')
    .max(120, 'Full name must be 120 characters or fewer'),
  avatar_url: z
    .string()
    .trim()
    .url('Avatar URL must be a valid URL')
    .max(500, 'Avatar URL must be 500 characters or fewer')
    .or(z.literal(''))
    .optional(),
});

export type ProfileFormInput = z.infer<typeof profileFormSchema>;
