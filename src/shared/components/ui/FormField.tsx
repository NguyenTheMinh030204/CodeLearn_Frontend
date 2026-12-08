import type { ReactNode } from 'react';
import { Check } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  success?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  error,
  success,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-[#1C1C1E] dark:text-[#F1F5F9]">
        {label}
        {required && <span className="text-[#D45656] ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[12px] text-[#D45656]">
          {error}
        </p>
      ) : success ? (
        <p className="flex items-center gap-1 text-[12px] font-medium text-[#16A34A] dark:text-[#4ADE80]">
          <Check className="h-3.5 w-3.5 shrink-0" />
          <span>{success}</span>
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[#888888]">{hint}</p>
      ) : null}
    </div>
  );
}
