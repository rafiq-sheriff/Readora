import Link from 'next/link';
import { ReadoraLogo } from '@/components/layout/logo';

export function MarketingFooter() {
  return (
    <footer className="border-t border-white/[0.08] bg-[#050507] py-12">
      <div className="mx-auto flex max-w-6xl flex-col justify-between gap-8 px-4 sm:flex-row sm:items-center sm:px-6">
        <div className="max-w-sm space-y-2.5">
          <ReadoraLogo href="/" />
          <p className="text-xs leading-relaxed text-[#777482]">
            Private AI document intelligence. Upload PDFs, ask questions in natural language, and
            verify every answer with page-level citations.
          </p>
        </div>

        <nav
          aria-label="Footer navigation"
          className="flex flex-wrap items-center gap-x-6 gap-y-2 text-xs font-medium text-[#A3A0AE]"
        >
          <a href="#features" className="transition-colors hover:text-[#F8F7FC]">
            Architecture
          </a>
          <a href="#how-it-works" className="transition-colors hover:text-[#F8F7FC]">
            Workflow
          </a>
          <Link href="/login" className="transition-colors hover:text-[#F8F7FC]">
            Sign In
          </Link>
          <Link href="/signup" className="transition-colors hover:text-[#F8F7FC]">
            Get Started
          </Link>
        </nav>
      </div>
    </footer>
  );
}
