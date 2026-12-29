import { useEffect, useRef, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BookmarkCheck,
  Clock,
  Layers,
  RotateCcw,
  SlidersHorizontal,
  Star,
  Users,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CategoryThumbnail } from '@/features/client/components/CategoryThumbnail';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { LearningSpaceTabs } from '@/features/client/components/HubNavTabs';
import { learningService, type CourseListItem } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { CardGridSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import {
  COURSE_LEVELS,
  getCourseLevelMeta,
  type Category,
  type CourseLevel,
} from '@/shared/types/learning.types';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { cn } from '@/shared/utils/cn';
import { formatCourseDuration } from '@/shared/utils/format';

type SortKey = 'relevance' | 'newest' | 'title_asc' | 'lessons_desc' | 'rating_desc' | 'duration_desc';
type DurationBucket = 'short' | 'medium' | 'long';

const RATING_FILTER_OPTIONS: Array<{ value: number; label: string }> = [
  { value: 4, label: 'Từ 4 sao trở lên' },
  { value: 3, label: 'Từ 3 sao trở lên' },
  { value: 2, label: 'Từ 2 sao trở lên' },
  { value: 1, label: 'Từ 1 sao trở lên' },
];

const DURATION_FILTER_OPTIONS: Array<{ value: DurationBucket; label: string }> = [
  { value: 'short', label: 'Dưới 1 giờ' },
  { value: 'medium', label: '1 – 3 giờ' },
  { value: 'long', label: 'Trên 3 giờ' },
];

function toggleArrayItem<T>(list: T[], value: T): T[] {
  return list.includes(value) ? list.filter((item) => item !== value) : [...list, value];
}

export function CourseListPage({ enrolledOnly = false }: { enrolledOnly?: boolean }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const debouncedSearch = useDebounce(search, 300);
  const [categoryId, setCategoryId] = useState(searchParams.get('category') ?? '');
  const [selectedLevels, setSelectedLevels] = useState<CourseLevel[]>([]);
  const [selectedRatings, setSelectedRatings] = useState<number[]>([]);
  const [selectedDurations, setSelectedDurations] = useState<DurationBucket[]>([]);
  const [sortBy, setSortBy] = useState<SortKey>(
    (searchParams.get('q') ?? '').trim() ? 'relevance' : 'newest'
  );
  const [page, setPage] = useState(1);
  const [reloadTick, setReloadTick] = useState(0);
  const prevHasSearchRef = useRef(Boolean((searchParams.get('q') ?? '').trim()));
  const PAGE_SIZE = 9;

  const urlQ = searchParams.get('q') ?? '';
  const urlCategory = searchParams.get('category') ?? '';

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryId, selectedLevels, selectedRatings, selectedDurations, sortBy, enrolledOnly]);

  useEffect(() => {
    setSearch(urlQ);
  }, [urlQ]);

  useEffect(() => {
    setCategoryId(urlCategory);
  }, [urlCategory]);

  useEffect(() => {
    const trimmed = debouncedSearch.trim();
    const hasSearch = Boolean(trimmed);

    if (hasSearch && !prevHasSearchRef.current) {
      setSortBy('relevance');
    } else if (!hasSearch && prevHasSearchRef.current && sortBy === 'relevance') {
      setSortBy('newest');
    }
    prevHasSearchRef.current = hasSearch;

    if (trimmed !== urlQ) {
      setSearchParams(
        (prev) => {
          const next = new URLSearchParams(prev);
          if (trimmed) next.set('q', trimmed);
          else next.delete('q');
          return next;
        },
        { replace: true }
      );
    }
  }, [debouncedSearch, urlQ, setSearchParams, sortBy]);

  useEffect(() => {
    let active = true;
    learningService
      .getCategories()
      .then((cats) => {
        if (active) setCategories(cats);
      })
      .catch(() => {
        // Lỗi tải danh mục thì bỏ qua, lỗi gọi API chính của danh sách khóa học sẽ hiển thị nếu mất kết nối.
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (enrolledOnly && !user) return;
    const controller = new AbortController();
    const userId = user?.id ?? '';

    const fetchCourses = async () => {
      setLoading(true);
      setError('');
      try {
        const list = await learningService.getCourses(userId, {
          search: debouncedSearch,
          categoryId,
          enrolledOnly,
          signal: controller.signal,
        });
        if (!controller.signal.aborted) {
          setCourses(list);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.');
        }
      } finally {
        if (!controller.signal.aborted) {
          setLoading(false);
        }
      }
    };

    void fetchCourses();
    return () => controller.abort();
  }, [user?.id, debouncedSearch, categoryId, enrolledOnly, reloadTick]);

  const filteredCourses = courses.filter((course) => {
    if (selectedLevels.length > 0 && !selectedLevels.includes(course.level)) {
      return false;
    }
    if (selectedRatings.length > 0) {
      const minStar = Math.min(...selectedRatings);
      if (course.averageRating == null || course.averageRating < minStar) return false;
    }
    if (selectedDurations.length > 0) {
      const mins = course.totalDurationMinutes;
      if (mins <= 0) return false;
      const matchesAny = selectedDurations.some((bucket) => {
        if (bucket === 'short') return mins < 60;
        if (bucket === 'medium') return mins >= 60 && mins <= 180;
        return mins > 180;
      });
      if (!matchesAny) return false;
    }
    return true;
  });

  const sortedCourses =
    sortBy === 'relevance'
      ? filteredCourses
      : [...filteredCourses].sort((a, b) => {
          if (sortBy === 'title_asc') return a.title.localeCompare(b.title, 'vi');
          if (sortBy === 'lessons_desc') return b.lessonCount - a.lessonCount;
          if (sortBy === 'rating_desc') return (b.averageRating ?? 0) - (a.averageRating ?? 0);
          if (sortBy === 'duration_desc') return b.totalDurationMinutes - a.totalDurationMinutes;
          return b.createdAt.localeCompare(a.createdAt);
        });

  const hasActiveFilters = Boolean(
    search.trim() ||
      categoryId ||
      selectedLevels.length > 0 ||
      selectedRatings.length > 0 ||
      selectedDurations.length > 0
  );

  const spotlightCourse =
    !enrolledOnly && !hasActiveFilters && sortedCourses.length > 0
      ? sortedCourses[0]
      : null;

  const handleSelectCategory = (id: string) => {
    setCategoryId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('category', id);
    else next.delete('category');
    setSearchParams(next);
  };

  const handleResetFilters = () => {
    setSearch('');
    setCategoryId('');
    setSelectedLevels([]);
    setSelectedRatings([]);
    setSelectedDurations([]);
    if (sortBy === 'relevance') setSortBy('newest');
    setSearchParams(
      (prev) => {
        const next = new URLSearchParams(prev);
        next.delete('q');
        next.delete('category');
        return next;
      },
      { replace: true }
    );
  };

  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: enrolledOnly ? 'Khóa học của tôi' : 'Khóa học' },
        ]}
      />

      {enrolledOnly && <LearningSpaceTabs />}

      {/* Catalog Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-block text-[11.5px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
            {enrolledOnly ? 'Tiến độ cá nhân' : 'Thư viện khóa học'}
          </span>
          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-tight text-[var(--color-ink)] leading-tight uppercase">
            {enrolledOnly ? 'Khóa học của tôi' : 'Khám phá khóa học lập trình'}
          </h1>
          <p className="text-[14.5px] text-[var(--color-stone)] leading-relaxed">
            {enrolledOnly
              ? 'Tiếp tục các khóa học bạn đã đăng ký và theo dõi tỷ lệ hoàn thành từng chương.'
              : 'Lộ trình học lập trình bài bản theo danh mục, kết hợp bài giảng lý thuyết và thực hành trực tiếp.'}
          </p>
          {!loading && !error && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[12.5px] text-[var(--color-muted)]">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                <strong className="font-semibold text-[var(--color-ink)]">{sortedCourses.length}</strong> khóa học
              </span>
              {categories.length > 0 && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                    <strong className="font-semibold text-[var(--color-ink)]">{categories.length}</strong> chủ đề
                  </span>
                </>
              )}
            </div>
          )}
        </div>

        <div className="shrink-0">
          {enrolledOnly ? (
            <Link to={ROUTES.CLIENT.COURSES}>
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                Khám phá thêm khóa học
              </Button>
            </Link>
          ) : (
            <Link to={ROUTES.CLIENT.MY_COURSES}>
              <Button variant="outline" size="sm" leftIcon={<BookmarkCheck className="h-4 w-4" />}>
                Khóa học của tôi
              </Button>
            </Link>
          )}
        </div>
      </header>

      {/* Featured Course Banner (60% content / 40% visual) */}
      {spotlightCourse && (
        <section
          aria-label="Khóa học tiêu biểu"
          className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">Khóa học tiêu biểu</Badge>
                <span className="text-[12.5px] font-medium text-[var(--color-muted)]">
                  {spotlightCourse.categoryName}
                </span>
                <span className="inline-flex items-center rounded-[5px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-1.5 py-0.5 text-[11px] text-[var(--color-muted)]">
                  {spotlightCourse.code}
                </span>
              </div>

              <h2 className="text-[21px] sm:text-[24px] font-bold text-[var(--color-ink)] tracking-tight leading-snug">
                {spotlightCourse.title}
              </h2>

              {spotlightCourse.description && (
                <p className="text-[14px] text-[var(--color-stone)] leading-relaxed line-clamp-3">
                  {spotlightCourse.description}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[var(--color-stone)] pt-3 border-t border-[var(--color-hairline-soft)]">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD]" />
                  {spotlightCourse.chapterCount} chương
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD]" />
                  {spotlightCourse.lessonCount} bài học
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD]" />
                  {getCourseLevelMeta(spotlightCourse.level).label}
                </span>
              </div>

              <div>
                <Link to={ROUTES.CLIENT.COURSE_DETAIL(spotlightCourse.id)}>
                  <Button rightIcon={<ArrowRight className="h-4 w-4" />}>
                    {spotlightCourse.isEnrolled ? 'Tiếp tục học' : 'Xem chi tiết khóa học'}
                  </Button>
                </Link>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[var(--color-hairline)] flex flex-col">
            <CourseIllustration
              categoryCode={spotlightCourse.categoryCode}
              thumbnailUrl={spotlightCourse.thumbnailUrl}
              title={spotlightCourse.title}
              inset={false}
              className="h-48 lg:h-full border-b-0 flex-1"
            />
          </div>
        </section>
      )}

      {/* Two-Tier Search & Filter Controls */}
      <section
        aria-label="Tìm kiếm và lọc khóa học"
        className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 space-y-3.5"
      >
        {/* Tier 1: Search & Sort */}
        <div className="flex flex-col sm:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Tìm kiếm khóa học theo tên hoặc mô tả..."
            className="flex-1"
          />
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            options={[
              ...(search.trim() ? [{ value: 'relevance', label: 'Phù hợp nhất' }] : []),
              { value: 'newest', label: 'Mới nhất' },
              { value: 'title_asc', label: 'Tên A → Z' },
              { value: 'lessons_desc', label: 'Nhiều bài học nhất' },
              { value: 'rating_desc', label: 'Đánh giá cao nhất' },
              { value: 'duration_desc', label: 'Thời lượng dài nhất' },
            ]}
            className="sm:w-52"
            aria-label="Sắp xếp khóa học"
          />
        </div>

        {/* Tier 2: Category Chips */}
        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[var(--color-hairline-soft)]">
          <div className="flex flex-1 min-w-0 items-center gap-2 overflow-x-auto pb-1 scrollbar-none sm:flex-wrap sm:overflow-visible">
            <button
              type="button"
              onClick={() => handleSelectCategory('')}
              className={cn(
'px-3 py-1.5 rounded-full text-[13px] font-medium border whitespace-nowrap transition-colors shrink-0',
                categoryId === ''
                  ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                  : 'bg-[var(--color-surface-soft)] text-[var(--color-ink-secondary)] border-[var(--color-hairline)] hover:bg-[#F5F3FF] hover:border-[#DDD6FE] hover:text-[#6D28D9] dark:text-[#C4B5FD]'
              )}
            >
              Tất cả danh mục
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                type="button"
                onClick={() => handleSelectCategory(cat.id)}
                className={cn(
                  'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-medium border whitespace-nowrap transition-colors shrink-0',
                  categoryId === cat.id
                    ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                    : 'bg-[var(--color-surface-soft)] text-[var(--color-ink-secondary)] border-[var(--color-hairline)] hover:bg-[#F5F3FF] hover:border-[#DDD6FE] hover:text-[#6D28D9] dark:text-[#C4B5FD]'
                )}
              >
                <CategoryThumbnail
                  name={cat.name}
                  variant="chip"
                />
                <span>{cat.name}</span>
              </button>
            ))}
          </div>

          {hasActiveFilters && (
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

      {/* Mobile Filter Toggle */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <Button
          variant="outline"
          size="sm"
          leftIcon={<SlidersHorizontal className="h-4 w-4" />}
          onClick={() => setMobileFilterOpen((prev) => !prev)}
        >
          {mobileFilterOpen ? 'Ẩn bộ lọc chi tiết' : 'Bộ lọc chi tiết'}
          {selectedLevels.length + selectedRatings.length + selectedDurations.length > 0 &&
            ` (${selectedLevels.length + selectedRatings.length + selectedDurations.length})`}
        </Button>
        {hasActiveFilters && (
          <button
            type="button"
            onClick={handleResetFilters}
            className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6D28D9] dark:text-[#C4B5FD]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            Đặt lại
          </button>
        )}
      </div>

      {/* Main Layout: Left Sidebar Filters + Right Course Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <aside
          aria-label="Bộ lọc chi tiết"
          className={cn(
            'lg:col-span-3 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 space-y-5 lg:sticky lg:top-20',
            !mobileFilterOpen && 'hidden lg:block'
          )}
        >
          <div className="flex items-center justify-between pb-3 border-b border-[var(--color-hairline-soft)]">
            <span className="inline-flex items-center gap-2 text-[14px] font-semibold text-[var(--color-ink)]">
              <SlidersHorizontal className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD]" />
              Bộ lọc
            </span>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-[12px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline"
              >
                <RotateCcw className="h-3 w-3" />
                Đặt lại
              </button>
            )}
          </div>

          {/* Cấp độ */}
          <div className="space-y-2.5">
            <h3 className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Cấp độ
            </h3>
            <div className="space-y-2">
              {COURSE_LEVELS.map((item) => {
                const checked = selectedLevels.includes(item.value);
                return (
                  <label
                    key={item.value}
                    className="flex items-center gap-2.5 px-2 py-1 rounded-[8px] text-[13.5px] text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)] cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedLevels((prev) => toggleArrayItem(prev, item.value))
                      }
                      className="h-4 w-4 rounded-[4px] border border-[#CBD5E1] accent-[#6D28D9] cursor-pointer"
                    />
                    <span className={cn(checked && 'font-medium text-[#6D28D9] dark:text-[#C4B5FD]')}>
                      {item.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Đánh giá */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--color-hairline-soft)]">
            <h3 className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Đánh giá
            </h3>
            <div className="space-y-2">
              {RATING_FILTER_OPTIONS.map((opt) => {
                const checked = selectedRatings.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 px-2 py-1 rounded-[8px] text-[13.5px] text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)] cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedRatings((prev) => toggleArrayItem(prev, opt.value))
                      }
                      className="h-4 w-4 rounded-[4px] border border-[#CBD5E1] accent-[#6D28D9] cursor-pointer"
                    />
                    <Star className="h-3.5 w-3.5 text-[#F59E0B] fill-[#F59E0B] shrink-0" />
                    <span className={cn(checked && 'font-medium text-[#6D28D9] dark:text-[#C4B5FD]')}>
                      {opt.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>

          {/* Thời lượng */}
          <div className="space-y-2.5 pt-3 border-t border-[var(--color-hairline-soft)]">
            <h3 className="text-[12.5px] font-semibold uppercase tracking-wider text-[var(--color-muted)]">
              Thời lượng
            </h3>
            <div className="space-y-2">
              {DURATION_FILTER_OPTIONS.map((opt) => {
                const checked = selectedDurations.includes(opt.value);
                return (
                  <label
                    key={opt.value}
                    className="flex items-center gap-2.5 px-2 py-1 rounded-[8px] text-[13.5px] text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)] cursor-pointer select-none"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() =>
                        setSelectedDurations((prev) => toggleArrayItem(prev, opt.value))
                      }
                      className="h-4 w-4 rounded-[4px] border border-[#CBD5E1] accent-[#6D28D9] cursor-pointer"
                    />
                    <Clock className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD] shrink-0" />
                    <span className={cn(checked && 'font-medium text-[#6D28D9] dark:text-[#C4B5FD]')}>
                      {opt.label}
                    </span>
                  </label>
                );
              })}
            </div>
          </div>
        </aside>

        <div className="lg:col-span-9 min-w-0 space-y-5">
          {/* Course Grid & Data States */}
          {loading ? (
            <CardGridSkeleton count={6} />
          ) : error ? (
            <ErrorState message={error} onRetry={() => setReloadTick((n) => n + 1)} />
          ) : sortedCourses.length === 0 ? (
            <EmptyState
              title={
                enrolledOnly
                  ? 'Bạn chưa đăng ký khóa học nào'
                  : hasActiveFilters
                    ? 'Không tìm thấy khóa học phù hợp'
                    : 'Thư viện hiện chưa có khóa học nào'
              }
              description={
                enrolledOnly
                  ? 'Hãy khám phá thư viện khóa học và đăng ký khóa học đầu tiên của bạn.'
                  : hasActiveFilters
                    ? 'Không có khóa học nào khớp với từ khóa hoặc bộ lọc hiện tại. Hãy thử thay đổi tiêu chí tìm kiếm.'
                    : 'Các khóa học đang được cập nhật. Vui lòng quay lại sau.'
              }
              action={
                enrolledOnly ? (
                  <Link to={ROUTES.CLIENT.COURSES}>
                    <Button size="sm">Khám phá khóa học</Button>
                  </Link>
                ) : hasActiveFilters ? (
                  <Button variant="outline" size="sm" onClick={handleResetFilters}>
                    Xóa bộ lọc
                  </Button>
                ) : undefined
              }
            />
          ) : (
            <>
              <section aria-label="Danh sách khóa học" className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-5">
            {sortedCourses
              .slice(
                (Math.min(page, Math.max(1, Math.ceil(sortedCourses.length / PAGE_SIZE))) - 1) * PAGE_SIZE,
                Math.min(page, Math.max(1, Math.ceil(sortedCourses.length / PAGE_SIZE))) * PAGE_SIZE
              )
              .map((course) => {
            const levelMeta = getCourseLevelMeta(course.level);

            return (
              <Link
                key={course.id}
                to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                className="group rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden hover:border-[#C4B5FD] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <CourseIllustration
                  categoryCode={course.categoryCode}
                  thumbnailUrl={course.thumbnailUrl}
                  title={course.title}
                  className="h-32"
                />

                <div className="p-5 flex-1 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] truncate">
                      {course.categoryName}
                    </span>
                    <Badge tone={levelMeta.tone} className="shrink-0">
                      {levelMeta.label}
                    </Badge>
                  </div>

                  <h3 className="text-[16px] font-semibold text-[var(--color-ink)] group-hover:text-[#6D28D9] dark:text-[#C4B5FD] transition-colors leading-snug line-clamp-2">
                    {course.title}
                  </h3>

                  {course.description && (
                    <p className="text-[13.5px] text-[var(--color-stone)] line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  )}

                  <div className="pt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1.5 text-[12px] text-[var(--color-muted)] tabular-nums">
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                      {formatCourseDuration(course.totalDurationMinutes)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Users className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                      {course.enrolledCount.toLocaleString('vi-VN')} học viên
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3.5 w-3.5 text-[#F59E0B] fill-[#F59E0B]" />
                      {course.averageRating != null
                        ? `${course.averageRating.toFixed(1)} (${course.ratingCount})`
                        : 'Mới ra mắt'}
                    </span>
                  </div>
                </div>

                <div className="px-5 py-3.5 border-t border-[var(--color-hairline-soft)] bg-[#FAFAFC]">
                  {course.isEnrolled ? (
                    <ProgressBar
                      value={course.completedLessonsCount}
                      max={Math.max(1, course.lessonCount)}
                      label={`Tiến độ (${course.completedLessonsCount}/${course.lessonCount} bài)`}
                      showPercent
                      size="sm"
                    />
                  ) : (
                    <div className="flex items-center justify-between text-[12.5px] text-[var(--color-muted)]">
                      <span className="inline-flex items-center gap-3">
                        <span className="inline-flex items-center gap-1">
                          <Layers className="h-3.5 w-3.5 text-[#94A3B8]" />
                          {course.chapterCount} chương
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <BookOpen className="h-3.5 w-3.5 text-[#94A3B8]" />
                          {course.lessonCount} bài
                        </span>
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#6D28D9] dark:text-[#C4B5FD] group-hover:translate-x-0.5 transition-transform">
                        Chi tiết
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            );
          })}
          </section>
            <Pagination
              page={Math.min(page, Math.max(1, Math.ceil(sortedCourses.length / PAGE_SIZE)))}
              totalPages={Math.max(1, Math.ceil(sortedCourses.length / PAGE_SIZE))}
              totalItems={sortedCourses.length}
              pageSize={PAGE_SIZE}
              onPageChange={setPage}
            />
          </>
        )}
        </div>
      </div>
    </div>
  );
}
