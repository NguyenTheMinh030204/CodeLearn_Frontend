import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface SectionHeaderProps {
  title: string;
  description?: string;
  actions?: ReactNode;
  className?: string;
}

export function SectionHeader({ title, description, actions, className }: SectionHeaderProps) {
  return (
    <div className={cn('flex items-center justify-between gap-3', className)}>
      <div>
        <h2 className="text-[17px] font-semibold text-[var(--color-ink)]">{title}</h2>
        {description && <p className="text-[13px] text-[var(--color-stone)] mt-0.5">{description}</p>}
      </div>
      {actions && <div className="flex items-center gap-2 shrink-0">{actions}</div>}
    </div>
  );
}
