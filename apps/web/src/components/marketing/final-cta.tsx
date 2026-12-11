'use client';

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { MotionReveal } from '@/components/marketing/motion-reveal';
import { Button } from '@/components/ui/button';
import Orb from '@/components/ui/orb';

export function FinalCtaSection() {
  return (
    <section className="bg-[#050507] px-4 py-20 sm:px-6 sm:py-28">
      <MotionReveal>
        <div className="relative mx-auto max-w-5xl overflow-hidden rounded-[22px] border border-white/[0.08] bg-gradient-to-b from-[#12111A] to-[#0D0C12] px-6 py-16 text-center shadow-[0_32px_90px_rgba(0,0,0,0.7)] sm:px-12 sm:py-20">
          {/* Ambient Purple-Blue Glow */}
          <div
            className="pointer-events-none absolute left-1/2 top-0 h-64 w-[520px] -translate-x-1/2 -translate-y-1/2 rounded-full opacity-60 blur-[90px]"
            style={{
              background:
                'radial-gradient(circle, rgba(139, 92, 246, 0.4) 0%, rgba(56, 123, 255, 0.25) 50%, transparent 75%)',
            }}
            aria-hidden="true"
          />

          {/* Subtle Orb Halo */}
          <div
            className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 opacity-25"
            aria-hidden="true"
          >
            <Orb
              colors={['#8B5CF6', '#387BFF', '#12111A']}
              hoverIntensity={0.5}
              trail={2.0}
              followCursor={false}
              speed={0.9}
              backgroundColor="#0D0C12"
              clickPulse={false}
            />
          </div>

          <div className="relative z-10 mx-auto max-w-xl">
            <h2 className="font-display text-3xl font-semibold tracking-[-0.03em] text-[#F8F7FC] sm:text-5xl sm:leading-[1.1]">
              Start understanding your documents.
            </h2>
            <p className="mt-4 text-base leading-relaxed text-[#A3A0AE]">
              Bring your PDFs together and get answers you can actually verify.
            </p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Button
                size="lg"
                className="h-12 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#387BFF] px-8 text-sm font-medium text-[#F8F7FC] shadow-[0_0_28px_rgba(139,92,246,0.38)] transition-all duration-200 hover:brightness-110"
                asChild
              >
                <Link href="/signup">
                  Get Started
                  <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
          </div>
        </div>
      </MotionReveal>
    </section>
  );
}
