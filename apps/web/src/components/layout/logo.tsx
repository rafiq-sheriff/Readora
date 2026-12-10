import Link from 'next/link';
import { BookOpenText } from 'lucide-react';
import { cn } from '@/lib/utils/cn';

interface LogoProps {
  href?: string;
  className?: string;
}

export function ReadoraLogo({ href = '/', className }: LogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2 font-semibold tracking-tight text-slate-900', className)}>
      <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-indigo-600 text-white shadow-2xs">
        <BookOpenText className="h-4 w-4" />
      </span>
      <span className="text-base">Readora</span>
    </span>
  );

  if (!href) return content;
  return (
    <Link href={href} className="inline-flex items-center focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-500 rounded-lg">
      {content}
    </Link>
  );
}
