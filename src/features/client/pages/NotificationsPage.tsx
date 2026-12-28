import { useMemo, useState } from 'react';
import {
  Award,
  Bell,
  BookOpen,
  Check,
  CheckCheck,
  Code2,
  Mail,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import {
  useNotifications,
  type NotificationCategory,
  type NotificationItem,
} from '@/app/providers/NotificationProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatRelativeTime } from '@/shared/utils/format';

type FilterTab = 'all' |'unread' | NotificationCategory;
type SortOrder = 'newest' |'oldest';

const PAGE_STEP = 10;

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; icon: typeof Bell; iconBg: string; iconColor: string }
> = {
  learning: {
    label: 'Học tập',
    icon: BookOpen,
    iconBg: 'bg-[#F5F3FF]',
    iconColor: 'text-[#6D28D9] dark:text-[#C4B5FD]',
  },
  exercise: {
    label: 'Bài tập',
    icon: Code2,
    iconBg: 'bg-[#F0FDF4]',
    iconColor: 'text-[#15803D]',
  },
  achievement: {
    label: 'Thành tích',
    icon: Award,
    iconBg: 'bg-[#FFFBEB]',
    iconColor: 'text-[#B45309]',
  },
  system: {
    label: 'Hệ thống',
    icon: Bell,
    iconBg: 'bg-[#F1F5F9]',
    iconColor: 'text-[var(--color-stone)]',
  },
};

function getTimeGroupLabel(isoString: string): 'Hôm nay' |'Hôm qua' |'7 ngày gần đây' |'Trước đó' {
  const date = new Date(isoString);
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const startOfYesterday = startOfToday - 24 * 60 * 60 * 1000;
  const startOfLast7Days = startOfToday - 7 * 24 * 60 * 60 * 1000;
  const ts = date.getTime();

  if (ts >= startOfToday) return 'Hôm nay';
  if (ts >= startOfYesterday) return 'Hôm qua';
  if (ts >= startOfLast7Days) return '7 ngày gần đây';
  return 'Trước đó';
}

