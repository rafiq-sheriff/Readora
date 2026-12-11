import * as React from 'react';
import { cn } from '@/lib/utils/cn';

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>;

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          'flex h-10 w-full rounded-xl border border-white/12 bg-white/[0.04] px-3.5 py-2 text-sm text-white shadow-2xs transition-colors placeholder:text-zinc-500 focus-visible:border-[#800E8B]/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800E8B]/40 disabled:cursor-not-allowed disabled:bg-white/[0.02] disabled:opacity-50',
          className,
        )}
        ref={ref}
        {...props}
      />
    );
  },
);
Input.displayName = 'Input';
