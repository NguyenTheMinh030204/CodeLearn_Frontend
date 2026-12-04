import type { ReactNode } from 'react';
import { Inbox } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

export interface EmptyStateProps {
  icon?: ReactNode;
  title: string;
  description?: string;
  action?: ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div
      className={cn(
        'flex flex-col items-center justify-center text-center py-12 px-6 border border-dashed border-[#E5E5E5] rounded-[8px] bg-[#FAFAFA]',
        className
      )}
    >
      <div className="h-10 w-10 rounded-full bg-white border border-[#E5E5E5] text-[#5A5A5C] flex items-center justify-center mb-3">
        {icon ?? <Inbox className="h-5 w-5" />}
      </div>
      <h3 className="text-[15px] font-semibold text-[#0A0A0A]">{title}</h3>
      {description && <p className="text-[13px] text-[#5A5A5C] mt-1 max-w-md">{description}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
