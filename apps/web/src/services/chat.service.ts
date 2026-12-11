import { apiRequest } from '@/lib/api/client';
import type { ChatMessage } from '@/types/api';

export interface SendChatQuestionParams {
  question: string;
  conversationId?: string;
  documentIds?: string[];
  versionId?: string;
}

export interface SendChatResult {
  conversationId: string;
  userMessage: ChatMessage;
  message: ChatMessage;
}

export async function sendChatQuestion(
  params: SendChatQuestionParams,
): Promise<SendChatResult> {
  return apiRequest<SendChatResult>('/api/chat', {
    method: 'POST',
    body: {
      question: params.question,
      ...(params.conversationId ? { conversationId: params.conversationId } : {}),
      ...(params.documentIds && params.documentIds.length > 0
        ? { documentIds: params.documentIds }
        : {}),
      ...(params.versionId ? { versionId: params.versionId } : {}),
    },
  });
}
