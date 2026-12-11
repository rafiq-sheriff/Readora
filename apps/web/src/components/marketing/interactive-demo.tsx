'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import {
  ArrowUp,
  BookOpen,
  CheckCircle2,
  FileText,
  RotateCcw,
  Sparkles,
} from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface DemoCitation {
  id: string;
  label: string;
  page: number;
  matchScore: string;
  excerptPrefix: string;
  excerptHighlight: string;
  excerptSuffix: string;
}

interface DemoScenario {
  id: string;
  tabLabel: string;
  fileName: string;
  version: string;
  pages: number;
  question: string;
  answerPrefix: string;
  answerHighlight: string;
  answerSuffix: string;
  citations: DemoCitation[];
}

const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'leave',
    tabLabel: 'Leave Policy',
    fileName: 'HR_Policy_2026.pdf',
    version: 'v2',
    pages: 18,
    question: 'How many days of annual leave do I get?',
    answerPrefix: 'Full-time employees receive ',
    answerHighlight: '20 days of paid annual leave',
    answerSuffix: ' per calendar year under Version 2 of the policy, pro-rated from their start date.',
    citations: [
      {
        id: 'leave-p4',
        label: 'HR_Policy_2026.pdf · v2 · Page 4',
        page: 4,
        matchScore: '96% match',
        excerptPrefix: 'Section 4.1 — Annual Leave: All full-time employees accrue ',
        excerptHighlight: '20 days of paid annual leave per calendar year',
        excerptSuffix: ', pro-rated from their start date.',
      },
      {
        id: 'leave-p11',
        label: 'Page 11',
        page: 11,
        matchScore: '89% match',
        excerptPrefix: 'Section 11.2 — Leave Carryover: Unused leave beyond ',
        excerptHighlight: '5 days expires on December 31',
        excerptSuffix: ' unless approved in writing by department leadership.',
      },
    ],
  },
  {
    id: 'remote',
    tabLabel: 'Equipment Rules',
    fileName: 'HR_Policy_2026.pdf',
    version: 'v2',
    pages: 18,
    question: 'What is the remote work equipment allowance?',
    answerPrefix: 'Eligible employees may claim up to ',
    answerHighlight: '$750 per year for home-office equipment',
    answerSuffix: ' with manager pre-approval and itemized receipts.',
    citations: [
      {
        id: 'remote-p8',
        label: 'HR_Policy_2026.pdf · v2 · Page 8',
        page: 8,
        matchScore: '95% match',
        excerptPrefix: 'Section 8.3 — Remote Equipment: The company reimburses up to ',
        excerptHighlight: '$750 annually for ergonomic seating, monitors, and peripherals',
        excerptSuffix: ' upon manager pre-approval.',
      },
      {
        id: 'remote-p9',
        label: 'Page 9',
        page: 9,
        matchScore: '88% match',
        excerptPrefix: 'Section 9.1 — Receipts: Itemized receipts must be submitted ',
        excerptHighlight: 'within 30 days of purchase',
        excerptSuffix: ' via the internal finance portal.',
      },
    ],
  },
  {
    id: 'retention',
    tabLabel: 'Data Retention',
    fileName: 'Security_Handbook.pdf',
    version: 'v3',
    pages: 32,
    question: 'How long are audit logs retained in active storage?',
    answerPrefix: 'Access and query audit logs are retained for ',
    answerHighlight: '90 days in active encrypted storage',
    answerSuffix: ' before scheduled archival under Version 3.',
    citations: [
      {
        id: 'ret-p14',
        label: 'Security_Handbook.pdf · v3 · Page 14',
        page: 14,
        matchScore: '94% match',
        excerptPrefix: 'Section 6.2 — Log Retention: Workspace access logs remain in ',
        excerptHighlight: 'active encrypted storage for 90 calendar days',
        excerptSuffix: ' prior to automated archival.',
      },
    ],
  },
];

