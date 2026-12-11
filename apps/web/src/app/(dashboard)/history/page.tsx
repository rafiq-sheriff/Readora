'use client';

import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { History, MessageSquareText, Search, Trash2 } from 'lucide-react';
import {
  deleteConversationById,
  fetchConversations,
} from '@/services/conversations.service';
import { assignConversationToProject } from '@/lib/projects/project-store';
import { formatDate } from '@/lib/utils/cn';
import type { Conversation } from '@/types/api';
import { Alert } from '@/components/ui/alert';
import { PageTransition } from '@/components/motion/primitives';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';

export default function HistoryPage() {
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<Conversation | null>(null);
  const [deleting, setDeleting] = useState(false);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const res = await fetchConversations(1, 50);
        if (!active) return;
        setConversations(res.items);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load chat history.');
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, []);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return conversations.filter((conv) =>
      !q || (conv.title || 'Untitled Conversation').toLowerCase().includes(q),
    );
  }, [conversations, searchQuery]);

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteConversationById(deleteTarget.id);
      setConversations((prev) => prev.filter((c) => c.id !== deleteTarget.id));
      assignConversationToProject(deleteTarget.id, null);
      setDeleteTarget(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? err.message
          : 'Failed to delete conversation. Please try again.',
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-white">Chat History</h1>
          <p className="mt-1 text-sm text-zinc-400">
            Revisit your past document conversations and cited answers.
          </p>
        </div>
        <Button asChild>
          <Link href="/chat">
            <MessageSquareText className="h-4 w-4" />
            New Chat
          </Link>
        </Button>
      </div>

      {error ? (
        <Alert variant="error" title="Could not load conversations">
          {error}
        </Alert>
      ) : null}

      {actionError ? (
        <Alert variant="warning" title="Action unavailable">
          {actionError}
        </Alert>
      ) : null}

      <div className="relative">
        <Search className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
        <Input
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="Search conversations..."
          className="rounded-full pl-10"
          aria-label="Search conversations"
        />
      </div>

      {loading ? (
        <div className="space-y-3">
          <Skeleton className="h-16 w-full rounded-xl" />
          <Skeleton className="h-16 w-full rounded-xl" />
        </div>
      ) : filtered.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <History className="mx-auto h-10 w-10 text-zinc-600" />
            <h2 className="mt-3 text-base font-semibold text-white">
              {conversations.length === 0 ? 'No conversations yet' : 'No matching conversations'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              Start a conversation in the Chat workspace to see it saved here.
            </p>
            <Button className="mt-5 rounded-full" asChild>
              <Link href="/chat">Start a Chat</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <Card>
          <ul className="divide-y divide-white/[0.08]">
            {filtered.map((conv) => (
              <li
                key={conv.id}
                className="flex flex-col justify-between gap-3 p-4 sm:flex-row sm:items-center"
              >
                <div className="flex min-w-0 items-center gap-3">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#5424A8]/25 text-purple-300">
                    <MessageSquareText className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {conv.title || 'Untitled Conversation'}
                    </p>
                    <p className="mt-0.5 text-xs text-zinc-400">
                      Last updated {formatDate(conv.updated_at)}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <Button variant="outline" size="sm" className="rounded-full px-4" asChild>
                    <Link href={`/chat?conversationId=${conv.id}`}>Open</Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(conv)}
                    aria-label={`Delete conversation ${conv.title || conv.id}`}
                    className="text-zinc-400 hover:text-red-400"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </li>
            ))}
          </ul>
        </Card>
      )}

      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete conversation?</DialogTitle>
            <DialogDescription>
              This will permanently remove{' '}
              <span className="font-medium">
                {deleteTarget?.title || 'this conversation'}
              </span>{' '}
              and all its messages.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => setDeleteTarget(null)} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleConfirmDelete} disabled={deleting}>
              {deleting ? 'Deleting...' : 'Delete'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PageTransition>
  );
}
