import { ArrowRight, BookOpen, Code2, GraduationCap, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import type { BookmarkItem, BookmarkTargetType } from '@/services';
import { getProblemDifficultyLabel } from '@/shared/types/judge.types';
import { getCourseLevelMeta } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatRelativeTime } from '@/shared/utils/format';

interface SavedContentRowProps {
  item: BookmarkItem;
  removing: boolean;
  onRequestRemove: (item: BookmarkItem) => void;
}

const TYPE_META: Record<
  BookmarkTargetType,
  {
    label: string;
    actionLabel: string;
    icon: typeof BookOpen;
    iconBoxClass: string;
    labelClass: string;
  }
> = {
  Course: {
    label: 'Khóa học',
    actionLabel: 'Xem khóa học',
    icon: GraduationCap,
    iconBoxClass:
      'bg-[#EEF2FF] text-[#4338CA] border-[#C7D2FE] dark:bg-[#312E81]/50 dark:text-[#A5B4FC] dark:border-[#4338CA]/60',
    labelClass: 'text-[#3730A3] dark:text-[#C7D2FE]',
  },
  Lesson: {
    label: 'Bài học',
    actionLabel: 'Mở bài học',
    icon: BookOpen,
    iconBoxClass:
      'bg-[#ECFDF5] text-[#047857] border-[#A7F3D0] dark:bg-[#064E3B]/50 dark:text-[#6EE7B7] dark:border-[#047857]/60',
    labelClass: 'text-[#065F46] dark:text-[#A7F3D0]',
  },
  Problem: {
    label: 'Bài tập',
    actionLabel: 'Mở bài tập',
    icon: Code2,
    iconBoxClass:
      'bg-[#F5F3FF] text-[#6D28D9] border-[#DDD6FE] dark:bg-[#4C1D95]/50 dark:text-[#C4B5FD] dark:border-[#6D28D9]/60',
    labelClass: 'text-[#5B21B6] dark:text-[#DDD6FE]',
  },
};

export function getBookmarkTargetUrl(item: BookmarkItem): string {
  switch (item.targetType) {
    case 'Course':
      return ROUTES.CLIENT.COURSE_DETAIL(item.targetId);
    case 'Lesson':
      return ROUTES.CLIENT.LESSON_LEARNING(item.targetId);
    case 'Problem':
      return ROUTES.CLIENT.PROBLEM_WORKSPACE(item.targetId);
  }
}

export function SavedContentRow({
  item,
  removing,
  onRequestRemove,
}: SavedContentRowProps) {
  const meta = TYPE_META[item.targetType];
  const Icon = meta.icon;
  const targetUrl = getBookmarkTargetUrl(item);

  return (
    <article className="flex flex-col justify-between rounded-[10px] border border-[#DDE1EA] dark:border-[#3E2B75] bg-white dark:bg-[#1E143B] p-4 shadow-[0_1px_2px_rgba(15,23,42,0.04)] transition-all hover:border-[#A5B4FC] dark:hover:border-[#6D28D9] hover:shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
      <div>
        {/* Top bar: icon nhận diện loại nội dung & nút bỏ lưu kín đáo */}
        <div className="flex items-center justify-between gap-2 pb-3">
          <div className="inline-flex items-center gap-2">
            <span
              aria-hidden="true"
              className={cn(
                'inline-flex h-7 w-7 items-center justify-center rounded-[6px] border',
                meta.iconBoxClass
              )}
            >
              <Icon className="h-3.5 w-3.5" />
            </span>
            <span className={cn('text-[12.5px] font-semibold', meta.labelClass)}>
              {meta.label}
            </span>
          </div>

          <button
            type="button"
            disabled={removing}
            onClick={() => onRequestRemove(item)}
            aria-label={`Bỏ lưu ${item.title}`}
            title="Bỏ khỏi danh sách đã lưu"
            className="inline-flex h-7 w-7 items-center justify-center rounded-[6px] text-[#64748B] hover:bg-[#FEE2E2] hover:text-[#DC2626] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#DC2626]/30 dark:text-[#94A3B8] dark:hover:bg-[#450A0A]/50 dark:hover:text-[#F87171] transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-not-allowed"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* Tên nội dung nổi bật nhất trong card */}
        <Link
          to={targetUrl}
          className="block text-[16px] font-bold leading-snug text-[#20243A] dark:text-[#F8FAFC] hover:text-[#6558C8] dark:hover:text-[#C4B5FD] transition-colors line-clamp-2 focus-visible:outline-none focus-visible:underline"
        >
          {item.title}
        </Link>

        {/* Metadata đặc trưng, độ tương phản rõ ràng */}
        <div className="mt-2.5 min-h-[20px] text-[13px] text-[#475569] dark:text-[#CBD5E1]">
          {item.targetType === 'Course' && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {item.code && (
                <span className="rounded-[4px] bg-[#F1F5F9] dark:bg-[#2E1F59] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[#20243A] dark:text-[#E2E8F0]">
                  {item.code}
                </span>
              )}
              {item.badge && (
                <span className="font-medium">
                  Cấp độ:{' '}
                  <strong className="font-semibold text-[#20243A] dark:text-[#F8FAFC]">
                    {getCourseLevelMeta(item.badge).label}
                  </strong>
                </span>
              )}
            </div>
          )}

          {item.targetType === 'Lesson' && item.subtitle && (
            <p className="truncate" title={item.subtitle}>
              Khóa học:{' '}
              <strong className="font-semibold text-[#20243A] dark:text-[#F8FAFC]">
                {item.subtitle}
              </strong>
            </p>
          )}

          {item.targetType === 'Problem' && (
            <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
              {item.code && (
                <span className="rounded-[4px] bg-[#F1F5F9] dark:bg-[#2E1F59] px-1.5 py-0.5 font-mono text-[12px] font-semibold text-[#20243A] dark:text-[#E2E8F0]">
                  {item.code}
                </span>
              )}
              {item.badge && (
                <span className="font-medium">
                  Độ khó:{' '}
                  <strong className="font-semibold text-[#20243A] dark:text-[#F8FAFC]">
                    {getProblemDifficultyLabel(item.badge)}
                  </strong>
                </span>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Footer: thời gian lưu rõ ràng & nút mở nội dung có nhận diện */}
      <div className="mt-4 pt-3 border-t border-[#E2E8F0]/80 dark:border-[#362666] flex items-center justify-between gap-2">
        <time
          dateTime={item.createdAt}
          title={formatDateTime(item.createdAt)}
          className="text-[12.5px] font-medium text-[#687386] dark:text-[#94A3B8] tabular-nums"
        >
          {formatRelativeTime(item.createdAt)}
        </time>

        <Link
          to={targetUrl}
          className="inline-flex items-center gap-1.5 rounded-[6px] bg-[#F3F1FC] dark:bg-[#2E1F59] px-3 py-1.5 text-[12.5px] font-semibold text-[#6558C8] dark:text-[#E9D5FF] hover:bg-[#6558C8] hover:text-white dark:hover:bg-[#6D28D9] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#6558C8]/40"
        >
          <span>{meta.actionLabel}</span>
          <ArrowRight className="h-3.5 w-3.5" />
        </Link>
      </div>
    </article>
  );
}
