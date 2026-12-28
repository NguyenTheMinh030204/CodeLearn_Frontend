import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface PageHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-5 border-b border-[var(--color-hairline)]',
        className
      )}
    >
      <div className="min-w-0">
        <h1 className="text-[22px] sm:text-[24px] font-semibold tracking-tight text-[var(--color-ink)] uppercase">
          {title}
        </h1>
        {description && <p className="text-[14px] text-[var(--color-stone)] mt-1">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0 flex-wrap">{actions}</div>}
    </div>
  );
}
