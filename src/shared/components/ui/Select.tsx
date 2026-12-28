import type { SelectHTMLAttributes } from 'react';
import { ChevronDown } from 'lucide-react';
import type { SelectOption } from '@/shared/types/common.types';
import { cn } from '@/shared/utils/cn';

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  options: SelectOption[];
  placeholder?: string;
  error?: boolean;
}

export function Select({ options, placeholder, error, className, ...rest }: SelectProps) {
  return (
    <div className={cn('relative w-full', className)}>
      <select
        className={cn(
          'w-full h-9 appearance-none [-webkit-appearance:none] [-moz-appearance:none] [&::-ms-expand]:hidden bg-none rounded-[6px] border bg-white dark:bg-[#0F172A] pl-3 pr-8 text-[14px] text-[#0F172A] dark:text-[#F1F5F9] transition-colors focus:outline-none disabled:bg-[#F1F5F9] dark:disabled:bg-[#1E293B] disabled:text-[#64748B] disabled:cursor-not-allowed',
          error
            ? 'border-[#DC2626] focus:ring-2 focus:ring-[#DC2626]/20'
            : 'border-[#E5E1EF] dark:border-[#362666] focus:border-[#6D28D9] dark:focus:border-[#A855F7] focus:ring-2 focus:ring-[#6D28D9]/15'
        )}
        {...rest}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value} disabled={opt.disabled}>
            {opt.label}
          </option>
        ))}
      </select>
      <ChevronDown className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5A5A5C]" />
    </div>
  );
}
