import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';

export type BadgeTone =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'brand'
  | 'teal'
  | 'orange'
  | 'purple';

export interface BadgeProps {
  tone?: BadgeTone;
  children: ReactNode;
  icon?: ReactNode;
  className?: string;
}

const toneClasses: Record<BadgeTone, string> = {
  neutral:
    'bg-[#F1F5F9] text-[#334155] border-[#E2E8F0] dark:bg-[#1E293B] dark:text-[#CBD5E1] dark:border-[#334155]',
  success:
    'bg-[#F0FDF4] text-[#15803D] border-[#BBF7D0] dark:bg-[#052E16]/70 dark:text-[#4ADE80] dark:border-[#166534]',
  warning:
    'bg-[#FFFBEB] text-[#B45309] border-[#FDE68A] dark:bg-[#451A03]/60 dark:text-[#FBBF24] dark:border-[#92400E]',
  error:
    'bg-[#FEF2F2] text-[#B91C1C] border-[#FECACA] dark:bg-[#450A0A]/60 dark:text-[#F87171] dark:border-[#991B1B]',
  info:
    'bg-[#F0F9FF] text-[#0284C7] border-[#BAE6FD] dark:bg-[#0C4A6E]/50 dark:text-[#38BDF8] dark:border-[#075985]',
  brand:
    'bg-[#F3E8FF] text-[#5B21B6] border-[#E5E1EF] dark:bg-[#2E1F59] dark:text-[#D8B4FE] dark:border-[#4C1D95]',
  teal:
    'bg-[#F0FDFA] text-[#0F766E] border-[#99F6E4] dark:bg-[#042F2E]/70 dark:text-[#2DD4BF] dark:border-[#115E59]',
  orange:
    'bg-[#FFF7ED] text-[#C2410C] border-[#FED7AA] dark:bg-[#431407]/60 dark:text-[#FB923C] dark:border-[#9A3412]',
  purple:
    'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE] dark:bg-[#2E1065]/60 dark:text-[#A78BFA] dark:border-[#5B21B6]',
};

export function Badge({ tone = 'neutral', icon, children, className }: BadgeProps) {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[12px] font-medium leading-tight whitespace-nowrap',
        toneClasses[tone],
        className
      )}
    >
      {icon && <span className="shrink-0">{icon}</span>}
      <span>{children}</span>
    </span>
  );
}
