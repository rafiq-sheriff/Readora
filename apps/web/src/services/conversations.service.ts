import { apiRequest } from '@/lib/api/client';
import type { ChatMessage, Conversation, PaginatedResult } from '@/types/api';

export async function fetchConversations(
  page = 1,
  limit = 20,
): Promise<PaginatedResult<Conversation>> {
  return apiRequest<PaginatedResult<Conversation>>(
    `/api/conversations?page=${page}&limit=${limit}`,
  );
}

export async function fetchConversationById(conversationId: string): Promise<Conversation> {
  const data = await apiRequest<{ conversation: Conversation }>(
    `/api/conversations/${conversationId}`,
  );
  return data.conversation;
}

export async function fetchConversationMessages(
  conversationId: string,
  page = 1,
  limit = 50,
): Promise<PaginatedResult<ChatMessage>> {
  return apiRequest<PaginatedResult<ChatMessage>>(
    `/api/conversations/${conversationId}/messages?page=${page}&limit=${limit}`,
  );
}

export async function createConversation(title?: string): Promise<Conversation> {
  const data = await apiRequest<{ conversation: Conversation }>('/api/conversations', {
    method: 'POST',
    body: title ? { title } : {},
  });
  return data.conversation;
}

export async function deleteConversationById(conversationId: string): Promise<void> {
  await apiRequest<{ deleted: boolean; conversationId: string }>(
    `/api/conversations/${conversationId}`,
    {
      method: 'DELETE',
    },
  );
}
