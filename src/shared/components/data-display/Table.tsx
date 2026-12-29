import type { ReactNode } from 'react';
import { cn } from '@/shared/utils/cn';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { TableSkeleton } from '@/shared/components/feedback/LoadingState';

export interface ColumnDef<T> {
  key: string;
  header: string;
  align?: 'left' | 'center' | 'right';
  width?: string;
  render: (row: T) => ReactNode;
}

export interface TableProps<T> {
  columns: ColumnDef<T>[];
  data: T[];
  rowKey: (row: T) => string;
  loading?: boolean;
  emptyTitle?: string;
  emptyDescription?: string;
  onRowClick?: (row: T) => void;
  highlightedRowKey?: string;
  selectedKeys?: Set<string>;
  onSelectionChange?: (keys: Set<string>) => void;
  className?: string;
}

export function Table<T>({
  columns,
  data,
  rowKey,
  loading = false,
  emptyTitle = 'Không có dữ liệu',
  emptyDescription = 'Chưa có bản ghi nào phù hợp với điều kiện lọc hiện tại.',
  onRowClick,
  highlightedRowKey,
  selectedKeys,
  onSelectionChange,
  className,
}: TableProps<T>) {
  const selectable = Boolean(selectedKeys && onSelectionChange);
  const visibleKeys = data.map(rowKey);
  const allVisibleSelected =
    selectable && visibleKeys.length > 0 && visibleKeys.every((k) => selectedKeys!.has(k));

  const toggleAllVisible = () => {
    if (!selectedKeys || !onSelectionChange) return;
    const next = new Set(selectedKeys);
    if (allVisibleSelected) {
      visibleKeys.forEach((k) => next.delete(k));
    } else {
      visibleKeys.forEach((k) => next.add(k));
    }
    onSelectionChange(next);
  };

  const toggleOne = (key: string) => {
    if (!selectedKeys || !onSelectionChange) return;
    const next = new Set(selectedKeys);
    if (next.has(key)) {
      next.delete(key);
    } else {
      next.add(key);
    }
    onSelectionChange(next);
  };

  if (loading) {
    return <TableSkeleton rows={5} cols={columns.length + (selectable ? 1 : 0)} />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  return (
    <div className={cn('w-full overflow-x-auto border border-[var(--color-hairline)] rounded-[8px] bg-[var(--color-surface)]', className)}>
      <table className="w-full border-collapse text-left text-[14px]">
        <thead>
          <tr className="bg-[var(--color-surface-soft)] border-b border-[var(--color-hairline)]">
            {selectable && (
              <th className="w-10 px-3 py-2.5 text-center">
                <input
                  type="checkbox"
                  checked={allVisibleSelected}
                  onChange={toggleAllVisible}
                  aria-label="Chọn tất cả dòng trên trang"
                  className="h-4 w-4 rounded border-[var(--color-hairline)] accent-[var(--color-brand)] cursor-pointer"
                />
              </th>
            )}
            {columns.map((col) => (
              <th
                key={col.key}
                style={col.width ? { width: col.width } : undefined}
                className={cn(
                  'px-4 py-2.5 text-[12px] font-semibold text-[var(--color-stone)] uppercase tracking-wider whitespace-nowrap',
                  col.align === 'center' && 'text-center',
                  col.align === 'right' && 'text-right'
                )}
              >
                {col.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-[var(--color-hairline-soft)]">
          {data.map((row) => {
            const key = rowKey(row);
            const isHighlighted = highlightedRowKey === key;
            const isSelected = selectable && selectedKeys!.has(key);
            return (
              <tr
                key={key}
                onClick={onRowClick ? () => onRowClick(row) : undefined}
                className={cn(
                  'transition-colors hover:bg-[var(--color-brand-soft)]/55',
                  onRowClick && 'cursor-pointer',
                  isSelected && 'bg-[var(--color-brand-soft)]/70',
                  isHighlighted && 'bg-[#E6FBF5]/60 dark:bg-[#052E16]/40'
                )}
              >
                {selectable && (
                  <td
                    className="px-3 py-3 text-center align-middle"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <input
                      type="checkbox"
                      checked={isSelected}
                      onChange={() => toggleOne(key)}
                      aria-label={`Chọn dòng ${key}`}
                      className="h-4 w-4 rounded border-[var(--color-hairline)] accent-[var(--color-brand)] cursor-pointer"
                    />
                  </td>
                )}
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn(
                      'px-4 py-3 text-[var(--color-ink)] align-middle',
                      col.align === 'center' && 'text-center',
                      col.align === 'right' && 'text-right'
                    )}
                  >
                    {col.render(row)}
                  </td>
                ))}
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
