import type { ConversationTurn } from '../ai/groq.service.js';
import { stripLeadingGreeting } from './intent.service.js';

export interface RewrittenQuery {
  originalQuestion: string;
  resolvedQuestion: string;
  embeddingQuery: string;
  keywordQuery: string;
  coreTerms: string[];
  matchedIntentLabels: string[];
}

interface ConceptExpansion {
  label: string;
  pattern: RegExp;
  terms: string[];
}

const CONCEPT_EXPANSIONS: ConceptExpansion[] = [
  {
    label: 'projects',
    pattern:
      /\b(project\w*|portfolio|case\s*stud\w*|capstone|built|develop\w*|implement\w*|worked\s+on)\b/i,
    terms: ['projects', 'project', 'built', 'developed', 'implemented', 'portfolio'],
  },
  {
    label: 'education',
    pattern:
      /\b(educat\w*|qualif\w*|degre\w*|academ\w*|universit\w*|colleg\w*|graduat\w*|school\w*|b\.?tech|b\.?e|m\.?tech|b\.?sc|m\.?sc|phd|bachelor\w*|master\w*|diploma|cgpa|gpa)\b/i,
    terms: [
      'education',
      'qualification',
      'academic',
      'degree',
      'university',
      'college',
      'graduation',
    ],
  },
  {
    label: 'experience',
    pattern:
      /\b(experienc\w*|work\s+history|work\s+experienc\w*|employ\w*|compan\w*|career|job\w*|role\w*|intern\w*|responsibilit\w*|tenure)\b/i,
    terms: ['experience', 'employment', 'company', 'role', 'career'],
  },
  {
    label: 'skills',
    pattern:
      /\b(skill\w*|technolog\w*|tech\s*stack|program\w*|languag\w*|framework\w*|tool\w*|databas\w*|librar\w*|know\w*)\b/i,
    terms: ['skills', 'technical', 'technologies', 'programming', 'frameworks', 'tools'],
  },
  {
    label: 'location',
    pattern:
      /\b(locat\w*|city|cities|countr\w*|address|based\s+in|residing|lives\s+in|hometown)\b/i,
    terms: ['location', 'city', 'country', 'address', 'based'],
  },
  {
    label: 'certifications',
    pattern:
      /\b(certif\w*|licens\w*|award\w*|honor\w*|achievement\w*|credential\w*)\b/i,
    terms: ['certification', 'certificate', 'award', 'achievement', 'credential'],
  },
  {
    label: 'summary',
    pattern:
      /\b(summar\w*|overview|profile|highlights|key\s+points|takeaways)\b/i,
    terms: ['summary', 'overview', 'profile', 'highlights'],
  },
  {
    label: 'leave_policy',
    pattern: /\b(leav\w*|pto|vacat\w*|sick|holiday\w*|entitle\w*|allowanc\w*|time\s*off)\b/i,
    terms: ['leave', 'entitlement', 'allowance', 'annual', 'sick', 'policy', 'days'],
  },
  {
    label: 'remote_work',
    pattern: /\b(remote|wfh|hybrid|work\s*from\s*home|telecommut\w*)\b/i,
    terms: ['remote', 'work', 'hybrid', 'policy', 'days', 'week'],
  },
  {
    label: 'compensation',
    pattern: /\b(salar\w*|compensat\w*|pay|stipend|reimburs\w*|benefit\w*|bonus)\b/i,
    terms: ['compensation', 'salary', 'benefits', 'stipend', 'reimbursement'],
  },
];

const CONVERSATIONAL_FILLER =
  /\b(what|is|are|was|were|be|been|being|the|a|an|his|her|hers|their|its|he|she|they|him|them|it|this|that|these|those|does|do|did|has|have|had|can|could|would|should|will|may|might|please|tell|me|about|which|where|when|who|how|many|much|often|hold|attend|complete|known|for|in|of|to|from|with|on|at|by|into|onto|upon|any|some|all|every|list|give|show|find|currently|presently|done|worked|used|mention|mentioned|more|else|there|here)\b/gi;

const CONTEXT_DEPENDENT_PATTERN =
  /\b(it|its|they|them|their|this|that|these|those|the\s+first|the\s+second|the\s+third|the\s+last|the\s+previous|first\s+one|second\s+one|third\s+one|last\s+one|that\s+project|this\s+project|the\s+project|same\s+project|more\s+about|elaborate|expand\s+on|explain\s+more)\b/i;

