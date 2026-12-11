import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../utils/app-error.js';

interface RateLimitOptions {
  windowMs: number;
  maxRequests: number;
  keyPrefix: string;
}

interface BucketEntry {
  count: number;
  resetAt: number;
}

export function createRateLimiter(options: RateLimitOptions) {
  const buckets = new Map<string, BucketEntry>();
  let requestCounter = 0;

  function pruneExpired(now: number): void {
    for (const [k, entry] of buckets.entries()) {
      if (entry.resetAt <= now) {
        buckets.delete(k);
      }
    }
  }

  return (req: Request, res: Response, next: NextFunction): void => {
    const now = Date.now();
    requestCounter += 1;
    if (requestCounter % 100 === 0) {
      pruneExpired(now);
    }

    const subject = req.user?.id ?? req.ip ?? 'anonymous';
    const key = `${options.keyPrefix}:${subject}`;

    const existing = buckets.get(key);
    if (!existing || existing.resetAt <= now) {
      buckets.set(key, { count: 1, resetAt: now + options.windowMs });
      return next();
    }

    if (existing.count >= options.maxRequests) {
      const retryAfterSeconds = Math.max(1, Math.ceil((existing.resetAt - now) / 1000));
      res.setHeader('Retry-After', String(retryAfterSeconds));
      return next(
        new AppError(
          429,
          'RATE_LIMIT_EXCEEDED',
          'Too many requests. Please wait before trying again.',
        ),
      );
    }

    existing.count += 1;
    return next();
  };
}
