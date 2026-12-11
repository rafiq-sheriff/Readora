'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { PageTransition } from '@/components/motion/primitives';
import {
  ArrowLeft,
  Check,
  FileText,
  Loader2,
  UploadCloud,
  X,
} from 'lucide-react';
import { MAX_PDF_SIZE_BYTES, validatePdfFile } from '@/lib/validations/upload';
import { formatFileSize, cn } from '@/lib/utils/cn';
import { uploadDocumentFile } from '@/services/documents.service';
import { Alert } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

const PIPELINE_STAGES = [
  'Uploading',
  'Extracting text',
  'Generating embeddings',
  'Indexing document',
  'Completed',
] as const;

export default function DocumentUploadPage() {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState('');
  const [isDragging, setIsDragging] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [activeStageIndex, setActiveStageIndex] = useState<number>(-1);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function handleFileSelection(file: File | null) {
    setValidationError(null);
    setUploadSuccess(null);
    setUploadError(null);
    setActiveStageIndex(-1);

    if (!file) return;

    const result = validatePdfFile(file);
    if (!result.valid) {
      setSelectedFile(null);
      setValidationError(result.error || 'Invalid file.');
      return;
    }

    setSelectedFile(file);
    if (!title) {
      setTitle(file.name.replace(/\.pdf$/i, ''));
    }
  }

  function handleDrop(e: React.DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0] ?? null;
    handleFileSelection(file);
  }

  function clearFile() {
    setSelectedFile(null);
    setTitle('');
    setValidationError(null);
    setUploadSuccess(null);
    setUploadError(null);
    setActiveStageIndex(-1);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }

  async function handleUpload() {
    if (!selectedFile) return;

    setUploading(true);
    setUploadError(null);
    setUploadSuccess(null);
    setActiveStageIndex(0);

    try {
      const result = await uploadDocumentFile(selectedFile, {
        title: title.trim() || selectedFile.name,
      });

      setActiveStageIndex(PIPELINE_STAGES.length - 1);
      const pagesLabel = result.processing
        ? ` (${result.processing.totalPages} pages, ${result.processing.chunkCount} indexed chunks)`
        : '';
      setUploadSuccess(
        `"${result.document.title}" (v${result.version.version_number}) processed and ready for Q&A${pagesLabel}.`,
      );
    } catch (err) {
      setActiveStageIndex(-1);
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <PageTransition className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" size="sm" className="-ml-2 mb-1 text-zinc-400" asChild>
            <Link href="/documents">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Documents
            </Link>
          </Button>
          <h1 className="text-2xl font-medium tracking-tight text-white sm:text-3xl">
            Upload a PDF
          </h1>
          <p className="mt-1 text-sm text-zinc-400">
            We&apos;ll extract, embed and index it so you can start asking questions (up to{' '}
            {formatFileSize(MAX_PDF_SIZE_BYTES)}).
          </p>
        </div>
      </div>

      {validationError ? (
        <Alert variant="error" title="Invalid file">
          {validationError}
        </Alert>
      ) : null}

      {uploadError ? (
        <Alert variant="error" title="Upload failed">
          {uploadError}
        </Alert>
      ) : null}

      {uploadSuccess ? (
        <Alert variant="success" title="Uploaded to private storage">
          <div className="space-y-2">
            <p>{uploadSuccess}</p>
            <Button size="sm" variant="outline" asChild>
              <Link href="/documents">View in Document Library</Link>
            </Button>
          </div>
        </Alert>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Select PDF File</CardTitle>
          <CardDescription>
            Files are stored in your private Supabase bucket and isolated per user.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          {/* Dropzone */}
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragging(true);
            }}
            onDragLeave={() => setIsDragging(false)}
            onDrop={handleDrop}
            className={cn(
              'flex flex-col items-center justify-center rounded-2xl border-2 border-dashed px-6 py-12 text-center transition-all',
              isDragging
                ? 'border-[#800E8B] bg-[#800E8B]/15'
                : 'border-white/15 bg-white/[0.02] hover:border-[#800E8B]/60 hover:bg-white/[0.04]',
            )}
          >
            <div className="readora-orb flex h-12 w-12 items-center justify-center rounded-full text-white">
              <UploadCloud className="h-5 w-5" />
            </div>
            <p className="mt-4 text-sm font-semibold text-white">
              Drag &amp; drop your PDF here
            </p>
            <p className="mt-1 text-xs text-zinc-400">
              or browse files · up to {formatFileSize(MAX_PDF_SIZE_BYTES)} · private &amp; encrypted
            </p>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/pdf,.pdf"
              aria-label="Choose PDF file"
              className="sr-only"
              onChange={(e) => handleFileSelection(e.target.files?.[0] ?? null)}
            />
            <Button
              type="button"
              size="sm"
              className="mt-5 rounded-full px-5"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse files
            </Button>
          </div>

          {/* Selected File Preview */}
          {selectedFile ? (
            <div className="space-y-4 rounded-xl border border-white/12 bg-white/[0.04] p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-white/10 bg-[#5424A8]/25 text-purple-300">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-white">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-zinc-400">{formatFileSize(selectedFile.size)}</p>
                  </div>
                </div>
                <Button
                  type="button"
                  variant="ghost"
                  size="icon"
                  onClick={clearFile}
                  disabled={uploading}
                  aria-label="Remove selected file"
                >
                  <X className="h-4 w-4" />
                </Button>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="doc-title">Document Title</Label>
                <Input
                  id="doc-title"
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="Enter a descriptive document title"
                  disabled={uploading}
                />
              </div>

              <div className="flex items-center gap-2">
                <Button type="button" onClick={handleUpload} disabled={uploading}>
                  {uploading ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      Uploading...
                    </>
                  ) : (
                    'Upload & Process PDF'
                  )}
                </Button>
                <Button type="button" variant="outline" onClick={clearFile} disabled={uploading}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : null}

          {/* Processing Pipeline Stages */}
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="mb-5 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-[#800E8B]/20 text-fuchsia-300">
                  <FileText className="h-4 w-4" />
                </div>
                <div>
                  <p className="text-sm font-medium text-white">
                    {selectedFile ? selectedFile.name : 'Document ingestion pipeline'}
                  </p>
                  <p className="text-xs text-zinc-400">
                    {selectedFile
                      ? `${formatFileSize(selectedFile.size)} · 5-stage RAG indexing`
                      : 'PDF.js extraction · Transformers.js 384-d embeddings · pgvector'}
                  </p>
                </div>
              </div>
              <Badge
                variant={
                  activeStageIndex === PIPELINE_STAGES.length - 1
                    ? 'success'
                    : uploading
                      ? 'warning'
                      : 'default'
                }
              >
                {activeStageIndex === PIPELINE_STAGES.length - 1
                  ? 'Completed'
                  : uploading
                    ? 'Processing'
                    : 'Ready'}
              </Badge>
            </div>

            <ol className="grid grid-cols-2 gap-4 sm:grid-cols-5">
              {PIPELINE_STAGES.map((stage, idx) => {
                const done =
                  activeStageIndex > idx || activeStageIndex === PIPELINE_STAGES.length - 1;
                const active = activeStageIndex === idx && uploading;
                return (
                  <li key={stage} className="flex flex-col items-center text-center">
                    <div
                      className={cn(
                        'flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors',
                        done
                          ? 'bg-gradient-to-br from-[#800E8B] to-[#5424A8] text-white'
                          : active
                            ? 'border-2 border-[#800E8B] bg-[#800E8B]/20 text-purple-200'
                            : 'border border-white/10 bg-white/[0.04] text-zinc-500',
                      )}
                    >
                      {done ? (
                        <Check className="h-4 w-4" />
                      ) : active ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        idx + 1
                      )}
                    </div>
                    <span
                      className={cn(
                        'mt-2 text-xs leading-tight',
                        done || active ? 'font-medium text-white' : 'text-zinc-500',
                      )}
                    >
                      {stage}
                    </span>
                  </li>
                );
              })}
            </ol>

            {/* Gradient Progress Bar */}
            <div className="mt-5">
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <motion.div
                  className="h-full rounded-full bg-gradient-to-r from-[#800E8B] via-fuchsia-400 to-[#5424A8]"
                  initial={{ width: '0%' }}
                  animate={{
                    width:
                      activeStageIndex < 0
                        ? '0%'
                        : `${Math.round(((activeStageIndex + 1) / PIPELINE_STAGES.length) * 100)}%`,
                  }}
                  transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                />
              </div>
              <div className="mt-2 flex items-center justify-between text-[11px] text-zinc-400">
                <span>
                  {activeStageIndex < 0
                    ? '0% · Select a PDF to begin'
                    : `${Math.round(((activeStageIndex + 1) / PIPELINE_STAGES.length) * 100)}% · Usually takes under a minute.`}
                </span>
                {activeStageIndex >= 0 ? (
                  <span className="font-medium text-zinc-200">
                    {PIPELINE_STAGES[activeStageIndex]}
                  </span>
                ) : null}
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </PageTransition>
  );
}
