'use client';

import {
  BarChart3,
  BookOpen,
  FileCheck2,
  GraduationCap,
  Wrench,
} from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';

const USE_CASES = [
  {
    icon: GraduationCap,
    title: 'Research papers & academic PDFs',
    description:
      'Locate methodology details, findings, and exact page references across dense literature without skimming dozens of pages.',
    tag: 'Literature & Citations',
  },
  {
    icon: BookOpen,
    title: 'Company policies & handbooks',
    description:
      'Give teams instant, verifiable answers on leave rules, reimbursements, and internal guidelines from the latest active revision.',
    tag: 'HR & Operations',
  },
  {
    icon: FileCheck2,
    title: 'Contracts & legal documents',
    description:
      'Surface specific clauses, renewal windows, and obligations with direct page-level excerpts for quick human verification.',
    tag: 'Agreements & Terms',
  },
  {
    icon: BarChart3,
    title: 'Business reports & briefs',
    description:
      'Extract key metrics, quarterly summaries, and strategic takeaways from multi-page PDFs with source backing.',
    tag: 'Reports & Strategy',
  },
  {
    icon: Wrench,
    title: 'Technical manuals & product docs',
    description:
      'Query specifications, setup steps, and troubleshooting guides across focused single-PDF or multi-document scopes.',
    tag: 'Engineering & Specs',
  },
];

export function UseCasesSection() {
  return (
    <section className="border-t border-white/[0.08] bg-[#09090F] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <MotionReveal>
          <div className="max-w-2xl">
            <p className="font-mono text-xs font-medium uppercase tracking-[0.16em] text-[#387BFF]">
              Use cases
            </p>
            <h2 className="font-display mt-3 text-3xl font-semibold tracking-[-0.03em] text-[#F8F7FC] sm:text-4xl">
              Built for any workflow where source accuracy matters.
            </h2>
            <p className="mt-3 text-base leading-relaxed text-[#A3A0AE]">
              Whether you work with ten-page briefs or hundred-page manuals, Readora keeps every
              answer anchored to its source PDF.
            </p>
          </div>
        </MotionReveal>

        <div className="mt-12 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {USE_CASES.map((item, idx) => {
            const Icon = item.icon;
            return (
              <MotionReveal key={item.title} delay={idx * 0.05}>
                <div className="group flex h-full flex-col justify-between rounded-[20px] border border-white/[0.08] bg-[#0D0C12] p-6 transition-all duration-300 hover:-translate-y-0.5 hover:border-white/[0.16]">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#8B5CF6]/25 bg-[#8B5CF6]/12 text-[#8B5CF6]">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="rounded-full border border-white/[0.08] bg-[#12111A] px-2.5 py-0.5 font-mono text-[10px] text-[#777482]">
                        {item.tag}
                      </span>
                    </div>

                    <h3 className="font-display mt-5 text-lg font-medium text-[#F8F7FC]">
                      {item.title}
                    </h3>
                    <p className="mt-2 text-sm leading-relaxed text-[#A3A0AE]">
                      {item.description}
                    </p>
                  </div>

                  <div className="mt-5 flex items-center gap-2 border-t border-white/[0.06] pt-3.5 font-mono text-[11px] text-[#777482]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#387BFF]" />
                    <span>Page-level source excerpts</span>
                  </div>
                </div>
              </MotionReveal>
            );
          })}
        </div>
      </div>
    </section>
  );
}
