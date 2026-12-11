import { logger } from '../config/logger.js';
import { createUserSupabaseClient } from '../config/supabase.js';
import type { PaginatedResult } from '../types/api.types.js';
import type { ConversationRow, MessageRow } from '../types/database.types.js';
import { AppError } from '../utils/app-error.js';
import type { PaginationQuery } from '../validators/conversation.validator.js';

export async function listConversations(
  userId: string,
  accessToken: string,
  query: PaginationQuery,
): Promise<PaginatedResult<ConversationRow>> {
  const supabase = createUserSupabaseClient(accessToken);
  const { page, limit } = query;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await supabase
    .from('conversations')
    .select('id, user_id, title, created_at, updated_at', { count: 'exact' })
    .eq('user_id', userId)
    .order('updated_at', { ascending: false })
    .range(from, to);

  if (error) {
    throw AppError.internal('Failed to fetch conversations', 'DATABASE_ERROR');
  }

  const total = count ?? 0;

  return {
    items: (data as ConversationRow[]) ?? [],
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export async function getConversationById(
  userId: string,
  accessToken: string,
  conversationId: string,
): Promise<ConversationRow> {
  const supabase = createUserSupabaseClient(accessToken);

  const { data, error } = await supabase
    .from('conversations')
    .select('id, user_id, title, created_at, updated_at')
    .eq('id', conversationId)
    .eq('user_id', userId)
    .maybeSingle<ConversationRow>();

  if (error) {
    throw AppError.internal('Failed to fetch conversation', 'DATABASE_ERROR');
  }

  if (!data) {
    throw AppError.notFound('Conversation not found', 'CONVERSATION_NOT_FOUND');
  }

  return data;
}

export async function listConversationMessages(
  userId: string,
  accessToken: string,
  conversationId: string,
  query: PaginationQuery,
): Promise<PaginatedResult<MessageRow>> {
  // Verify conversation ownership before querying messages
  await getConversationById(userId, accessToken, conversationId);

  const supabase = createUserSupabaseClient(accessToken);
  const { page, limit } = query;
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  const { data, count, error } = await supabase
    .from('messages')
    .select('id, conversation_id, user_id, role, content, citations, created_at', { count: 'exact' })
    .eq('conversation_id', conversationId)
    .eq('user_id', userId)
    .order('created_at', { ascending: true })
    .range(from, to);

  if (error) {
    throw AppError.internal('Failed to fetch conversation messages', 'DATABASE_ERROR');
  }

  const total = count ?? 0;

  return {
    items: (data as MessageRow[]) ?? [],
    pagination: {
      page,
      limit,
      total,
      totalPages: total === 0 ? 0 : Math.ceil(total / limit),
    },
  };
}

export async function createConversation(
  userId: string,
  accessToken: string,
  title?: string,
): Promise<ConversationRow> {
  const supabase = createUserSupabaseClient(accessToken);

  const { data, error } = await supabase
    .from('conversations')
    .insert({
      user_id: userId,
      title: title?.trim() || 'New Conversation',
    })
    .select('id, user_id, title, created_at, updated_at')
    .single<ConversationRow>();

  if (error || !data) {
    throw AppError.internal('Failed to create conversation', 'DATABASE_ERROR');
  }

  return data;
}

export async function deleteConversation(
  userId: string,
  accessToken: string,
  conversationId: string,
): Promise<void> {
  await getConversationById(userId, accessToken, conversationId);

  const supabase = createUserSupabaseClient(accessToken);
  const { data: deleted, error } = await supabase
    .from('conversations')
    .delete()
    .eq('id', conversationId)
    .eq('user_id', userId)
    .select('id')
    .maybeSingle<{ id: string }>();

  if (error) {
    logger.error(
      { conversationId, userId, err: error.message },
      'Failed to delete conversation',
    );
    throw AppError.internal('Failed to delete conversation', 'DATABASE_ERROR');
  }

  if (!deleted) {
    throw AppError.notFound('Conversation not found', 'CONVERSATION_NOT_FOUND');
  }

  logger.info(
    { conversationId, userId },
    'Conversation and associated messages permanently deleted',
  );
}
