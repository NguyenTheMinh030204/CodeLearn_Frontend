import { useEffect, useState } from 'react';
import { Bookmark } from 'lucide-react';
import { useAuth } from '@/app/providers/AuthProvider';
import {
  bookmarkService,
  type BookmarkTargetType,
} from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { cn } from '@/shared/utils/cn';

interface BookmarkButtonProps {
  targetType: BookmarkTargetType;
  targetId: string;
  variant?: 'button' | 'icon';
  className?: string;
}

export function BookmarkButton({
  targetType,
  targetId,
  variant = 'button',
  className,
}: BookmarkButtonProps) {
  const { user, openAuthModal } = useAuth();
  const { showToast } = useToast();

  const [isBookmarked, setIsBookmarked] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!user || !targetId) {
      setIsBookmarked(false);
      return;
    }

    let cancelled = false;
    bookmarkService
      .checkBookmark(targetType, targetId)
      .then((res) => {
        if (!cancelled) {
          setIsBookmarked(res.isBookmarked);
        }
      })
      .catch(() => {
        // Bỏ qua lỗi kiểm tra trạng thái ban đầu để không làm gián đoạn trang chính.
      });

    return () => {
      cancelled = true;
    };
  }, [user?.id, targetType, targetId]);

  const handleToggle = async () => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập để lưu mục yêu thích.',
      });
      return;
    }
    if (busy || !targetId) return;

    const prev = isBookmarked;
    setIsBookmarked(!prev);
    setBusy(true);
    try {
      const res = await bookmarkService.toggleBookmark(targetType, targetId);
      setIsBookmarked(res.isBookmarked);
      showToast(
        res.isBookmarked ? 'Đã lưu vào danh sách yêu thích.' : 'Đã bỏ khỏi danh sách yêu thích.',
        'success'
      );
    } catch (err) {
      setIsBookmarked(prev);
      showToast(
        err instanceof Error ? err.message : 'Không thể cập nhật trạng thái yêu thích.',
        'error'
      );
    } finally {
      setBusy(false);
    }
  };

  if (variant === 'icon') {
    return (
      <button
        type="button"
        onClick={handleToggle}
        disabled={busy}
        title={isBookmarked ? 'Bỏ lưu yêu thích' : 'Lưu yêu thích'}
        aria-label={isBookmarked ? 'Bỏ lưu yêu thích' : 'Lưu yêu thích'}
        className={cn(
          'inline-flex h-8 w-8 items-center justify-center rounded-[8px] border transition-colors cursor-pointer disabled:opacity-50',
          isBookmarked
            ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9] dark:border-[#5B21B6] dark:bg-[#2E1F59] dark:text-[#C4B5FD]'
            : 'border-[#E2E8F0] bg-white text-[#64748B] hover:border-[#C4B5FD] hover:text-[#6D28D9] dark:border-[#362666] dark:bg-[#1A1033] dark:text-[#94A3B8]',
          className
        )}
      >
        <Bookmark className={cn('h-4 w-4', isBookmarked && 'fill-current')} />
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={busy}
      className={cn(
        'inline-flex items-center justify-center gap-2 rounded-[8px] border px-3 py-2 text-[13px] font-medium transition-colors cursor-pointer disabled:opacity-50',
        isBookmarked
          ? 'border-[#DDD6FE] bg-[#F5F3FF] text-[#6D28D9] dark:border-[#5B21B6] dark:bg-[#2E1F59] dark:text-[#C4B5FD]'
          : 'border-[#E2E8F0] bg-white text-[#334155] hover:border-[#C4B5FD] hover:text-[#6D28D9] dark:border-[#362666] dark:bg-[#1A1033] dark:text-[#E2E8F0]',
        className
      )}
    >
      <Bookmark className={cn('h-4 w-4 shrink-0', isBookmarked && 'fill-current')} />
      <span>{isBookmarked ? 'Đã lưu yêu thích' : 'Lưu yêu thích'}</span>
    </button>
  );
}
