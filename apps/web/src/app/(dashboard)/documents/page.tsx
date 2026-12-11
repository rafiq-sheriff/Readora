'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import {
  Eye,
  FileText,
  MessageSquareText,
  Plus,
  RotateCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  deleteDocumentById,
  fetchDocumentById,
  fetchDocuments,
  retryDocumentById,
  uploadDocumentVersion,
} from '@/services/documents.service';
import { validatePdfFile } from '@/lib/validations/upload';
import { formatDate, formatFileSize } from '@/lib/utils/cn';
import type { DocumentItem, ProcessingStatus } from '@/types/api';
import {
  MotionCard,
  PageTransition,
  StaggerContainer,
  StaggerItem,
} from '@/components/motion/primitives';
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
      return <Badge variant="warning">Processing</Badge>;
    case 'failed':
      return <Badge variant="danger">Failed</Badge>;
    default:
      return <Badge variant="default">Pending</Badge>;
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
  const [retryingId, setRetryingId] = useState<string | null>(null);
  const [uploadingVersion, setUploadingVersion] = useState(false);
  const [versionFeedback, setVersionFeedback] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const versionInputRef = useRef<HTMLInputElement | null>(null);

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
    setVersionFeedback(null);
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

  async function handleVersionUpload(file: File | null) {
    if (!file || !detailDoc) return;
    const check = validatePdfFile(file);
    if (!check.valid) {
      setVersionFeedback(check.error || 'Invalid PDF file.');
      return;
    }
    setUploadingVersion(true);
    setVersionFeedback(null);
    try {
      const res = await uploadDocumentVersion(detailDoc.id, file);
      setDetailDoc(res.document);
      setDocuments((prev) => prev.map((d) => (d.id === res.document.id ? res.document : d)));
      setVersionFeedback(`Version v${res.version.version_number} processed and activated.`);
    } catch (err) {
      setVersionFeedback(err instanceof Error ? err.message : 'Failed to upload new version.');
    } finally {
      setUploadingVersion(false);
      if (versionInputRef.current) versionInputRef.current.value = '';
    }
  }

  async function handleRetry(doc: DocumentItem) {
    setRetryingId(doc.id);
    setActionError(null);
    try {
      const updated = await retryDocumentById(doc.id);
      setDocuments((prev) => prev.map((d) => (d.id === updated.id ? updated : d)));
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Retry failed.');
    } finally {
      setRetryingId(null);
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
      setActionError(err instanceof Error ? err.message : 'Unable to delete document.');
      setDeleteTarget(null);
    } finally {
      setDeleting(false);
    }
  }

  return (
    <PageTransition className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Document Library
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            {documents.length} {documents.length === 1 ? 'document' : 'documents'}, all private to you.
          </p>
        </div>
        <Button className="rounded-full px-5" asChild>
          <Link href="/documents/upload">
            <Plus className="h-4 w-4" />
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
        <Alert variant="warning" title="Action failed">
          {actionError}
        </Alert>
      ) : null}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-zinc-500" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search documents..."
            className="rounded-full pl-10"
            aria-label="Search documents"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | ProcessingStatus)}
            aria-label="Filter by status"
            className="h-10 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800E8B]"
          >
            <option value="all" className="bg-[#0e0b16] text-white">All statuses</option>
            <option value="completed" className="bg-[#0e0b16] text-white">Completed</option>
            <option value="processing" className="bg-[#0e0b16] text-white">Processing</option>
            <option value="pending" className="bg-[#0e0b16] text-white">Pending</option>
            <option value="failed" className="bg-[#0e0b16] text-white">Failed</option>
          </select>

          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as 'newest' | 'oldest' | 'title')}
            aria-label="Sort documents"
            className="h-10 rounded-full border border-white/12 bg-white/[0.04] px-4 text-sm text-zinc-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800E8B]"
          >
            <option value="newest" className="bg-[#0e0b16] text-white">Newest first</option>
            <option value="oldest" className="bg-[#0e0b16] text-white">Oldest first</option>
            <option value="title" className="bg-[#0e0b16] text-white">Title (A–Z)</option>
          </select>
        </div>
      </div>

      {/* Document Grid */}
      {loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
          <Skeleton className="h-44 w-full rounded-2xl" />
        </div>
      ) : filteredDocuments.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FileText className="mx-auto h-10 w-10 text-zinc-600" />
            <h2 className="mt-3 text-base font-semibold text-white">
              {documents.length === 0 ? 'No documents uploaded yet' : 'No matching documents'}
            </h2>
            <p className="mt-1 text-sm text-zinc-400">
              {documents.length === 0
                ? 'Upload a PDF document to get started with grounded AI Q&A.'
                : 'Try adjusting your search query or status filter.'}
            </p>
            {documents.length === 0 ? (
              <Button className="mt-5 rounded-full" asChild>
                <Link href="/documents/upload">Upload your first PDF</Link>
              </Button>
            ) : null}
          </CardContent>
        </Card>
      ) : (
        <StaggerContainer className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((doc) => {
            const ver = doc.active_version ?? doc.latest_version;
            const isFailed = doc.processing_status === 'failed';
            const isReady = doc.processing_status === 'completed';

            return (
              <StaggerItem key={doc.id}>
                <MotionCard className="flex h-full flex-col justify-between">
                  <CardContent className="space-y-4 pt-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#800E8B]/20 text-fuchsia-300">
                      <FileText className="h-4 w-4" />
                    </div>
                    {renderStatusBadge(doc.processing_status)}
                  </div>

                  <div>
                    <h3 className="truncate text-sm font-semibold text-white">{doc.title}</h3>
                    <p className="mt-1 text-xs text-zinc-400">
                      {formatDate(doc.created_at)}
                      {ver?.file_size ? ` · ${formatFileSize(ver.file_size)}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-2 pt-1">
                    <Badge variant="primary">
                      v{ver?.version_number ?? 1}
                    </Badge>

                    <div className="flex items-center gap-1.5">
                      {isFailed ? (
                        <Button
                          variant="outline"
                          size="sm"
                          className="rounded-full"
                          onClick={() => handleRetry(doc)}
                          disabled={retryingId === doc.id}
                        >
                          <RotateCw className="h-3.5 w-3.5" />
                          {retryingId === doc.id ? 'Retrying...' : 'Retry'}
                        </Button>
                      ) : (
                        <Button
                          size="sm"
                          variant={isReady ? 'default' : 'secondary'}
                          className="rounded-full px-3.5"
                          asChild
                        >
                          <Link href={`/chat?documentId=${doc.id}`}>
                            <MessageSquareText className="h-3.5 w-3.5" />
                            Chat
                          </Link>
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full"
                        onClick={() => handleInspect(doc)}
                        aria-label={`View details for ${doc.title}`}
                      >
                        <Eye className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 rounded-full text-zinc-400 hover:text-red-400"
                        onClick={() => setDeleteTarget(doc)}
                        aria-label={`Delete ${doc.title}`}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                </CardContent>
                </MotionCard>
              </StaggerItem>
            );
          })}
        </StaggerContainer>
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
            <dl className="divide-y divide-white/10 text-sm">
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-400">Status</dt>
                <dd>{renderStatusBadge(detailDoc.processing_status)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-400">Created</dt>
                <dd className="text-white">{formatDate(detailDoc.created_at)}</dd>
              </div>
              <div className="flex justify-between py-2.5">
                <dt className="text-zinc-400">Version</dt>
                <dd className="text-white">
                  {detailDoc.active_version
                    ? `v${detailDoc.active_version.version_number} (Active · ${formatFileSize(detailDoc.active_version.file_size)})`
                    : detailDoc.latest_version
                      ? `v${detailDoc.latest_version.version_number} (${detailDoc.latest_version.processing_status} · ${formatFileSize(detailDoc.latest_version.file_size)})`
                      : 'None'}
                </dd>
              </div>
            </dl>
          ) : null}
          {versionFeedback ? (
            <p className="mt-3 text-xs font-medium text-purple-300">{versionFeedback}</p>
          ) : null}
          <DialogFooter>
            <input
              ref={versionInputRef}
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(e) => handleVersionUpload(e.target.files?.[0] ?? null)}
            />
            <Button
              variant="outline"
              onClick={() => versionInputRef.current?.click()}
              disabled={uploadingVersion}
            >
              <Upload className="h-3.5 w-3.5" />
              {uploadingVersion ? 'Uploading...' : 'Upload New Version'}
            </Button>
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
    </PageTransition>
  );
}
