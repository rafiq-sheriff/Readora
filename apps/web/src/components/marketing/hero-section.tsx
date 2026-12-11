'use client';

import Link from 'next/link';
import { motion, useReducedMotion } from 'framer-motion';
import { ArrowRight, PlayCircle, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import GradientASCII from '@/components/ui/gradient-ascii';
import Orb from '@/components/ui/orb';
import { InteractiveDemo } from '@/components/marketing/interactive-demo';

const EASE_OUT_EXPO = [0.22, 1, 0.36, 1] as const;

export function HeroSection() {
  const prefersReducedMotion = useReducedMotion();

  return (
    <section className="relative overflow-hidden bg-[#050507] pb-20 pt-14 sm:pb-28 sm:pt-20">
      {/* Old GradientASCII Hero Background */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <GradientASCII
          colors={['#101499', '#5424A8', '#9c43fe', '#4cc2e9']}
          shape="horizon"
          characters=" "
          cellSize={18}
          density={0}
          glyphOpacity={0}
          glow={0}
          depthOfField={0}
          flicker={0}
          softness={0.55}
          scale={1}
          flow={0.45}
          speed={0.9}
          gradientOpacity={0.95}
          grain={0}
          variation={0}
          mouseInteraction
          scrambleRadius={0.1}
          clickEffect="wave"
          intro={!prefersReducedMotion}
          lightMode={false}
        />
        <div className="absolute inset-0 bg-gradient-to-b from-black/45 via-transparent to-[#050507]" />
      </div>

      <div className="relative z-10 mx-auto max-w-6xl px-4 sm:px-6">
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: EASE_OUT_EXPO }}
          className="mx-auto max-w-3xl text-center"
        >
          {/* Eyebrow */}
          <div className="mb-6 inline-flex items-center gap-2 rounded-full border border-white/[0.08] bg-[#0D0C12]/80 px-3.5 py-1.5 backdrop-blur-md">
            <ShieldCheck className="h-3.5 w-3.5 text-[#8B5CF6]" />
            <span className="font-mono text-[11px] font-medium uppercase tracking-[0.14em] text-[#A3A0AE]">
              Private AI Document Intelligence
            </span>
          </div>

          {/* Subtle Breathing AI Orb */}
          <div className="readora-orb-breathe mx-auto mb-5 h-20 w-20 sm:h-24 sm:w-24" aria-hidden="true">
            <Orb
              colors={['#8B5CF6', '#387BFF', '#12111A']}
              hoverIntensity={0.9}
              trail={2.4}
              rotateOnHover
              followCursor
              size={1}
              glow={1.1}
              bleed={1}
              wobble={0.9}
              highlight={1.5}
              speed={1.2}
              backgroundColor="#050507"
              clickPulse
              intro={!prefersReducedMotion}
            />
          </div>

          {/* Main Heading */}
          <h1 className="font-display bg-gradient-to-b from-[#F8F7FC] via-[#F8F7FC] to-[#A3A0AE] bg-clip-text text-4xl font-semibold tracking-[-0.035em] text-transparent sm:text-6xl lg:text-[64px] lg:leading-[1.06]">
            Your documents hold answers. Now you can find them.
          </h1>

          {/* Supporting Heading */}
          <p className="mt-4 font-display text-lg font-medium tracking-tight text-[#8B5CF6] sm:text-xl">
            Ask. Understand. Verify.
          </p>

          {/* Description */}
          <p className="mx-auto mt-4 max-w-xl text-base leading-relaxed text-[#A3A0AE] sm:text-[17px]">
            Upload your PDFs and get intelligent answers grounded in your documents, with precise
            page-level citations. No guessing. No hallucinations.
          </p>

          {/* CTA Buttons */}
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3.5">
            <Button
              size="lg"
              className="h-12 rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#387BFF] px-7 text-sm font-medium text-[#F8F7FC] shadow-[0_0_28px_rgba(139,92,246,0.36)] transition-all duration-200 hover:brightness-110"
              asChild
            >
              <Link href="/signup">
                Get Started
                <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>

            <Button
              size="lg"
              variant="outline"
              className="h-12 rounded-full border-white/[0.1] bg-[#0D0C12]/80 px-6 text-sm font-medium text-[#F8F7FC] backdrop-blur-md transition-all duration-200 hover:border-white/25 hover:bg-[#12111A]"
              asChild
            >
              <a href="#how-it-works">
                <PlayCircle className="h-4 w-4 text-[#387BFF]" />
                See How It Works
              </a>
            </Button>
          </div>
        </motion.div>

        {/* Interactive Product Demonstration */}
        <motion.div
          initial={prefersReducedMotion ? false : { opacity: 0, y: 24, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.14, ease: EASE_OUT_EXPO }}
        >
          <InteractiveDemo />
        </motion.div>
      </div>
    </section>
  );
}
