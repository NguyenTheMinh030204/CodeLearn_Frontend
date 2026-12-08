import type { TextareaHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  error?: boolean;
}

export function Textarea({ error, className, ...rest }: TextareaProps) {
  return (
    <textarea
      className={cn(
        'w-full rounded-[6px] border bg-white dark:bg-[#0F172A] px-3 py-2 text-[14px] text-[#0F172A] dark:text-[#F1F5F9] placeholder:text-[#94A3B8] dark:placeholder:text-[#64748B] transition-colors focus:outline-none disabled:bg-[#F1F5F9] dark:disabled:bg-[#1E293B] disabled:text-[#64748B] disabled:cursor-not-allowed',
        error
          ? 'border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/20'
          : 'border-[#E5E1EF] dark:border-[#362666] focus:border-[#6D28D9] dark:focus:border-[#A855F7] focus:ring-2 focus:ring-[#6D28D9]/15',
        className
      )}
      {...rest}
    />
  );
}
