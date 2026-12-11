'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { AnimatePresence, motion } from 'framer-motion';
import { ArrowRight, Menu, X } from 'lucide-react';
import { ReadoraLogo } from '@/components/layout/logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

const NAV_LINKS = [
  { label: 'Architecture', href: '#features' },
  { label: 'Workflow', href: '#how-it-works' },
];

export function MarketingNavbar() {
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMobileOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mobileOpen]);

  return (
    <header
      className={cn(
        'sticky top-0 z-40 transition-all duration-300',
        scrolled
          ? 'border-b border-white/[0.08] bg-[#050507]/85 shadow-[0_8px_32px_rgba(0,0,0,0.45)] backdrop-blur-xl'
          : 'border-b border-transparent bg-[#050507]/40 backdrop-blur-md',
      )}
    >
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between px-4 sm:px-6">
        <ReadoraLogo href="/" />

        <nav aria-label="Primary navigation" className="hidden items-center gap-8 md:flex">
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              className="text-sm font-medium text-[#A3A0AE] transition-colors duration-200 hover:text-[#F8F7FC] focus-visible:rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="hidden items-center gap-2.5 md:flex">
          <Button
            variant="ghost"
            className="text-[#A3A0AE] hover:bg-white/[0.06] hover:text-[#F8F7FC]"
            asChild
          >
            <Link href="/login">Sign In</Link>
          </Button>
          <Button
            className="rounded-full bg-gradient-to-r from-[#8B5CF6] to-[#387BFF] px-5 text-[#F8F7FC] shadow-[0_0_24px_rgba(139,92,246,0.32)] transition-all duration-200 hover:brightness-110"
            asChild
          >
            <Link href="/signup">
              Get Started
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-expanded={mobileOpen}
          aria-controls="mobile-nav-menu"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-white/[0.08] bg-[#0D0C12] text-[#F8F7FC] transition-colors hover:border-white/20 hover:bg-[#12111A] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#8B5CF6] md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      <AnimatePresence>
        {mobileOpen ? (
          <motion.div
            id="mobile-nav-menu"
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
            className="overflow-hidden border-t border-white/[0.08] bg-[#09090F]/95 backdrop-blur-xl md:hidden"
          >
            <div className="mx-auto flex max-w-6xl flex-col gap-2 px-4 py-5 sm:px-6">
              {NAV_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  onClick={() => setMobileOpen(false)}
                  className="flex min-h-[44px] items-center rounded-xl px-3 text-sm font-medium text-[#A3A0AE] transition-colors hover:bg-white/[0.05] hover:text-[#F8F7FC]"
                >
                  {item.label}
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2.5 border-t border-white/[0.08] pt-4">
                <Button
                  variant="outline"
                  className="h-11 rounded-xl border-white/[0.1] bg-[#0D0C12] text-[#F8F7FC]"
                  asChild
                >
                  <Link href="/login" onClick={() => setMobileOpen(false)}>
                    Sign In
                  </Link>
                </Button>
                <Button
                  className="h-11 rounded-xl bg-gradient-to-r from-[#8B5CF6] to-[#387BFF] text-[#F8F7FC]"
                  asChild
                >
                  <Link href="/signup" onClick={() => setMobileOpen(false)}>
                    Get Started
                    <ArrowRight className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </header>
  );
}
