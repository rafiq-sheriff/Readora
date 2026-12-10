'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import {
  FileText,
  Loader2,
  MessageSquarePlus,
  RefreshCw,
  Send,
  Sparkles,
} from 'lucide-react';
import { SUGGESTED_QUESTIONS } from '@/mocks/demo-data';
import { sendChatQuestion } from '@/services/chat.service';
import {
  createConversation,
  fetchConversationMessages,
  fetchConversations,
} from '@/services/conversations.service';
import { fetchDocuments } from '@/services/documents.service';
import { cn, formatTime } from '@/lib/utils/cn';
import type { ChatMessage, Conversation, DocumentItem } from '@/types/api';
import { CitationList } from '@/components/chat/citation-badge';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';

export function ChatWorkspace() {
  const searchParams = useSearchParams();
  const initialConversationId = searchParams.get('conversationId') || undefined;
  const initialDocumentId = searchParams.get('documentId') || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(
    initialConversationId,
  );
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>(initialDocumentId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const skipNextHistoryLoadRef = useRef(false);

  useEffect(() => {
    let active = true;
    async function loadSidebarData() {
      try {
        const [convsRes, docsRes] = await Promise.all([
          fetchConversations(1, 30),
          fetchDocuments({ page: 1, limit: 50 }),
        ]);
        if (!active) return;
        setConversations(convsRes.items);
        setDocuments(docsRes.items);
      } catch {
        // Non-fatal: chat workspace remains usable in demo mode
      }
    }
    loadSidebarData();
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }

    if (skipNextHistoryLoadRef.current) {
      skipNextHistoryLoadRef.current = false;
      return;
    }

    let active = true;
    async function loadMessages() {
      setLoadingHistory(true);
      setError(null);
      try {
        const res = await fetchConversationMessages(activeConversationId!, 1, 50);
        if (!active) return;
        setMessages(res.items);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load conversation messages.');
      } finally {
        if (active) setLoadingHistory(false);
      }
    }
    loadMessages();
    return () => {
      active = false;
    };
  }, [activeConversationId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const selectedDocument = documents.find((d) => d.id === selectedDocumentId);
  const isSelectedDocProcessing =
    selectedDocument &&
    !selectedDocument.active_version_id &&
    (selectedDocument.processing_status === 'pending' ||
      selectedDocument.processing_status === 'processing');

  async function submitQuestion(rawQuestion: string) {
    const trimmed = rawQuestion.trim();
    if (!trimmed || sending) return;

    if (isSelectedDocProcessing) {
      setError('This document is still processing. Please wait until it completes before chatting.');
      return;
    }

    setError(null);
    setLastFailedQuestion(null);

    const optimisticUserMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      conversation_id: activeConversationId || 'pending',
      user_id: 'current-user',
      role: 'user',
      content: trimmed,
      citations: [],
      created_at: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMsg]);
    setInputValue('');
    setSending(true);

    try {
      const result = await sendChatQuestion({
        question: trimmed,
        conversationId: activeConversationId,
        documentIds: selectedDocumentId ? [selectedDocumentId] : undefined,
      });

      if (!activeConversationId && result.conversationId) {
        skipNextHistoryLoadRef.current = true;
        setActiveConversationId(result.conversationId);
        const convsRes = await fetchConversations(1, 30);
        setConversations(convsRes.items);
      }

      setMessages((prev) => [
        ...prev.filter((m) => m.id !== optimisticUserMsg.id),
        result.userMessage,
        result.message,
      ]);
    } catch (err) {
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMsg.id));
      setError(err instanceof Error ? err.message : 'Failed to generate answer.');
      setLastFailedQuestion(trimmed);
    } finally {
      setSending(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submitQuestion(inputValue);
    }
  }

  async function handleNewChat() {
    setError(null);
    setLastFailedQuestion(null);
    try {
      const created = await createConversation('New Conversation');
      setConversations((prev) => [created, ...prev]);
      setActiveConversationId(created.id);
      setMessages([]);
    } catch {
      setActiveConversationId(undefined);
      setMessages([]);
    }
  }

  return (
    <div className="flex h-[calc(100vh-8rem)] flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-2xs lg:flex-row">
      {/* Chat History Sidebar */}
      <aside className="flex w-full shrink-0 flex-col border-b border-slate-200 bg-slate-50/70 lg:w-64 lg:border-b-0 lg:border-r">
        <div className="flex items-center justify-between border-b border-slate-200 p-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
            Conversations
          </span>
          <Button variant="outline" size="sm" onClick={handleNewChat}>
            <MessageSquarePlus className="h-3.5 w-3.5" />
            New Chat
          </Button>
        </div>

        <div className="max-h-40 flex-1 overflow-y-auto p-2 lg:max-h-none">
          {conversations.length === 0 ? (
            <p className="px-2 py-4 text-xs text-slate-500">
              No saved conversations yet. Start a thread on the right.
            </p>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => setActiveConversationId(conv.id)}
                    className={cn(
                      'w-full truncate rounded-lg px-2.5 py-2 text-left text-xs font-medium transition-colors',
                      activeConversationId === conv.id
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900',
                    )}
                  >
                    {conv.title || 'Untitled Conversation'}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </aside>

      {/* Main Conversation Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Context Bar */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-200 px-4 py-3">
          <div className="flex items-center gap-2">
            <FileText className="h-4 w-4 text-slate-400" />
            <label htmlFor="chat-doc-select" className="text-xs font-medium text-slate-600">
              Context:
            </label>
            <select
              id="chat-doc-select"
              value={selectedDocumentId}
              onChange={(e) => setSelectedDocumentId(e.target.value)}
              className="h-8 rounded-md border border-slate-200 bg-white px-2.5 text-xs text-slate-800 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <option value="">All Active Documents</option>
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id}>
                  {doc.title}
                </option>
              ))}
            </select>
          </div>
          {isSelectedDocProcessing ? (
            <Badge variant="warning">Document still processing</Badge>
          ) : null}
        </div>

        {/* Messages Stream */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6">
          {loadingHistory ? (
            <div className="flex items-center justify-center py-12 text-sm text-slate-500">
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Loading messages...
            </div>
          ) : messages.length === 0 ? (
            <div className="mx-auto flex max-w-lg flex-col items-center justify-center py-10 text-center">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <Sparkles className="h-5 w-5" />
              </div>
              <h2 className="mt-4 text-lg font-semibold text-slate-900">
                Ask questions about your documents
              </h2>
              <p className="mt-1.5 text-sm text-slate-500">
                Readora answers using retrieved passages and preserves document and page citations.
              </p>

              <div className="mt-6 w-full space-y-2">
                <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
                  Suggested Questions
                </p>
                {SUGGESTED_QUESTIONS.map((q) => (
                  <button
                    key={q}
                    type="button"
                    onClick={() => submitQuestion(q)}
                    className="w-full rounded-lg border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-left text-xs font-medium text-slate-700 transition-colors hover:border-indigo-200 hover:bg-indigo-50/50 hover:text-indigo-900"
                  >
                    {q}
                  </button>
                ))}
              </div>
              {documents.length === 0 ? (
                <p className="mt-5 text-xs text-slate-500">
                  Need to add a PDF?{' '}
                  <Link href="/documents/upload" className="font-medium text-indigo-600 hover:underline">
                    Upload a document
                  </Link>
                </p>
              ) : null}
            </div>
          ) : (
            <div className="space-y-4">
              {messages.map((msg) => {
                const isUser = msg.role === 'user';
                return (
                  <div
                    key={msg.id}
                    className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}
                  >
                    <div
                      className={cn(
                        'max-w-2xl rounded-xl px-4 py-3 text-sm leading-relaxed',
                        isUser
                          ? 'bg-indigo-600 text-white'
                          : 'border border-slate-200 bg-slate-50/80 text-slate-800',
                      )}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      {!isUser ? (
                        <CitationList citations={msg.citations} isDemo={msg.isDemo} />
                      ) : null}
                    </div>
                    <span className="mt-1 px-1 text-[11px] text-slate-400">
                      {formatTime(msg.created_at)}
                    </span>
                  </div>
                );
              })}

              {sending ? (
                <div className="flex items-start">
                  <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs text-slate-600">
                    <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-600" />
                    Searching document context...
                  </div>
                </div>
              ) : null}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Error + Retry Banner */}
        {error ? (
          <div className="border-t border-slate-200 px-4 py-2">
            <Alert variant="error" title="Message failed">
              <div className="flex items-center justify-between gap-2">
                <span>{error}</span>
                {lastFailedQuestion ? (
                  <Button
                    size="sm"
                    variant="outline"
                    onClick={() => submitQuestion(lastFailedQuestion)}
                  >
                    <RefreshCw className="h-3 w-3" />
                    Retry
                  </Button>
                ) : null}
              </div>
            </Alert>
          </div>
        ) : null}

        {/* Message Input */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            submitQuestion(inputValue);
          }}
          className="border-t border-slate-200 bg-white p-3 sm:p-4"
        >
          <div className="flex items-end gap-2">
            <textarea
              rows={1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder="Ask a question about your documents... (Enter to send, Shift+Enter for new line)"
              aria-label="Ask a question"
              className="max-h-32 min-h-[42px] flex-1 resize-none rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            />
            <Button type="submit" disabled={!inputValue.trim() || sending} aria-label="Send message">
              <Send className="h-4 w-4" />
              <span className="hidden sm:inline">Send</span>
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
