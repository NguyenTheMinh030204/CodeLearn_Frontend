import { OwlLogoMark } from '@/shared/components/ui/BrandLogo';
import { cn } from '@/shared/utils/cn';

const spinnerSizes = {
  sm: { box: 'h-11 w-11', border: 'border-[2.5px]', inset: 'inset-[2.5px]', logo: 'h-7 w-7' },
  md: { box: 'h-14 w-14', border: 'border-[3px]', inset: 'inset-[3px]', logo: 'h-9 w-9' },
  lg: { box: 'h-20 w-20', border: 'border-[3px]', inset: 'inset-[3px]', logo: 'h-14 w-14' },
} as const;

export function SpinningLogoMark({
  size = 'md',
  className,
}: {
  size?: keyof typeof spinnerSizes;
  className?: string;
}) {
  const cfg = spinnerSizes[size];
  return (
    <div className={cn('relative flex items-center justify-center shrink-0', cfg.box, className)}>
      <span
        aria-hidden="true"
        className={cn(
          'absolute inset-0 rounded-full border-[#EDE9FE] border-t-[#6D28D9] dark:border-[#362666] dark:border-t-[#A855F7] animate-spin',
          cfg.border
        )}
      />
      <span
        aria-hidden="true"
        className={cn('absolute rounded-full bg-white/95', cfg.inset)}
      />
      <OwlLogoMark showFrame={false} className={cn('relative z-10', cfg.logo)} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div
      className={cn(
        'animate-pulse rounded-[6px] bg-[#E5E1EF]/70 dark:bg-[#362666]/70',
        className
      )}
    />
  );
}

function CenteredSpinnerOverlay({
  size = 'md',
  label,
  dark = false,
}: {
  size?: keyof typeof spinnerSizes;
  label?: string;
  dark?: boolean;
}) {
  return (
    <div className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2.5 pointer-events-none">
      <SpinningLogoMark size={size} />
      {label && (
        <span
          className={cn(
            'text-[12.5px] font-medium px-3 py-1 rounded-full backdrop-blur-[2px]',
            dark
              ? 'bg-[#1C1C1E]/85 text-[#CBD5E1]'
              : 'bg-white/85 dark:bg-[#1A1033]/85 text-[#4E4663] dark:text-[#CBD5E1] shadow-xs'
          )}
        >
          {label}
        </span>
      )}
    </div>
  );
}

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
        'relative flex items-center justify-center w-full px-4 sm:px-6 py-8',
        fullScreen ? 'min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17]' : 'min-h-[60vh]'
      )}
    >
      <div
        aria-hidden="true"
        className="w-full max-w-5xl space-y-5 opacity-55 pointer-events-none select-none"
      >
        <div className="rounded-[10px] border border-[#E5E1EF]/80 dark:border-[#362666]/80 bg-white/75 dark:bg-[#241747]/65 p-4 space-y-2.5">
          <Skeleton className="h-5 w-52 max-w-full" />
          <Skeleton className="h-3.5 w-80 max-w-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {Array.from({ length: 3 }).map((_, idx) => (
            <div
              key={idx}
              className="rounded-[10px] border border-[#E5E1EF]/80 dark:border-[#362666]/80 bg-white/70 dark:bg-[#241747]/60 p-4 space-y-2.5"
            >
              <Skeleton className="h-3.5 w-20" />
              <Skeleton className="h-6 w-2/3" />
              <Skeleton className="h-3 w-full" />
            </div>
          ))}
        </div>
        <div className="rounded-[10px] border border-[#E5E1EF]/80 dark:border-[#362666]/80 bg-white/70 dark:bg-[#241747]/60 p-5 space-y-3">
          <Skeleton className="h-4 w-44" />
          <Skeleton className="h-44 w-full rounded-[8px]" />
        </div>
      </div>

      <CenteredSpinnerOverlay size="lg" label={label} />
    </div>
  );
}

