import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/app-error.js';

export const EMBEDDING_DIMENSIONS = 384;

const MODEL_ALIASES: Record<string, string> = {
  'sentence-transformers/all-MiniLM-L6-v2': 'Xenova/all-MiniLM-L6-v2',
};

const HF_REMOTE_ALIASES: Record<string, string> = {
  'Xenova/all-MiniLM-L6-v2': 'sentence-transformers/all-MiniLM-L6-v2',
};

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

export function resolveEmbeddingModelId(): string {
  return MODEL_ALIASES[env.EMBEDDING_MODEL] ?? env.EMBEDDING_MODEL;
}

export function resolveRemoteHfModelId(): string {
  return HF_REMOTE_ALIASES[env.EMBEDDING_MODEL] ?? env.EMBEDDING_MODEL;
}

export function isGeminiEmbeddingEnabled(): boolean {
  const key = env.GEMINI_API_KEY?.trim();
  return Boolean(key && key !== 'your-gemini-api-key');
}

export function isHfEmbeddingEnabled(): boolean {
  const token = env.HF_API_TOKEN?.trim();
  return Boolean(token && token !== 'your-hf-api-token');
}

export function isRemoteEmbeddingEnabled(): boolean {
  return isGeminiEmbeddingEnabled() || isHfEmbeddingEnabled();
}

function l2Normalize(vec: number[]): number[] {
  if (vec.length !== EMBEDDING_DIMENSIONS) {
    throw AppError.internal(
      `Expected ${EMBEDDING_DIMENSIONS}-dimensional embedding, received ${vec.length}`,
      'EMBEDDING_DIMENSION_MISMATCH',
    );
  }

  let sumSq = 0;
  for (const v of vec) sumSq += v * v;
  const norm = Math.sqrt(sumSq);
  if (norm === 0) return vec;
  return vec.map((v) => v / norm);
}

async function generateGeminiEmbeddings(
  texts: string[],
  taskType: 'RETRIEVAL_DOCUMENT' | 'RETRIEVAL_QUERY',
): Promise<number[][]> {
  const apiKey = env.GEMINI_API_KEY!.trim();
  const model = 'models/gemini-embedding-001';
  const endpoint = `https://generativelanguage.googleapis.com/v1beta/${model}:batchEmbedContents?key=${encodeURIComponent(apiKey)}`;

  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          requests: texts.map((text) => ({
            model,
            content: { parts: [{ text }] },
            taskType,
            outputDimensionality: EMBEDDING_DIMENSIONS,
          })),
        }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        continue;
      }
      logger.error(
        { err: err instanceof Error ? err.message : String(err), model },
        'Gemini embedding request failed',
      );
      throw AppError.serviceUnavailable(
        'Embedding service is temporarily unavailable',
        'EMBEDDING_MODEL_UNAVAILABLE',
      );
    }

    if ((response.status === 503 || response.status === 429) && attempt < maxAttempts) {
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const delayMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 15_000)
          : 2000 * 2 ** (attempt - 1);
      await new Promise((r) => setTimeout(r, delayMs));
      continue;
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      logger.error(
        { status: response.status, model, errorBody: errorBody.slice(0, 300) },
        'Gemini embedding API returned an error',
      );
      if (response.status === 401 || response.status === 403 || response.status === 400) {
        throw AppError.serviceUnavailable(
          'Embedding provider authentication or request failed. Verify GEMINI_API_KEY.',
          'EMBEDDING_AUTH_FAILED',
        );
      }
      if (response.status === 429) {
        throw new AppError(
          429,
          'EMBEDDING_RATE_LIMIT',
          'Embedding provider rate limit reached. Please wait a moment and try again.',
        );
      }
      throw AppError.serviceUnavailable(
        'Embedding provider failed to generate vectors',
        'EMBEDDING_GENERATION_FAILED',
      );
    }

    const payload = (await response.json()) as {
      embeddings?: Array<{ values?: number[] }>;
    };

    if (!Array.isArray(payload.embeddings) || payload.embeddings.length !== texts.length) {
      throw AppError.internal(
        'Embedding provider returned unexpected response shape',
        'EMBEDDING_GENERATION_FAILED',
      );
    }

    return payload.embeddings.map((item) => {
      if (!Array.isArray(item.values)) {
        throw AppError.internal(
          'Embedding provider returned non-vector row',
          'EMBEDDING_DIMENSION_MISMATCH',
        );
      }
      return l2Normalize(item.values);
    });
  }

  throw AppError.serviceUnavailable(
    'Embedding service is temporarily unavailable',
    'EMBEDDING_MODEL_UNAVAILABLE',
  );
}

