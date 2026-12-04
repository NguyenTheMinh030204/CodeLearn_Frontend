import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'outline' | 'ghost' | 'secondary';
  size?: 'sm' | 'md';
  children: ReactNode;
}

const variantClasses = {
  outline: 'bg-white border border-[#E5E5E5] text-[#3A3A3C] hover:bg-[#FAFAFA] hover:text-[#0A0A0A]',
  ghost: 'bg-transparent border border-transparent text-[#5A5A5C] hover:bg-[#F7F7F7] hover:text-[#0A0A0A]',
  secondary: 'bg-[#F7F7F7] border border-[#E5E5E5] text-[#0A0A0A] hover:bg-[#EDEDED]',
};

const sizeClasses = {
  sm: 'h-8 w-8 rounded-[6px]',
  md: 'h-9 w-9 rounded-[6px]',
};

export function IconButton({
  label,
  variant = 'ghost',
  size = 'md',
  className,
  type = 'button',
  children,
  ...rest
}: IconButtonProps) {
  return (
    <button
      type={type}
      aria-label={label}
      title={label}
      className={cn(
        'inline-flex items-center justify-center transition-colors duration-150 disabled:opacity-50 disabled:cursor-not-allowed',
        variantClasses[variant],
        sizeClasses[size],
        className
      )}
      {...rest}
    >
      {children}
    </button>
  );
}
