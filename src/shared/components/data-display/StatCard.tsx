import type { ReactNode } from 'react';
import { Card } from '@/shared/components/ui/Card';
import { cn } from '@/shared/utils/cn';

export interface StatCardProps {
  label: string;
  value: string | number;
  subtext?: string;
  icon?: ReactNode;
  accent?: boolean;
  className?: string;
}

export function StatCard({ label, value, subtext, icon, accent, className }: StatCardProps) {
  return (
    <Card padding="md" className={cn('flex items-start justify-between gap-3', className)}>
      <div className="min-w-0">
        <p className="text-[13px] font-medium text-[#5A5A5C] truncate">{label}</p>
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
        <div className="h-9 w-9 rounded-[8px] bg-[#F7F7F7] border border-[#EDEDED] text-[#3A3A3C] flex items-center justify-center shrink-0">
          {icon}
        </div>
      )}
    </Card>
  );
}
