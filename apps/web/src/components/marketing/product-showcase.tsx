'use client';

import { useState } from 'react';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  FileText,
  FolderKanban,
  GitBranch,
  MessageSquareText,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';
import { cn } from '@/lib/utils/cn';

type ShowcaseTabId = 'library' | 'upload' | 'chat' | 'versions';

const SHOWCASE_TABS: Array<{
  id: ShowcaseTabId;
  label: string;
  icon: typeof FileText;
  caption: string;
}> = [
  {
    id: 'library',
    label: 'Document Library',
    icon: FolderKanban,
    caption: 'Search, filter, and inspect every PDF in your private workspace.',
  },
  {
    id: 'upload',
    label: 'PDF Upload',
    icon: Upload,
    caption: 'Drop PDFs up to 25 MB with instant extraction and indexing status.',
  },
  {
    id: 'chat',
    label: 'AI Q&A & Citations',
    icon: MessageSquareText,
    caption: 'Ask natural-language questions and verify clickable page citations.',
  },
  {
    id: 'versions',
    label: 'Version Management',
    icon: GitBranch,
    caption: 'Upload updated revisions while keeping older versions out of search.',
  },
];

export function ProductShowcase() {
  const [activeTab, setActiveTab] = useState<ShowcaseTabId>('library');
  const prefersReducedMotion = useReducedMotion();

  const currentTab = SHOWCASE_TABS.find((t) => t.id === activeTab) ?? SHOWCASE_TABS[0]!;

  return (
    <section className="border-t border-white/[0.08] bg-[#09090F] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <MotionReveal>
          <div className="mx-auto max-w-2xl text-center">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#8B5CF6]">
              Inside Readora
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F8F7FC] sm:text-4xl">
              Meet your documents in a whole new way.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#A3A0AE]">
              Everything you need after signing in: organize your PDFs, track indexing, ask
              grounded questions, and manage document revisions.
            </p>
          </div>
        </MotionReveal>

        {/* Interactive Tab Selector */}
        <MotionReveal delay={0.08}>
          <div className="mt-10 flex flex-wrap justify-center gap-2" role="tablist" aria-label="Readora workspace views">
            {SHOWCASE_TABS.map((tab) => {
              const Icon = tab.icon;
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'inline-flex items-center gap-2 rounded-full border px-4 py-2 text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] sm:text-sm',
                    active
                      ? 'border-[#8B5CF6]/55 bg-[#8B5CF6]/18 text-[#F8F7FC] shadow-[0_0_20px_rgba(139,92,246,0.2)]'
                      : 'border-white/[0.08] bg-[#0D0C12] text-[#A3A0AE] hover:border-white/20 hover:text-[#F8F7FC]',
                  )}
                >
                  <Icon className={cn('h-4 w-4', active ? 'text-[#8B5CF6]' : 'text-[#777482]')} />
                  {tab.label}
                </button>
              );
            })}
          </div>
        </MotionReveal>

        {/* Workspace Preview Frame */}
        <MotionReveal delay={0.12}>
          <div className="mt-6 overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0D0C12] shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
            {/* App Frame Header */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#050507]/70 px-5 py-3.5">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5" aria-hidden="true">
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                  <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
                </div>
                <span className="font-mono text-xs text-[#777482]">
                  app.readora / {activeTab}
                </span>
              </div>
              <p className="text-xs text-[#A3A0AE]">{currentTab.caption}</p>
            </div>

            {/* Dynamic Mockup Content */}
            <div className="p-5 sm:p-8">
              <AnimatePresence mode="wait">
                <motion.div
                  key={activeTab}
                  initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                  transition={{ duration: 0.22 }}
                >
                  {activeTab === 'library' ? (
                    <div className="space-y-4">
                      <div className="flex flex-wrap items-center justify-between gap-3">
                        <div className="flex items-center gap-2 rounded-xl border border-white/[0.08] bg-[#09090F] px-3 py-2 text-xs text-[#777482] sm:w-72">
                          <Search className="h-3.5 w-3.5" />
                          <span>Filter documents by title...</span>
                        </div>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className="rounded-lg border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2.5 py-1 text-[#F8F7FC]">
                            All (3)
                          </span>
                          <span className="rounded-lg border border-white/[0.08] bg-[#09090F] px-2.5 py-1 text-[#A3A0AE]">
                            Completed
                          </span>
                        </div>
                      </div>

                      <div className="grid gap-3 md:grid-cols-3">
                        {[
                          {
                            title: 'HR_Policy_2026.pdf',
                            version: 'v2',
                            pages: '18 pages',
                            status: 'Completed',
                            statusColor: 'text-[#10B981] bg-[#10B981]/12 border-[#10B981]/30',
                          },
                          {
                            title: 'Architecture_Spec.pdf',
                            version: 'v4',
                            pages: '42 pages',
                            status: 'Completed',
                            statusColor: 'text-[#10B981] bg-[#10B981]/12 border-[#10B981]/30',
                          },
                          {
                            title: 'Q4_Financial_Brief.pdf',
                            version: 'v1',
                            pages: '24 pages',
                            status: 'Processing',
                            statusColor: 'text-[#387BFF] bg-[#387BFF]/12 border-[#387BFF]/30',
                          },
                        ].map((doc) => (
                          <div
                            key={doc.title}
                            className="flex flex-col justify-between rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4"
                          >
                            <div>
                              <div className="flex items-center justify-between gap-2">
                                <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#8B5CF6]/15 text-[#8B5CF6]">
                                  <FileText className="h-4 w-4" />
                                </span>
                                <span
                                  className={`rounded-full border px-2 py-0.5 font-mono text-[10px] ${doc.statusColor}`}
                                >
                                  {doc.status}
                                </span>
                              </div>
                              <p className="mt-3 truncate font-mono text-xs font-medium text-[#F8F7FC]">
                                {doc.title}
                              </p>
                              <p className="mt-1 font-mono text-[11px] text-[#777482]">
                                {doc.version} · {doc.pages}
                              </p>
                            </div>
                            <div className="mt-4 flex items-center justify-between border-t border-white/[0.06] pt-3 text-[11px] text-[#A3A0AE]">
                              <span>Ask in Chat</span>
                              <span>Inspect →</span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {activeTab === 'upload' ? (
                    <div className="grid gap-6 md:grid-cols-12">
                      <div className="flex flex-col items-center justify-center rounded-[18px] border border-dashed border-[#8B5CF6]/40 bg-[#09090F] p-8 text-center md:col-span-7">
                        <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 text-[#8B5CF6]">
                          <Upload className="h-5 w-5" />
                        </div>
                        <p className="mt-4 text-sm font-medium text-[#F8F7FC]">
                          Drop your PDF document here
                        </p>
                        <p className="mt-1 text-xs text-[#777482]">
                          Validated PDF files stored in your private Supabase bucket
                        </p>
                        <span className="mt-4 rounded-full border border-white/[0.08] bg-[#12111A] px-3 py-1 font-mono text-[11px] text-[#A3A0AE]">
                          .pdf · Max 25 MB
                        </span>
                      </div>

                      <div className="space-y-3 rounded-[18px] border border-white/[0.08] bg-[#09090F] p-5 md:col-span-5">
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[#777482]">
                          Ingestion Pipeline
                        </p>
                        {[
                          { label: 'PDF validation & storage', state: 'Done', ok: true },
                          { label: 'Page-by-page text extraction', state: 'Done', ok: true },
                          { label: 'Chunking & 384-d embeddings', state: 'Indexed', ok: true },
                        ].map((step) => (
                          <div
                            key={step.label}
                            className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#12111A] px-3 py-2.5 text-xs"
                          >
                            <span className="text-[#F8F7FC]">{step.label}</span>
                            <span className="font-mono text-[11px] text-[#10B981]">
                              {step.state}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  ) : null}

                  {activeTab === 'chat' ? (
                    <div className="grid gap-5 md:grid-cols-12">
                      <div className="space-y-2 rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4 md:col-span-4">
                        <p className="font-mono text-[11px] uppercase tracking-wider text-[#777482]">
                          Active Scope
                        </p>
                        <div className="rounded-xl border border-[#387BFF]/40 bg-[#387BFF]/10 px-3 py-2 text-xs font-medium text-[#F8F7FC]">
                          HR_Policy_2026.pdf (v2)
                        </div>
                        <div className="rounded-xl border border-white/[0.06] bg-[#12111A] px-3 py-2 text-xs text-[#A3A0AE]">
                          All Active Documents
                        </div>
                      </div>

                      <div className="space-y-4 rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4 md:col-span-8">
                        <div className="flex justify-end">
                          <span className="rounded-2xl border border-[#8B5CF6]/35 bg-[#8B5CF6]/20 px-3.5 py-2 text-xs text-[#F8F7FC]">
                            What notice period is required for resignation?
                          </span>
                        </div>
                        <div className="flex items-start gap-2.5">
                          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                          <div className="space-y-2.5 text-xs leading-relaxed text-[#A3A0AE]">
                            <p>
                              Employees must provide{' '}
                              <span className="font-medium text-[#F8F7FC]">
                                30 calendar days written notice
                              </span>{' '}
                              to their manager and People Operations.
                            </p>
                            <div className="inline-flex items-center gap-1.5 rounded-full border border-[#387BFF]/45 bg-[#387BFF]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#387BFF]">
                              <BookOpen className="h-3 w-3" />
                              HR_Policy_2026.pdf · Page 15
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>
                  ) : null}

                  {activeTab === 'versions' ? (
                    <div className="grid gap-4 md:grid-cols-2">
                      <div className="rounded-[16px] border border-white/[0.08] bg-[#09090F] p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-[#777482]">Version 1</span>
                          <span className="rounded-full border border-white/[0.08] bg-[#12111A] px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#777482]">
                            Archived
                          </span>
                        </div>
                        <p className="mt-3 font-mono text-sm text-[#A3A0AE] line-through">
                          HR_Policy_2025.pdf
                        </p>
                        <p className="mt-2 text-xs text-[#777482]">
                          Automatically excluded from vector retrieval so outdated rules never
                          appear in answers.
                        </p>
                      </div>

                      <div className="rounded-[16px] border border-[#10B981]/35 bg-[#10B981]/[0.06] p-5">
                        <div className="flex items-center justify-between">
                          <span className="font-mono text-xs text-[#10B981]">Version 2</span>
                          <span className="inline-flex items-center gap-1 rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[10px] uppercase text-[#10B981]">
                            <CheckCircle2 className="h-3 w-3" />
                            Active
                          </span>
                        </div>
                        <p className="mt-3 font-mono text-sm font-medium text-[#F8F7FC]">
                          HR_Policy_2026.pdf
                        </p>
                        <p className="mt-2 text-xs text-[#A3A0AE]">
                          Active chunks indexed and prioritized for all workspace queries and
                          page-level citations.
                        </p>
                      </div>
                    </div>
                  ) : null}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </MotionReveal>
      </div>
    </section>
  );
}
