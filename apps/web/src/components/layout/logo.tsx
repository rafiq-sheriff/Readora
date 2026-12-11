import Link from 'next/link';
import { cn } from '@/lib/utils/cn';
import Orb from '@/components/ui/orb';

interface LogoProps {
  href?: string;
  className?: string;
}

export function ReadoraLogo({ href = '/', className }: LogoProps) {
  const content = (
    <span className={cn('inline-flex items-center gap-2.5 font-display font-medium tracking-tight text-white', className)}>
      <span className="h-8 w-8 shrink-0" aria-hidden="true">
        <Orb
          colors={['#9c43fe', '#4cc2e9', '#101499']}
          size={1.15}
          glow={1.1}
          bleed={1}
          wobble={0.9}
          highlight={1.5}
          trail={2.2}
          speed={1.2}
          backgroundColor="#000000"
          followCursor={false}
          clickPulse={false}
          intro={false}
        />
      </span>
      <span className="text-[16px] tracking-tight text-white">Readora</span>
    </span>
  );

  if (!href) return content;
  return (
    <Link
      href={href}
      className="inline-flex items-center rounded-xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#9c43fe]"
    >
      {content}
    </Link>
  );
}
