import { Link } from 'react-router-dom';
import { cn } from '@/shared/utils/cn';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface BreadcrumbProps {
  items: BreadcrumbItem[];
  className?: string;
}

export function Breadcrumb({ items, className }: BreadcrumbProps) {
  return (
    <nav aria-label="Đường dẫn trang" className={cn('flex flex-wrap items-center gap-1.5 text-[13px]', className)}>
      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <span key={`${item.label}-${idx}`} className="inline-flex items-center gap-1.5 min-w-0">
            {idx > 0 && (
              <span aria-hidden="true" className="text-[#A8A8AA] dark:text-[#64748B] select-none shrink-0">
                /
              </span>
            )}
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="text-[#5A5A5C] dark:text-[#94A3B8] hover:text-[#6D28D9] dark:hover:text-[#A855F7] transition-colors truncate"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={cn(
                  'truncate',
                  isLast
                    ? 'font-medium text-[#202033] dark:text-[#F1F5F9]'
                    : 'text-[#5A5A5C] dark:text-[#94A3B8]'
                )}
              >
                {item.label}
              </span>
            )}
          </span>
        );
      })}
    </nav>
  );
}