export function InteractiveDemo() {
  const prefersReducedMotion = useReducedMotion();
  const [scenarioIdx, setScenarioIdx] = useState(0);
  const [citationIdx, setCitationIdx] = useState(0);
  const [stage, setStage] = useState<number>(prefersReducedMotion ? 3 : 0);

  const scenario = DEMO_SCENARIOS[scenarioIdx] ?? DEMO_SCENARIOS[0]!;
  const citation = scenario.citations[citationIdx] ?? scenario.citations[0]!;

  useEffect(() => {
    if (prefersReducedMotion) {
      setStage(3);
      return;
    }
    setStage(0);
    const t1 = window.setTimeout(() => setStage(1), 260);
    const t2 = window.setTimeout(() => setStage(2), 620);
    const t3 = window.setTimeout(() => setStage(3), 940);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [scenarioIdx, prefersReducedMotion]);

  const handleSelectScenario = (idx: number) => {
    setScenarioIdx(idx);
    setCitationIdx(0);
  };

  const handleReplay = () => {
    if (prefersReducedMotion) return;
    setStage(0);
    window.setTimeout(() => setStage(1), 220);
    window.setTimeout(() => setStage(2), 560);
    window.setTimeout(() => setStage(3), 880);
  };

  return (
    <div className="relative mx-auto mt-12 max-w-4xl">
      {/* Subtle ambient halo behind the product stage */}
      <div
        className="pointer-events-none absolute -inset-x-6 -inset-y-4 rounded-[32px] bg-gradient-to-r from-[#8B5CF6]/18 via-[#387BFF]/14 to-[#8B5CF6]/18 blur-2xl"
        aria-hidden="true"
      />

      <div className="relative overflow-hidden rounded-[22px] border border-white/[0.08] bg-[#0D0C12]/95 shadow-[0_32px_90px_rgba(0,0,0,0.85)] backdrop-blur-2xl">
        {/* Top Window Chrome & Document Status Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/[0.08] bg-[#09090F]/90 px-4 py-3.5 sm:px-6">
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-1.5 pr-2" aria-hidden="true">
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
              <span className="h-2.5 w-2.5 rounded-full bg-white/15" />
            </div>

            <div className="flex items-center gap-2 rounded-lg border border-white/[0.08] bg-[#12111A] px-2.5 py-1 text-xs">
              <FileText className="h-3.5 w-3.5 text-[#8B5CF6]" />
              <span className="font-mono font-medium text-[#F8F7FC]">{scenario.fileName}</span>
              <span className="text-[#777482]">·</span>
              <span className="font-mono text-[#A3A0AE]">{scenario.pages}p</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[11px] font-medium text-[#10B981]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
              Indexed · {scenario.version}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <div
              role="tablist"
              aria-label="Sample document questions"
              className="flex items-center gap-1 rounded-full border border-white/[0.08] bg-[#050507] p-0.5 text-[11px]"
            >
              {DEMO_SCENARIOS.map((item, idx) => {
                const active = scenarioIdx === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => handleSelectScenario(idx)}
                    className={cn(
                      'rounded-full px-2.5 py-1 transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]',
                      active
                        ? 'bg-[#8B5CF6]/25 font-medium text-[#F8F7FC] shadow-[inset_0_0_0_1px_rgba(139,92,246,0.45)]'
                        : 'text-[#777482] hover:text-[#F8F7FC]',
                    )}
                  >
                    {item.tabLabel}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              onClick={handleReplay}
              title="Replay demonstration"
              aria-label="Replay demonstration"
              className="hidden h-7 w-7 items-center justify-center rounded-full border border-white/[0.08] bg-[#12111A] text-[#A3A0AE] transition-colors hover:border-white/20 hover:text-[#F8F7FC] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] sm:inline-flex"
            >
              <RotateCcw className="h-3 w-3" />
            </button>
          </div>
        </div>

        {/* Main Interactive Chat & Source Verification Stage */}
        <div className="p-4 sm:p-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={scenario.id}
              initial={prefersReducedMotion ? false : { opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={prefersReducedMotion ? undefined : { opacity: 0, y: -4 }}
              transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-5"
            >
              {/* User Question Bubble */}
              <div className="flex justify-end">
                <div className="max-w-lg rounded-2xl rounded-tr-sm border border-[#8B5CF6]/35 bg-gradient-to-br from-[#8B5CF6]/25 to-[#387BFF]/15 px-4 py-2.5 text-sm font-medium text-[#F8F7FC] shadow-sm">
                  {scenario.question}
                </div>
              </div>

              {/* AI Answer & Citation Verification */}
              <div className="flex items-start gap-3">
                <div
                  className="readora-orb mt-0.5 h-7 w-7 shrink-0 rounded-full ring-1 ring-white/15"
                  aria-hidden="true"
                />

                <div className="min-w-0 flex-1 space-y-3.5">
                  {/* Answer Text */}
                  <motion.div
                    animate={{ opacity: stage >= 1 ? 1 : 0.25, y: stage >= 1 ? 0 : 4 }}
                    transition={{ duration: 0.3 }}
                    className="text-left text-sm leading-relaxed text-[#A3A0AE] sm:text-[15px]"
                  >
                    {scenario.answerPrefix}
                    <span className="rounded bg-[#8B5CF6]/15 px-1.5 py-0.5 font-semibold text-[#F8F7FC] ring-1 ring-[#8B5CF6]/30">
                      {scenario.answerHighlight}
                    </span>
                    {scenario.answerSuffix}
                  </motion.div>

                  {/* Clickable Page-Level Citation Pills */}
                  <motion.div
                    animate={{ opacity: stage >= 2 ? 1 : 0, y: stage >= 2 ? 0 : 6 }}
                    transition={{ duration: 0.28 }}
                    className="flex flex-wrap items-center gap-2"
                  >
                    <span className="inline-flex items-center gap-1.5 text-xs font-medium text-[#777482]">
                      <BookOpen className="h-3.5 w-3.5 text-[#387BFF]" />
                      Sources:
                    </span>
                    {scenario.citations.map((cit, cIdx) => {
                      const isSelected = citationIdx === cIdx;
                      return (
                        <button
                          key={cit.id}
                          type="button"
                          onClick={() => setCitationIdx(cIdx)}
                          className={cn(
                            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-xs font-medium transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#387BFF]',
                            isSelected
                              ? 'border-[#387BFF]/60 bg-[#387BFF]/15 text-[#F8F7FC] shadow-[0_0_16px_rgba(56,123,255,0.22)]'
                              : 'border-white/[0.08] bg-[#12111A] text-[#A3A0AE] hover:border-white/20 hover:text-[#F8F7FC]',
                          )}
                        >
                          <span
                            className={cn(
                              'h-1.5 w-1.5 rounded-full',
                              isSelected ? 'bg-[#387BFF]' : 'bg-[#777482]',
                            )}
                          />
                          {cit.label}
                        </button>
                      );
                    })}
                  </motion.div>

                  {/* Visual Trace Connector + Verified Source Excerpt */}
                  <motion.div
                    animate={{ opacity: stage >= 3 ? 1 : 0, y: stage >= 3 ? 0 : 8 }}
                    transition={{ duration: 0.32 }}
                    className="relative"
                  >
                    {/* Glowing connection stem from citations to excerpt */}
                    <div className="ml-4 flex items-center gap-2 pb-1.5" aria-hidden="true">
                      <div className="h-4 w-px bg-gradient-to-b from-[#387BFF]/70 to-[#8B5CF6]/70" />
                      <span className="font-mono text-[10px] uppercase tracking-wider text-[#387BFF]">
                        Grounded to Page {citation.page}
                      </span>
                    </div>

                    <div className="rounded-[16px] border border-white/[0.08] bg-[#09090F] p-3.5 text-left sm:p-4">
                      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 font-mono text-[11px] font-medium text-[#10B981]">
                          <CheckCircle2 className="h-3.5 w-3.5" />
                          Verified Source Excerpt
                        </span>
                        <div className="flex items-center gap-2 font-mono text-[11px]">
                          <span className="rounded-md border border-white/[0.08] bg-[#12111A] px-2 py-0.5 text-[#A3A0AE]">
                            {citation.matchScore}
                          </span>
                          <span className="text-[#387BFF]">{citation.label}</span>
                        </div>
                      </div>

                      <p className="border-l-2 border-[#8B5CF6] pl-3 text-xs leading-relaxed text-[#A3A0AE] sm:text-[13px]">
                        {citation.excerptPrefix}
                        <mark className="rounded bg-[#387BFF]/20 px-1 py-0.5 font-medium text-[#F8F7FC]">
                          {citation.excerptHighlight}
                        </mark>
                        {citation.excerptSuffix}
                      </p>
                    </div>
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>

          {/* Composer Link to Real Chat */}
          <Link
            href="/chat"
            className="mt-6 block rounded-[16px] border border-white/[0.08] bg-[#09090F] p-[1px] transition-all duration-200 hover:border-[#8B5CF6]/45 hover:shadow-[0_0_24px_rgba(139,92,246,0.16)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
          >
            <div className="flex items-center justify-between rounded-[15px] bg-[#09090F] px-4 py-2.5">
              <span className="flex items-center gap-2.5 text-sm text-[#777482]">
                <Sparkles className="h-4 w-4 text-[#8B5CF6]" />
                <span>Ask a question about your own PDFs...</span>
                <span className="inline-block h-4 w-[1.5px] animate-pulse bg-[#387BFF]" aria-hidden="true" />
              </span>
              <span className="flex h-8 w-8 items-center justify-center rounded-full bg-gradient-to-br from-[#8B5CF6] to-[#387BFF] text-[#F8F7FC] shadow-[0_0_16px_rgba(139,92,246,0.4)]">
                <ArrowUp className="h-4 w-4" />
              </span>
            </div>
          </Link>
        </div>
      </div>
    </div>
  );
}
