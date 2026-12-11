import * as React from 'react';
import { cn } from '@/lib/utils/cn';

type ButtonVariant =
  | 'default'
  | 'primary'
  | 'lavender'
  | 'secondary'
  | 'outline'
  | 'ghost'
  | 'destructive';

type ButtonSize = 'default' | 'sm' | 'lg' | 'icon';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default:
    'bg-gradient-to-r from-[#9c43fe] to-[#5424A8] text-white shadow-[0_0_24px_rgba(156,67,254,0.32)] hover:brightness-110 active:scale-[0.99]',
  primary:
    'bg-gradient-to-r from-[#9c43fe] to-[#5424A8] text-white shadow-[0_0_24px_rgba(156,67,254,0.32)] hover:brightness-110 active:scale-[0.99]',
  lavender:
    'border border-white/10 bg-white/[0.08] text-white hover:bg-white/[0.13] hover:border-white/20',
  secondary:
    'border border-white/10 bg-white/[0.06] text-zinc-100 hover:bg-white/[0.11]',
  outline:
    'border border-white/12 bg-white/[0.04] text-zinc-200 hover:bg-white/[0.09] hover:text-white',
  ghost: 'text-zinc-400 hover:bg-white/[0.07] hover:text-white',
  destructive: 'bg-red-600/90 text-white shadow-xs hover:bg-red-600',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: 'h-9 px-4 py-2',
  sm: 'h-8 rounded-lg px-3 text-xs',
  lg: 'h-11 rounded-xl px-6 text-sm',
  icon: 'h-9 w-9',
};

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = 'default', size = 'default', asChild = false, children, ...props }, ref) => {
    const classes = cn(
      'inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-xl text-sm font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#800E8B] focus-visible:ring-offset-2 focus-visible:ring-offset-black disabled:pointer-events-none disabled:opacity-45 cursor-pointer',
      VARIANT_CLASSES[variant],
      SIZE_CLASSES[size],
      className,
    );

    if (asChild && React.isValidElement<{ className?: string }>(children)) {
      return React.cloneElement(children, {
        className: cn(classes, children.props.className),
      });
    }

    return (
      <button className={classes} ref={ref} {...props}>
        {children}
      </button>
    );
  },
);
Button.displayName = 'Button';
