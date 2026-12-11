'use client';

import { BookCheck, GitBranch, Lock, Sparkles } from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';

const TRUST_ITEMS = [
  {
    icon: Lock,
    title: 'Private document workspaces',
    detail: 'Isolated to your authenticated account',
    accent: 'text-[#8B5CF6] bg-[#8B5CF6]/12 border-[#8B5CF6]/25',
  },
  {
    icon: Sparkles,
    title: 'Grounded AI answers',
    detail: 'Responses strictly from your uploaded PDFs',
    accent: 'text-[#387BFF] bg-[#387BFF]/12 border-[#387BFF]/25',
  },
  {
    icon: BookCheck,
    title: 'Page-level citations',
    detail: 'Exact page number and source excerpt',
    accent: 'text-[#10B981] bg-[#10B981]/12 border-[#10B981]/25',
  },
  {
    icon: GitBranch,
    title: 'Version-isolated retrieval',
    detail: 'Only active document revisions are searched',
    accent: 'text-[#8B5CF6] bg-[#8B5CF6]/12 border-[#8B5CF6]/25',
  },
];

export function TrustStrip() {
  return (
    <section
      aria-label="Core product guarantees"
      className="border-y border-white/[0.08] bg-[#09090F] py-10"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {TRUST_ITEMS.map((item, idx) => {
            const Icon = item.icon;
            return (
              <MotionReveal key={item.title} delay={idx * 0.06}>
                <div className="flex items-start gap-3.5 rounded-[16px] border border-white/[0.08] bg-[#0D0C12] p-4 transition-colors duration-200 hover:border-white/[0.15]">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border ${item.accent}`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <h2 className="text-sm font-medium text-[#F8F7FC]">{item.title}</h2>
                    <p className="mt-0.5 text-xs leading-relaxed text-[#777482]">{item.detail}</p>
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
