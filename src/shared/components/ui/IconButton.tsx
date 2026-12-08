import type { ButtonHTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  variant?: 'outline' | 'ghost' | 'secondary';
  size?: 'sm' | 'md';
  children: ReactNode;
}

const variantClasses = {
  outline:
    'bg-white border border-[#E5E5E5] text-[#3A3A3C] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:border-[#7C3AED] dark:hover:text-[#E9D5FF]',
  ghost:
    'bg-transparent border border-transparent text-[#5A5A5C] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:text-[#B4ACC9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF]',
  secondary:
    'bg-[#F7F7F7] border border-[#E5E5E5] text-[#0A0A0A] hover:bg-[#EDE9FE] hover:border-[#C4B5FD] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF]',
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
        'inline-flex items-center justify-center transition-all duration-150 cursor-pointer active:scale-95 disabled:opacity-50 disabled:cursor-not-allowed',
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
