import type { InputHTMLAttributes } from 'react';
import { cn } from '@/shared/utils/cn';

export interface CheckboxProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label?: string;
}

export function Checkbox({ label, className, id, ...rest }: CheckboxProps) {
  return (
    <label
      htmlFor={id}
      className={cn(
        'inline-flex items-center gap-2 text-[14px] text-[#1C1C1E] select-none',
        rest.disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer',
        className
      )}
    >
      <input
        id={id}
        type="checkbox"
        className="h-4 w-4 rounded-[4px] border border-[#E5E5E5] accent-[#0A0A0A]"
        {...rest}
      />
      {label && <span>{label}</span>}
    </label>
  );
}
