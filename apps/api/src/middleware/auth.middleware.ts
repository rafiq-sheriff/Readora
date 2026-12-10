import type { NextFunction, Request, Response } from 'express';
import { supabaseAdmin } from '../config/supabase.js';
import { AppError } from '../utils/app-error.js';

export async function requireAuth(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  try {
    const authHeader = req.header('authorization');
    if (!authHeader) {
      return next(AppError.unauthorized('Authorization header is required', 'MISSING_AUTH_TOKEN'));
    }

    const parts = authHeader.trim().split(/\s+/);
    if (parts.length !== 2 || parts[0]?.toLowerCase() !== 'bearer' || !parts[1]) {
      return next(
        AppError.unauthorized('Authorization header must use Bearer token format', 'INVALID_AUTH_HEADER'),
      );
    }

    const token = parts[1];
    const { data, error } = await supabaseAdmin.auth.getUser(token);

    if (error || !data?.user) {
      return next(AppError.unauthorized('Invalid or expired access token', 'INVALID_AUTH_TOKEN'));
    }

    req.user = {
      id: data.user.id,
      ...(data.user.email ? { email: data.user.email } : {}),
    };
    req.accessToken = token;

    return next();
  } catch (err) {
    return next(err);
  }
}
