import { Router } from 'express';
import { chatRouter, conversationRouter } from './conversation.routes.js';
import { documentRouter } from './document.routes.js';
import { healthRouter } from './health.routes.js';
import { profileRouter } from './profile.routes.js';

export const apiRouter = Router();

apiRouter.use('/health', healthRouter);
apiRouter.use('/profile', profileRouter);
apiRouter.use('/documents', documentRouter);
apiRouter.use('/conversations', conversationRouter);
apiRouter.use('/chat', chatRouter);
