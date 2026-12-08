import { useEffect, useState } from 'react';
import { ArrowRight, BookOpen, Layers } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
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
import type { Category, CourseLevel } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';

const LEVEL_LABELS: Record<CourseLevel, string> = {
  Beginner: 'Cơ bản',
  Intermediate: 'Trung bình',
  Advanced: 'Nâng cao',
};

type SortKey = 'newest' | 'title_asc' | 'lessons_desc';

export function CourseListPage({ enrolledOnly = false }: { enrolledOnly?: boolean }) {
  const { user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();

  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(searchParams.get('q') ?? '');
  const [categoryId, setCategoryId] = useState(searchParams.get('category') ?? '');
  const [level, setLevel] = useState<CourseLevel | ''>('');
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

  const spotlightCourse =
    !enrolledOnly && !search && !categoryId && !level && sortedCourses.length > 0
      ? sortedCourses[0]
      : null;

  const handleSelectCategory = (id: string) => {
    setCategoryId(id);
    const next = new URLSearchParams(searchParams);
    if (id) next.set('category', id);
    else next.delete('category');
    setSearchParams(next);
  };

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: enrolledOnly ? 'Khóa học của tôi' : 'Khóa học' },
        ]}
      />

      {/* Editorial Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-6 border-b border-[#EDEDED]">
        <div className="space-y-1.5 max-w-2xl">
          <span className="text-[12px] font-mono font-medium uppercase tracking-wider text-[#008C6B]">
            {enrolledOnly ? 'Tiến độ cá nhân' : 'Thư viện khóa học'}
          </span>
          <h1 className="text-[28px] font-bold tracking-tight text-[#0A0A0A]">
            {enrolledOnly ? 'Khóa học của tôi' : 'Khám phá khóa học lập trình'}
          </h1>
          <p className="text-[14px] text-[#5A5A5C]">
            {enrolledOnly
              ? 'Tiếp tục các khóa học bạn đã đăng ký và theo dõi tỷ lệ hoàn thành từng chương.'
              : 'Các khóa học được biên soạn theo 7 danh mục chuẩn, kết hợp bài giảng Markdown và bài tập thực hành.'}
          </p>
        </div>
        {enrolledOnly ? (
          <Link to={ROUTES.CLIENT.COURSES}>
            <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
              Khám phá thêm khóa học
            </Button>
          </Link>
        ) : (
          <Link to={ROUTES.CLIENT.MY_COURSES}>
            <Button variant="outline" size="sm">
              Khóa học của tôi
            </Button>
          </Link>
        )}
      </div>

      {/* Spotlight featured course */}
      {spotlightCourse && (
        <div className="rounded-[12px] border border-[#E5E5E5] bg-[#FAFAFA] p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
          <div className="lg:col-span-7 space-y-3">
            <div className="flex items-center gap-2">
              <Badge tone="brand">Khóa học tiêu biểu</Badge>
              <span className="text-[12px] text-[#5A5A5C]">{spotlightCourse.categoryName}</span>
            </div>
            <h2 className="text-[22px] font-semibold text-[#0A0A0A]">{spotlightCourse.title}</h2>
            <p className="text-[14px] text-[#5A5A5C] leading-relaxed">{spotlightCourse.description}</p>
            <div className="flex items-center gap-4 text-[13px] text-[#5A5A5C] pt-1">
              <span>{spotlightCourse.chapterCount} chương</span>
              <span>•</span>
              <span>{spotlightCourse.lessonCount} bài học</span>
              <span>•</span>
              <span>{LEVEL_LABELS[spotlightCourse.level]}</span>
            </div>
            <div className="pt-2">
              <Link to={ROUTES.CLIENT.COURSE_DETAIL(spotlightCourse.id)}>
                <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  {spotlightCourse.isEnrolled ? 'Tiếp tục học' : 'Xem chi tiết khóa học'}
                </Button>
              </Link>
            </div>
          </div>
          <div className="lg:col-span-5 rounded-[10px] border border-[#E5E5E5] overflow-hidden bg-white">
            <CourseIllustration
              categoryCode={spotlightCourse.categoryCode}
              thumbnailUrl={spotlightCourse.thumbnailUrl}
              title={spotlightCourse.title}
            />
            <div className="p-4 text-[13px] text-[#5A5A5C]">
              Lộ trình học có cấu trúc rõ ràng, kèm tài liệu đính kèm và bài tập củng cố kiến thức.
            </div>
          </div>
        </div>
      )}

      {/* Search + Filters + Category Pills */}
      <div className="space-y-3.5">
        <div className="flex flex-col md:flex-row gap-3">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Tìm kiếm theo tên hoặc mô tả khóa học..."
            className="flex-1"
          />
          <Select
            value={level}
            onChange={(e) => setLevel(e.target.value as CourseLevel | '')}
            placeholder="Tất cả cấp độ"
            options={[
              { value: 'Beginner', label: 'Cơ bản' },
              { value: 'Intermediate', label: 'Trung bình' },
              { value: 'Advanced', label: 'Nâng cao' },
            ]}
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

        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <button
            type="button"
            onClick={() => handleSelectCategory('')}
            className={cn(
              'px-3 py-1.5 rounded-full text-[13px] font-medium border whitespace-nowrap transition-colors',
              categoryId === ''
                ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                : 'bg-white text-[#3A3A3C] border-[#E5E5E5] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9]'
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
                'px-3 py-1.5 rounded-full text-[13px] font-medium border whitespace-nowrap transition-colors',
                categoryId === cat.id
                  ? 'bg-[#6D28D9] text-white border-[#6D28D9]'
                  : 'bg-white text-[#3A3A3C] border-[#E5E5E5] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] hover:text-[#6D28D9]'
              )}
            >
              {cat.name}
            </button>
          ))}
        </div>
      </div>

      {/* Course Grid */}
      {loading ? (
        <CardGridSkeleton count={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : sortedCourses.length === 0 ? (
        <EmptyState
          title={enrolledOnly ? 'Bạn chưa đăng ký khóa học nào' : 'Không tìm thấy khóa học phù hợp'}
          description={
            enrolledOnly
              ? 'Hãy khám phá thư viện khóa học và đăng ký khóa học đầu tiên của bạn.'
              : 'Thử thay đổi từ khóa tìm kiếm hoặc chọn danh mục khác.'
          }
          action={
            enrolledOnly ? (
              <Link to={ROUTES.CLIENT.COURSES}>
                <Button size="sm">Khám phá khóa học</Button>
              </Link>
            ) : (
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setSearch('');
                  handleSelectCategory('');
                  setLevel('');
                }}
              >
                Đặt lại bộ lọc
              </Button>
            )
          }
        />
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sortedCourses.map((course) => (
            <Link
              key={course.id}
              to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
              className="group rounded-[10px] border border-[#E5E5E5] bg-white overflow-hidden hover:border-[#6D28D9] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
            >
              <div>
                <CourseIllustration
                  categoryCode={course.categoryCode}
                  thumbnailUrl={course.thumbnailUrl}
                  title={course.title}
                  compact
                />
                <div className="p-5 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 text-[12px]">
                    <span className="text-[#5A5A5C] truncate">{course.categoryName}</span>
                    <span className="font-medium text-[#0A0A0A] shrink-0">
                      {LEVEL_LABELS[course.level]}
                    </span>
                  </div>

                  <h3 className="text-[16px] font-semibold text-[#0A0A0A] group-hover:underline leading-snug">
                    {course.title}
                  </h3>
                  <p className="text-[13px] text-[#5A5A5C] line-clamp-2 leading-relaxed">
                    {course.description}
                  </p>
                </div>
              </div>

              <div className="px-5 pb-5 pt-3 border-t border-[#EDEDED] space-y-2.5">
                {course.isEnrolled ? (
                  <ProgressBar
                    value={course.completedLessonsCount}
                    max={course.lessonCount}
                    label={`Tiến độ (${course.completedLessonsCount}/${course.lessonCount} bài)`}
                    showPercent
                    size="sm"
                  />
                ) : (
                  <div className="flex items-center justify-between text-[12px] text-[#5A5A5C]">
                    <span className="inline-flex items-center gap-3">
                      <span className="inline-flex items-center gap-1">
                        <Layers className="h-3.5 w-3.5" />
                        {course.chapterCount} chương
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3.5 w-3.5" />
                        {course.lessonCount} bài
                      </span>
                    </span>
                    <span className="font-medium text-[#0A0A0A]">Chi tiết →</span>
                  </div>
                )}
              </div>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
