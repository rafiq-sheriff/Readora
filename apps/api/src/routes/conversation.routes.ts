import { Router } from 'express';
import {
  createConversation,
  deleteConversation,
  getConversation,
  handleChat,
  listConversations,
  listMessages,
} from '../controllers/conversation.controller.js';
import { requireAuth } from '../middleware/auth.middleware.js';
import { validate } from '../middleware/validate.middleware.js';
import {
  chatRequestBodySchema,
  conversationIdParamsSchema,
  createConversationBodySchema,
  paginationQuerySchema,
} from '../validators/conversation.validator.js';

export const conversationRouter = Router();

conversationRouter.use(requireAuth);

conversationRouter.get('/', validate({ query: paginationQuerySchema }), listConversations);
conversationRouter.post('/', validate({ body: createConversationBodySchema }), createConversation);
conversationRouter.get(
  '/:conversationId',
  validate({ params: conversationIdParamsSchema }),
  getConversation,
);
conversationRouter.delete(
  '/:conversationId',
  validate({ params: conversationIdParamsSchema }),
  deleteConversation,
);
conversationRouter.get(
  '/:conversationId/messages',
  validate({ params: conversationIdParamsSchema, query: paginationQuerySchema }),
  listMessages,
);

// RAG chat generation endpoint (mounted at /api/chat in routes/index.ts)
export const chatRouter = Router();
chatRouter.use(requireAuth);
chatRouter.post('/', validate({ body: chatRequestBodySchema }), handleChat);
