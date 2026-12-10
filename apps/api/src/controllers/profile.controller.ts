import type { NextFunction, Request, Response } from 'express';
import * as profileService from '../services/profile.service.js';
import { sendSuccess } from '../utils/api-response.js';
import type { UpdateProfileInput } from '../validators/profile.validator.js';

export async function getMyProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const profile = await profileService.getProfile(req.user!.id, req.accessToken!);
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Profile retrieved successfully',
      data: { profile },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function updateMyProfile(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const profile = await profileService.updateProfile(
      req.user!.id,
      req.accessToken!,
      req.body as UpdateProfileInput,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Profile updated successfully',
      data: { profile },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}
