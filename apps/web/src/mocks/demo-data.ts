import type { ChatMessage, Conversation, DocumentItem, MessageCitation } from '@/types/api';

/**
 * Isolated demo/mock data used ONLY when backend endpoints are not yet implemented:
 * - POST /api/documents/upload (Phase 4/ingestion)
 * - DELETE /api/documents/:documentId (future)
 * - POST /api/chat (Phase 5/RAG)
 * - DELETE /api/conversations/:conversationId (future)
 *
 * UI components never hardcode mock data directly; they consume these through service adapters.
 */

export const DEMO_DOCUMENTS: DocumentItem[] = [
  {
    id: 'demo-doc-1',
    user_id: 'demo-user',
    title: 'Employee_Handbook_2026.pdf',
    description: 'Sample demo document (shown only when demo preview is enabled)',
    active_version_id: 'demo-ver-2',
    processing_status: 'completed',
    created_at: '2026-12-08T10:00:00.000Z',
    updated_at: '2026-12-09T14:30:00.000Z',
    active_version: {
      id: 'demo-ver-2',
      document_id: 'demo-doc-1',
      version_number: 2,
      storage_path: 'demo/handbook_v2.pdf',
      original_filename: 'Employee_Handbook_2026.pdf',
      file_size: 2_450_000,
      mime_type: 'application/pdf',
      processing_status: 'completed',
      error_message: null,
      created_at: '2026-12-09T14:30:00.000Z',
      activated_at: '2026-12-09T14:31:00.000Z',
    },
  },
];

export const DEMO_CONVERSATIONS: Conversation[] = [
  {
    id: 'demo-conv-1',
    user_id: 'demo-user',
    title: 'Leave policy & remote work guidelines (Demo)',
    created_at: '2026-12-09T15:00:00.000Z',
    updated_at: '2026-12-09T15:05:00.000Z',
  },
];

export const SUGGESTED_QUESTIONS: string[] = [
  'What is the annual leave allowance in the latest handbook?',
  'Summarize the key compliance requirements in section 3.',
  'What are the reimbursement rules for remote work equipment?',
];

export function buildDemoChatReply(question: string, selectedDocTitle?: string): ChatMessage {
  const docName = selectedDocTitle || 'Employee_Handbook_2026.pdf';
  const citations: MessageCitation[] = [
    {
      documentId: 'demo-doc-1',
      documentTitle: docName,
      versionId: 'demo-ver-2',
      versionNumber: 2,
      pageNumber: 4,
      chunkIndex: 12,
      excerpt:
        'Demo preview excerpt: Full-time employees receive 20 days of paid annual leave per calendar year under Version 2 of the policy.',
    },
  ];

  return {
    id: `demo-msg-${Date.now()}`,
    conversation_id: 'demo-conv-1',
    user_id: 'demo-user',
    role: 'assistant',
    content:
      `[Demo Mode — POST /api/chat is reserved for Phase 5 RAG integration]\n\n` +
      `Simulated grounded response for: "${question}"\n\n` +
      `Based on the demo document context, full-time employees receive 20 days of paid annual leave under the active version.`,
    citations,
    created_at: new Date().toISOString(),
    isDemo: true,
  };
}
