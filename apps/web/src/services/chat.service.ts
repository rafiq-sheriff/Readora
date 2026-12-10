import { apiRequest, ApiClientError } from '@/lib/api/client';
import type { ChatMessage } from '@/types/api';

export interface SendChatQuestionParams {
  question: string;
  conversationId?: string;
  documentIds?: string[];
}

export type SendChatResult =
  | { pendingRag: false; reply: ChatMessage }
  | { pendingRag: true; message: string };

export async function sendChatQuestion(
  params: SendChatQuestionParams,
): Promise<SendChatResult> {
  try {
    const data = await apiRequest<{ message: ChatMessage }>('/api/chat', {
      method: 'POST',
      body: {
        question: params.question,
        ...(params.conversationId ? { conversationId: params.conversationId } : {}),
        ...(params.documentIds && params.documentIds.length > 0
          ? { documentIds: params.documentIds }
          : {}),
      },
    });
    return { pendingRag: false, reply: data.message };
  } catch (err) {
    if (err instanceof ApiClientError && err.isNotImplemented) {
      return {
        pendingRag: true,
        message: err.message,
      };
    }
    throw err;
  }
}
