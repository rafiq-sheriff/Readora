'use client';

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import {
  BookOpen,
  CheckCircle2,
  Cpu,
  FileText,
  Search,
  Sparkles,
  Upload,
} from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';
import { cn } from '@/lib/utils/cn';

const WORKFLOW_STEPS = [
  {
    step: '01',
    title: 'Upload Your PDFs',
    description:
      'Drop your private PDFs into your isolated workspace. Readora prepares your documents for intelligent retrieval.',
    statusText: 'Uploading & validating PDF',
    progress: 25,
    icon: Upload,
  },
  {
    step: '02',
    title: 'Intelligent Indexing',
    description:
      'Your documents are processed, divided into meaningful chunks, and indexed for semantic search.',
    statusText: 'Chunking & 384-d vector indexing',
    progress: 55,
    icon: Cpu,
  },
  {
    step: '03',
    title: 'Ask and Retrieve',
    description:
      'Ask questions in natural language and retrieve relevant information from your active documents.',
    statusText: 'Querying active document chunks',
    progress: 80,
    icon: Search,
  },
  {
    step: '04',
    title: 'Verify Every Answer',
    description:
      'Every response includes clickable page-level citations and exact source excerpts.',
    statusText: 'Grounded answer · Page 4 verified',
    progress: 100,
    icon: BookOpen,
  },
];

