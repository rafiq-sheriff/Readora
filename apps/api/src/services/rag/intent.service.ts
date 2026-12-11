import type { ConversationTurn } from '../ai/groq.service.js';

export type MessageIntent =
  | 'greeting'
  | 'gratitude'
  | 'farewell'
  | 'acknowledgment'
  | 'capability'
  | 'smalltalk'
  | 'follow_up'
  | 'document_question';

export interface IntentClassification {
  intent: MessageIntent;
  requiresRetrieval: boolean;
  isConversational: boolean;
  normalizedText: string;
}

const GREETING_PATTERN =
  /^(hi+|hello+|hey+|heya|howdy|yo|sup|greetings|good\s+(?:morning|afternoon|evening|day))(?:\s+(?:there|readora|assistant|ai|friend|team))?$/i;

const GRATITUDE_PATTERN =
  /^(?:thank\s+you(?:\s+(?:so\s+much|very\s+much|a\s+lot))?|thanks(?:\s+(?:a\s+lot|so\s+much|very\s+much))?|thx|ty|much\s+appreciated|appreciate\s+it|cheers)(?:\s+(?:readora|assistant))?$/i;

const FAREWELL_PATTERN =
  /^(?:bye+|goodbye|see\s+ya|see\s+you(?:\s+(?:later|soon))?|take\s+care|cya|have\s+a\s+(?:good|great|nice)\s+(?:day|evening|one))$/i;

const ACKNOWLEDGMENT_PATTERN =
  /^(?:ok|okay|k|kk|got\s+it|cool|great|awesome|nice|perfect|sounds\s+good|understood|alright|makes\s+sense|sure)$/i;

const CAPABILITY_PATTERN =
  /^(?:help|help\s+me|can\s+you\s+help(?:\s+me)?|could\s+you\s+help(?:\s+me)?|how\s+can\s+you\s+help(?:\s+me)?|what\s+can\s+you\s+do(?:\s+for\s+me)?|what\s+do\s+you\s+do|who\s+are\s+you|what\s+are\s+you|what\s+is\s+readora|how\s+do\s+you\s+work)$/i;

const SMALLTALK_PATTERN =
  /^(?:how\s+are\s+you(?:\s+doing)?|how(?:'s|\s+is)\s+it\s+going|what(?:'s|\s+is)\s+up|whats\s+up|how\s+do\s+you\s+do)$/i;

const FOLLOW_UP_PRONOUN_OR_REF_PATTERN =
  /\b(it|its|they|them|their|this|that|these|those|he|him|his|she|her|hers|the\s+first|the\s+second|the\s+third|the\s+last|the\s+previous|first\s+one|second\s+one|third\s+one|last\s+one|that\s+project|this\s+project|the\s+project|same\s+project|more\s+about|elaborate|expand\s+on|explain\s+more)\b/i;

const FOLLOW_UP_CONTINUATION_PREFIX =
  /^(?:and\b|also\b|what\s+about\b|how\s+about\b|tell\s+me\s+more\b|any\s+other\b)/i;

function normalizeForIntent(raw: string): string {
  return raw
    .trim()
    .replace(/[!?.~,;:'"()[\]{}]+$/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

export function stripLeadingGreeting(raw: string): string {
  return raw
    .trim()
    .replace(
      /^(?:hi+|hello+|hey+|good\s+(?:morning|afternoon|evening))[\s,!.:-]+/i,
      '',
    )
    .trim();
}

export function classifyMessageIntent(
  message: string,
  history: ConversationTurn[] = [],
): IntentClassification {
  const normalized = normalizeForIntent(message);

  if (!normalized) {
    return {
      intent: 'greeting',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  if (GREETING_PATTERN.test(normalized)) {
    return {
      intent: 'greeting',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  if (GRATITUDE_PATTERN.test(normalized)) {
    return {
      intent: 'gratitude',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  if (FAREWELL_PATTERN.test(normalized)) {
    return {
      intent: 'farewell',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  if (ACKNOWLEDGMENT_PATTERN.test(normalized)) {
    return {
      intent: 'acknowledgment',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  if (CAPABILITY_PATTERN.test(normalized)) {
    return {
      intent: 'capability',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  if (SMALLTALK_PATTERN.test(normalized)) {
    return {
      intent: 'smalltalk',
      requiresRetrieval: false,
      isConversational: true,
      normalizedText: normalized,
    };
  }

  const hasHistory = history.length > 0;
  const isFollowUp =
    hasHistory &&
    (FOLLOW_UP_PRONOUN_OR_REF_PATTERN.test(normalized) ||
      FOLLOW_UP_CONTINUATION_PREFIX.test(normalized));

  return {
    intent: isFollowUp ? 'follow_up' : 'document_question',
    requiresRetrieval: true,
    isConversational: false,
    normalizedText: normalized,
  };
}

export function buildConversationalReply(intent: MessageIntent): string {
  switch (intent) {
    case 'greeting':
      return "Hello! I'm Readora, your document intelligence assistant. Ask me anything about your uploaded PDFs—summaries, projects, skills, key clauses, or specific details—and I'll provide answers backed by page citations.";
    case 'gratitude':
      return "You're welcome! Let me know if you have any other questions about your documents.";
    case 'farewell':
      return 'Goodbye! Feel free to return anytime you need help analyzing your documents.';
    case 'acknowledgment':
      return 'Got it. Whenever you are ready, ask a question about your uploaded documents.';
    case 'capability':
      return [
        'I can help you analyze and query your uploaded PDF documents with grounded, page-cited answers. Here is what you can ask me to do:',
        '- Summarize key sections, findings, or full documents',
        '- Extract specific details such as projects, technical skills, education, policies, or dates',
        '- Answer follow-up questions using conversation context',
        '- Point out when a detail is not present in your uploaded documents',
        '',
        'Select a document (or search across all active documents) and ask your question whenever you are ready.',
      ].join('\n');
    case 'smalltalk':
      return "I'm doing well and ready to help! What would you like to explore in your uploaded documents?";
    default:
      return "I'm here to help you with your uploaded documents. What would you like to know?";
  }
}
