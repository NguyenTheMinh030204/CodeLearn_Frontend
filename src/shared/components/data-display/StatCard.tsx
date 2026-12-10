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
          'transition-all duration-150 hover:border-[#6D28D9] hover:shadow-sm group-focus-visible:ring-2 group-focus-visible:ring-[#6D28D9]',
        className
      )}
    >
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#5A5A5C] truncate inline-flex items-center gap-1 max-w-full">
          <span className="truncate">{label}</span>
          {to && (
            <ArrowUpRight className="h-3.5 w-3.5 text-[#94A3B8] opacity-0 group-hover:opacity-100 group-hover:text-[#6D28D9] transition-opacity shrink-0" />
          )}
        </p>
        <p
          className={cn(
            'text-[24px] font-semibold tracking-tight mt-1 leading-tight',
            accent ? 'text-[#008C6B]' : 'text-[#0A0A0A]'
          )}
        >
          {value}
        </p>
        {subtext && <p className="text-[12px] text-[#888888] mt-1 truncate">{subtext}</p>}
      </div>
      {icon && (
        <div
          className={cn(
            'h-9 w-9 rounded-[8px] bg-[#F7F7F7] border border-[#EDEDED] text-[#3A3A3C] flex items-center justify-center shrink-0',
            to && 'transition-colors group-hover:border-[#C4B5FD] group-hover:text-[#6D28D9]'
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
