import type { Response } from 'express';
import type { ApiErrorDetail, ApiErrorResponse, ApiSuccessResponse } from '../types/api.types.js';

interface SuccessOptions<T> {
  statusCode?: number;
  message: string;
  data: T;
  requestId: string;
}

interface ErrorOptions {
  statusCode: number;
  message: string;
  code: string;
  details?: ApiErrorDetail[];
  requestId: string;
}

export function sendSuccess<T>(res: Response, options: SuccessOptions<T>): Response {
  const { statusCode = 200, message, data, requestId } = options;
  const payload: ApiSuccessResponse<T> = {
    success: true,
    message,
    data,
    requestId,
  };
  return res.status(statusCode).json(payload);
}

export function sendError(res: Response, options: ErrorOptions): Response {
  const { statusCode, message, code, details, requestId } = options;
  const payload: ApiErrorResponse = {
    success: false,
    message,
    error: {
      code,
      ...(details && details.length > 0 ? { details } : {}),
    },
    requestId,
  };
  return res.status(statusCode).json(payload);
}