async function generateRemoteHfEmbeddings(texts: string[]): Promise<number[][]> {
  const token = env.HF_API_TOKEN!.trim();
  const modelId = resolveRemoteHfModelId();
  const endpoint = `https://router.huggingface.co/hf-inference/models/${modelId}/pipeline/feature-extraction`;

  const maxAttempts = 4;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    let response: Response;
    try {
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          inputs: texts,
        }),
        signal: AbortSignal.timeout(30_000),
      });
    } catch (err) {
      if (attempt < maxAttempts) {
        await new Promise((r) => setTimeout(r, 1000 * attempt));
        continue;
      }
      logger.error(
        { err: err instanceof Error ? err.message : String(err), modelId },
        'Hugging Face embedding request failed',
      );
      throw AppError.serviceUnavailable(
        'Embedding service is temporarily unavailable',
        'EMBEDDING_MODEL_UNAVAILABLE',
      );
    }

    if ((response.status === 503 || response.status === 429) && attempt < maxAttempts) {
      const retryAfterHeader = response.headers.get('retry-after');
      const retryAfterSec = retryAfterHeader ? Number(retryAfterHeader) : NaN;
      const delayMs =
        Number.isFinite(retryAfterSec) && retryAfterSec > 0
          ? Math.min(retryAfterSec * 1000, 15_000)
          : 2000 * 2 ** (attempt - 1);
      await new Promise((r) => setTimeout(r, delayMs));
      continue;
    }

    if (!response.ok) {
      const errorBody = await response.text().catch(() => '');
      logger.error(
        { status: response.status, modelId, errorBody: errorBody.slice(0, 300) },
        'Hugging Face embedding API returned an error',
      );
      if (response.status === 401 || response.status === 403) {
        throw AppError.serviceUnavailable(
          'Embedding provider authentication failed. Verify HF_API_TOKEN permissions.',
          'EMBEDDING_AUTH_FAILED',
        );
      }
      if (response.status === 429) {
        throw new AppError(
          429,
          'EMBEDDING_RATE_LIMIT',
          'Embedding provider rate limit reached. Please wait a moment and try again.',
        );
      }
      throw AppError.serviceUnavailable(
        'Embedding provider failed to generate vectors',
        'EMBEDDING_GENERATION_FAILED',
      );
    }

    const payload = (await response.json()) as unknown;
    if (!Array.isArray(payload) || payload.length !== texts.length) {
      throw AppError.internal(
        'Embedding provider returned unexpected response shape',
        'EMBEDDING_GENERATION_FAILED',
      );
    }

    return payload.map((row) => {
      if (!Array.isArray(row)) {
        throw AppError.internal(
          'Embedding provider returned non-vector row',
          'EMBEDDING_DIMENSION_MISMATCH',
        );
      }
      return l2Normalize(row as number[]);
    });
  }

  throw AppError.serviceUnavailable(
    'Embedding service is temporarily unavailable',
    'EMBEDDING_MODEL_UNAVAILABLE',
  );
}

/**
 * Lazily initializes and caches the Transformers.js feature-extraction pipeline once per process.
 * Concurrent callers share the same initialization promise to prevent duplicate model loads.
 */
export async function initializeEmbeddingModel(): Promise<FeatureExtractionPipeline> {
  if (!extractorPromise) {
    const modelId = resolveEmbeddingModelId();
    logger.info({ modelId }, 'Initializing local embedding model');

    extractorPromise = (
      pipeline('feature-extraction', modelId, {
        dtype: 'q8',
      }) as Promise<FeatureExtractionPipeline>
    )
      .catch(() =>
        pipeline('feature-extraction', modelId, {
          dtype: 'fp32',
        }) as Promise<FeatureExtractionPipeline>,
      )
      .catch((err) => {
        extractorPromise = null;
        logger.error(
          { err: err instanceof Error ? err.message : String(err), modelId },
          'Failed to initialize embedding model',
        );
        throw AppError.serviceUnavailable(
          'Embedding model failed to initialize',
          'EMBEDDING_MODEL_UNAVAILABLE',
        );
      });
  }

  return extractorPromise;
}

