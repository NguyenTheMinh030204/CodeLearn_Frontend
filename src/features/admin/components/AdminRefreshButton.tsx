import { useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { Button } from '@/shared/components/ui/Button';

export interface AdminRefreshButtonProps {
  onRefresh: () => void | Promise<void>;
  loading?: boolean;
  lastRefreshedAt?: Date | string | null;
}

function formatRefreshTimestamp(value: Date | string | null | undefined): string {
  if (!value) return 'Chưa có dữ liệu';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return 'Chưa có dữ liệu';

  return date.toLocaleString('vi-VN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour12: false,
  });
}

export function AdminRefreshButton({
  onRefresh,
  loading = false,
  lastRefreshedAt,
}: AdminRefreshButtonProps) {
  const [internalLastRefreshedAt, setInternalLastRefreshedAt] = useState<Date>(() => new Date());
  const [refreshing, setRefreshing] = useState(false);

  const effectiveTime = lastRefreshedAt !== undefined ? lastRefreshedAt : internalLastRefreshedAt;
  const tooltipText = `Lần làm mới gần nhất: ${formatRefreshTimestamp(effectiveTime)}`;
  const isBusy = loading || refreshing;

  const handleClick = async () => {
    if (isBusy) return;
    setRefreshing(true);
    try {
      await onRefresh();
      setInternalLastRefreshedAt(new Date());
    } finally {
      setRefreshing(false);
    }
  };

  return (
    <div className="relative inline-flex group">
      <Button
        variant="outline"
        size="sm"
        leftIcon={<RefreshCw className="h-4 w-4" />}
        onClick={() => void handleClick()}
        loading={isBusy}
        title={tooltipText}
        aria-label={`Làm mới (${tooltipText})`}
      >
        Làm mới
      </Button>

      <div
        role="tooltip"
        className="pointer-events-none absolute right-0 top-full mt-2 z-50 whitespace-nowrap rounded-[6px] bg-[#0F172A] px-2.5 py-1.5 text-[12px] font-medium text-white shadow-md opacity-0 translate-y-0.5 transition-all duration-150 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0"
      >
        {tooltipText}
      </div>
    </div>
  );
}
