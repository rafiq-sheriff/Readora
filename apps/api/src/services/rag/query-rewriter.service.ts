export interface RewrittenQuery {
  originalQuestion: string;
  embeddingQuery: string;
  keywordQuery: string;
  matchedIntentLabels: string[];
}

interface ConceptExpansion {
  label: string;
  pattern: RegExp;
  terms: string[];
}

const CONCEPT_EXPANSIONS: ConceptExpansion[] = [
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
      /\b(experienc\w*|work\w*|employ\w*|compan\w*|career|job\w*|role\w*|intern\w*|responsibilit\w*|tenure|years)\b/i,
    terms: ['experience', 'work', 'employment', 'company', 'role', 'career'],
  },
  {
    label: 'skills',
    pattern:
      /\b(skill\w*|technolog\w*|tech\s*stack|program\w*|languag\w*|framework\w*|tool\w*|databas\w*|librar\w*|know\w*)\b/i,
    terms: ['skills', 'technical', 'technologies', 'programming', 'frameworks', 'tools'],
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
  /\b(what|is|are|was|were|the|a|an|his|her|their|its|he|she|they|does|do|did|has|have|had|can|could|would|please|tell|me|about|which|where|when|who|how|many|much|often|hold|attend|complete|known|for|in|of|to|from|with)\b/gi;

export function rewriteRetrievalQuery(originalQuestion: string): RewrittenQuery {
  const cleaned = originalQuestion.trim();
  const stripped = cleaned
    .replace(/[?!.,;:'"()[\]{}]/g, ' ')
    .replace(CONVERSATIONAL_FILLER, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  const coreTerms = stripped || cleaned;
  const matchedIntentLabels: string[] = [];
  const expansionTerms = new Set<string>(coreTerms.split(' ').filter(Boolean));

  for (const expansion of CONCEPT_EXPANSIONS) {
    if (expansion.pattern.test(cleaned)) {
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
      ? `${coreTerms} — ${expandedList.join(', ')}`
      : coreTerms;

  return {
    originalQuestion: cleaned,
    embeddingQuery,
    keywordQuery,
    matchedIntentLabels,
  };
}
