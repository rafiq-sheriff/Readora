import { pipeline, type FeatureExtractionPipeline } from '@huggingface/transformers';
import { env } from '../../config/env.js';
import { logger } from '../../config/logger.js';
import { AppError } from '../../utils/app-error.js';

export const EMBEDDING_DIMENSIONS = 384;

const MODEL_ALIASES: Record<string, string> = {
  'sentence-transformers/all-MiniLM-L6-v2': 'Xenova/all-MiniLM-L6-v2',
};

let extractorPromise: Promise<FeatureExtractionPipeline> | null = null;

export function resolveEmbeddingModelId(): string {
  return MODEL_ALIASES[env.EMBEDDING_MODEL] ?? env.EMBEDDING_MODEL;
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
