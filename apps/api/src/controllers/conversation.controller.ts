import type { NextFunction, Request, Response } from 'express';
import * as conversationService from '../services/conversation.service.js';
import { AppError } from '../utils/app-error.js';
import { sendSuccess } from '../utils/api-response.js';
import type { PaginationQuery } from '../validators/conversation.validator.js';

export async function listConversations(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const result = await conversationService.listConversations(
      req.user!.id,
      req.accessToken!,
      req.query as unknown as PaginationQuery,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Conversations retrieved successfully',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function getConversation(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const conversationId = req.params.conversationId as string;
    const conversation = await conversationService.getConversationById(
      req.user!.id,
      req.accessToken!,
      conversationId,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Conversation retrieved successfully',
      data: { conversation },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function listMessages(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const conversationId = req.params.conversationId as string;
    const result = await conversationService.listConversationMessages(
      req.user!.id,
      req.accessToken!,
      conversationId,
      req.query as unknown as PaginationQuery,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Conversation messages retrieved successfully',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export function chatReserved(
  _req: Request,
  _res: Response,
  next: NextFunction,
): void {
  next(
    AppError.notImplemented(
      'RAG chat generation endpoint is reserved for Phase 5',
      'CHAT_NOT_IMPLEMENTED',
    ),
  );
}
