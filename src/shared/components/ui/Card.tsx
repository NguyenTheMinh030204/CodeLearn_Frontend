import type { HTMLAttributes, ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  padding?: 'none' | 'sm' | 'md' | 'lg';
  variant?: 'default' | 'soft' | 'elevated';
  hoverable?: boolean;
}

const paddingClasses = {
  none: '',
  sm: 'p-3.5',
  md: 'p-5',
  lg: 'p-6',
};

const variantClasses = {
  default: 'bg-[var(--color-surface)] border border-[var(--color-hairline)] shadow-2xs',
  soft: 'bg-[var(--color-surface-soft)] border border-[var(--color-hairline)]',
  elevated: 'bg-[var(--color-surface)] border border-[var(--color-hairline)] shadow-[var(--shadow-sm)]',
};

export function Card({
  children,
  padding = 'md',
  variant = 'default',
  hoverable = false,
  className,
  ...rest
}: CardProps) {
  return (
    <div
      className={cn(
        'rounded-[10px]',
        variantClasses[variant],
        hoverable &&
          'transition-all duration-200 hover:border-[var(--color-primary)]/50 hover:shadow-[var(--shadow-md)] hover:-translate-y-0.5',
        paddingClasses[padding],
        className
      )}
      {...rest}
    >
      {children}
    </div>
  );
}
