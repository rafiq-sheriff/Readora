import type { NextFunction, Request, Response } from 'express';
import * as conversationService from '../services/conversation.service.js';
import { askQuestion } from '../services/rag/chat.service.js';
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

export async function createConversation(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const { title } = req.body as { title?: string };
    const conversation = await conversationService.createConversation(
      req.user!.id,
      req.accessToken!,
      title,
    );
    return sendSuccess(res, {
      statusCode: 201,
      message: 'Conversation created successfully',
      data: { conversation },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function deleteConversation(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const conversationId = req.params.conversationId as string;
    await conversationService.deleteConversation(
      req.user!.id,
      req.accessToken!,
      conversationId,
    );
    return sendSuccess(res, {
      statusCode: 200,
      message: 'Conversation deleted successfully',
      data: { deleted: true, conversationId },
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}

export async function handleChat(
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<Response | void> {
  try {
    const { question, conversationId, documentIds, versionId } = req.body as {
      question: string;
      conversationId?: string;
      documentIds?: string[];
      versionId?: string;
    };

    const result = await askQuestion({
      userId: req.user!.id,
      accessToken: req.accessToken!,
      question,
      conversationId,
      documentIds,
      versionId,
    });

    return sendSuccess(res, {
      statusCode: 200,
      message: 'Answer generated successfully',
      data: result,
      requestId: req.requestId,
    });
  } catch (err) {
    return next(err);
  }
}
