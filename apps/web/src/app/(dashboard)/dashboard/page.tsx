'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ArrowRight,
  FileText,
  MessageSquareText,
  Plus,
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
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';

function statusBadge(status: DocumentItem['processing_status']) {
  switch (status) {
    case 'completed':
      return <Badge variant="success">Completed</Badge>;
    case 'processing':
      return <Badge variant="primary">Processing</Badge>;
    case 'failed':
      return <Badge variant="danger">Failed</Badge>;
    default:
      return <Badge variant="warning">Pending</Badge>;
  }
}

export default function DashboardPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [totalDocs, setTotalDocs] = useState(0);
  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [totalConversations, setTotalConversations] = useState(0);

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

  return (
    <div className="space-y-8">
      {/* Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">
            Welcome back, {loading ? '...' : firstName}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Manage your private PDFs and start grounded AI conversations.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" asChild>
            <Link href="/documents/upload">
              <Upload className="h-4 w-4" />
              Upload PDF
            </Link>
          </Button>
          <Button asChild>
            <Link href="/chat">
              <Plus className="h-4 w-4" />
              New Chat
            </Link>
          </Button>
        </div>
      </div>

      {error ? (
        <Alert variant="error" title="Could not load live workspace data">
          {error}
        </Alert>
      ) : null}

      {/* Stats Grid */}
      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Documents</CardDescription>
            <FileText className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-3xl font-semibold tracking-tight text-slate-900">{totalDocs}</div>
            )}
            <p className="mt-1 text-xs text-slate-500">Stored in your private workspace</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2">
            <CardDescription>Total Conversations</CardDescription>
            <MessageSquareText className="h-4 w-4 text-slate-400" />
          </CardHeader>
          <CardContent>
            {loading ? (
              <Skeleton className="h-8 w-16" />
            ) : (
              <div className="text-3xl font-semibold tracking-tight text-slate-900">
                {totalConversations}
              </div>
            )}
            <p className="mt-1 text-xs text-slate-500">Q&amp;A threads with source citations</p>
          </CardContent>
        </Card>
      </div>

      {/* Recent Sections */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Recent Documents */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Documents</CardTitle>
              <CardDescription>Latest PDFs in your library</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/documents">
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : documents.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center">
                <FileText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-900">No documents yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Upload your first PDF to start organizing and querying your files.
                </p>
                <Button size="sm" variant="outline" className="mt-4" asChild>
                  <Link href="/documents/upload">Upload a PDF</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {documents.map((doc) => (
                  <li key={doc.id} className="flex items-center justify-between py-3">
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-medium text-slate-900">{doc.title}</p>
                      <p className="text-xs text-slate-500">Updated {formatDate(doc.updated_at)}</p>
                    </div>
                    <div className="flex items-center gap-2">
                      {statusBadge(doc.processing_status)}
                      <Button variant="ghost" size="sm" asChild>
                        <Link href={`/chat?documentId=${doc.id}`}>Chat</Link>
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        {/* Recent Conversations */}
        <Card>
          <CardHeader className="flex flex-row items-center justify-between">
            <div>
              <CardTitle>Recent Conversations</CardTitle>
              <CardDescription>Continue where you left off</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild>
              <Link href="/history">
                View all
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="space-y-3">
                <Skeleton className="h-12 w-full" />
                <Skeleton className="h-12 w-full" />
              </div>
            ) : conversations.length === 0 ? (
              <div className="rounded-lg border border-dashed border-slate-200 p-6 text-center">
                <MessageSquareText className="mx-auto h-8 w-8 text-slate-300" />
                <p className="mt-2 text-sm font-medium text-slate-900">No conversations yet</p>
                <p className="mt-1 text-xs text-slate-500">
                  Start a chat session to ask questions and inspect cited sources.
                </p>
                <Button size="sm" variant="outline" className="mt-4" asChild>
                  <Link href="/chat">Start a Chat</Link>
                </Button>
              </div>
            ) : (
              <ul className="divide-y divide-slate-100">
                {conversations.map((conv) => (
                  <li key={conv.id} className="flex items-center justify-between py-3">
                    <div className="min-w-0 pr-3">
                      <p className="truncate text-sm font-medium text-slate-900">
                        {conv.title || 'Untitled Conversation'}
                      </p>
                      <p className="text-xs text-slate-500">Updated {formatDate(conv.updated_at)}</p>
                    </div>
                    <Button variant="ghost" size="sm" asChild>
                      <Link href={`/chat?conversationId=${conv.id}`}>Open</Link>
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
