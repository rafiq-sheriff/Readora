import type { ApiErrorDetail } from '../types/api.types.js';

export class AppError extends Error {
  public readonly statusCode: number;
  public readonly code: string;
  public readonly details?: ApiErrorDetail[];
  public readonly isOperational: boolean;

  constructor(
    statusCode: number,
    code: string,
    message: string,
    details?: ApiErrorDetail[],
    isOperational = true,
  ) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    this.isOperational = isOperational;
    Object.setPrototypeOf(this, AppError.prototype);
  }

  static badRequest(message: string, code = 'BAD_REQUEST', details?: ApiErrorDetail[]) {
    return new AppError(400, code, message, details);
  }

  static unauthorized(message = 'Authentication required', code = 'UNAUTHORIZED') {
    return new AppError(401, code, message);
  }

  static forbidden(message = 'Access denied', code = 'FORBIDDEN') {
    return new AppError(403, code, message);
  }

  static notFound(message = 'Resource not found', code = 'NOT_FOUND') {
    return new AppError(404, code, message);
  }

  static conflict(message: string, code = 'CONFLICT') {
    return new AppError(409, code, message);
  }

  static validationError(message = 'Validation failed', details?: ApiErrorDetail[]) {
    return new AppError(422, 'VALIDATION_ERROR', message, details);
  }

  static serviceUnavailable(message = 'Required dependency unavailable', code = 'SERVICE_UNAVAILABLE') {
    return new AppError(503, code, message);
  }

  static notImplemented(message = 'Endpoint reserved for a future phase', code = 'NOT_IMPLEMENTED') {
    return new AppError(501, code, message);
  }

  static internal(message = 'Internal server error', code = 'INTERNAL_SERVER_ERROR') {
    return new AppError(500, code, message, undefined, false);
  }
}