export function NotificationsPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAsUnread,
    markAllAsRead,
    deleteNotification,
    refresh,
  } = useNotifications();

  const [activeFilter, setActiveFilter] = useState<FilterTab>('all');
  const [search, setSearch] = useState('');
  const [sortOrder, setSortOrder] = useState<SortOrder>('newest');
  const [visibleCount, setVisibleCount] = useState(PAGE_STEP);

  const totalCount = notifications.length;
  const readCount = totalCount - unreadCount;

  const unreadByCategory = useMemo(() => {
    const counts: Record<NotificationCategory, number> = {
      learning: 0,
      exercise: 0,
      achievement: 0,
      system: 0,
    };
    for (const item of notifications) {
      if (!item.isRead) {
        counts[item.category] += 1;
      }
    }
    return counts;
  }, [notifications]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const filtered = notifications.filter((item) => {
      if (activeFilter === 'unread' && item.isRead) return false;
      if (
        activeFilter !== 'all' &&
        activeFilter !== 'unread' &&
        item.category !== activeFilter
      ) {
        return false;
      }
      if (
        q &&
        !item.title.toLowerCase().includes(q) &&
        !item.summary.toLowerCase().includes(q)
      ) {
        return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      return sortOrder === 'newest' ? diff : -diff;
    });
  }, [notifications, activeFilter, search, sortOrder]);

  const visibleItems = filteredAndSorted.slice(0, visibleCount);
  const hasMore = visibleItems.length < filteredAndSorted.length;
  const hasActiveFilter = activeFilter !== 'all' || Boolean(search.trim());

  const groupedItems = useMemo(() => {
    const groups: Array<{ label: string; items: NotificationItem[] }> = [];
    for (const item of visibleItems) {
      const label = getTimeGroupLabel(item.createdAt);
      const last = groups[groups.length - 1];
      if (last && last.label === label) {
        last.items.push(item);
      } else {
        groups.push({ label, items: [item] });
      }
    }
    return groups;
  }, [visibleItems]);

  const handleOpenNotification = (item: NotificationItem) => {
    if (!item.isRead) {
      markAsRead(item.id);
    }
    if (item.to) {
      navigate(item.to);
    }
  };

  const handleMarkAllRead = () => {
    markAllAsRead();
    showToast('Đã đánh dấu tất cả thông báo là đã đọc.', 'success');
  };

  const handleResetFilters = () => {
    setActiveFilter('all');
    setSearch('');
    setVisibleCount(PAGE_STEP);
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={refresh} />;

  const filterChips: Array<{ key: FilterTab; label: string; badge?: number }> = [
    { key: 'all', label: 'Tất cả' },
    { key: 'unread', label: 'Chưa đọc', badge: unreadCount },
    { key: 'learning', label: 'Học tập', badge: unreadByCategory.learning },
    { key: 'exercise', label: 'Bài tập', badge: unreadByCategory.exercise },
    { key: 'achievement', label: 'Thành tích', badge: unreadByCategory.achievement },
    { key: 'system', label: 'Hệ thống', badge: unreadByCategory.system },
  ];

  return (
    <div className="max-w-4xl mx-auto space-y-6 pb-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Thông báo' },
        ]}
      />

      {/* Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
        <div className="space-y-1.5">
          <span className="inline-block text-[11.5px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
            Hoạt động & cập nhật
          </span>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[var(--color-ink)] leading-tight uppercase">
            Trung tâm thông báo
          </h1>
          <p className="text-[14px] text-[var(--color-stone)]">
            Cập nhật những hoạt động mới nhất về khóa học, bài tập, thành tích và hệ thống trên CodeLearn.
          </p>
        </div>

        <Button
          variant="outline"
          size="sm"
          leftIcon={<CheckCheck className="h-4 w-4" />}
          disabled={unreadCount === 0}
          onClick={handleMarkAllRead}
          className="shrink-0"
        >
          Đánh dấu tất cả đã đọc
        </Button>
      </header>

      {/* Compact Stats Strip */}
      <section
        aria-label="Thống kê thông báo"
        className="grid grid-cols-3 gap-3"
      >
        <div className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-3">
          <p className="text-[12px] text-[var(--color-muted)]">Tổng thông báo</p>
          <p className="text-[20px] font-bold text-[var(--color-ink)] tabular-nums mt-0.5">{totalCount}</p>
        </div>
        <div className="rounded-[10px] border border-[var(--color-hairline)] bg-[#FAF8FF] dark:bg-[#241747] px-4 py-3">
          <p className="text-[12px] text-[#6D28D9] dark:text-[#C4B5FD] font-medium">Chưa đọc</p>
          <p className="text-[20px] font-bold text-[#6D28D9] dark:text-[#C4B5FD] tabular-nums mt-0.5">{unreadCount}</p>
        </div>
        <div className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-3">
          <p className="text-[12px] text-[var(--color-muted)]">Đã đọc</p>
          <p className="text-[20px] font-bold text-[var(--color-ink)] tabular-nums mt-0.5">{readCount}</p>
        </div>
      </section>

      {/* Filter & Sort Panel */}
      <section
        aria-label="Bộ lọc và sắp xếp thông báo"
        className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 space-y-3.5"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setVisibleCount(PAGE_STEP);
            }}
            placeholder="Tìm kiếm thông báo..."
            className="flex-1"
          />
          <Select
            value={sortOrder}
            onChange={(e) => setSortOrder(e.target.value as SortOrder)}
            options={[
              { value: 'newest', label: 'Mới nhất trước' },
              { value: 'oldest', label: 'Cũ nhất trước' },
            ]}
            className="sm:w-44"
            aria-label="Sắp xếp theo thời gian"
          />
        </div>

        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[var(--color-hairline-soft)]">
          <div className="flex flex-1 min-w-0 items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            {filterChips.map((chip) => {
              const isActive = activeFilter === chip.key;
              return (
                <button
                  key={chip.key}
                  type="button"
                  onClick={() => {
                    setActiveFilter(chip.key);
                    setVisibleCount(PAGE_STEP);
                  }}
                  className={cn(
'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium border whitespace-nowrap transition-colors shrink-0',
                    isActive
                      ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                      : 'bg-[var(--color-surface-soft)] text-[var(--color-ink-secondary)] border-[var(--color-hairline)] hover:bg-[#F5F3FF] hover:border-[#DDD6FE] hover:text-[#6D28D9] dark:text-[#C4B5FD]'
                  )}
                >
                  <span>{chip.label}</span>
                  {chip.badge != null && chip.badge > 0 && (
                    <span
                      className={cn(
'inline-flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[10.5px] font-semibold tabular-nums',
                        isActive
                          ? 'bg-[var(--color-surface)]/20 text-white'
                          : 'bg-[#EDE9FE] text-[#6D28D9] dark:text-[#C4B5FD]'
                      )}
                    >
                      {chip.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {hasActiveFilter && (
            <button
              type="button"
              onClick={handleResetFilters}
              className="hidden sm:inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--color-muted)] hover:text-[#6D28D9] dark:text-[#C4B5FD] whitespace-nowrap transition-colors shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </button>
          )}
        </div>
      </section>

      {/* Notification List */}
      {totalCount === 0 ? (
        <EmptyState
          title="Bạn chưa có thông báo nào"
          description="Khi có cập nhật mới về khóa học, kết quả chấm bài hoặc thành tích, thông báo sẽ xuất hiện tại đây."
        />
      ) : filteredAndSorted.length === 0 ? (
        <EmptyState
          title="Không có thông báo phù hợp"
          description="Không tìm thấy thông báo nào khớp với bộ lọc hoặc từ khóa hiện tại."
          action={
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Xem tất cả thông báo
            </Button>
          }
        />
      ) : (
        <div className="space-y-5">
          {groupedItems.map((group) => (
            <section key={group.label} className="space-y-2">
              <h2 className="text-[12px] font-semibold uppercase tracking-wider text-[var(--color-muted)] px-1">
                {group.label}
              </h2>
              <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] divide-y divide-[var(--color-hairline-soft)] overflow-hidden">
                {group.items.map((item) => {
                  const meta = CATEGORY_META[item.category];
                  const Icon = meta.icon;
                  return (
                    <div
                      key={item.id}
                      className={cn(
'flex items-start gap-3.5 px-4 sm:px-5 py-4 transition-colors',
                        !item.isRead ? 'bg-[#FAF8FF] dark:bg-[#241747]' : 'bg-[var(--color-surface)]',
                        item.to && 'hover:bg-[#F5F3FF]/60'
                      )}
                    >
                      <span
                        className={cn(
'mt-0.5 h-9 w-9 rounded-[9px] flex items-center justify-center shrink-0',
                          meta.iconBg,
                          meta.iconColor
                        )}
                      >
                        <Icon className="h-4 w-4" />
                      </span>

                      <button
                        type="button"
                        onClick={() => handleOpenNotification(item)}
                        className={cn(
'flex-1 min-w-0 text-left space-y-1',
                          item.to ? 'cursor-pointer' : 'cursor-default'
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {!item.isRead && (
                            <span
                              className="h-2 w-2 rounded-full bg-[#6D28D9] shrink-0"
                              aria-label="Chưa đọc"
                            />
                          )}
                          <p
                            className={cn(
'text-[14px] leading-snug text-[var(--color-ink)]',
                              !item.isRead ? 'font-semibold' : 'font-medium'
                            )}
                          >
                            {item.title}
                          </p>
                        </div>

                        <p className="text-[13px] text-[var(--color-stone)] leading-relaxed">
                          {item.summary}
                        </p>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5 text-[11.5px] text-[var(--color-muted)]">
                          <span className="inline-flex items-center rounded-[5px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-1.5 py-0.5 font-medium text-[var(--color-stone)]">
                            {meta.label}
                          </span>
                          <span aria-hidden="true">•</span>
                          <time dateTime={item.createdAt} title={formatDateTime(item.createdAt)}>
                            {formatRelativeTime(item.createdAt)}
                          </time>
                        </div>
                      </button>

                      <div className="flex items-center gap-1 shrink-0">
                        <button
                          type="button"
                          onClick={() =>
                            item.isRead ? markAsUnread(item.id) : markAsRead(item.id)
                          }
                          title={item.isRead ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
                          aria-label={item.isRead ? 'Đánh dấu chưa đọc' : 'Đánh dấu đã đọc'}
                          className="h-8 w-8 rounded-[7px] flex items-center justify-center text-[var(--color-muted)] hover:text-[#6D28D9] dark:text-[#C4B5FD] hover:bg-[#F5F3FF] transition-colors"
                        >
                          {item.isRead ? (
                            <Mail className="h-4 w-4" />
                          ) : (
                            <Check className="h-4 w-4" />
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            deleteNotification(item.id);
                            showToast('Đã xóa thông báo.', 'info');
                          }}
                          title="Xóa thông báo"
                          aria-label="Xóa thông báo"
                          className="h-8 w-8 rounded-[7px] flex items-center justify-center text-[var(--color-muted)] hover:text-[#DC2626] hover:bg-[#FEF2F2] transition-colors"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}

          {hasMore && (
            <div className="flex justify-center pt-1">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setVisibleCount((prev) => prev + PAGE_STEP)}
              >
                Xem thêm thông báo ({filteredAndSorted.length - visibleItems.length} còn lại)
              </Button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