function toNormalizedVector(rawData: Float32Array | number[]): number[] {
  const vec = Array.from(rawData);
  if (vec.length !== EMBEDDING_DIMENSIONS) {
    throw AppError.internal(
      `Expected ${EMBEDDING_DIMENSIONS}-dimensional embedding, received ${vec.length}`,
      'EMBEDDING_DIMENSION_MISMATCH',
    );
  }
  return vec;
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw AppError.badRequest('Cannot generate embedding for empty text', 'EMPTY_EMBEDDING_INPUT');
  }

  if (isGeminiEmbeddingEnabled()) {
    const [vector] = await generateGeminiEmbeddings([trimmed], 'RETRIEVAL_QUERY');
    return vector!;
  }

  if (isHfEmbeddingEnabled()) {
    const [vector] = await generateRemoteHfEmbeddings([trimmed]);
    return vector!;
  }

  const extractor = await initializeEmbeddingModel();

  try {
    const output = await extractor(trimmed, {
      pooling: 'mean',
      normalize: true,
    });
    return toNormalizedVector(output.data as Float32Array);
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error(
      { err: err instanceof Error ? err.message : String(err) },
      'Embedding generation failed',
    );
    throw AppError.internal('Failed to generate text embedding', 'EMBEDDING_GENERATION_FAILED');
  }
}

export async function generateEmbeddings(
  texts: string[],
  batchSize = 16,
): Promise<number[][]> {
  if (texts.length === 0) return [];

  const sanitized = texts.map((t) => t.trim());
  if (sanitized.some((t) => t.length === 0)) {
    throw AppError.badRequest(
      'Cannot generate embeddings for empty text chunks',
      'EMPTY_EMBEDDING_INPUT',
    );
  }

  if (isGeminiEmbeddingEnabled()) {
    const vectors: number[][] = [];
    const geminiBatchSize = 100;
    for (let i = 0; i < sanitized.length; i += geminiBatchSize) {
      if (i > 0) {
        await new Promise((r) => setTimeout(r, 350));
      }
      const batch = sanitized.slice(i, i + geminiBatchSize);
      const batchVectors = await generateGeminiEmbeddings(batch, 'RETRIEVAL_DOCUMENT');
      vectors.push(...batchVectors);
    }
    return vectors;
  }

  if (isHfEmbeddingEnabled()) {
    const vectors: number[][] = [];
    const remoteBatchSize = Math.max(1, Math.min(batchSize, 16));
    for (let i = 0; i < sanitized.length; i += remoteBatchSize) {
      const batch = sanitized.slice(i, i + remoteBatchSize);
      const batchVectors = await generateRemoteHfEmbeddings(batch);
      vectors.push(...batchVectors);
    }
    return vectors;
  }

  const extractor = await initializeEmbeddingModel();
  const vectors: number[][] = [];

  try {
    for (let i = 0; i < sanitized.length; i += batchSize) {
      const batch = sanitized.slice(i, i + batchSize);
      const output = await extractor(batch, {
        pooling: 'mean',
        normalize: true,
      });

      const data = output.data as Float32Array;
      for (let row = 0; row < batch.length; row += 1) {
        const start = row * EMBEDDING_DIMENSIONS;
        const slice = data.subarray(start, start + EMBEDDING_DIMENSIONS);
        vectors.push(toNormalizedVector(slice));
      }
    }

    return vectors;
  } catch (err) {
    if (err instanceof AppError) throw err;
    logger.error(
      { err: err instanceof Error ? err.message : String(err), batchCount: texts.length },
      'Batch embedding generation failed',
    );
    throw AppError.internal('Failed to generate chunk embeddings', 'EMBEDDING_GENERATION_FAILED');
  }
}

export function formatPgVector(vector: number[]): string {
  return `[${vector.join(',')}]`;
}
