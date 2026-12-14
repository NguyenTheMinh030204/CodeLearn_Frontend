import { useEffect, useMemo, useRef, useState, type ComponentType } from 'react';
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  Clock,
  Code2,
  Database,
  Flame,
  GitBranch,
  Globe,
  Layers,
  LayoutGrid,
  Server,
  Star,
  Terminal,
  Users,
  Wrench,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { learningService, type CourseListItem } from '@/services';
import { Badge } from '@/shared/components/ui/Badge';
import { getCourseLevelMeta, type Category } from '@/shared/types/learning.types';
import { getCategoryTheme } from '@/shared/utils/category-theme';
import { cn } from '@/shared/utils/cn';
import { formatCourseDuration } from '@/shared/utils/format';

const CATEGORY_ICONS: Record<string, ComponentType<{ className?: string }>> = {
  PROGRAMMING: Code2,
  DSA: GitBranch,
  LANGUAGES: Terminal,
  FRONTEND: Globe,
  BACKEND: Server,
  DATABASE: Database,
  DEVTOOLS: Wrench,
};

function getCategoryIcon(code?: string | null): ComponentType<{ className?: string }> {
  if (!code) return BookOpen;
  return CATEGORY_ICONS[code.toUpperCase()] ?? BookOpen;
}

export function useHeaderCategories(userId: string) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.all([learningService.getCategories(), learningService.getCourses(userId)])
      .then(([cats, crs]) => {
        if (!active) return;
        setCategories([...cats].sort((a, b) => a.displayOrder - b.displayOrder));
        setCourses(crs);
      })
      .catch(() => {
        if (!active) return;
        setCategories([]);
        setCourses([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [userId]);

  const coursesByCategory = useMemo(() => {
    const grouped = new Map<string, CourseListItem[]>();
    for (const course of courses) {
      const list = grouped.get(course.categoryId);
      if (list) {
        list.push(course);
      } else {
        grouped.set(course.categoryId, [course]);
      }
    }
    for (const [catId, list] of grouped.entries()) {
      grouped.set(
        catId,
        [...list].sort((a, b) => b.lessonCount - a.lessonCount)
      );
    }
    return grouped;
  }, [courses]);

  return { categories, coursesByCategory, loading };
}

interface HeaderCategoryMenuProps {
  categories: Category[];
  coursesByCategory: Map<string, CourseListItem[]>;
  loading: boolean;
}

export function HeaderCategoryMenu({
  categories,
  coursesByCategory,
  loading,
}: HeaderCategoryMenuProps) {
  const [open, setOpen] = useState(false);
  const [selectedCatId, setSelectedCatId] = useState<string>('');
  const containerRef = useRef<HTMLDivElement>(null);

  const activeCategory = useMemo(
    () => categories.find((c) => c.id === selectedCatId) ?? categories[0] ?? null,
    [categories, selectedCatId]
  );

  const activeCourses = useMemo(
    () => (activeCategory ? (coursesByCategory.get(activeCategory.id) ?? []) : []),
    [activeCategory, coursesByCategory]
  );

  const featuredCourses = useMemo(() => activeCourses.slice(0, 4), [activeCourses]);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', handleOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [open]);

  return (
    <div className="relative" ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="true"
        className={cn(
          'inline-flex items-center gap-1.5 px-2.5 xl:px-3 py-1.5 rounded-[6px] text-[13px] xl:text-[14px] font-medium transition-colors whitespace-nowrap',
          open
            ? 'bg-[#F3E8FF] text-[#6D28D9] dark:bg-[#6D28D9]/25 dark:text-[#E9D5FF]'
            : 'text-[#625B75] hover:text-[#171329] hover:bg-[#F5F3FF] dark:text-[#94A3B8] dark:hover:text-[#F8FAFC] dark:hover:bg-[#211B3D]'
        )}
      >
        <LayoutGrid className="h-4 w-4 shrink-0" />
        <span>Danh mục</span>
        <ChevronDown
          className={cn('h-3.5 w-3.5 shrink-0 transition-transform duration-150', open && 'rotate-180')}
        />
      </button>

      {open && (
        <div className="absolute left-0 top-full mt-2 w-[min(700px,calc(100vw-2rem))] rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#1D133A] shadow-xl z-50 overflow-hidden animate-dropdown-in">
          {loading ? (
            <div className="p-6 text-center text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              Đang tải danh mục khóa học...
            </div>
          ) : categories.length === 0 ? (
            <div className="p-6 text-center text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              Chưa có danh mục khóa học nào.
            </div>
          ) : (
            <div className="grid grid-cols-12">
              {/* Left: Categories */}
              <div className="col-span-5 border-r border-[#E5E1EF] dark:border-[#362666] bg-[#FAF8FF] dark:bg-[#160E2E] p-2.5 space-y-1 max-h-[420px] overflow-y-auto">
                <p className="px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wider text-[#888888] dark:text-[#94A3B8]">
                  Danh mục học tập
                </p>
                {categories.map((cat) => {
                  const Icon = getCategoryIcon(cat.code);
                  const count = (coursesByCategory.get(cat.id) ?? []).length;
                  const isActive = activeCategory?.id === cat.id;
                  return (
                    <Link
                      key={cat.id}
                      to={`${ROUTES.CLIENT.COURSES}?category=${cat.id}`}
                      onMouseEnter={() => setSelectedCatId(cat.id)}
                      onFocus={() => setSelectedCatId(cat.id)}
                      onClick={() => setOpen(false)}
                      className={cn(
                        'flex items-center justify-between gap-2 px-2.5 py-2 rounded-[8px] text-[13px] transition-colors',
                        isActive
                          ? 'bg-white dark:bg-[#2A1C52] text-[#6D28D9] dark:text-[#E9D5FF] font-semibold shadow-xs border border-[#E5E1EF] dark:border-[#4C3488]'
                          : 'text-[#334155] dark:text-[#CBD5E1] hover:bg-white/70 dark:hover:bg-[#241747]/70 border border-transparent'
                      )}
                    >
                      <span className="flex items-center gap-2.5 min-w-0">
                        <span
                          className={cn(
                            'h-7 w-7 rounded-[6px] flex items-center justify-center shrink-0',
                            isActive
                              ? 'bg-[#F3E8FF] text-[#6D28D9] dark:bg-[#6D28D9]/30 dark:text-[#E9D5FF]'
                              : 'bg-[#F1F5F9] text-[#64748B] dark:bg-[#241747] dark:text-[#94A3B8]'
                          )}
                        >
                          <Icon className="h-3.5 w-3.5" />
                        </span>
                        <span className="truncate">{cat.name}</span>
                      </span>
                      <span className="text-[11.5px] text-[#888888] dark:text-[#94A3B8] tabular-nums shrink-0">
                        {count}
                      </span>
                    </Link>
                  );
                })}
              </div>

              {/* Right: Featured courses in active category */}
              <div className="col-span-7 p-4 flex flex-col justify-between gap-4">
                {activeCategory && (
                  <>
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 pb-2 border-b border-[#F1F5F9] dark:border-[#362666]">
                        <div className="min-w-0">
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#A78BFA]">
                            <Flame className="h-3.5 w-3.5 text-[#F97316]" />
                            Khóa học nổi bật
                          </span>
                          <h3 className="text-[15px] font-bold text-[#171329] dark:text-[#F8FAFC] truncate">
                            {activeCategory.name}
                          </h3>
                        </div>
                        <Link
                          to={`${ROUTES.CLIENT.COURSES}?category=${activeCategory.id}`}
                          onClick={() => setOpen(false)}
                          className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6D28D9] dark:text-[#A78BFA] hover:underline shrink-0"
                        >
                          <span>Xem tất cả ({activeCourses.length})</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </div>

                      {featuredCourses.length === 0 ? (
                        <div className="py-8 text-center text-[13px] text-[#625B75] dark:text-[#94A3B8]">
                          Danh mục này hiện chưa có khóa học nào.
                        </div>
                      ) : (
                        <div className="space-y-2">
                          {featuredCourses.map((course) => {
                            const theme = getCategoryTheme(course.categoryId);
                            const levelMeta = getCourseLevelMeta(course.level);
                            const CatIcon = getCategoryIcon(course.categoryCode);
                            return (
                              <Link
                                key={course.id}
                                to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                                onClick={() => setOpen(false)}
                                className="group flex items-start gap-3 p-2.5 rounded-[8px] border border-transparent hover:border-[#E5E1EF] dark:hover:border-[#4C3488] hover:bg-[#FAF8FF] dark:hover:bg-[#241747] transition-colors"
                              >
                                <div className="h-11 w-11 rounded-[8px] overflow-hidden shrink-0 border border-[#E5E1EF] dark:border-[#362666] bg-[#F5F3FF] dark:bg-[#241747] flex items-center justify-center">
                                  {course.thumbnailUrl ? (
                                    <img
                                      src={course.thumbnailUrl}
                                      alt={course.title}
                                      className="h-full w-full object-cover"
                                    />
                                  ) : (
                                    <CatIcon className="h-5 w-5 text-[#7655E8] dark:text-[#A78BFA]" />
                                  )}
                                </div>
                                <div className="min-w-0 flex-1">
                                  <p className="text-[13.5px] font-semibold text-[#171329] dark:text-[#F8FAFC] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors line-clamp-1">
                                    {course.title}
                                  </p>
                                  <div className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[11.5px] text-[#625B75] dark:text-[#94A3B8] tabular-nums">
                                    <Badge tone={levelMeta.tone || theme.badgeTone}>
                                      {levelMeta.label}
                                    </Badge>
                                    <span className="inline-flex items-center gap-1">
                                      <Layers className="h-3 w-3 text-[#7655E8] dark:text-[#A78BFA]" />
                                      {course.chapterCount} chương • {course.lessonCount} bài
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Clock className="h-3 w-3 text-[#7655E8] dark:text-[#A78BFA]" />
                                      {formatCourseDuration(course.totalDurationMinutes)}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Users className="h-3 w-3 text-[#7655E8] dark:text-[#A78BFA]" />
                                      {course.enrolledCount.toLocaleString('vi-VN')}
                                    </span>
                                    <span className="inline-flex items-center gap-1">
                                      <Star className="h-3 w-3 text-[#F59E0B] fill-[#F59E0B]" />
                                      {course.averageRating != null
                                        ? `${course.averageRating.toFixed(1)} (${course.ratingCount})`
                                        : 'Chưa có đánh giá'}
                                    </span>
                                  </div>
                                </div>
                              </Link>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <div className="pt-2.5 border-t border-[#F1F5F9] dark:border-[#362666] flex items-center justify-between">
                      <Link
                        to={ROUTES.CLIENT.COURSES}
                        onClick={() => setOpen(false)}
                        className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD] hover:underline"
                      >
                        <span>Khám phá tất cả khóa học</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </Link>
                    </div>
                  </>
                )}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

interface MobileCategoryMenuProps {
  categories: Category[];
  coursesByCategory: Map<string, CourseListItem[]>;
  onNavigate: () => void;
}

export function MobileCategoryMenu({
  categories,
  coursesByCategory,
  onNavigate,
}: MobileCategoryMenuProps) {
  const [expanded, setExpanded] = useState(false);

  return (
    <div className="space-y-1">
      <button
        type="button"
        onClick={() => setExpanded((prev) => !prev)}
        aria-expanded={expanded}
        className="w-full flex items-center justify-between px-3 py-2.5 rounded-[6px] text-[14px] font-medium text-[#334155] dark:text-[#E2E8F0] hover:bg-[#F5F3FF] hover:text-[#6D28D9] dark:hover:bg-[#2E1F59] dark:hover:text-[#E9D5FF] transition-colors"
      >
        <span className="inline-flex items-center gap-2">
          <LayoutGrid className="h-4 w-4 text-[#6D28D9] dark:text-[#A78BFA]" />
          <span>Danh mục</span>
        </span>
        <ChevronDown
          className={cn('h-4 w-4 transition-transform duration-150', expanded && 'rotate-180')}
        />
      </button>

      {expanded && (
        <div className="pl-3 space-y-2 pt-1 pb-2">
          {categories.map((cat) => {
            const Icon = getCategoryIcon(cat.code);
            const featured = (coursesByCategory.get(cat.id) ?? []).slice(0, 3);
            return (
              <div
                key={cat.id}
                className="rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#FAF8FF] dark:bg-[#1D133A] p-2.5 space-y-1.5"
              >
                <Link
                  to={`${ROUTES.CLIENT.COURSES}?category=${cat.id}`}
                  onClick={onNavigate}
                  className="flex items-center justify-between gap-2 text-[13px] font-semibold text-[#171329] dark:text-[#F8FAFC] hover:text-[#6D28D9] dark:hover:text-[#C4B5FD]"
                >
                  <span className="inline-flex items-center gap-2 min-w-0">
                    <Icon className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#A78BFA] shrink-0" />
                    <span className="truncate">{cat.name}</span>
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 shrink-0 text-[#888888]" />
                </Link>

                {featured.length > 0 && (
                  <ul className="space-y-1 pl-5 border-l border-[#E5E1EF] dark:border-[#362666]">
                    {featured.map((course) => (
                      <li key={course.id}>
                        <Link
                          to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                          onClick={onNavigate}
                          className="block py-0.5 text-[12.5px] text-[#625B75] dark:text-[#CBD5E1] hover:text-[#6D28D9] dark:hover:text-[#C4B5FD] truncate"
                        >
                          {course.title}
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
