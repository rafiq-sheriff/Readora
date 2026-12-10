'use client';

import { useState } from 'react';
import { BookOpen, FileText } from 'lucide-react';
import type { MessageCitation } from '@/types/api';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';

interface CitationListProps {
  citations: MessageCitation[];
  isDemo?: boolean;
}

export function CitationList({ citations, isDemo }: CitationListProps) {
  const [selected, setSelected] = useState<MessageCitation | null>(null);

  if (!citations || citations.length === 0) return null;

  return (
    <>
      <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t border-slate-200/70 pt-2.5">
        <span className="inline-flex items-center gap-1 text-xs font-medium text-slate-500">
          <BookOpen className="h-3 w-3" />
          Sources:
        </span>
        {citations.map((cit, index) => {
          const docLabel = cit.documentTitle || `Document ${cit.documentId.slice(0, 8)}`;
          const pageLabel = cit.pageNumber ? `Page ${cit.pageNumber}` : 'Page N/A';
          return (
            <button
              key={`${cit.documentId}-${cit.versionId}-${index}`}
              type="button"
              onClick={() => setSelected(cit)}
              className="inline-flex items-center gap-1 rounded-md border border-indigo-200 bg-indigo-50/80 px-2 py-0.5 text-xs font-medium text-indigo-700 transition-colors hover:bg-indigo-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500"
            >
              <FileText className="h-3 w-3" />
              <span>{docLabel}</span>
              {cit.versionNumber ? <span>· v{cit.versionNumber}</span> : null}
              <span>· {pageLabel}</span>
            </button>
          );
        })}
        {isDemo ? <Badge variant="warning">Demo Citation</Badge> : null}
      </div>

      <Dialog open={Boolean(selected)} onOpenChange={(open) => !open && setSelected(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Source Citation</DialogTitle>
            <DialogDescription>
              {selected?.documentTitle || selected?.documentId}
              {selected?.versionNumber ? ` · Version ${selected.versionNumber}` : ''}
              {selected?.pageNumber ? ` · Page ${selected.pageNumber}` : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm leading-relaxed text-slate-700">
            {selected?.excerpt ||
              'Exact chunk excerpt will appear here when returned by the RAG backend.'}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setSelected(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}
