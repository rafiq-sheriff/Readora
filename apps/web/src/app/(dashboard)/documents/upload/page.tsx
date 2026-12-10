'use client';

import { useRef, useState } from 'react';
import Link from 'next/link';
import {
  ArrowLeft,
  CheckCircle2,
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
  const [reservedNotice, setReservedNotice] = useState<string | null>(null);
  const [uploadSuccess, setUploadSuccess] = useState<string | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);

  function handleFileSelection(file: File | null) {
    setValidationError(null);
    setReservedNotice(null);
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
    setReservedNotice(null);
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
    setReservedNotice(null);
    setUploadSuccess(null);
    setActiveStageIndex(0);

    try {
      const result = await uploadDocumentFile(selectedFile, {
        title: title.trim() || selectedFile.name,
      });

      if (!result.supported) {
        setActiveStageIndex(-1);
        setReservedNotice(
          `${result.message}. Your file passed client-side PDF & size validation, and will be processed once the upload pipeline is enabled.`,
        );
        return;
      }

      setActiveStageIndex(PIPELINE_STAGES.length - 1);
      setUploadSuccess(`"${result.document?.title ?? selectedFile.name}" uploaded successfully.`);
    } catch (err) {
      setActiveStageIndex(-1);
      setUploadError(err instanceof Error ? err.message : 'Upload failed.');
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="max-w-2xl space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Button variant="ghost" size="sm" className="-ml-2 mb-1 text-slate-500" asChild>
            <Link href="/documents">
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Documents
            </Link>
          </Button>
          <h1 className="text-2xl font-semibold tracking-tight text-slate-900">Upload Document</h1>
          <p className="mt-1 text-sm text-slate-500">
            Add a PDF (up to {formatFileSize(MAX_PDF_SIZE_BYTES)}) to your private Readora library.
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

      {reservedNotice ? (
        <Alert variant="warning" title="Upload pipeline pending (Phase 4/Ingestion)">
          {reservedNotice}
        </Alert>
      ) : null}

      {uploadSuccess ? (
        <Alert variant="success" title="Upload complete">
          {uploadSuccess}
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
              'flex flex-col items-center justify-center rounded-xl border-2 border-dashed px-6 py-10 text-center transition-colors',
              isDragging
                ? 'border-indigo-500 bg-indigo-50/50'
                : 'border-slate-200 bg-slate-50/50 hover:border-slate-300',
            )}
          >
            <UploadCloud className="h-9 w-9 text-slate-400" />
            <p className="mt-3 text-sm font-medium text-slate-900">
              Drag and drop your PDF here
            </p>
            <p className="mt-1 text-xs text-slate-500">
              PDF only · Max {formatFileSize(MAX_PDF_SIZE_BYTES)}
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
              variant="outline"
              size="sm"
              className="mt-4"
              onClick={() => fileInputRef.current?.click()}
            >
              Browse Files
            </Button>
          </div>

          {/* Selected File Preview */}
          {selectedFile ? (
            <div className="space-y-4 rounded-xl border border-slate-200 bg-white p-4">
              <div className="flex items-center justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
                    <FileText className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {selectedFile.name}
                    </p>
                    <p className="text-xs text-slate-500">{formatFileSize(selectedFile.size)}</p>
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
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                Processing Pipeline
              </span>
              <Badge variant="default">5 Stages</Badge>
            </div>
            <ol className="grid gap-2 sm:grid-cols-5">
              {PIPELINE_STAGES.map((stage, idx) => {
                const done = activeStageIndex > idx || activeStageIndex === PIPELINE_STAGES.length - 1;
                const active = activeStageIndex === idx && uploading;
                return (
                  <li
                    key={stage}
                    className={cn(
                      'flex items-center gap-1.5 rounded-lg border px-2.5 py-2 text-xs',
                      done
                        ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                        : active
                          ? 'border-indigo-200 bg-indigo-50 text-indigo-800 font-medium'
                          : 'border-slate-200 bg-white text-slate-500',
                    )}
                  >
                    {done ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                    ) : active ? (
                      <Loader2 className="h-3.5 w-3.5 shrink-0 animate-spin text-indigo-600" />
                    ) : (
                      <span className="h-1.5 w-1.5 shrink-0 rounded-full bg-slate-300" />
                    )}
                    <span className="truncate">{stage}</span>
                  </li>
                );
              })}
            </ol>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
