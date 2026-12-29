import { ChevronLeft, ChevronRight } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';
import { cn } from '@/shared/utils/cn';

export interface PaginationProps {
  page: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export function Pagination({
  page,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
  className,
}: PaginationProps) {
  if (totalPages <= 1) return null;

  const start = (page - 1) * pageSize + 1;
  const end = Math.min(totalItems, page * pageSize);

  return (
    <div
      className={cn(
        'flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-3 text-[13px] text-[var(--color-stone)]',
        className
      )}
    >
      <span className="tabular-nums">
        Hiển thị <strong className="text-[var(--color-ink)] font-medium">{start}–{end}</strong> trong tổng số{' '}
        <strong className="text-[var(--color-ink)] font-medium">{totalItems}</strong> mục
      </span>
      <div className="flex items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft className="h-4 w-4" />}
        >
          Trước
        </Button>
        <span className="inline-flex items-center gap-1.5 px-1 text-[13px] text-[var(--color-stone)] tabular-nums">
          <span className="inline-flex h-8 min-w-8 items-center justify-center rounded-[7px] bg-[var(--color-primary)] px-2.5 text-[13px] font-semibold text-[var(--color-on-primary)]">
            {page}
          </span>
          <span>/ {totalPages}</span>
        </span>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRight className="h-4 w-4" />}
        >
          Sau
        </Button>
      </div>
    </div>
  );
}
