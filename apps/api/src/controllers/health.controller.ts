import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { supabaseAdmin } from '../config/supabase.js';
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
      .select('id', { count: 'exact', head: true })
      .limit(1);

    if (error) {
      return next(
        AppError.serviceUnavailable('Supabase database dependency is unavailable', 'DEPENDENCY_UNAVAILABLE'),
      );
    }

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Readora API is ready',
      data: {
        status: 'ready',
        timestamp: new Date().toISOString(),
        dependencies: {
          supabase: 'connected',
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
