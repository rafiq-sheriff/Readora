import { Router } from 'express';
import { getMyProfile, updateMyProfile } from '../controllers/profile.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import { updateProfileSchema } from '../validators/profile.validator.js';

export const profileRouter = Router();

profileRouter.use(requireAuth);

profileRouter.get('/', getMyProfile);
profileRouter.patch('/', validate({ body: updateProfileSchema }), updateMyProfile);
