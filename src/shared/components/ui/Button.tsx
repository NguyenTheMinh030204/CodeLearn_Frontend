import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { Loader2 } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export type ButtonVariant = 'primary' | 'secondary' | 'outline' | 'ghost' | 'danger' | 'accent';
export type ButtonSize = 'sm' | 'md' | 'lg';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  leftIcon?: ReactNode;
  rightIcon?: ReactNode;
}

const variantClasses: Record<ButtonVariant, string> = {
  primary:
    'bg-[var(--color-primary)] text-white border border-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] hover:border-[var(--color-primary-hover)] hover:shadow-sm active:bg-[var(--color-primary-active)] disabled:opacity-50 shadow-xs',
  secondary:
    'bg-[#F1F5F9] text-[#0F172A] border border-[#E2E8F0] hover:bg-[#E2E8F0] hover:border-[#CBD5E1] dark:bg-[#1E293B] dark:text-[#F1F5F9] dark:border-[#334155] dark:hover:bg-[#334155] disabled:opacity-50',
  accent:
    'bg-[#0D9488] text-white border border-[#0D9488] hover:bg-[#0F766E] hover:shadow-sm active:bg-[#115E59] disabled:opacity-50 shadow-xs',
  outline:
    'bg-white text-[#0F172A] border border-[#E2E8F0] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9] dark:bg-[#111827] dark:text-[#F1F5F9] dark:border-[#1F2937] dark:hover:bg-[#2E1F59] dark:hover:border-[#7C3AED] dark:hover:text-[#E9D5FF] disabled:opacity-50',
  ghost:
    'bg-transparent text-[#334155] border border-transparent hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:text-[#CBD5E1] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] disabled:opacity-50',
  danger:
    'bg-[#DC2626] text-white border border-[#DC2626] hover:bg-[#B91C1C] hover:shadow-sm active:bg-[#991B1B] disabled:opacity-50',
};

const sizeClasses: Record<ButtonSize, string> = {
  sm: 'h-8 px-3 text-[13px] gap-1.5 rounded-[6px]',
  md: 'h-9 px-3.5 text-[14px] gap-2 rounded-[6px]',
  lg: 'h-10 px-4.5 text-[14px] gap-2 rounded-[8px]',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled,
  leftIcon,
  rightIcon,
  children,
  className,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={cn(
        'inline-flex items-center justify-center font-medium transition-all duration-150 select-none whitespace-nowrap cursor-pointer active:scale-[0.98] disabled:cursor-not-allowed disabled:active:scale-100',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...rest}
    >
      {loading ? <Loader2 className="h-4 w-4 animate-spin shrink-0" /> : leftIcon}
      {children && <span>{children}</span>}
      {!loading && rightIcon}
    </button>
  );
}
