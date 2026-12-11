import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/lib/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset',
  {
    variants: {
      variant: {
        default: 'bg-white/[0.06] text-zinc-300 ring-white/10',
        primary: 'bg-[#5424A8]/25 text-purple-200 ring-[#9c43fe]/40',
        success: 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30',
        warning: 'bg-amber-500/15 text-amber-300 ring-amber-500/30',
        danger: 'bg-red-500/15 text-red-300 ring-red-500/30',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
