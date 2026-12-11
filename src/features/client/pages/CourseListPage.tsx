import { useEffect, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  BookmarkCheck,
  Layers,
  RotateCcw,
} from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CategoryThumbnail } from '@/features/client/components/CategoryThumbnail';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { learningService, type CourseListItem } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { CardGridSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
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
import { cn } from '@/shared/utils/cn';

type SortKey = 'newest' |'title_asc' |'lessons_desc';

export function CourseListPage({ enrolledOnly = false }: { enrolledOnly?: boolean }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') ?? '');
  const [level, setLevel] = useState<CourseLevel |''>('');
  const [sortBy, setSortBy] = useState<SortKey>('newest');

  useEffect(() => {
    const qParam = searchParams.get('q');
    const catParam = searchParams.get('category');
    if (qParam !== null) setSearch(qParam);
    if (catParam !== null) setCategoryId(catParam);
  }, [searchParams]);

  const loadData = async () => {
    if (enrolledOnly && !user) return;
    const userId = user?.id ?? '';
    setLoading(true);
    setError('');
    try {
      const [cats, list] = await Promise.all([
        learningService.getCategories(),
        learningService.getCourses(userId, {
          search,
          categoryId,
          level,
          enrolledOnly,
        }),
      ]);
      setCategories(cats);
      setCourses(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id, search, categoryId, level, enrolledOnly]);

  const sortedCourses = [...courses].sort((a, b) => {
    if (sortBy === 'title_asc') return a.title.localeCompare(b.title, 'vi');
    if (sortBy === 'lessons_desc') return b.lessonCount - a.lessonCount;
    return b.createdAt.localeCompare(a.createdAt);
  });

  const hasActiveFilters = Boolean(search.trim() || categoryId || level);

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
    handleSelectCategory('');
    setLevel('');
  };

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: enrolledOnly ? 'Khóa học của tôi' : 'Khóa học' },
        ]}
      />

      {/* Catalog Header */}
      <header className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#E5E7EB]">
        <div className="space-y-2 max-w-2xl">
          <span className="inline-block text-[11.5px] font-semibold uppercase tracking-wider text-[#6D28D9]">
            {enrolledOnly ? 'Tiến độ cá nhân' : 'Thư viện khóa học'}
          </span>
          <h1 className="text-[26px] sm:text-[32px] font-bold tracking-tight text-[#0F172A] leading-tight">
            {enrolledOnly ? 'Khóa học của tôi' : 'Khám phá khóa học lập trình'}
          </h1>
          <p className="text-[14.5px] text-[#475569] leading-relaxed">
            {enrolledOnly
              ? 'Tiếp tục các khóa học bạn đã đăng ký và theo dõi tỷ lệ hoàn thành từng chương.'
              : 'Lộ trình học lập trình bài bản theo danh mục, kết hợp bài giảng lý thuyết và thực hành trực tiếp.'}
          </p>
          {!loading && !error && (
            <div className="flex flex-wrap items-center gap-3 pt-1 text-[12.5px] text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5 text-[#6D28D9]" />
                <strong className="font-semibold text-[#0F172A]">{sortedCourses.length}</strong> khóa học
              </span>
              {categories.length > 0 && (
                <>
                  <span aria-hidden="true">•</span>
                  <span className="inline-flex items-center gap-1.5">
                    <Layers className="h-3.5 w-3.5 text-[#6D28D9]" />
                    <strong className="font-semibold text-[#0F172A]">{categories.length}</strong> chủ đề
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
          className="rounded-[12px] border border-[#E5E1EF] bg-white overflow-hidden grid grid-cols-1 lg:grid-cols-12"
        >
          <div className="lg:col-span-7 p-6 sm:p-7 flex flex-col justify-between gap-5">
            <div className="space-y-3">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">Khóa học tiêu biểu</Badge>
                <span className="text-[12.5px] font-medium text-[#64748B]">
                  {spotlightCourse.categoryName}
                </span>
                <span className="inline-flex items-center rounded-[5px] border border-[#E5E7EB] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] text-[#64748B]">
                  {spotlightCourse.code}
                </span>
              </div>

              <h2 className="text-[21px] sm:text-[24px] font-bold text-[#0F172A] tracking-tight leading-snug">
                {spotlightCourse.title}
              </h2>

              {spotlightCourse.description && (
                <p className="text-[14px] text-[#475569] leading-relaxed line-clamp-3">
                  {spotlightCourse.description}
                </p>
              )}
            </div>

            <div className="space-y-4">
              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[13px] text-[#475569] pt-3 border-t border-[#F1F5F9]">
                <span className="inline-flex items-center gap-1.5">
                  <Layers className="h-4 w-4 text-[#6D28D9]" />
                  {spotlightCourse.chapterCount} chương
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="h-4 w-4 text-[#6D28D9]" />
                  {spotlightCourse.lessonCount} bài học
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <BarChart3 className="h-4 w-4 text-[#6D28D9]" />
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

          <div className="lg:col-span-5 border-t lg:border-t-0 lg:border-l border-[#E5E7EB] flex flex-col">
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
        className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-3.5"
      >
        {/* Tier 1: Search, Level & Sort */}
        <div className="flex flex-col md:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Tìm kiếm khóa học theo tên hoặc mô tả..."
            className="flex-1"
          />
          <Select
            value={level}
            onChange={(e) => setLevel(e.target.value as CourseLevel |'')}
            placeholder="Tất cả cấp độ"
            options={COURSE_LEVELS.map((item) => ({ value: item.value, label: item.label }))}
            className="md:w-44"
            aria-label="Lọc theo cấp độ"
          />
          <Select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            options={[
              { value: 'newest', label: 'Mới nhất' },
              { value: 'title_asc', label: 'Tên A → Z' },
              { value: 'lessons_desc', label: 'Nhiều bài học nhất' },
            ]}
            className="md:w-48"
            aria-label="Sắp xếp khóa học"
          />
        </div>

        {/* Tier 2: Category Chips */}
        <div className="flex items-center justify-between gap-3 pt-2.5 border-t border-[#F1F5F9]">
          <div className="flex flex-1 min-w-0 items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
            <button
              type="button"
              onClick={() => handleSelectCategory('')}
              className={cn(
'px-3 py-1.5 rounded-full text-[13px] font-medium border whitespace-nowrap transition-colors shrink-0',
                categoryId === ''
                  ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                  : 'bg-[#F8FAFC] text-[#334155] border-[#E5E7EB] hover:bg-[#F5F3FF] hover:border-[#DDD6FE] hover:text-[#6D28D9]'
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
                    : 'bg-[#F8FAFC] text-[#334155] border-[#E5E7EB] hover:bg-[#F5F3FF] hover:border-[#DDD6FE] hover:text-[#6D28D9]'
                )}
              >
                <CategoryThumbnail
                  thumbnailUrl={cat.thumbnailUrl}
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
              className="hidden sm:inline-flex items-center gap-1 text-[12.5px] font-medium text-[#64748B] hover:text-[#6D28D9] whitespace-nowrap transition-colors shrink-0"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Đặt lại
            </button>
          )}
        </div>
      </section>

      {/* Course Grid & Data States */}
      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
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
        <section aria-label="Danh sách khóa học" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedCourses.map((course) => {
            const levelMeta = getCourseLevelMeta(course.level);

            return (
              <Link
                key={course.id}
                to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                className="group rounded-[12px] border border-[#E5E7EB] bg-white overflow-hidden hover:border-[#C4B5FD] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col"
              >
                <CourseIllustration
                  categoryCode={course.categoryCode}
                  thumbnailUrl={course.thumbnailUrl}
                  title={course.title}
                  className="h-32"
                />

                <div className="p-5 flex-1 flex flex-col gap-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[12px] font-medium text-[#6D28D9] truncate">
                      {course.categoryName}
                    </span>
                    <Badge tone={levelMeta.tone} className="shrink-0">
                      {levelMeta.label}
                    </Badge>
                  </div>

                  <h3 className="text-[16px] font-semibold text-[#0F172A] group-hover:text-[#6D28D9] transition-colors leading-snug line-clamp-2">
                    {course.title}
                  </h3>

                  {course.description && (
                    <p className="text-[13.5px] text-[#475569] line-clamp-2 leading-relaxed">
                      {course.description}
                    </p>
                  )}
                </div>

                <div className="px-5 py-3.5 border-t border-[#F1F5F9] bg-[#FAFAFC]">
                  {course.isEnrolled ? (
                    <ProgressBar
                      value={course.completedLessonsCount}
                      max={Math.max(1, course.lessonCount)}
                      label={`Tiến độ (${course.completedLessonsCount}/${course.lessonCount} bài)`}
                      showPercent
                      size="sm"
                    />
                  ) : (
                    <div className="flex items-center justify-between text-[12.5px] text-[#64748B]">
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
                      <span className="inline-flex items-center gap-1 font-medium text-[#6D28D9] group-hover:translate-x-0.5 transition-transform">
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
      )}
    </div>
  );
}
