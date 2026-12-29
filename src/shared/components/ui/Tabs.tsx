import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export interface TabItem {
  key: string;
  label: string;
  count?: number;
  icon?: ReactNode;
}

export interface TabsProps {
  items: TabItem[];
  activeKey: string;
  onChange: (key: string) => void;
  className?: string;
}

export function Tabs({ items, activeKey, onChange, className }: TabsProps) {
  return (
    <div
      role="tablist"
      className={cn(
        'flex items-center gap-1 border-b border-[var(--color-hairline)] overflow-x-auto overflow-y-hidden scrollbar-none',
        className
      )}
    >
      {items.map((item) => {
        const isActive = item.key === activeKey;
        return (
          <button
            key={item.key}
            role="tab"
            type="button"
            aria-selected={isActive}
            onClick={() => onChange(item.key)}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-2.5 text-[14px] font-medium border-b-2 -mb-px transition-colors whitespace-nowrap',
              isActive
                ? 'border-[var(--color-primary)] text-[var(--color-ink)]'
                : 'border-transparent text-[var(--color-stone)] hover:text-[var(--color-ink)]'
            )}
          >
            {item.icon}
            <span>{item.label}</span>
            {typeof item.count === 'number' && (
              <span
                className={cn(
                  'rounded-full px-1.5 py-0.5 text-[11px] font-medium tabular-nums',
                  isActive
                    ? 'bg-[var(--color-primary)] text-[var(--color-on-primary)]'
                    : 'bg-[var(--color-surface-soft)] text-[var(--color-stone)]'
                )}
              >
                {item.count}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
