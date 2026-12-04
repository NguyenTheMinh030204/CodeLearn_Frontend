import type { InputHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  error?: boolean;
  leftAddon?: ReactNode;
  rightAddon?: ReactNode;
}

export function Input({ error, leftAddon, rightAddon, className, ...rest }: InputProps) {
  return (
    <div
      className={cn(
        'flex items-center h-9 w-full rounded-[6px] border bg-white dark:bg-[#0F172A] text-[14px] text-[#0F172A] dark:text-[#F1F5F9] transition-colors',
        error
          ? 'border-[#DC2626] focus-within:ring-2 focus-within:ring-[#DC2626]/20'
          : 'border-[#E2E8F0] dark:border-[#334155] focus-within:border-[#2563EB] dark:focus-within:border-[#3B82F6] focus-within:ring-2 focus-within:ring-[#2563EB]/15',
        rest.disabled && 'bg-[#F1F5F9] dark:bg-[#1E293B] text-[#64748B] cursor-not-allowed',
        className
      )}
    >
      {leftAddon && <span className="pl-3 text-[#64748B] shrink-0">{leftAddon}</span>}
      <input
        className="w-full h-full bg-transparent px-3 text-[14px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] focus:outline-none disabled:cursor-not-allowed"
        {...rest}
      />
      {rightAddon && <span className="pr-2.5 text-[#64748B] shrink-0 flex items-center">{rightAddon}</span>}
    </div>
  );
}
