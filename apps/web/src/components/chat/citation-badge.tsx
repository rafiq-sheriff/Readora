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
      <div className="mt-3.5 flex flex-wrap items-center gap-1.5 border-t border-white/10 pt-3">
        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-zinc-400">
          <BookOpen className="h-3 w-3 text-purple-300" />
          Sources
        </span>
        {citations.map((cit, index) => {
          const docLabel = cit.documentTitle || `Document ${cit.documentId.slice(0, 8)}`;
          const pageLabel = cit.pageNumber ? `Page ${cit.pageNumber}` : 'Page N/A';
          return (
            <button
              key={`${cit.documentId}-${cit.versionId}-${index}`}
              type="button"
              onClick={() => setSelected(cit)}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#800E8B]/40 bg-[#5424A8]/25 px-2.5 py-0.5 text-xs font-medium text-purple-200 transition-colors hover:border-[#800E8B]/70 hover:bg-[#5424A8]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800E8B]"
            >
              <FileText className="h-3 w-3 text-purple-300" />
              <span>{docLabel}</span>
              {cit.versionNumber ? <span className="opacity-75">· v{cit.versionNumber}</span> : null}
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
          <div className="rounded-xl border border-white/10 bg-white/[0.04] p-3.5 text-sm leading-relaxed text-zinc-200">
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
