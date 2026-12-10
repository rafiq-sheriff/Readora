import { z } from 'zod';

export const updateProfileSchema = z
  .object({
    full_name: z
      .string()
      .trim()
      .min(1, 'full_name cannot be empty')
      .max(120, 'full_name must be 120 characters or fewer')
      .optional(),
    avatar_url: z
      .string()
      .trim()
      .url('avatar_url must be a valid URL')
      .max(500, 'avatar_url must be 500 characters or fewer')
      .nullable()
      .optional(),
  })
  .strict()
  .refine((data) => data.full_name !== undefined || data.avatar_url !== undefined, {
    message: 'At least one updatable field (full_name or avatar_url) must be provided',
  });

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
