import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface FilterBarProps {
  children: ReactNode;
  className?: string;
}

export function FilterBar({ children, className }: FilterBarProps) {
  return (
    <div
      className={cn(
        'flex flex-col md:flex-row md:items-center gap-3 p-3.5 bg-[#FAFAFA] border border-[#E5E5E5] rounded-[8px]',
        className
      )}
    >
      {children}
    </div>
  );
}
