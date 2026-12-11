'use client';

import { Database, GitBranch, HardDrive, KeyRound, Lock } from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';

const ISOLATION_LAYERS = [
  {
    icon: KeyRound,
    layer: '01 · Authentication',
    title: 'Authenticated Workspace Access',
    description:
      'Every workspace session is gated by Supabase Auth and protected route middleware before any document or conversation is loaded.',
    badge: 'Supabase Auth',
  },
  {
    icon: HardDrive,
    layer: '02 · Storage',
    title: 'User-Isolated PDF Storage',
    description:
      'Uploaded PDFs are stored inside private, policy-protected Supabase Storage paths scoped strictly to the owning account.',
    badge: 'Storage Policies',
  },
  {
    icon: Database,
    layer: '03 · Database',
    title: 'Postgres Row-Level Security',
    description:
      'Documents, document versions, vector chunks, conversations, and messages are isolated at the database row level via RLS.',
    badge: 'RLS Enforced',
  },
  {
    icon: GitBranch,
    layer: '04 · Retrieval',
    title: 'Version-Separated Indexing',
    description:
      'Archived revisions remain separated from active version retrieval so superseded document text is excluded from search.',
    badge: 'Active Version Only',
  },
];

export function PrivacySection() {
  return (
    <section className="border-t border-white/[0.08] bg-[#050507] py-20 sm:py-28">
      <div className="mx-auto max-w-6xl px-4 sm:px-6">
        <div className="grid items-start gap-12 lg:grid-cols-12">
          <div className="lg:col-span-5">
            <MotionReveal>
              <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0D0C12] px-3 py-1">
                <Lock className="h-3.5 w-3.5 text-[#10B981]" />
                <span className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#A3A0AE]">
                  Privacy Architecture
                </span>
              </div>

              <h2 className="font-display mt-4 text-3xl font-semibold tracking-[-0.03em] text-[#F8F7FC] sm:text-4xl">
                Your documents. Your private workspace.
              </h2>

              <p className="mt-4 text-base leading-relaxed text-[#A3A0AE]">
                Readora isolates every layer of your workspace—from authentication and file storage
                to database queries and active vector retrieval.
              </p>

              {/* Architectural Isolation Summary Box */}
              <div className="mt-8 rounded-[18px] border border-white/[0.08] bg-[#0D0C12] p-5">
                <div className="flex items-center justify-between border-b border-white/[0.06] pb-3 font-mono text-xs">
                  <span className="text-[#A3A0AE]">Workspace Boundary</span>
                  <span className="inline-flex items-center gap-1.5 text-[#10B981]">
                    <span className="h-1.5 w-1.5 rounded-full bg-[#10B981]" />
                    Per-User Isolation
                  </span>
                </div>
                <div className="mt-4 space-y-2.5 font-mono text-xs text-[#777482]">
                  <div className="flex items-center justify-between">
                    <span>Auth Token → User ID</span>
                    <span className="text-[#F8F7FC]">Verified</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Storage Bucket Access</span>
                    <span className="text-[#F8F7FC]">Owner Scoped</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span>Vector Chunk Queries</span>
                    <span className="text-[#F8F7FC]">RLS + Active Version</span>
                  </div>
                </div>
              </div>
            </MotionReveal>
          </div>

          <div className="grid gap-3.5 sm:grid-cols-2 lg:col-span-7">
            {ISOLATION_LAYERS.map((item, idx) => {
              const Icon = item.icon;
              return (
                <MotionReveal key={item.layer} delay={idx * 0.06}>
                  <div className="flex h-full flex-col justify-between rounded-[20px] border border-white/[0.08] bg-[#0D0C12] p-5 transition-colors duration-200 hover:border-white/[0.15]">
                    <div>
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[11px] text-[#777482]">{item.layer}</span>
                        <span className="rounded-full border border-[#10B981]/30 bg-[#10B981]/10 px-2.5 py-0.5 font-mono text-[10px] text-[#10B981]">
                          {item.badge}
                        </span>
                      </div>

                      <div className="mt-4 flex items-center gap-2.5">
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-white/[0.08] bg-[#12111A] text-[#8B5CF6]">
                          <Icon className="h-4 w-4" />
                        </div>
                        <h3 className="font-display text-base font-medium text-[#F8F7FC]">
                          {item.title}
                        </h3>
                      </div>

                      <p className="mt-3 text-sm leading-relaxed text-[#A3A0AE]">
                        {item.description}
                      </p>
                    </div>
                  </div>
                </MotionReveal>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