export function CardGridSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải danh sách"
      className="relative min-h-[260px]"
    >
      <div
        aria-hidden="true"
        className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 opacity-55 pointer-events-none select-none"
      >
        {Array.from({ length: count }).map((_, idx) => (
          <div
            key={idx}
            className="border border-[#E5E1EF]/80 dark:border-[#362666]/80 rounded-[8px] p-5 bg-white/75 dark:bg-[#241747]/65 space-y-3"
          >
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

      <CenteredSpinnerOverlay size="md" />
    </div>
  );
}

export function TableSkeleton({ rows = 5, cols = 5 }: { rows?: number; cols?: number }) {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải dữ liệu bảng"
      className="relative w-full border border-[#E5E1EF]/80 dark:border-[#362666]/80 rounded-[8px] bg-white/75 dark:bg-[#241747]/65 overflow-hidden"
    >
      <div aria-hidden="true" className="opacity-55 pointer-events-none select-none">
        <div className="bg-[#F8FAFC]/80 dark:bg-[#2A1B52]/70 border-b border-[#E5E1EF]/80 dark:border-[#362666]/80 px-4 py-3 flex gap-4">
          {Array.from({ length: cols }).map((_, idx) => (
            <Skeleton key={idx} className="h-3.5 flex-1" />
          ))}
        </div>
        <div className="divide-y divide-[#E5E1EF]/70 dark:divide-[#362666]/70">
          {Array.from({ length: rows }).map((_, rIdx) => (
            <div key={rIdx} className="px-4 py-3.5 flex gap-4">
              {Array.from({ length: cols }).map((_, cIdx) => (
                <Skeleton key={cIdx} className="h-4 flex-1" />
              ))}
            </div>
          ))}
        </div>
      </div>

      <CenteredSpinnerOverlay size="md" />
    </div>
  );
}

export function PageSkeleton() {
  return (
    <div
      role="status"
      aria-live="polite"
      aria-label="Đang tải trang"
      className="relative min-h-[380px]"
    >
      <div
        aria-hidden="true"
        className="space-y-6 opacity-55 pointer-events-none select-none"
      >
        <div className="space-y-2 pb-4 border-b border-[#E5E1EF]/80 dark:border-[#362666]/80">
          <Skeleton className="h-7 w-64 max-w-full" />
          <Skeleton className="h-4 w-96 max-w-full" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="h-24 w-full rounded-[8px] border border-[#E5E1EF]/80 dark:border-[#362666]/80 bg-white/75 dark:bg-[#241747]/65 p-4 space-y-2.5"
            >
              <Skeleton className="h-3.5 w-24" />
              <Skeleton className="h-6 w-16" />
            </div>
          ))}
        </div>
        <div className="rounded-[10px] border border-[#E5E1EF]/80 dark:border-[#362666]/80 bg-white/70 dark:bg-[#241747]/60 p-5 space-y-3">
          <Skeleton className="h-4 w-48" />
          <Skeleton className="h-56 w-full rounded-[8px]" />
        </div>
      </div>

      <CenteredSpinnerOverlay size="md" />
    </div>
  );
}

export function InlineLoadingSkeleton({
  label,
  dark = false,
  className,
}: {
  label?: string;
  dark?: boolean;
  className?: string;
}) {
  const barClass = dark ? 'bg-white/10' : undefined;
  return (
    <div
      role="status"
      aria-live="polite"
      className={cn(
        'relative min-h-[140px] p-4 rounded-[8px] border overflow-hidden flex items-center',
        dark
          ? 'border-white/10 bg-[#1C1C1E] text-[#CBD5E1]'
          : 'border-[#E5E1EF]/80 dark:border-[#362666]/80 bg-white/75 dark:bg-[#241747]/65',
        className
      )}
    >
      <div
        aria-hidden="true"
        className="w-full space-y-2.5 opacity-50 pointer-events-none select-none"
      >
        <Skeleton className={cn('h-4 w-44 max-w-full', barClass)} />
        <Skeleton className={cn('h-3.5 w-full', barClass)} />
        <Skeleton className={cn('h-3.5 w-5/6', barClass)} />
        <Skeleton className={cn('h-3.5 w-2/3', barClass)} />
      </div>

      <CenteredSpinnerOverlay size="sm" label={label} dark={dark} />
    </div>
  );
}
