import type { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { env } from '../config/env.js';
import { logger } from '../config/logger.js';
import { AppError } from '../utils/app-error.js';
import { sendError } from '../utils/api-response.js';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): Response {
  const requestId = req.requestId || 'unknown';

  if (err instanceof AppError) {
    if (err.statusCode >= 500) {
      logger.error({ requestId, code: err.code, message: err.message }, 'Application server error');
    } else {
      logger.warn({ requestId, code: err.code, statusCode: err.statusCode }, err.message);
    }

    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      code: err.code,
      details: err.details,
      requestId,
    });
  }

  if (err instanceof multer.MulterError) {
    if (err.code === 'LIMIT_FILE_SIZE') {
      return sendError(res, {
        statusCode: 413,
        message: 'Uploaded file exceeds the maximum allowed size',
        code: 'PAYLOAD_TOO_LARGE',
        requestId,
      });
    }

    return sendError(res, {
      statusCode: 400,
      message: 'Invalid multipart file upload',
      code: 'UPLOAD_ERROR',
      requestId,
    });
  }

  if (err instanceof SyntaxError && 'status' in err && (err as { status?: number }).status === 400) {
    return sendError(res, {
      statusCode: 400,
      message: 'Malformed JSON request body',
      code: 'INVALID_JSON',
      requestId,
    });
  }

  const unexpectedMessage =
    env.NODE_ENV === 'production'
      ? 'An unexpected internal error occurred'
      : err instanceof Error
        ? err.message
        : 'Unknown internal error';

  logger.error(
    {
      requestId,
      err: err instanceof Error ? { name: err.name, message: err.message } : { message: String(err) },
    },
    'Unhandled error',
  );

  return sendError(res, {
    statusCode: 500,
    message: unexpectedMessage,
    code: 'INTERNAL_SERVER_ERROR',
    requestId,
  });
}
