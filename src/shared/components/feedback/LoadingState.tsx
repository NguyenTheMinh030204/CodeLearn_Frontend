import { OwlLogoMark } from '@/shared/components/ui/BrandLogo';
import { cn } from '@/shared/utils/cn';

export function BrandLoader({
  fullScreen = false,
  label = 'Đang tải...',
}: {
  fullScreen?: boolean;
  label?: string;
}) {
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'flex flex-col items-center justify-center gap-3',
        fullScreen ? 'min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17]' : 'min-h-[60vh] w-full'
      )}
    >
      <div className="relative h-20 w-20 flex items-center justify-center">
        <span
          aria-hidden="true"
          className="absolute inset-0 rounded-full border-[3px] border-[#F3E8FF] border-t-[#6D28D9] dark:border-[#362666] dark:border-t-[#A855F7] animate-spin"
        />
        <OwlLogoMark className="h-12 w-12 rounded-[12px] shadow-xs" />
      </div>
      {label && (
        <span className="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8]">
          {label}
        </span>
      )}
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cn('animate-pulse rounded-[6px] bg-[#EDEDED]', className)} />;
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
      {Array.from({ length: count }).map((_, idx) => (
        <div key={idx} className="border border-[#E5E5E5] rounded-[8px] p-5 bg-white space-y-3">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-5 w-3/4" />
          <Skeleton className="h-3.5 w-full" />
          <Skeleton className="h-3.5 w-2/3" />
          <div className="pt-2 flex justify-between">
            <Skeleton className="h-6 w-20" />
            <Skeleton className="h-6 w-24" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div className="w-full border border-[#E5E5E5] rounded-[8px] bg-white overflow-hidden">
      <div className="bg-[#FAFAFA] border-b border-[#E5E5E5] px-4 py-3 flex gap-4">
        {Array.from({ length: cols }).map((_, idx) => (
          <Skeleton key={idx} className="h-3.5 flex-1" />
        ))}
      </div>
      <div className="divide-y divide-[#EDEDED]">
        {Array.from({ length: rows }).map((_, rIdx) => (
          <div key={rIdx} className="px-4 py-3.5 flex gap-4">
            {Array.from({ length: cols }).map((_, cIdx) => (
              <Skeleton key={cIdx} className="h-4 flex-1" />
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6">
      <div className="space-y-2 pb-4 border-b border-[#EDEDED]">
        <Skeleton className="h-7 w-64" />
        <Skeleton className="h-4 w-96 max-w-full" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {Array.from({ length: 4 }).map((_, idx) => (
          <Skeleton key={idx} className="h-24 w-full rounded-[8px]" />
        ))}
      </div>
      <Skeleton className="h-64 w-full rounded-[8px]" />
    </div>
  );
}