export function WorkflowSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const isInView = useInView(sectionRef, { amount: 0.25 });
  const prefersReducedMotion = useReducedMotion();
  const [activeIdx, setActiveIdx] = useState(0);

  useEffect(() => {
    if (!isInView || prefersReducedMotion) return;
    const timer = window.setInterval(() => {
      setActiveIdx((prev) => (prev + 1) % WORKFLOW_STEPS.length);
    }, 3400);
    return () => window.clearInterval(timer);
  }, [isInView, prefersReducedMotion]);

  const activeStep = WORKFLOW_STEPS[activeIdx] ?? WORKFLOW_STEPS[0]!;

  return (
    <section
      ref={sectionRef}
      id="how-it-works"
      className="border-t border-white/[0.08] bg-[#050507] py-20 sm:py-28"
    >
      <div className="mx-auto grid max-w-6xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-12">
        {/* Left: Interactive 4-Step List */}
        <div className="lg:col-span-6">
          <MotionReveal>
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#8B5CF6]">
              Workflow
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F8F7FC] sm:text-4xl">
              From raw PDF to verified answer in seconds.
            </h2>
          </MotionReveal>

          <div className="mt-8 space-y-2.5">
            {WORKFLOW_STEPS.map((item, idx) => {
              const isActive = activeIdx === idx;
              const Icon = item.icon;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  aria-current={isActive ? 'step' : undefined}
                  className={cn(
                    'group relative flex w-full items-start gap-4 rounded-[16px] border p-4 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]',
                    isActive
                      ? 'border-[#8B5CF6]/45 bg-[#0D0C12] shadow-[0_12px_32px_rgba(0,0,0,0.45)]'
                      : 'border-white/[0.06] bg-transparent opacity-70 hover:border-white/[0.12] hover:bg-[#0D0C12]/50 hover:opacity-100',
                  )}
                >
                  <div
                    className={cn(
                      'flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border font-mono text-xs font-semibold transition-colors',
                      isActive
                        ? 'border-[#8B5CF6]/50 bg-[#8B5CF6]/20 text-[#F8F7FC]'
                        : 'border-white/[0.08] bg-[#09090F] text-[#777482]',
                    )}
                  >
                    {item.step}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <h3 className="font-display text-base font-medium text-[#F8F7FC]">
                        {item.title}
                      </h3>
                      <Icon
                        className={cn(
                          'h-4 w-4 shrink-0 transition-colors',
                          isActive ? 'text-[#387BFF]' : 'text-[#777482]',
                        )}
                      />
                    </div>
                    <p className="mt-1.5 text-sm leading-relaxed text-[#A3A0AE]">
                      {item.description}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Right: Synchronized Visual Stage */}
        <div className="lg:col-span-6">
          <MotionReveal delay={0.1}>
            <div className="relative overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0D0C12] p-6 shadow-[0_28px_80px_rgba(0,0,0,0.65)]">
              {/* Top Status Bar */}
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-white/[0.08] pb-4">
                <div className="flex items-center gap-2">
                  <span
                    className={cn(
                      'h-2 w-2 rounded-full',
                      activeStep.progress === 100
                        ? 'bg-[#10B981]'
                        : 'animate-pulse bg-[#387BFF]',
                    )}
                  />
                  <span className="font-mono text-xs font-medium text-[#F8F7FC]">
                    Step {activeStep.step} · {activeStep.title}
                  </span>
                </div>
                <span
                  className={cn(
                    'font-mono text-[11px]',
                    activeStep.progress === 100 ? 'text-[#10B981]' : 'text-[#387BFF]',
                  )}
                >
                  {activeStep.statusText}
                </span>
              </div>

              {/* Dynamic Stage Visual */}
              <div className="mt-5 min-h-[250px]">
                <AnimatePresence mode="wait">
                  <motion.div
                    key={activeStep.step}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: 8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                    transition={{ duration: 0.25 }}
                    className="space-y-4"
                  >
                    {activeIdx === 0 ? (
                      <div className="space-y-3">
                        <div className="flex items-center justify-between rounded-[16px] border border-[#8B5CF6]/35 bg-[#09090F] p-4">
                          <div className="flex items-center gap-3">
                            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#8B5CF6]/15 text-[#8B5CF6]">
                              <FileText className="h-5 w-5" />
                            </span>
                            <div>
                              <p className="font-mono text-xs font-medium text-[#F8F7FC]">
                                HR_Policy_2026.pdf
                              </p>
                              <p className="mt-0.5 font-mono text-[11px] text-[#777482]">
                                2.4 MB · 18 pages · Private Vault
                              </p>
                            </div>
                          </div>
                          <span className="rounded-full border border-[#387BFF]/35 bg-[#387BFF]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#387BFF]">
                            Uploaded
                          </span>
                        </div>
                        <div className="rounded-[14px] border border-white/[0.06] bg-[#09090F] p-4 font-mono text-xs text-[#A3A0AE]">
                          <div className="flex items-center justify-between">
                            <span>Storage isolation</span>
                            <span className="text-[#10B981]">User-scoped</span>
                          </div>
                          <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                            <div className="h-full w-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#387BFF]" />
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeIdx === 1 ? (
                      <div className="space-y-3">
                        <div className="grid grid-cols-3 gap-2 font-mono text-[11px]">
                          {['Chunk #01 · p.1', 'Chunk #02 · p.2', 'Chunk #03 · p.4'].map((c) => (
                            <div
                              key={c}
                              className="rounded-xl border border-[#8B5CF6]/30 bg-[#8B5CF6]/10 px-3 py-2.5 text-center text-[#F8F7FC]"
                            >
                              {c}
                            </div>
                          ))}
                        </div>
                        <div className="rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4 font-mono text-xs">
                          <div className="flex items-center justify-between text-[#A3A0AE]">
                            <span>384-d Vector Embeddings</span>
                            <span className="text-[#387BFF]">pgvector index</span>
                          </div>
                          <div className="mt-3 space-y-2">
                            <div className="flex items-center justify-between text-[11px] text-[#777482]">
                              <span>Page-by-page extraction</span>
                              <span className="text-[#10B981]">18 / 18 pages</span>
                            </div>
                            <div className="flex items-center justify-between text-[11px] text-[#777482]">
                              <span>Active version scope</span>
                              <span className="text-[#10B981]">v2 indexed</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    ) : null}

                    {activeIdx === 2 ? (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2.5 rounded-[14px] border border-[#387BFF]/40 bg-[#09090F] px-4 py-3 text-xs text-[#F8F7FC]">
                          <Search className="h-4 w-4 text-[#387BFF]" />
                          <span>&ldquo;How many days of annual leave do I get?&rdquo;</span>
                        </div>
                        <div className="space-y-2">
                          {[
                            { label: 'Page 4 · Section 4.1 Annual Leave', score: '0.94' },
                            { label: 'Page 11 · Section 11.2 Carryover', score: '0.86' },
                          ].map((hit) => (
                            <div
                              key={hit.label}
                              className="flex items-center justify-between rounded-xl border border-white/[0.08] bg-[#09090F] px-3.5 py-2.5 font-mono text-xs"
                            >
                              <span className="text-[#A3A0AE]">{hit.label}</span>
                              <span className="rounded bg-[#387BFF]/15 px-2 py-0.5 text-[#387BFF]">
                                {hit.score}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    ) : null}

                    {activeIdx === 3 ? (
                      <div className="space-y-3">
                        <div className="rounded-[16px] border border-white/[0.08] bg-[#09090F] p-4">
                          <div className="flex items-start gap-2.5">
                            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#8B5CF6]" />
                            <p className="text-xs leading-relaxed text-[#A3A0AE]">
                              Full-time employees receive{' '}
                              <span className="font-semibold text-[#F8F7FC]">
                                20 days of paid annual leave
                              </span>{' '}
                              per calendar year under Version 2.
                            </p>
                          </div>
                          <div className="mt-3 flex items-center gap-2">
                            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/40 bg-[#10B981]/15 px-2.5 py-0.5 font-mono text-[11px] text-[#10B981]">
                              <CheckCircle2 className="h-3 w-3" />
                              HR_Policy_2026.pdf · Page 4
                            </span>
                          </div>
                        </div>
                        <div className="rounded-[14px] border border-[#8B5CF6]/30 bg-[#8B5CF6]/[0.06] p-3.5 text-xs text-[#A3A0AE]">
                          <p className="border-l-2 border-[#8B5CF6] pl-2.5">
                            &ldquo;Section 4.1 — All full-time employees accrue 20 days of paid
                            annual leave per calendar year.&rdquo;
                          </p>
                        </div>
                      </div>
                    ) : null}
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Animated Progress Bar */}
              <div className="mt-6">
                <div className="mb-2 flex items-center justify-between font-mono text-[11px] text-[#777482]">
                  <span>Pipeline Progress</span>
                  <span>{activeStep.progress}%</span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/[0.08]">
                  <motion.div
                    className="h-full rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#387BFF]"
                    animate={{ width: `${activeStep.progress}%` }}
                    transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
                  />
                </div>
              </div>
            </div>
          </MotionReveal>
        </div>
      </div>
    </section>
  );
}
