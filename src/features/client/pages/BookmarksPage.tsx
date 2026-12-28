import { useCallback, useEffect, useMemo, useState } from 'react';
import { Bookmark, Search } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { MyLibraryTabs } from '@/features/client/components/HubNavTabs';
import { SavedContentRow } from '@/features/client/components/SavedContentRow';
import {
  bookmarkService,
  type BookmarkItem,
  type BookmarkTargetType,
} from '@/services';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { cn } from '@/shared/utils/cn';

type FilterTab = 'all' | BookmarkTargetType;
type SortOption = 'newest' | 'oldest' | 'title_asc' | 'title_desc';

const SORT_OPTIONS: Array<{ value: SortOption; label: string }> = [
  { value: 'newest', label: 'Mới lưu nhất' },
  { value: 'oldest', label: 'Cũ nhất' },
  { value: 'title_asc', label: 'Tên A – Z' },
  { value: 'title_desc', label: 'Tên Z – A' },
];

function normalizeSearchText(text: string): string {
  return text
    .trim()
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

function BookmarksSkeleton() {
  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12 animate-pulse">
      <div className="h-4 w-36 rounded bg-[#E2E8F0] dark:bg-[#362666]" />
      <div className="space-y-2 pb-4 border-b border-[#E2E8F0] dark:border-[#362666]">
        <div className="h-7 w-52 rounded bg-[#E2E8F0] dark:bg-[#362666]" />
        <div className="h-4 w-80 max-w-full rounded bg-[#F1F5F9] dark:bg-[#241747]" />
      </div>
      <div className="flex flex-col sm:flex-row gap-3 justify-between">
        <div className="h-9 w-full sm:w-72 rounded-[6px] bg-[#E2E8F0] dark:bg-[#362666]" />
        <div className="h-9 w-full sm:w-44 rounded-[6px] bg-[#E2E8F0] dark:bg-[#362666]" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="rounded-[10px] border border-[#E2E8F0] dark:border-[#362666] p-4 space-y-3"
          >
            <div className="h-3.5 w-20 rounded bg-[#E2E8F0] dark:bg-[#362666]" />
            <div className="h-5 w-4/5 rounded bg-[#E2E8F0] dark:bg-[#362666]" />
            <div className="h-3.5 w-1/2 rounded bg-[#F1F5F9] dark:bg-[#241747]" />
            <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#362666] flex justify-between">
              <div className="h-3.5 w-24 rounded bg-[#F1F5F9] dark:bg-[#241747]" />
              <div className="h-3.5 w-20 rounded bg-[#E2E8F0] dark:bg-[#362666]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function BookmarksPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<BookmarkItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [activeTab, setActiveTab] = useState<FilterTab>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [removeTarget, setRemoveTarget] = useState<BookmarkItem | null>(null);
  const [removing, setRemoving] = useState(false);

  const loadBookmarks = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await bookmarkService.getBookmarks();
      setItems(
        data.filter((x) => x.targetType === 'Lesson' || x.targetType === 'Problem')
      );
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Không thể tải danh sách nội dung đã lưu. Vui lòng thử lại.'
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadBookmarks();
  }, [loadBookmarks]);

  const counts = useMemo(
    () => ({
      all: items.length,
      Lesson: items.filter((x) => x.targetType === 'Lesson').length,
      Problem: items.filter((x) => x.targetType === 'Problem').length,
    }),
    [items]
  );

  const filteredAndSorted = useMemo(() => {
    const normalizedTerm = normalizeSearchText(searchQuery);

    const list = items.filter((item) => {
      if (activeTab !== 'all' && item.targetType !== activeTab) {
        return false;
      }
      if (!normalizedTerm) {
        return true;
      }
      const haystack = normalizeSearchText(
        `${item.title} ${item.subtitle ?? ''} ${item.code ?? ''}`
      );
      return haystack.includes(normalizedTerm);
    });

    return [...list].sort((a, b) => {
      switch (sortBy) {
        case 'oldest':
          return new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
        case 'title_asc':
          return a.title.localeCompare(b.title, 'vi');
        case 'title_desc':
          return b.title.localeCompare(a.title, 'vi');
        case 'newest':
        default:
          return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      }
    });
  }, [items, activeTab, searchQuery, sortBy]);

  const handleConfirmRemove = async () => {
    if (!removeTarget || removing) return;
    const target = removeTarget;
    setRemoving(true);
    try {
      await bookmarkService.toggleBookmark(target.targetType, target.targetId);
      setItems((prev) =>
        prev.filter((x) => !(x.targetType === target.targetType && x.targetId === target.targetId))
      );
      setRemoveTarget(null);
      showToast(`Đã bỏ lưu "${target.title}".`, 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể bỏ lưu mục này.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  const handleResetFilters = () => {
    setActiveTab('all');
    setSearchQuery('');
  };

  if (loading) return <BookmarksSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadBookmarks} />;

  const tabs: Array<{ key: FilterTab; label: string; count: number }> = [
    { key: 'all', label: 'Tất cả', count: counts.all },
    { key: 'Lesson', label: 'Bài học', count: counts.Lesson },
    { key: 'Problem', label: 'Bài tập', count: counts.Problem },
  ];

  const hasActiveFilter = activeTab !== 'all' || searchQuery.trim().length > 0;

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Thư viện của tôi' },
        ]}
      />

      <MyLibraryTabs />

      {/* Header gọn gàng: tiêu đề, mô tả và tổng số lượng */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-2 pb-4 border-b border-[#DDE1EA] dark:border-[#362666]">
        <div className="space-y-1">
          <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#20243A] dark:text-[#F8FAFC] leading-tight">
            Danh sách đã lưu
          </h1>
          <p className="text-[14px] text-[#475569] dark:text-[#CBD5E1]">
            Tập hợp những bài học và bài tập bạn muốn xem lại.
          </p>
        </div>
        <p className="text-[13px] font-medium text-[#475569] dark:text-[#CBD5E1] tabular-nums shrink-0">
          Tổng cộng{' '}
          <strong className="font-bold text-[#20243A] dark:text-[#F8FAFC]">
            {items.length}
          </strong>{' '}
          mục đã lưu
        </p>
      </header>

      {items.length === 0 ? (
        <EmptyState
          icon={<Bookmark className="h-5 w-5 text-[#64748B]" />}
          title="Bạn chưa lưu nội dung nào"
          description="Nhấn nút Lưu yêu thích tại trang bài học hoặc bài tập lập trình để lưu lại xem sau."
          action={
            <Link to={ROUTES.CLIENT.COURSES}>
              <Button variant="outline" size="sm">
                Khám phá khóa học
              </Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Thanh công cụ: Tìm kiếm, Sắp xếp và Bộ lọc loại nội dung */}
          <section aria-label="Tìm kiếm và lọc nội dung đã lưu" className="space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <SearchInput
                value={searchQuery}
                onChange={setSearchQuery}
                placeholder="Tìm theo tên bài học, tên khóa học, bài tập hoặc mã..."
                ariaLabel="Tìm kiếm trong danh sách đã lưu"
                className="sm:max-w-md border-[#CBD5E1] dark:border-[#4C3885] bg-white focus:border-[#6558C8]"
              />
              <div className="w-full sm:w-44 shrink-0">
                <Select
                  aria-label="Sắp xếp danh sách đã lưu"
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortOption)}
                  options={SORT_OPTIONS}
                  className="[&_select]:border-[#CBD5E1] dark:[&_select]:border-[#4C3885] [&_select]:font-medium [&_select]:text-[#20243A]"
                />
              </div>
            </div>

            <div
              role="tablist"
              aria-label="Lọc theo loại nội dung"
              className="flex items-center gap-2 overflow-x-auto overflow-y-hidden scrollbar-none border-b border-[#DDE1EA] dark:border-[#362666]"
            >
              {tabs.map((tab) => {
                const active = activeTab === tab.key;
                return (
                  <button
                    key={tab.key}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => setActiveTab(tab.key)}
                    className={cn(
                      'shrink-0 inline-flex items-center gap-1.5 border-b-2 px-3 py-2.5 text-[13.5px] transition-colors cursor-pointer whitespace-nowrap -mb-px',
                      active
                        ? 'border-[#6558C8] font-semibold text-[#6558C8] dark:border-[#A78BFA] dark:text-[#E9D5FF]'
                        : 'border-transparent font-medium text-[#475569] dark:text-[#CBD5E1] hover:text-[#20243A] dark:hover:text-white'
                    )}
                  >
                    <span>{tab.label}</span>
                    <span
                      className={cn(
                        'inline-flex h-5 min-w-5 items-center justify-center rounded-full px-1.5 text-[11px] font-semibold tabular-nums',
                        active
                          ? 'bg-[#EDE9FE] text-[#6558C8] dark:bg-[#2E1F59] dark:text-[#E9D5FF]'
                          : 'bg-[#E2E8F0]/70 text-[#475569] dark:bg-[#241747] dark:text-[#CBD5E1]'
                      )}
                    >
                      {tab.count}
                    </span>
                  </button>
                );
              })}
            </div>
          </section>

          {filteredAndSorted.length === 0 ? (
            <EmptyState
              icon={<Search className="h-5 w-5 text-[#64748B]" />}
              title="Không tìm thấy nội dung phù hợp"
              description="Thử xóa từ khóa tìm kiếm hoặc chuyển sang bộ lọc Tất cả để xem toàn bộ danh sách."
              action={
                hasActiveFilter ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Xóa tìm kiếm & bộ lọc
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {filteredAndSorted.map((item) => (
                <SavedContentRow
                  key={`${item.targetType}:${item.targetId}`}
                  item={item}
                  removing={
                    removing &&
                    removeTarget?.targetType === item.targetType &&
                    removeTarget?.targetId === item.targetId
                  }
                  onRequestRemove={setRemoveTarget}
                />
              ))}
            </div>
          )}
        </>
      )}

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => {
          if (!removing) setRemoveTarget(null);
        }}
        onConfirm={handleConfirmRemove}
        title="Bỏ lưu nội dung?"
        description={
          removeTarget
            ? `Bạn có chắc muốn xóa "${removeTarget.title}" khỏi danh sách đã lưu không?`
            : ''
        }
        confirmLabel="Bỏ lưu"
        cancelLabel="Giữ lại"
        loading={removing}
      />
    </div>
  );
}
