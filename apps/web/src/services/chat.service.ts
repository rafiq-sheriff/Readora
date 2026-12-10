import { apiRequest, ApiClientError } from '@/lib/api/client';
import { buildDemoChatReply } from '@/mocks/demo-data';
import type { ChatMessage } from '@/types/api';

export interface SendChatQuestionParams {
  question: string;
  conversationId?: string;
  documentIds?: string[];
  selectedDocTitle?: string;
}

export interface SendChatResult {
  reply: ChatMessage;
  isDemoMode: boolean;
}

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
    return { reply: data.message, isDemoMode: false };
  } catch (err) {
    if (err instanceof ApiClientError && err.isNotImplemented) {
      return {
        reply: buildDemoChatReply(params.question, params.selectedDocTitle),
        isDemoMode: true,
      };
    }
    throw err;
  }
}
