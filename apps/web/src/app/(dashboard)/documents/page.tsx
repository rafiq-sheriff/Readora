'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  FileText,
  MessageSquareText,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteDocumentById,
  fetchDocumentById,
  fetchDocuments,
} from '@/services/documents.service';
import { formatDate, formatFileSize } from '@/lib/utils/cn';
import type { DocumentItem, ProcessingStatus } from '@/types/api';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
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

function renderStatusBadge(status: ProcessingStatus) {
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

export default function DocumentsPage() {
  const [documents, setDocuments] = useState<DocumentItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | ProcessingStatus>('all');
  const [sortBy, setSortBy] = useState<'newest' | 'oldest' | 'title'>('newest');

  const [detailDoc, setDetailDoc] = useState<DocumentItem | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<DocumentItem | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);

  const loadDocuments = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await fetchDocuments({ page: 1, limit: 50 });
      setDocuments(res.items);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load documents.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDocuments();
  }, [loadDocuments]);

  const filteredDocuments = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = documents.filter((doc) => {
      const matchesQuery = !q || doc.title.toLowerCase().includes(q);
      const matchesStatus = statusFilter === 'all' || doc.processing_status === statusFilter;
      return matchesQuery && matchesStatus;
    });

    return [...list].sort((a, b) => {
      if (sortBy === 'title') return a.title.localeCompare(b.title);
      if (sortBy === 'oldest') {
        return new Date(a.created_at).getTime() - new Date(b.created_at).getTime();
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [documents, searchQuery, statusFilter, sortBy]);

  async function handleInspect(doc: DocumentItem) {
    setDetailDoc(doc);
    setDetailLoading(true);
    try {
      const full = await fetchDocumentById(doc.id);
      setDetailDoc(full);
    } catch {
      // Keep summary doc if detail fetch fails
    } finally {
      setDetailLoading(false);
    }
  }

  async function handleConfirmDelete() {
    if (!deleteTarget) return;
    setDeleting(true);
    setActionError(null);
    try {
      await deleteDocumentById(deleteTarget.id);
      setDocuments((prev) => prev.filter((d) => d.id !== deleteTarget.id));
      setDeleteTarget(null);
    } catch (err) {
      setActionError(
        err instanceof Error
          ? `${err.message} (DELETE /api/documents/:documentId is planned for a future phase.)`
          : 'Document deletion is not yet available.',
      );
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Documents</h1>
          <p className="mt-1 text-sm text-slate-500">
            Browse, inspect, and chat with your uploaded PDF documents.
          </p>
        </div>
        <Button asChild>
          <Link href="/documents/upload">
            <Upload className="h-4 w-4" />
            Upload PDF
          </Link>
        </Button>
      </div>

      {error ? (
        <Alert variant="error" title="Failed to load documents">
          {error}
        </Alert>
      ) : null}

      {actionError ? (
        <Alert variant="warning" title="Action unavailable">
          {actionError}
        </Alert>
      ) : null}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents by title..."
            className="pl-9"
            aria-label="Search documents"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ProcessingStatus)}
            aria-label="Filter by status"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <option value="all">All statuses</option>
            <option value="completed">Completed</option>
            <option value="processing">Processing</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'title')}
            aria-label="Sort documents"
            className="h-9 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
          >
            <option value="newest">Newest first</option>
            <option value="oldest">Oldest first</option>
            <option value="title">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Document List */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
          <Skeleton className="h-40 w-full rounded-xl" />
        </div>
      ) : filteredDocuments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-slate-300" />
            <h2 className="mt-3 text-base font-semibold text-slate-900">
              {documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              {documents.length === 0
                ? 'Upload a PDF document to get started with grounded AI Q&A.'
                : 'Try adjusting your search query or status filter.'}
            </p>
            {documents.length === 0 ? (
              <Button className="mt-5" asChild>
                <Link href="/documents/upload">Upload your first PDF</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((doc) => (
            <Card key={doc.id} className="flex flex-col justify-between">
              <CardContent className="space-y-3 pt-5">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  {renderStatusBadge(doc.processing_status)}
                </div>

                <div>
                  <h3 className="truncate text-sm font-semibold text-slate-900">{doc.title}</h3>
                  <p className="mt-1 text-xs text-slate-500">
                    Uploaded {formatDate(doc.created_at)}
                    {(doc.active_version?.file_size ?? doc.latest_version?.file_size)
                      ? ` · ${formatFileSize(doc.active_version?.file_size ?? doc.latest_version?.file_size)}`
                      : ''}
                  </p>
                </div>

                <div className="flex items-center gap-1.5 border-t border-slate-100 pt-3">
                  <Button variant="outline" size="sm" className="flex-1" asChild>
                    <Link href={`/chat?documentId=${doc.id}`}>
                      <MessageSquareText className="h-3.5 w-3.5" />
                      Chat
                    </Link>
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => handleInspect(doc)}
                    aria-label={`View details for ${doc.title}`}
                  >
                    <Eye className="h-4 w-4" />
                  </Button>
                  <Button
                    variant="ghost"
                    size="icon"
                    onClick={() => setDeleteTarget(doc)}
                    aria-label={`Delete ${doc.title}`}
                    className="text-slate-500 hover:text-red-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      )}

      {/* Details Dialog */}
      <Dialog open={Boolean(detailDoc)} onOpenChange={(open) => !open && setDetailDoc(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{detailDoc?.title}</DialogTitle>
            <DialogDescription>Document metadata and active version status.</DialogDescription>
          </DialogHeader>
          {detailLoading ? (
            <div className="space-y-2">
              <Skeleton className="h-6 w-full" />
              <Skeleton className="h-6 w-3/4" />
            </div>
          ) : detailDoc ? (
            <dl className="divide-y divide-slate-100 text-sm">
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Status</dt>
                <dd>{renderStatusBadge(detailDoc.processing_status)}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Created</dt>
                <dd className="text-slate-900">{formatDate(detailDoc.created_at)}</dd>
              </div>
              <div className="flex justify-between py-2">
                <dt className="text-slate-500">Version</dt>
                <dd className="text-slate-900">
                  {detailDoc.active_version
                    ? `v${detailDoc.active_version.version_number} (Active · ${formatFileSize(detailDoc.active_version.file_size)})`
                    : detailDoc.latest_version
                      ? `v${detailDoc.latest_version.version_number} (Pending · ${formatFileSize(detailDoc.latest_version.file_size)})`
                      : 'None'}
                </dd>
              </div>
            </dl>
          ) : null}
          <DialogFooter>
            <Button variant="outline" onClick={() => setDetailDoc(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={Boolean(deleteTarget)} onOpenChange={(open) => !open && setDeleteTarget(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete document?</DialogTitle>
            <DialogDescription>
              This will permanently remove <span className="font-medium">{deleteTarget?.title}</span>{' '}
              and all its versions, chunks, and embeddings.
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
    </div>
  );
}
