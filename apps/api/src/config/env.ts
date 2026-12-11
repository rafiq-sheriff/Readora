import dotenv from 'dotenv';
import { z } from 'zod';

if (process.env.NODE_ENV !== 'test') {
  dotenv.config();
}

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().max(65535).default(4000),
  FRONTEND_URL: z
    .string()
    .min(1, 'FRONTEND_URL is required')
    .default('http://localhost:3000'),
  SUPABASE_URL: z
    .string()
    .trim()
    .transform((u) => u.replace(/\/+$/, ''))
    .pipe(z.string().url('SUPABASE_URL must be a valid URL')),
  SUPABASE_ANON_KEY: z.string().trim().min(1, 'SUPABASE_ANON_KEY is required'),
  SUPABASE_SERVICE_ROLE_KEY: z.string().trim().min(1, 'SUPABASE_SERVICE_ROLE_KEY is required'),

  // Groq LLM configuration (answer generation only)
  GROQ_API_KEY: z.string().optional(),
  GROQ_MODEL: z.string().min(1).default('openai/gpt-oss-20b'),

  // Embedding configuration (384-dim): Gemini API (free tier), HF Inference API, or local Transformers.js
  EMBEDDING_MODEL: z.string().min(1).default('Xenova/all-MiniLM-L6-v2'),
  GEMINI_API_KEY: z.string().trim().optional(),
  HF_API_TOKEN: z.string().trim().optional(),

  // Chunking & RAG retrieval configuration
  CHUNK_SIZE: z.coerce.number().int().min(200).max(4000).default(1000),
  CHUNK_OVERLAP: z.coerce.number().int().min(0).max(1000).default(150),
  RETRIEVAL_TOP_K: z.coerce.number().int().min(1).max(20).default(8),
  SIMILARITY_THRESHOLD: z.coerce.number().min(0).max(1).default(0.25),
  MAX_CONTEXT_CHARS: z.coerce.number().int().min(500).max(32000).default(8000),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const missingOrInvalid = parsed.error.issues.map((issue) => issue.path.join('.')).join(', ');
  throw new Error(`Invalid environment configuration for fields: ${missingOrInvalid}`);
}

export const env = {
  ...parsed.data,
  allowedOrigins: parsed.data.FRONTEND_URL.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean),
};
