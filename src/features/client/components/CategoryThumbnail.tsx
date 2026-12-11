import { useState, type ComponentType } from 'react';
import { BookOpen } from 'lucide-react';
import { cn } from '@/shared/utils/cn';

interface CategoryThumbnailProps {
  thumbnailUrl?: string | null;
  name: string;
  fallbackIcon?: ComponentType<{ className?: string }>;
  variant?: 'card' | 'chip';
  className?: string;
}

export function CategoryThumbnail({
  thumbnailUrl,
  name,
  fallbackIcon: FallbackIcon = BookOpen,
  variant = 'card',
  className,
}: CategoryThumbnailProps) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const canShowImage = Boolean(thumbnailUrl && failedUrl !== thumbnailUrl);

  if (variant === 'chip') {
    if (!canShowImage || !thumbnailUrl) {
      return null;
    }

    return (
      <img
        src={thumbnailUrl}
        alt=""
        loading="lazy"
        onError={() => setFailedUrl(thumbnailUrl)}
        className={cn(
          'h-4 w-4 rounded-full object-cover shrink-0 ring-1 ring-black/10',
          className
        )}
      />
    );
  }

  if (canShowImage && thumbnailUrl) {
    return (
      <div className="p-2.5 pb-0">
        <div
          className={cn(
            'relative h-36 w-full overflow-hidden rounded-[9px] ring-1 ring-black/5 dark:ring-white/10 bg-[#F5F3FF] dark:bg-[#17152F] select-none',
            className
          )}
        >
          <img
            src={thumbnailUrl}
            alt={name}
            loading="lazy"
            onError={() => setFailedUrl(thumbnailUrl)}
            className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        </div>
      </div>
    );
  }

  return (
    <div className="p-2.5 pb-0">
      <div
        className={cn(
          'relative h-36 w-full overflow-hidden rounded-[9px] ring-1 ring-black/5 dark:ring-white/10 bg-gradient-to-br from-[#F5F3FF] via-[#EDE9FE]/70 to-[#E0E7FF]/60 dark:from-[#1B1638] dark:via-[#241747] dark:to-[#17152F] flex items-center justify-center select-none',
          className
        )}
      >
        <div className="h-12 w-12 rounded-[12px] border border-[#DDD6FE] dark:border-[#362666] bg-white/85 dark:bg-[#17152F]/85 text-[#7655E8] dark:text-[#9B6DFF] flex items-center justify-center shadow-xs">
          <FallbackIcon className="h-6 w-6" />
        </div>
      </div>
    </div>
  );
}