const ORDINAL_MAP: Record<string, number> = {
  first: 0,
  '1st': 0,
  second: 1,
  '2nd': 1,
  third: 2,
  '3rd': 2,
};

/**
 * Deterministic fallback to extract a likely subject/entity from recent conversation history
 * when resolving anaphoric follow-ups (e.g. "the first project", "it").
 */
export function extractContextAnchor(
  question: string,
  history: ConversationTurn[],
): string | null {
  if (history.length === 0) return null;

  const recentAssistant = [...history].reverse().find((t) => t.role === 'assistant')?.content ?? '';
  if (!recentAssistant) return null;

  const ordinalMatch = question.match(/\b(first|1st|second|2nd|third|3rd)\b/i);
  if (ordinalMatch) {
    const idx = ORDINAL_MAP[ordinalMatch[1]!.toLowerCase()] ?? 0;
    const listLines = recentAssistant
      .split('\n')
      .map((l) => l.trim())
      .filter((l) => /^(?:[-•*]|\d+[.)])\s+/.test(l));

    if (listLines[idx]) {
      const cleanedLine = listLines[idx]!
        .replace(/^(?:[-•*]|\d+[.)])\s+/, '')
        .split(/[:–—(-]/)[0]!
        .trim();
      if (cleanedLine.length > 1 && cleanedLine.length <= 80) {
        return cleanedLine;
      }
    }
  }

  const entities = recentAssistant.match(/\b[A-Z][a-zA-Z0-9.+-]*(?:\s+[A-Z][a-zA-Z0-9.+-]*){0,3}\b/g);
  if (entities && entities.length > 0) {
    const stopEntities = new Set(['I', 'The', 'This', 'That', 'These', 'Those', 'Here', 'Yes', 'No', 'Page', 'Version', 'Sources', 'Readora']);
    const filtered = entities.filter((e) => !stopEntities.has(e) && e.length > 1);
    if (filtered.length > 0) {
      return filtered.slice(0, 2).join(' ');
    }
  }

  return null;
}

export function needsContextualResolution(
  question: string,
  history: ConversationTurn[],
): boolean {
  if (history.length === 0) return false;
  return CONTEXT_DEPENDENT_PATTERN.test(question);
}

export function rewriteRetrievalQuery(
  originalQuestion: string,
  resolvedQuestion?: string,
): RewrittenQuery {
  const cleaned = originalQuestion.trim();
  const effectiveRaw = (resolvedQuestion ?? cleaned).trim();
  const withoutGreeting = stripLeadingGreeting(effectiveRaw) || effectiveRaw;

  const stripped = withoutGreeting
    .replace(/[?!.,;:'"()[\]{}]/g, ' ')
    .replace(CONVERSATIONAL_FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const coreText = stripped || withoutGreeting;
  const coreTerms = coreText.split(' ').filter(Boolean);
  const matchedIntentLabels: string[] = [];
  const expansionTerms = new Set<string>(coreTerms);

  const hasProjectsSignal =
    /\b(project\w*|portfolio|case\s*stud\w*|capstone)\b/i.test(withoutGreeting);

  for (const expansion of CONCEPT_EXPANSIONS) {
    // Avoid polluting project queries with generic employment/company terms
    // unless experience/employment/company/job/role is explicitly asked.
    if (
      expansion.label === 'experience' &&
      hasProjectsSignal &&
      !/\b(experienc\w*|employ\w*|compan\w*|career|job\w*|role\w*)\b/i.test(withoutGreeting)
    ) {
      continue;
    }

    if (expansion.pattern.test(withoutGreeting)) {
      matchedIntentLabels.push(expansion.label);
      for (const term of expansion.terms) {
        expansionTerms.add(term);
      }
    }
  }

  const expandedList = Array.from(expansionTerms);
  const keywordQuery = expandedList.join(' ');
  const embeddingQuery =
    matchedIntentLabels.length > 0
      ? `${withoutGreeting} — ${expandedList.join(', ')}`
      : withoutGreeting;

  return {
    originalQuestion: cleaned,
    resolvedQuestion: withoutGreeting,
    embeddingQuery,
    keywordQuery,
    coreTerms,
    matchedIntentLabels,
  };
}
