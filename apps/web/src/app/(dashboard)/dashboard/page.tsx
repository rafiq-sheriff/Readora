'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  ArrowUp,
  CheckCircle2,
  FileText,
  Loader2,
  MessageSquareText,
  Sparkles,
  Upload,
} from 'lucide-react';
import { fetchConversations } from '@/services/conversations.service';
import { fetchDocuments } from '@/services/documents.service';
import { fetchMyProfile } from '@/services/profile.service';
import { formatDate } from '@/lib/utils/cn';
import type { Conversation, DocumentItem, Profile } from '@/types/api';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import {
  AnimatedNumber,
  PageTransition,
} from '@/components/motion/primitives';

function statusBadge(status: DocumentItem['processing_status']) {
  switch (status) {
    case 'completed':
      return <Badge variant="success">Completed</Badge>;
    case 'processing':
      return <Badge variant="warning">Processing</Badge>;
    case 'failed':
      return <Badge variant="danger">Failed</Badge>;
    default:
      return <Badge variant="default">Pending</Badge>;
  }
}

export default function DashboardPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [totalDocs, setTotalDocs] = useState(0);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [totalConversations, setTotalConversations] = useState(0);
  const [quickQuery, setQuickQuery] = useState('');

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError(null);
      try {
        const [prof, docsRes, convsRes] = await Promise.all([
          fetchMyProfile(),
          fetchDocuments({ page: 1, limit: 5 }),
          fetchConversations(1, 5),
        ]);
        if (!active) return;
        setProfile(prof);
        setDocuments(docsRes.items);
        setTotalDocs(docsRes.pagination.total);
        setConversations(convsRes.items);
        setTotalConversations(convsRes.pagination.total);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load dashboard data.');
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  const firstName = profile?.full_name?.split(' ')[0] || 'there';
  const completedCount = documents.filter((d) => d.processing_status === 'completed').length;
  const processingCount = documents.filter(
    (d) => d.processing_status === 'processing' || d.processing_status === 'pending',
  ).length;

  function handleQuickAsk(e: React.FormEvent) {
    e.preventDefault();
    const q = quickQuery.trim();
    router.push(q ? `/chat?q=${encodeURIComponent(q)}` : '/chat');
  }

  return (
    <PageTransition className="space-y-6">
      {/* Greeting */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Welcome back, {loading ? '...' : firstName}
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            Here&apos;s what&apos;s happening across your documents.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="outline" className="rounded-full" asChild>
            <Link href="/documents/upload">
              <Upload className="h-4 w-4" />
              Upload PDF
            </Link>
          </Button>
          <Button className="rounded-full" asChild>
            <Link href="/chat">
              <MessageSquareText className="h-4 w-4" />
              Open Chat
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <Alert variant="error" title="Could not load live workspace data">
          {error}
        </Alert>
      ) : null}

      {/* Unified Command Strip */}
      <div className="grid divide-y divide-white/[0.08] overflow-hidden rounded-2xl border border-white/10 bg-[#08080e]/90 backdrop-blur-md sm:grid-cols-2 sm:divide-x sm:divide-y-0 lg:grid-cols-4">
        <div className="flex items-center justify-between p-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">Documents</p>
            <div className="font-display mt-1.5 text-2xl font-medium tracking-tight text-white">
              {loading ? <Skeleton className="h-8 w-12" /> : <AnimatedNumber value={totalDocs} />}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#9c43fe]/30 bg-[#9c43fe]/15 text-[#c084fc]">
            <FileText className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between p-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Conversations
            </p>
            <div className="font-display mt-1.5 text-2xl font-medium tracking-tight text-white">
              {loading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <AnimatedNumber value={totalConversations} />
              )}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#4cc2e9]/30 bg-[#4cc2e9]/15 text-[#4cc2e9]">
            <MessageSquareText className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between p-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Ready to chat
            </p>
            <div className="font-display mt-1.5 text-2xl font-medium tracking-tight text-white">
              {loading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <AnimatedNumber value={completedCount} />
              )}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-emerald-500/30 bg-emerald-500/15 text-emerald-300">
            <CheckCircle2 className="h-4 w-4" />
          </div>
        </div>

        <div className="flex items-center justify-between p-5">
          <div>
            <p className="font-mono text-[11px] uppercase tracking-wider text-zinc-400">
              Processing
            </p>
            <div className="font-display mt-1.5 text-2xl font-medium tracking-tight text-white">
              {loading ? (
                <Skeleton className="h-8 w-12" />
              ) : (
                <AnimatedNumber value={processingCount} />
              )}
            </div>
          </div>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-300">
            <Loader2 className="h-4 w-4" />
          </div>
        </div>
      </div>

      {/* Prism Quick-Ask Bar */}
      <form onSubmit={handleQuickAsk}>
        <div className="readora-prism-border rounded-full p-[1px] shadow-[0_8px_32px_rgba(84,36,168,0.2)]">
          <div className="flex items-center gap-3 rounded-full bg-[#09090f]/95 px-5 py-2 backdrop-blur-xl">
            <Sparkles className="h-4 w-4 shrink-0 text-[#9c43fe]" aria-hidden="true" />
            <input
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder="Ask Anything..."
              aria-label="Quick ask documents"
              className="w-full bg-transparent text-sm text-white placeholder:text-zinc-500 focus:outline-none"
            />
            <button
              type="submit"
              aria-label="Start chat"
              className="flex h-9 w-9 shrink-0 cursor-pointer items-center justify-center rounded-full bg-gradient-to-br from-[#9c43fe] to-[#5424A8] text-white shadow-[0_0_16px_rgba(156,67,254,0.45)] transition-all hover:brightness-110"
            >
              <ArrowUp className="h-4 w-4" />
            </button>
          </div>
        </div>
      </form>

      {/* Asymmetric Recent Sections (7/5 Split) */}
      <div className="grid gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Recent documents</CardTitle>
            <Link href="/documents" className="text-xs font-medium text-purple-300 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            ) : documents.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
                <p className="text-sm font-medium text-white">No documents yet</p>
                <p className="mt-1 text-xs text-zinc-400">
                  Upload your first PDF to start organizing and querying your files.
                </p>
                <Button size="sm" variant="outline" className="mt-4 rounded-full" asChild>
                  <Link href="/documents/upload">Upload a PDF</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.07]">
                {documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between py-2.5">
                    <Link
                      href={`/chat?documentId=${doc.id}`}
                      className="flex min-w-0 items-center gap-2.5 pr-3 hover:text-purple-300"
                    >
                      <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#800E8B]/20 text-fuchsia-300">
                        <FileText className="h-3.5 w-3.5" />
                      </span>
                      <span className="truncate text-sm font-medium text-zinc-200">
                        {doc.title}
                      </span>
                    </Link>
                    {statusBadge(doc.processing_status)}
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader className="flex flex-row items-center justify-between pb-3">
            <CardTitle>Recent conversations</CardTitle>
            <Link href="/history" className="text-xs font-medium text-purple-300 hover:underline">
              View all
            </Link>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-11 w-full" />
                <Skeleton className="h-11 w-full" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="rounded-xl border border-dashed border-white/15 p-6 text-center">
                <p className="text-sm font-medium text-white">No conversations yet</p>
                <p className="mt-1 text-xs text-zinc-400">
                  Start a chat session to ask questions and inspect cited sources.
                </p>
                <Button size="sm" variant="outline" className="mt-4 rounded-full" asChild>
                  <Link href="/chat">Start a Chat</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-white/[0.07]">
                {conversations.map((conv) => (
                  <li key={conv.id} className="py-2.5">
                    <Link
                      href={`/chat?conversationId=${conv.id}`}
                      className="block rounded-lg transition-colors hover:text-purple-300"
                    >
                      <p className="truncate text-sm font-medium text-zinc-200">
                        {conv.title || 'Untitled Conversation'}
                      </p>
                      <p className="mt-0.5 text-xs text-zinc-500">
                        Updated {formatDate(conv.updated_at)}
                      </p>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </PageTransition>
  );
}
