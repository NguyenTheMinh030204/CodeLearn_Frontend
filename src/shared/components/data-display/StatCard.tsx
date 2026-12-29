import type { ReactNode } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Card } from '@/shared/components/ui/Card';
import { cn } from '@/shared/utils/cn';

export interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: ReactNode;
  accent?: boolean;
  to?: string;
  className?: string;
}

export function StatCard({ label, value, subtext, icon, accent, to, className }: StatCardProps) {
  const card = (
    <Card
      padding="md"
      className={cn(
        'flex items-start justify-between gap-3 h-full',
        to &&
          'transition-all duration-150 hover:border-[var(--color-primary)]/60 hover:shadow-[var(--shadow-sm)] group-focus-visible:ring-2 group-focus-visible:ring-[var(--color-primary)]',
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[var(--color-stone)] truncate inline-flex items-center gap-1 max-w-full">
          <span className="truncate">{label}</span>
          {to && (
            <ArrowUpRight className="h-3.5 w-3.5 text-[var(--color-muted)] opacity-0 group-hover:opacity-100 group-hover:text-[var(--color-brand)] transition-opacity shrink-0" />
          )}
        </p>
        <p
          className={cn(
            'font-display text-[24px] font-bold tracking-tight mt-1 leading-tight tabular-nums',
            accent ? 'text-[var(--color-brand)]' : 'text-[var(--color-ink)]'
          )}
        >
          {value}
        </p>
        {subtext && <p className="text-[12px] text-[var(--color-muted)] mt-1 truncate">{subtext}</p>}
      </div>
      {icon && (
        <div
          className={cn(
            'h-9 w-9 rounded-[8px] bg-[var(--color-surface-soft)] border border-[var(--color-hairline)] text-[var(--color-ink-secondary)] flex items-center justify-center shrink-0',
            to && 'transition-colors group-hover:border-[var(--color-primary)]/45 group-hover:text-[var(--color-brand)]'
          )}
        >
          {icon}
        </div>
      )}
    </Card>
  );

  if (!to) return card;

  return (
    <Link to={to} className="block group focus:outline-none">
      {card}
    </Link>
  );
}
