import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { supabaseAdmin } from '../config/supabase.js';
import {
  isGeminiEmbeddingEnabled,
  isHfEmbeddingEnabled,
} from '../services/embeddings/embedding.service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/api-response.js';

export function getLiveness(req: Request, res: Response): Response {
  return sendSuccess(res, {
    statusCode: 200,
    message: 'Readora API is running',
    data: {
      status: 'healthy',
      timestamp: new Date().toISOString(),
      environment: env.NODE_ENV,
    },
    requestId: req.requestId,
  });
}

export async function getReadiness(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const { error } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .limit(1);

    if (error) {
      let supabaseHost = 'unknown';
      try {
        supabaseHost = new URL(env.SUPABASE_URL).host;
      } catch {
        // ignore invalid URL
      }

      logger.error(
        {
          requestId: req.requestId,
          code: error.code,
          err: error.message,
          supabaseHost,
        },
        'Readiness check failed on Supabase query',
      );
      return next(
        AppError.serviceUnavailable('Supabase database dependency is unavailable', 'DEPENDENCY_UNAVAILABLE'),
      );
    }

    const groqConfigured = Boolean(
      env.GROQ_API_KEY?.trim() && env.GROQ_API_KEY.trim() !== 'your-groq-api-key',
    );

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Readora API is ready',
      data: {
        status: 'ready',
        timestamp: new Date().toISOString(),
        dependencies: {
          supabase: 'connected',
          groq: groqConfigured ? 'configured' : 'unconfigured',
          embeddings: isGeminiEmbeddingEnabled()
            ? 'gemini-embedding'
            : isHfEmbeddingEnabled()
              ? 'huggingface-inference'
              : 'local-transformers',
        },
      },
      requestId: req.requestId,
    });
  } catch {
    return next(
      AppError.serviceUnavailable('Supabase database dependency is unavailable', 'DEPENDENCY_UNAVAILABLE'),
    );
  }
}
