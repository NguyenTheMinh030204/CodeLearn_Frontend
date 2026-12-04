import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface FormFieldProps {
  label: string;
  htmlFor?: string;
  required?: boolean;
  error?: string;
  hint?: string;
  children: ReactNode;
  className?: string;
}

export function FormField({
  label,
  htmlFor,
  required,
  error,
  hint,
  children,
  className,
}: FormFieldProps) {
  return (
    <div className={cn('flex flex-col gap-1.5', className)}>
      <label htmlFor={htmlFor} className="text-[13px] font-medium text-[#1C1C1E]">
        {label}
        {required && <span className="text-[#D45656] ml-0.5">*</span>}
      </label>
      {children}
      {error ? (
        <p role="alert" className="text-[12px] text-[#D45656]">
          {error}
        </p>
      ) : hint ? (
        <p className="text-[12px] text-[#888888]">{hint}</p>
      ) : null}
    </div>
  );
}
