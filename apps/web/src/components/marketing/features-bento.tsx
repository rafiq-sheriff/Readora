'use client';

import { useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Database,
  FileText,
  FolderOpen,
  Layers,
  Lock,
  Quote,
  ShieldCheck,
} from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';
import { cn } from '@/lib/utils/cn';

const SCOPE_DOCS = [
  { name: 'HR_Policy_2026.pdf', version: 'v2', pages: 18 },
  { name: 'Security_Controls.pdf', version: 'v3', pages: 32 },
  { name: 'Vendor_Agreement.pdf', version: 'v1', pages: 14 },
];

export function FeaturesBento() {
  const [scopeMode, setScopeMode] = useState<'all' | 'single'>('all');
  const [selectedDocIdx, setSelectedDocIdx] = useState(0);

  return (
    <section id="features" className="bg-[#050507] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <MotionReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#387BFF]">
              Built for accuracy
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F8F7FC] sm:text-4xl">
              Every answer backed by its exact source.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#A3A0AE]">
              Designed from the ground up to keep retrieval isolated, version-aware, and verifiable
              down to the exact PDF page.
            </p>
          </div>
        </MotionReveal>

        <div className="mt-12 grid gap-4 md:grid-cols-12">
          {/* Card 1 (7 cols): Page-Level Citations */}
          <MotionReveal className="md:col-span-7" delay={0.04}>
            <div className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.08] bg-[#0D0C12] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.16] hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/15 text-[#8B5CF6]">
                  <Quote className="h-4 w-4" />
                </div>
                <h3 className="font-display mt-4 text-xl font-medium text-[#F8F7FC]">
                  Page-level citations
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#A3A0AE]">
                  Inspect the exact PDF page, active version, and highlighted paragraph behind every
                  AI claim in one click.
                </p>
              </div>

              {/* Internal PDF Preview Visualization */}
              <div className="mt-6 rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.06] pb-3">
                  <div className="flex items-center gap-2 text-xs">
                    <FileText className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    <span className="font-mono text-[#F8F7FC]">Employee_Handbook_2026.pdf</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="rounded-full border border-[#8B5CF6]/35 bg-[#8B5CF6]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#F8F7FC]">
                      v2 · Active
                    </span>
                    <span className="rounded-full border border-[#387BFF]/35 bg-[#387BFF]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#387BFF]">
                      Page 4
                    </span>
                  </div>
                </div>

                <div className="mt-3.5 space-y-2">
                  <div className="h-2 w-3/4 rounded-full bg-white/[0.06]" />
                  <p className="rounded-lg border-l-2 border-[#8B5CF6] bg-[#8B5CF6]/[0.08] px-3 py-2 text-xs leading-relaxed text-[#F8F7FC]">
                    &ldquo;Full-time employees accrue 20 days of paid annual leave per calendar
                    year under Version 2 of the policy.&rdquo;
                  </p>
                  <div className="h-2 w-2/3 rounded-full bg-white/[0.05]" />
                </div>
              </div>
            </div>
          </MotionReveal>

          {/* Card 2 (5 cols): Private by Default */}
          <MotionReveal className="md:col-span-5" delay={0.08}>
            <div className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.08] bg-[#0D0C12] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.16] hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#387BFF]/30 bg-[#387BFF]/15 text-[#387BFF]">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h3 className="font-display mt-4 text-xl font-medium text-[#F8F7FC]">
                  Private by default
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A3A0AE]">
                  Your documents and conversations stay isolated within your authenticated
                  workspace.
                </p>
              </div>

              <div className="mt-6 space-y-2.5 font-mono text-xs">
                <div className="flex items-center justify-between rounded-[14px] border border-white/[0.08] bg-[#09090F] px-3.5 py-3">
                  <span className="flex items-center gap-2 text-[#A3A0AE]">
                    <Lock className="h-3.5 w-3.5 text-[#8B5CF6]" />
                    Supabase Auth
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    Scoped Session
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[14px] border border-white/[0.08] bg-[#09090F] px-3.5 py-3">
                  <span className="flex items-center gap-2 text-[#A3A0AE]">
                    <Database className="h-3.5 w-3.5 text-[#387BFF]" />
                    Postgres RLS
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    Enforced
                  </span>
                </div>
                <div className="flex items-center justify-between rounded-[14px] border border-white/[0.08] bg-[#09090F] px-3.5 py-3">
                  <span className="flex items-center gap-2 text-[#A3A0AE]">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#10B981]" />
                    Storage Bucket
                  </span>
                  <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    User-Isolated
                  </span>
                </div>
              </div>
            </div>
          </MotionReveal>

          {/* Card 3 (5 cols): Version-Isolated Retrieval */}
          <MotionReveal className="md:col-span-5" delay={0.12}>
            <div className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.08] bg-[#0D0C12] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.16] hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#10B981]/30 bg-[#10B981]/15 text-[#10B981]">
                  <Layers className="h-4 w-4" />
                </div>
                <h3 className="font-display mt-4 text-xl font-medium text-[#F8F7FC]">
                  Version-isolated retrieval
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#A3A0AE]">
                  Upload updated document revisions seamlessly. Older versions are automatically
                  excluded from active searches.
                </p>
              </div>

              {/* Version Timeline */}
              <div className="mt-6 space-y-2.5 rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4 font-mono text-xs">
                <div className="flex items-center justify-between rounded-xl border border-white/[0.06] bg-[#12111A]/60 px-3 py-2.5 text-[#777482]">
                  <span className="line-through">v1 · Initial Draft</span>
                  <span className="rounded-full border border-white/[0.08] px-2 py-0.5 text-[10px] uppercase tracking-wider">
                    Archived
                  </span>
                </div>

                <div className="flex items-center justify-center text-[#777482]" aria-hidden="true">
                  <ArrowRight className="h-3.5 w-3.5 rotate-90 text-[#10B981]" />
                </div>

                <div className="flex items-center justify-between rounded-xl border border-[#10B981]/35 bg-[#10B981]/10 px-3 py-2.5 text-[#F8F7FC]">
                  <span className="flex items-center gap-2 font-medium">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#10B981]" />
                    v2 · Current Revision
                  </span>
                  <span className="rounded-full border border-[#10B981]/35 bg-[#10B981]/15 px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#10B981]">
                    Active
                  </span>
                </div>
              </div>
            </div>
          </MotionReveal>

          {/* Card 4 (7 cols): Multi-Document or Focused Scope */}
          <MotionReveal className="md:col-span-7" delay={0.16}>
            <div className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.08] bg-[#0D0C12] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.16] hover:shadow-[0_20px_50px_rgba(0,0,0,0.5)]">
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.12] bg-[#12111A] text-[#F8F7FC]">
                  <FolderOpen className="h-4 w-4 text-[#387BFF]" />
                </div>
                <h3 className="font-display mt-4 text-xl font-medium text-[#F8F7FC]">
                  Multi-document or focused scope
                </h3>
                <p className="mt-2 max-w-lg text-sm leading-relaxed text-[#A3A0AE]">
                  Query across your entire active library or focus on a single PDF for laser-focused
                  retrieval.
                </p>
              </div>

              {/* Interactive Scope Selector Visualization */}
              <div className="mt-6 rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4">
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3">
                  <span className="font-mono text-[11px] uppercase tracking-wider text-[#777482]">
                    Retrieval Scope
                  </span>
                  <div className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#050507] p-0.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => setScopeMode('all')}
                      className={cn(
                        'rounded-full px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]',
                        scopeMode === 'all'
                          ? 'bg-[#8B5CF6]/25 font-medium text-[#F8F7FC]'
                          : 'text-[#777482] hover:text-[#F8F7FC]',
                      )}
                    >
                      All Active PDFs
                    </button>
                    <button
                      type="button"
                      onClick={() => setScopeMode('single')}
                      className={cn(
                        'rounded-full px-3 py-1 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#387BFF]',
                        scopeMode === 'single'
                          ? 'bg-[#387BFF]/25 font-medium text-[#F8F7FC]'
                          : 'text-[#777482] hover:text-[#F8F7FC]',
                      )}
                    >
                      Single PDF Focus
                    </button>
                  </div>
                </div>

                <div className="grid gap-2 sm:grid-cols-3">
                  {SCOPE_DOCS.map((doc, idx) => {
                    const active = scopeMode === 'all' || selectedDocIdx === idx;
                    return (
                      <button
                        key={doc.name}
                        type="button"
                        onClick={() => {
                          setScopeMode('single');
                          setSelectedDocIdx(idx);
                        }}
                        className={cn(
                          'flex flex-col items-start rounded-xl border px-3 py-2.5 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#387BFF]',
                          active
                            ? 'border-[#387BFF]/45 bg-[#387BFF]/10 text-[#F8F7FC]'
                            : 'border-white/[0.06] bg-[#12111A]/50 text-[#777482] opacity-55 hover:opacity-90',
                        )}
                      >
                        <div className="flex w-full items-center justify-between gap-1">
                          <FileText
                            className={cn(
                              'h-3.5 w-3.5',
                              active ? 'text-[#387BFF]' : 'text-[#777482]',
                            )}
                          />
                          <span className="font-mono text-[10px] text-[#A3A0AE]">
                            {doc.version} · {doc.pages}p
                          </span>
                        </div>
                        <span className="mt-2 w-full truncate font-mono text-[11px] font-medium">
                          {doc.name}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
