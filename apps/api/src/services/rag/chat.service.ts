import { createUserSupabaseClient } from '../../config/supabase.js';
import type { MessageCitation, MessageRow } from '../../types/database.types.js';
import { AppError } from '../../utils/app-error.js';
import { generateGroundedAnswer, resolveFollowUpWithGroq } from '../ai/groq.service.js';
import * as conversationService from '../conversation.service.js';
import { buildConversationalReply, classifyMessageIntent } from './intent.service.js';
import { extractContextAnchor, needsContextualResolution } from './query-rewriter.service.js';
import { retrieveRelevantChunks } from './retrieval.service.js';

export interface AskQuestionInput {
  userId: string;
  accessToken: string;
  question: string;
  conversationId?: string;
  documentIds?: string[];
  versionId?: string;
}

export interface AskQuestionResult {
  conversationId: string;
  userMessage: MessageRow;
  message: MessageRow;
}

const INSUFFICIENT_CONTEXT_ANSWER =
  'I could not find enough information in your uploaded documents to answer this question.';

export async function askQuestion(input: AskQuestionInput): Promise<AskQuestionResult> {
  const { userId, accessToken, question, documentIds, versionId } = input;
  const supabase = createUserSupabaseClient(accessToken);

  // 1. Verify existing conversation ownership or create a new conversation
  let conversationId = input.conversationId;
  let history: Array<{ role: 'user' | 'assistant'; content: string }> = [];

  if (conversationId) {
    await conversationService.getConversationById(userId, accessToken, conversationId);
    const { data: recentMsgs } = await supabase
      .from('messages')
      .select('role, content')
      .eq('conversation_id', conversationId)
      .eq('user_id', userId)
      .order('created_at', { ascending: false })
      .limit(8);

    history = (((recentMsgs as Array<{ role: 'user' | 'assistant'; content: string }>) ?? [])
      .reverse());
  } else {
    const created = await conversationService.createConversation(
      userId,
      accessToken,
      question.slice(0, 80),
    );
    conversationId = created.id;
  }

  // 2. Classify intent before touching document retrieval
  const intentResult = classifyMessageIntent(question, history);

  let answerText = INSUFFICIENT_CONTEXT_ANSWER;
  let citations: MessageCitation[] = [];

  if (!intentResult.requiresRetrieval) {
    // Handle greetings, thanks, capabilities, and small talk conversationally
    answerText = buildConversationalReply(intentResult.intent);
    citations = [];
  } else {
    // 3. Resolve follow-up pronouns/references from conversation history if needed
    let resolvedQuestion: string | undefined;
    if (needsContextualResolution(question, history)) {
      const llmResolved = await resolveFollowUpWithGroq(question, history);
      if (llmResolved) {
        resolvedQuestion = llmResolved;
      } else {
        const anchor = extractContextAnchor(question, history);
        if (anchor) {
          resolvedQuestion = `${question} (${anchor})`;
        }
      }
    }

    // 4. Retrieve relevant chunks from active versions (or explicit versionId) owned by this user
    const chunks = await retrieveRelevantChunks({
      userId,
      accessToken,
      question,
      resolvedQuestion,
      documentIds,
      versionId,
    });

    // 5. Generate grounded answer BEFORE saving messages so Groq failures don't leave partial state
    if (chunks.length > 0) {
      const generated = await generateGroundedAnswer({
        question,
        chunks,
        history,
      });
      answerText = generated.answer;
      citations = generated.citations;
    }
  }

  // 6. Persist user message and assistant message
  const { data: userMsg, error: userMsgErr } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      role: 'user',
      content: question,
      citations: [],
    })
    .select('id, conversation_id, user_id, role, content, citations, created_at')
    .single<MessageRow>();

  if (userMsgErr || !userMsg) {
    throw AppError.internal('Failed to persist user message', 'DATABASE_ERROR');
  }

  const { data: assistantMsg, error: assistantMsgErr } = await supabase
    .from('messages')
    .insert({
      conversation_id: conversationId,
      user_id: userId,
      role: 'assistant',
      content: answerText,
      citations,
    })
    .select('id, conversation_id, user_id, role, content, citations, created_at')
    .single<MessageRow>();

  if (assistantMsgErr || !assistantMsg) {
    throw AppError.internal('Failed to persist assistant message', 'DATABASE_ERROR');
  }

  await supabase
    .from('conversations')
    .update({ updated_at: new Date().toISOString() })
    .eq('id', conversationId)
    .eq('user_id', userId);

  return {
    conversationId,
    userMessage: userMsg,
    message: assistantMsg,
  };
}
