'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { motion } from 'framer-motion';
import {
  ArrowUp,
  BookOpen,
  Download,
  FileSearch,
  FileText,
  Folder,
  Lightbulb,
  ListChecks,
  Loader2,
  MessageCircle,
  MessageSquarePlus,
  Paperclip,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { SUGGESTED_QUESTIONS } from '@/mocks/demo-data';
import {
  assignConversationToProject,
  loadProjectAssignments,
  loadProjects,
  notifyWorkspaceSync,
  WORKSPACE_SYNC_EVENT,
  type ChatProject,
} from '@/lib/projects/project-store';
import { sendChatQuestion } from '@/services/chat.service';
import {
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
import Orb from '@/components/ui/orb';

const QUICK_PILLS = [
  {
    label: 'Summarize PDF',
    icon: FileSearch,
    prompt: 'Provide a concise executive summary of the key points in my documents.',
  },
  {
    label: 'Brainstorm',
    icon: Lightbulb,
    prompt: 'What are the most important insights and takeaways from these documents?',
  },
  {
    label: 'Make a plan',
    icon: ListChecks,
    prompt: 'Create a step-by-step action checklist based on the rules in these documents.',
  },
];

const CARD_META = [
  {
    title: 'Policy Lookup',
    actionLabel: 'Ask Policy',
    icon: Sparkles,
  },
  {
    title: 'Section Summary',
    actionLabel: 'Summarize',
    icon: FileSearch,
  },
  {
    title: 'Compliance & Rules',
    actionLabel: 'Verify Rules',
    icon: BookOpen,
  },
];

function parseDocumentSelection(value: string): {
  documentId?: string;
  versionId?: string;
} {
  if (!value) return {};
  if (value.startsWith('ver:')) {
    const [, docId, verId] = value.split(':');
    return {
      documentId: docId || undefined,
      versionId: verId || undefined,
    };
  }
  return { documentId: value };
}

export function ChatWorkspace() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const paramConversationId = searchParams.get('conversationId') || undefined;
  const paramProjectId = searchParams.get('projectId') || undefined;
  const initialDocumentId = searchParams.get('documentId') || '';
  const initialQuery = searchParams.get('q') || '';

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [projects, setProjects] = useState<ChatProject[]>([]);
  const [assignments, setAssignments] = useState<Record<string, string>>({});

  const [activeConversationId, setActiveConversationId] = useState<string | undefined>(
    paramConversationId,
  );
  const [activeProjectId, setActiveProjectId] = useState<string | undefined>(paramProjectId);
  const [selectedDocumentId, setSelectedDocumentId] = useState<string>(initialDocumentId);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [inputValue, setInputValue] = useState(initialQuery);
  const [sending, setSending] = useState(false);
  const [loadingHistory, setLoadingHistory] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastFailedQuestion, setLastFailedQuestion] = useState<string | null>(null);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const skipNextHistoryLoadRef = useRef(false);

  // Sync URL search params when user clicks a conversation or project in the sidebar
  useEffect(() => {
    setActiveConversationId(paramConversationId);
    setActiveProjectId(paramProjectId);
    setError(null);
    setLastFailedQuestion(null);
  }, [paramConversationId, paramProjectId]);

  const syncProjectMetadata = useCallback(() => {
    setProjects(loadProjects());
    setAssignments(loadProjectAssignments());
  }, []);

  useEffect(() => {
    let active = true;
    syncProjectMetadata();

    async function loadWorkspaceData() {
      try {
        const [convsRes, docsRes] = await Promise.all([
          fetchConversations(1, 50),
          fetchDocuments({ page: 1, limit: 50 }),
        ]);
        if (!active) return;
        setConversations(convsRes.items);
        setDocuments(docsRes.items);
      } catch {
        // Non-fatal: chat workspace remains usable
      }
    }

    loadWorkspaceData();

    function handleSync() {
      syncProjectMetadata();
    }
    window.addEventListener(WORKSPACE_SYNC_EVENT, handleSync);

    return () => {
      active = false;
      window.removeEventListener(WORKSPACE_SYNC_EVENT, handleSync);
    };
  }, [syncProjectMetadata]);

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

  const activeConversation = conversations.find((c) => c.id === activeConversationId);
  const resolvedProjectId =
    activeProjectId || (activeConversationId ? assignments[activeConversationId] : undefined);
  const activeProject = projects.find((p) => p.id === resolvedProjectId);

  const projectConversations = useMemo(() => {
    if (!activeProject) return [];
    return conversations.filter((c) => assignments[c.id] === activeProject.id);
  }, [conversations, assignments, activeProject]);

  const parsedSelection = parseDocumentSelection(selectedDocumentId);
  const selectedDocument = documents.find((d) => d.id === parsedSelection.documentId);
  const selectedVersion =
    parsedSelection.versionId && selectedDocument?.versions
      ? selectedDocument.versions.find((v) => v.id === parsedSelection.versionId)
      : undefined;
  const isSelectedDocProcessing =
    selectedDocument &&
    !parsedSelection.versionId &&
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
        documentIds: parsedSelection.documentId ? [parsedSelection.documentId] : undefined,
        versionId: parsedSelection.versionId,
      });

      if (!activeConversationId && result.conversationId) {
        skipNextHistoryLoadRef.current = true;
        setActiveConversationId(result.conversationId);
        if (activeProjectId) {
          assignConversationToProject(result.conversationId, activeProjectId);
        }
        const convsRes = await fetchConversations(1, 50);
        setConversations(convsRes.items);
        notifyWorkspaceSync();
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

  function handleExportChat() {
    if (messages.length === 0) return;
    const title = activeConversation?.title || 'Readora Chat';
    const lines = [
      `# ${title}`,
      '',
      ...messages.map((m) => {
        const speaker = m.role === 'user' ? 'You' : 'Readora AI';
        const citations =
          m.citations && m.citations.length > 0
            ? `\n\nSources: ${m.citations
                .map((c) => `${c.documentTitle || c.documentId} (Page ${c.pageNumber ?? 'N/A'})`)
                .join(', ')}`
            : '';
        return `### ${speaker}\n${m.content}${citations}\n`;
      }),
    ];
    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const composerForm = (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        submitQuestion(inputValue);
      }}
      className="w-full"
    >
      <div className="readora-prism-border rounded-2xl p-[1px] shadow-[0_12px_48px_rgba(84,36,168,0.18)]">
        <div className="rounded-[15px] bg-[#09090f]/95 p-3.5 backdrop-blur-xl">
          <div className="flex items-start gap-2.5">
            <Sparkles
              className="mt-1.5 h-4 w-4 shrink-0 text-[#9c43fe] drop-shadow-[0_0_8px_rgba(156,67,254,0.7)]"
              aria-hidden="true"
            />
            <textarea
              ref={textareaRef}
              rows={messages.length === 0 ? 2 : 1}
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              onKeyDown={handleKeyDown}
              placeholder={
                activeProject ? `Ask Anything in ${activeProject.name}...` : 'Ask Anything...'
              }
              aria-label="Ask a question"
              className="max-h-36 min-h-[44px] w-full resize-none border-0 bg-transparent py-1 text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
          </div>

          <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 border-t border-white/[0.07] pt-2.5">
            <div className="flex flex-wrap items-center divide-x divide-white/10 text-xs text-zinc-400">
              <Link
                href="/documents/upload"
                title="Attach / Upload a PDF"
                aria-label="Upload a PDF"
                className="inline-flex items-center gap-1.5 pr-3 transition-colors hover:text-white"
              >
                <Paperclip className="h-3.5 w-3.5" />
                <span>Attach</span>
              </Link>

              <div className="flex items-center gap-1.5 px-3">
                <FileText className="h-3.5 w-3.5 text-purple-300" />
                <select
                  id="chat-doc-select"
                  aria-label="Document context"
                  value={selectedDocumentId}
                  onChange={(e) => setSelectedDocumentId(e.target.value)}
                  className="max-w-[190px] cursor-pointer truncate bg-transparent text-xs font-medium text-zinc-300 focus:outline-none"
                >
                  <option value="" className="bg-[#0e0b16] text-white">
                    All Active Documents
                  </option>
                  {documents.map((doc) => {
                    const completedVersions = (doc.versions ?? [])
                      .filter((v) => v.processing_status === 'completed')
                      .sort((a, b) => a.version_number - b.version_number);

                    if (completedVersions.length > 1) {
                      return (
                        <optgroup key={doc.id} label={doc.title} className="bg-[#0e0b16] text-zinc-400">
                          {completedVersions.map((ver) => (
                            <option
                              key={ver.id}
                              value={`ver:${doc.id}:${ver.id}`}
                              className="bg-[#0e0b16] text-white"
                            >
                              {doc.title} · v{ver.version_number}
                              {ver.id === doc.active_version_id ? ' (Active)' : ''}
                            </option>
                          ))}
                        </optgroup>
                      );
                    }

                    const singleVer = completedVersions[0] ?? doc.active_version;
                    return (
                      <option key={doc.id} value={doc.id} className="bg-[#0e0b16] text-white">
                        {doc.title}
                        {singleVer ? ` · v${singleVer.version_number}` : ''}
                      </option>
                    );
                  })}
                </select>
              </div>

              {activeProject ? (
                <div className="hidden items-center gap-1.5 pl-3 text-purple-300 sm:flex">
                  <Folder className="h-3.5 w-3.5" />
                  <span className="max-w-[140px] truncate">{activeProject.name}</span>
                </div>
              ) : null}

              {isSelectedDocProcessing ? (
                <div className="pl-3">
                  <Badge variant="warning">Processing</Badge>
                </div>
              ) : null}
            </div>

            <button
              type="submit"
              disabled={!inputValue.trim() || sending}
              aria-label="Send message"
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#9c43fe] to-[#5424A8] text-white shadow-[0_0_20px_rgba(156,67,254,0.5)] transition-all hover:brightness-115 disabled:pointer-events-none disabled:opacity-35"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
      <p className="mt-2 text-center text-[11px] text-zinc-500">
        Readora answers strictly from your uploaded documents with verifiable page citations.
      </p>
    </form>
  );

  return (
    <div className="flex h-[calc(100vh-5.75rem)] min-h-[540px] flex-1 flex-col overflow-hidden rounded-2xl border border-white/10 bg-black/30 backdrop-blur-xl">
      {/* Sub-toolbar inside chat canvas */}
      <div className="flex h-11 shrink-0 items-center justify-between border-b border-white/[0.07] px-4">
        <div className="flex min-w-0 items-center gap-2">
          {activeProject ? (
            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#800E8B]/40 bg-[#5424A8]/20 px-2.5 py-0.5 text-[11px] font-medium text-purple-200">
              <Folder className="h-3 w-3 text-purple-300" />
              <span className="max-w-[140px] truncate">{activeProject.name}</span>
            </span>
          ) : null}
          <span className="truncate text-xs font-medium text-zinc-300">
            {activeConversation?.title ||
              (selectedDocument
                ? `${selectedDocument.title}${selectedVersion ? ` · v${selectedVersion.version_number}` : ''}`
                : activeProject
                  ? 'New Project Chat'
                  : 'New Document Chat')}
          </span>
        </div>

        <div className="flex items-center gap-2">
          {activeConversationId ? (
            <Link
              href={
                activeProject
                  ? `/chat?projectId=${encodeURIComponent(activeProject.id)}`
                  : '/chat'
              }
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.1]"
            >
              <MessageSquarePlus className="h-3 w-3" />
              <span>New Chat</span>
            </Link>
          ) : null}
          {messages.length > 0 ? (
            <button
              type="button"
              onClick={handleExportChat}
              className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/[0.05] px-3 py-1 text-[11px] font-medium text-zinc-200 transition-colors hover:border-white/20 hover:bg-white/[0.1]"
            >
              <Download className="h-3 w-3" />
              <span>Export</span>
            </button>
          ) : null}
        </div>
      </div>

      {/* Message Stream / Empty State */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6">
        {loadingHistory ? (
          <div className="flex h-full items-center justify-center text-sm text-zinc-400">
            <Loader2 className="mr-2 h-4 w-4 animate-spin text-purple-400" />
            Loading messages...
          </div>
        ) : messages.length === 0 ? (
          <div className="mx-auto flex h-full max-w-3xl flex-col items-center justify-center py-4 text-center">
            <div className="mb-3 h-24 w-24 shrink-0" aria-hidden="true">
              <Orb
                colors={['#9c43fe', '#4cc2e9', '#101499']}
                hoverIntensity={1}
                trail={2.6}
                rotateOnHover
                followCursor
                hue={0}
                size={1}
                glow={1}
                bleed={1}
                wobble={1}
                highlight={1.6}
                tiltX={0}
                tiltY={0}
                speed={1.4}
                backgroundColor="#000000"
                forceHoverState={false}
                clickPulse
                intro
              />
            </div>
            <h2 className="font-display bg-gradient-to-b from-white via-white to-zinc-400 bg-clip-text text-2xl font-medium tracking-[-0.03em] text-transparent sm:text-4xl">
              {activeProject ? activeProject.name : 'Ready to Explore Something New?'}
            </h2>
            <p className="mt-1.5 text-xs text-zinc-400 sm:text-sm">
              {activeProject
                ? 'Start a new conversation in this project or resume one below.'
                : 'Ask questions across your PDFs and get grounded answers with page-level citations.'}
            </p>

            {/* Quick Action Pills above Composer */}
            <div className="mt-6 flex flex-wrap items-center justify-center gap-2">
              {QUICK_PILLS.map((pill) => {
                const Icon = pill.icon;
                return (
                  <button
                    key={pill.label}
                    type="button"
                    onClick={() => {
                      setInputValue(pill.prompt);
                      textareaRef.current?.focus();
                    }}
                    className="inline-flex items-center gap-2 rounded-full border border-white/12 bg-white/[0.05] px-3.5 py-1.5 text-xs font-medium text-zinc-200 transition-all hover:border-[#800E8B]/60 hover:bg-white/[0.1] hover:text-white"
                  >
                    <Icon className="h-3.5 w-3.5 text-zinc-400" />
                    <span>{pill.label}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-4 w-full">{composerForm}</div>

            {/* Project Conversations (when a project folder is selected) */}
            {activeProject && projectConversations.length > 0 ? (
              <div className="mt-5 w-full text-left">
                <p className="mb-2 text-xs font-medium text-zinc-400">
                  Conversations in {activeProject.name}
                </p>
                <div className="grid gap-2 sm:grid-cols-2">
                  {projectConversations.map((conv) => (
                    <button
                      key={conv.id}
                      type="button"
                      onClick={() =>
                        router.push(
                          `/chat?conversationId=${encodeURIComponent(conv.id)}&projectId=${encodeURIComponent(activeProject.id)}`,
                        )
                      }
                      className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3.5 py-2.5 text-left text-xs text-zinc-200 transition-colors hover:border-[#800E8B]/50 hover:bg-white/[0.07]"
                    >
                      <MessageCircle className="h-3.5 w-3.5 shrink-0 text-purple-300" />
                      <span className="truncate">{conv.title || 'Untitled Conversation'}</span>
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              /* Bottom 3 Feature Cards */
              <div className="mt-5 grid w-full gap-3 text-left sm:grid-cols-3">
                {SUGGESTED_QUESTIONS.map((q, idx) => {
                  const meta = CARD_META[idx] ?? CARD_META[0]!;
                  const Icon = meta.icon;
                  return (
                    <button
                      key={q}
                      type="button"
                      onClick={() => submitQuestion(q)}
                      className="group flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.03] p-4 transition-all hover:-translate-y-0.5 hover:border-[#800E8B]/50 hover:bg-white/[0.06]"
                    >
                      <div className="mb-3 flex items-center justify-between gap-2">
                        <div className="flex h-8 w-8 items-center justify-center rounded-xl border border-white/10 bg-white/[0.05] text-zinc-300 group-hover:border-[#800E8B]/40 group-hover:text-purple-200">
                          <Icon className="h-4 w-4" />
                        </div>
                        <span className="rounded-full border border-white/10 bg-white/[0.05] px-2.5 py-0.5 text-[11px] font-medium text-zinc-300 group-hover:border-[#800E8B]/40 group-hover:text-white">
                          {meta.actionLabel}
                        </span>
                      </div>
                      <div>
                        <p className="text-sm font-medium text-white">{meta.title}</p>
                        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-zinc-400">
                          {q}
                        </p>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}

            {documents.length === 0 ? (
              <p className="mt-5 text-xs text-zinc-400">
                No documents uploaded yet?{' '}
                <Link href="/documents/upload" className="font-medium text-purple-300 hover:underline">
                  Upload a PDF
                </Link>
              </p>
            ) : null}
          </div>
        ) : (
          <div className="mx-auto max-w-3xl space-y-5">
            {messages.map((msg) => {
              const isUser = msg.role === 'user';
              return (
                <motion.div
                  key={msg.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
                  className={cn('flex flex-col', isUser ? 'items-end' : 'items-start')}
                >
                  <div
                    className={cn(
                      'max-w-2xl rounded-2xl px-4 py-3 text-sm leading-relaxed',
                      isUser
                        ? 'border border-[#9c43fe]/35 bg-[#5424A8]/35 text-white shadow-[0_6px_24px_rgba(84,36,168,0.2)]'
                        : 'border border-white/[0.08] bg-[#0a0a10]/90 text-zinc-100 backdrop-blur-md',
                    )}
                  >
                    {!isUser ? (
                      <div className="mb-1.5 flex items-center gap-2 text-[11px] font-medium text-[#4cc2e9]">
                        <span className="readora-orb h-3.5 w-3.5 rounded-full" aria-hidden="true" />
                        <span>Readora AI</span>
                      </div>
                    ) : null}
                    <p className="whitespace-pre-wrap">{msg.content}</p>
                    {!isUser ? (
                      <CitationList citations={msg.citations} isDemo={msg.isDemo} />
                    ) : null}
                  </div>
                  <span className="mt-1 px-1 text-[11px] text-zinc-500">
                    {formatTime(msg.created_at)}
                  </span>
                </motion.div>
              );
            })}

            {sending ? (
              <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-start"
              >
                <div className="inline-flex items-center gap-2.5 rounded-2xl border border-white/10 bg-white/[0.04] px-4 py-2.5 text-xs text-zinc-300">
                  <span className="flex items-center gap-1" aria-hidden="true">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#800E8B] [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-purple-400 [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-[#5424A8]" />
                  </span>
                  Searching document context...
                </div>
              </motion.div>
            ) : null}

            <div ref={messagesEndRef} />
          </div>
        )}
      </div>

      {/* Error + Retry Banner */}
      {error ? (
        <div className="mx-auto w-full max-w-3xl px-4 pb-2">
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

      {/* Bottom Composer when conversation has messages */}
      {messages.length > 0 ? (
        <div className="border-t border-white/[0.07] bg-black/40 p-3 backdrop-blur-md sm:p-4">
          <div className="mx-auto max-w-3xl">{composerForm}</div>
        </div>
      ) : null}
    </div>
  );
}
