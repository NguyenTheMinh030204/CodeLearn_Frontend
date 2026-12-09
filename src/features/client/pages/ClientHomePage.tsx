import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Braces,
  CheckCircle2,
  Code2,
  Compass,
  Cpu,
  Database,
  FileCode2,
  GitBranch,
  Layers,
  Layout,
  PlayCircle,
  Server,
  Terminal,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import homeHeroBgUrl from '@/assets/images/home-hero-bg.webp';
import homePracticeBgUrl from '@/assets/images/home-practice-bg.webp';
import { CodeShowcase } from '@/features/client/components/CodeShowcase';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { HomeAiShowcase } from '@/features/client/components/HomeAiShowcase';
import {
  judgeService,
  learningService,
  type CourseListItem,
  type ProblemListItem,
} from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import type { Category, CategoryCode } from '@/shared/types/learning.types';
import { getCategoryTheme } from '@/shared/utils/category-theme';

const HERO_SNIPPET = `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

pair<int, int> twoSum(const vector<int>& a, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)a.size(); ++i) {
        int need = target - a[i];
        if (seen.count(need)) return {seen[need], i};
        seen[a[i]] = i;
    }
    return {-1, -1};
}`;

const CATEGORY_ICONS: Record<CategoryCode, typeof Code2> = {
  PROGRAMMING: Terminal,
  DSA: GitBranch,
  LANGUAGES: Braces,
  FRONTEND: Layout,
  BACKEND: Server,
  DATABASE: Database,
  DEVTOOLS: Cpu,
};

const PRACTICE_HIGHLIGHTS = [
  'Trình soạn thảo mã nguồn trực tuyến hỗ trợ đa ngôn ngữ theo từng danh mục.',
  'Tách biệt rõ bước Chạy thử với test mẫu và Nộp bài chấm điểm tự động.',
  'Lưu đầy đủ lịch sử nộp bài, trạng thái kết quả và mã nguồn để xem lại.',
];

export function ClientHomePage() {
  const { user, openAuthModal } = useAuth();
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userId = user?.id ?? '';
    let active = true;
    Promise.all([
      learningService.getCourses(userId),
      learningService.getCategories(),
      judgeService.getProblems(userId),
    ])
      .then(([crs, cats, prbs]) => {
        if (!active) return;
        setCourses(crs);
        setCategories(cats);
        setProblems(prbs);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user?.id]);

  const courseCountByCategory = useMemo(() => {
    const counts = new Map<string, number>();
    for (const c of courses) {
      counts.set(c.categoryId, (counts.get(c.categoryId) ?? 0) + 1);
    }
    return counts;
  }, [courses]);

  const enrolledCourses = useMemo(() => courses.filter((c) => c.isEnrolled), [courses]);

  const activeCourse = useMemo(
    () =>
      enrolledCourses.find((c) => c.completedLessonsCount < c.lessonCount) ??
      enrolledCourses[0] ??
      null,
    [enrolledCourses]
  );

  const featuredCourses = useMemo(() => {
    if (!user || enrolledCourses.length === 0) {
      return courses.slice(0, 3);
    }
    const enrolledIds = new Set(enrolledCourses.map((c) => c.id));
    const others = courses.filter((c) => !enrolledIds.has(c.id));
    return [...enrolledCourses, ...others].slice(0, 3);
  }, [user, courses, enrolledCourses]);

  const solvedProblemsCount = useMemo(
    () => problems.filter((p) => p.isSolved).length,
    [problems]
  );

  const completedLessonsTotal = useMemo(
    () => enrolledCourses.reduce((sum, c) => sum + c.completedLessonsCount, 0),
    [enrolledCourses]
  );

  const enrolledLessonsTotal = useMemo(
    () => enrolledCourses.reduce((sum, c) => sum + c.lessonCount, 0),
    [enrolledCourses]
  );

  if (loading) return <PageSkeleton />;

  const popularProblems = problems.slice(0, 5);

  return (
    <div className="space-y-14 sm:space-y-16">
      {/* 1. Hero Section — Developer workspace background + Deep Navy & Dark Indigo overlay */}
      <section className="relative overflow-hidden rounded-[16px] border border-[#7655E8]/35 ring-1 ring-white/10 bg-[#0B1020] text-[#F8FAFC] p-6 sm:p-8 lg:p-10 shadow-[0_14px_36px_-12px_rgba(11,16,32,0.55)]">
        <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
          <img
            src={homeHeroBgUrl}
            alt=""
            decoding="async"
            fetchPriority="high"
            className="h-full w-full object-cover object-center scale-[1.04] blur-[2px] brightness-[0.86]"
          />
          <div
            className="absolute inset-0"
            style={{
              backgroundImage:
                'radial-gradient(ellipse 60% 55% at 12% 18%, rgba(118, 85, 232, 0.22), transparent 68%), radial-gradient(ellipse 45% 45% at 88% 82%, rgba(56, 189, 248, 0.12), transparent 70%), linear-gradient(110deg, rgba(11, 16, 32, 0.80) 0%, rgba(23, 21, 47, 0.64) 52%, rgba(11, 16, 32, 0.74) 100%)',
            }}
          />
        </div>

        <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          <div className="lg:col-span-6 min-w-0 flex flex-col items-center text-center space-y-5">
            {user && (
              <p className="text-[13px] font-medium text-[#38BDF8]">
                Chào mừng trở lại, {user.fullName}
              </p>
            )}

            <h1 className="text-[34px] sm:text-[42px] lg:text-[46px] font-extrabold tracking-[-0.03em] text-white leading-[1.12] max-w-[540px] drop-shadow-[0_4px_16px_rgba(11,16,32,0.9)]">
              {user && activeCourse ? (
                <>
                  Tiếp tục hành trình
                  <br />
                  <span className="bg-gradient-to-r from-[#C4B5FD] via-[#9B6DFF] to-[#38BDF8] bg-clip-text text-transparent">
                    làm chủ lập trình.
                  </span>
                </>
              ) : (
                <>
                  Làm chủ lập trình,
                  <br />
                  <span className="bg-gradient-to-r from-[#C4B5FD] via-[#9B6DFF] to-[#38BDF8] bg-clip-text text-transparent">
                    bắt đầu từ hôm nay.
                  </span>
                </>
              )}
            </h1>

            <p className="text-[15.5px] sm:text-[16.5px] text-[#E2E8F0] leading-[1.68] max-w-[490px] drop-shadow-[0_1px_6px_rgba(11,16,32,0.8)]">
              Khám phá kiến thức bài bản, thực hành qua các bài tập chấm tự động và phát triển kỹ
              năng lập trình với sự đồng hành của trí tuệ nhân tạo.
            </p>

            {/* Personalized continue-learning bar for authenticated learners */}
            {user && activeCourse && (
              <Link
                to={ROUTES.CLIENT.COURSE_DETAIL(activeCourse.id)}
                className="block w-full max-w-[460px] text-left rounded-[10px] border border-[#9B6DFF]/40 bg-[#0B1020]/90 hover:border-[#9B6DFF] p-3.5 transition-colors shadow-sm"
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <span className="inline-flex items-center gap-1.5 text-[11.5px] font-medium text-[#38BDF8]">
                    <PlayCircle className="h-3.5 w-3.5" />
                    Đang học gần đây
                  </span>
                  <span className="text-[11.5px] text-[#CBD5E1]">
                    {activeCourse.completedLessonsCount}/{activeCourse.lessonCount} bài học
                  </span>
                </div>
                <p className="text-[14px] font-semibold text-white truncate mb-2">
                  {activeCourse.title}
                </p>
                <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#9B6DFF] transition-all"
                    style={{
                      width: `${
                        activeCourse.lessonCount > 0
                          ? Math.round(
                              (activeCourse.completedLessonsCount / activeCourse.lessonCount) * 100
                            )
                          : 0
                      }%`,
                    }}
                  />
                </div>
              </Link>
            )}

            <div className="flex flex-wrap items-center justify-center gap-3.5 pt-2">
              <Link
                to={
                  user && activeCourse
                    ? ROUTES.CLIENT.COURSE_DETAIL(activeCourse.id)
                    : ROUTES.CLIENT.COURSES
                }
              >
                <Button
                  size="lg"
                  leftIcon={<Compass className="h-4 w-4" />}
                  className="h-11 px-6 text-[15px] font-semibold bg-[#7655E8] hover:bg-[#9B6DFF] text-white border-transparent"
                >
                  {user && activeCourse ? 'Tiếp tục học' : 'Khám phá khóa học'}
                </Button>
              </Link>
              <Link to={ROUTES.CLIENT.PROBLEMS}>
                <Button
                  variant="ghost"
                  size="lg"
                  rightIcon={<ArrowRight className="h-4 w-4" />}
                  className="h-11 px-6 text-[15px] font-semibold !bg-white !text-[#0B1020] hover:!bg-[#EDE9FE] hover:!text-[#17152F] border-transparent"
                >
                  Bắt đầu luyện tập
                </Button>
              </Link>
            </div>
          </div>

          <div className="lg:col-span-6 min-w-0">
            <CodeShowcase
              filename="two_sum.cpp"
              language="C++ 17"
              code={HERO_SNIPPET}
              caption="Minh họa trình soạn thảo & chấm bài trực tuyến"
            />
          </div>
        </div>
      </section>

      {/* 2. Learning Categories — Danh mục kiến thức */}
      <section aria-labelledby="home-categories-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#9B6DFF]">
              Danh mục kiến thức
            </span>
            <h2
              id="home-categories-heading"
              className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC] mt-1"
            >
              Chọn lĩnh vực lập trình bạn muốn bắt đầu
            </h2>
          </div>
          <Link
            to={ROUTES.CLIENT.COURSES}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#7655E8] dark:text-[#9B6DFF] hover:underline shrink-0"
          >
            <span>Xem tất cả danh mục</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {categories.length === 0 ? (
          <EmptyState
            title="Chưa có danh mục kiến thức"
            description="Danh mục học tập sẽ hiển thị tại đây khi hệ thống cập nhật."
          />
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {categories.map((cat) => {
              const Icon = CATEGORY_ICONS[cat.code as CategoryCode] ?? BookOpen;
              const courseCount = courseCountByCategory.get(cat.id) ?? 0;
              return (
                <Link
                  key={cat.id}
                  to={`${ROUTES.CLIENT.COURSES}?category=${cat.id}`}
                  className="group p-5 rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] hover:border-[#7655E8] dark:hover:border-[#9B6DFF] hover:shadow-sm hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between gap-3.5"
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <div className="h-9 w-9 rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F5F3FF] dark:bg-[#17152F] text-[#7655E8] dark:text-[#9B6DFF] flex items-center justify-center shrink-0">
                        <Icon className="h-4.5 w-4.5" />
                      </div>
                      <span className="font-mono text-[11px] text-[#625B75] dark:text-[#94A3B8]">
                        {cat.code}
                      </span>
                    </div>
                    <div className="space-y-1">
                      <h3 className="text-[15.5px] font-semibold text-[#171329] dark:text-[#F8FAFC] group-hover:text-[#7655E8] dark:group-hover:text-[#9B6DFF] transition-colors">
                        {cat.name}
                      </h3>
                      <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9] line-clamp-2 leading-relaxed">
                        {cat.description}
                      </p>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#362666] flex items-center justify-between text-[12.5px]">
                    <span className="text-[#625B75] dark:text-[#B4ACC9]">
                      {courseCount > 0 ? `${courseCount} khóa học` : 'Khám phá lộ trình'}
                    </span>
                    <ArrowRight className="h-3.5 w-3.5 text-[#7655E8] dark:text-[#9B6DFF] group-hover:translate-x-0.5 transition-transform" />
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 3. Featured Courses — Khóa học nổi bật */}
      <section aria-labelledby="home-courses-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <span className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#9B6DFF]">
              Khóa học nổi bật
            </span>
            <h2
              id="home-courses-heading"
              className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC] mt-1"
            >
              Bắt đầu học với giáo trình có hệ thống
            </h2>
          </div>
          {courses.length > 0 && (
            <Link
              to={ROUTES.CLIENT.COURSES}
              className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#7655E8] dark:text-[#9B6DFF] hover:underline shrink-0"
            >
              <span>Xem toàn bộ {courses.length} khóa học</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
          )}
        </div>

        {featuredCourses.length === 0 ? (
          <EmptyState
            title="Chưa có khóa học để hiển thị"
            description="Các khóa học lập trình sẽ xuất hiện tại đây sau khi được xuất bản."
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {featuredCourses.map((course) => {
              const theme = getCategoryTheme(course.categoryId);
              return (
                <Link
                  key={course.id}
                  to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                  className="group min-w-0 rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden hover:border-[#7655E8] dark:hover:border-[#9B6DFF] hover:shadow-md hover:-translate-y-0.5 transition-all duration-200 flex flex-col justify-between"
                >
                  <div>
                    <CourseIllustration
                      categoryCode={course.categoryCode}
                      thumbnailUrl={course.thumbnailUrl}
                      title={course.title}
                      className="h-36"
                    />
                    <div className="p-5 space-y-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <Badge tone={theme.badgeTone}>{course.categoryName}</Badge>
                        <span className="text-[12px] font-medium text-[#7655E8] dark:text-[#9B6DFF]">
                          {course.level}
                        </span>
                      </div>
                      <h3 className="text-[16px] font-semibold text-[#171329] dark:text-[#F8FAFC] group-hover:text-[#7655E8] dark:group-hover:text-[#9B6DFF] transition-colors line-clamp-2">
                        {course.title}
                      </h3>
                      <p className="text-[13.5px] text-[#625B75] dark:text-[#B4ACC9] line-clamp-2 leading-relaxed">
                        {course.description}
                      </p>
                    </div>
                  </div>

                  <div className="px-5 pb-5 pt-3.5 border-t border-[#F1F5F9] dark:border-[#362666]">
                    {course.isEnrolled ? (
                      <ProgressBar
                        value={course.completedLessonsCount}
                        max={course.lessonCount}
                        label={`Đã học ${course.completedLessonsCount}/${course.lessonCount} bài`}
                        showPercent
                        size="sm"
                      />
                    ) : (
                      <div className="flex items-center justify-between text-[12.5px] text-[#625B75] dark:text-[#B4ACC9]">
                        <span className="inline-flex items-center gap-1.5">
                          <Layers className="h-3.5 w-3.5 text-[#7655E8] dark:text-[#9B6DFF]" />
                          {course.chapterCount} chương • {course.lessonCount} bài học
                        </span>
                        <span className="font-medium text-[#7655E8] dark:text-[#9B6DFF] group-hover:translate-x-0.5 transition-transform">
                          Xem khóa học →
                        </span>
                      </div>
                    )}
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {/* 4. AI Learning Support — AI đồng hành trong học tập */}
      <HomeAiShowcase />

      {/* 5. Coding Practice — Khu vực luyện tập lập trình */}
      <section
        aria-labelledby="home-practice-heading"
        className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start"
      >
        <div className="lg:col-span-7 min-w-0 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-2">
            <div>
              <span className="text-[12px] font-mono font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#9B6DFF]">
                Khu vực luyện tập
              </span>
              <h2
                id="home-practice-heading"
                className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC] mt-1"
              >
                Bài tập lập trình tiêu biểu
              </h2>
            </div>
            <Link
              to={ROUTES.CLIENT.PROBLEMS}
              className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[#7655E8] dark:text-[#9B6DFF] hover:underline shrink-0"
            >
              <span>Khám phá bài tập</span>
              <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>

          {popularProblems.length === 0 ? (
            <EmptyState
              title="Chưa có bài tập lập trình"
              description="Danh sách bài tập thực hành sẽ hiển thị tại đây khi có dữ liệu."
            />
          ) : (
            <div className="border border-[#E5E1EF] dark:border-[#362666] rounded-[12px] divide-y divide-[#F1F5F9] dark:divide-[#362666] bg-white dark:bg-[#241747] shadow-xs overflow-hidden">
              {popularProblems.map((p) => (
                <Link
                  key={p.id}
                  to={ROUTES.CLIENT.PROBLEM_WORKSPACE(p.id)}
                  onClick={(e) => {
                    if (!user) {
                      e.preventDefault();
                      openAuthModal({
                        mode: 'login',
                        message: 'Vui lòng đăng nhập hoặc đăng ký để vào làm bài tập.',
                        redirectTo: ROUTES.CLIENT.PROBLEM_WORKSPACE(p.id),
                      });
                    }
                  }}
                  className="px-4 py-3.5 flex items-center justify-between gap-3 hover:bg-[#F8FAFC] dark:hover:bg-[#2E1F59] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {p.isSolved ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                    ) : (
                      <FileCode2 className="h-4 w-4 text-[#7655E8] dark:text-[#9B6DFF] shrink-0" />
                    )}
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#171329] dark:text-[#F8FAFC] truncate">
                        <span className="font-mono text-[#625B75] dark:text-[#94A3B8] mr-2">
                          {p.code}
                        </span>
                        {p.title}
                      </p>
                      <p className="text-[12px] text-[#625B75] dark:text-[#B4ACC9]">
                        {p.categoryName}
                      </p>
                    </div>
                  </div>
                  <Badge
                    tone={
                      p.difficulty === 'Easy'
                        ? 'success'
                        : p.difficulty === 'Medium'
                          ? 'warning'
                          : 'error'
                    }
                  >
                    {p.difficulty}
                  </Badge>
                </Link>
              ))}
            </div>
          )}
        </div>

        <div className="lg:col-span-5 min-w-0 relative overflow-hidden rounded-[12px] border border-[#7655E8]/35 ring-1 ring-white/10 bg-[#17152F] text-[#F8FAFC] p-6 shadow-[0_14px_32px_-12px_rgba(11,16,32,0.5)]">
          <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
            <img
              src={homePracticeBgUrl}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover object-center scale-[1.04] blur-[2px] brightness-[0.84]"
            />
            <div
              className="absolute inset-0"
              style={{
                backgroundImage:
                  'radial-gradient(ellipse 55% 50% at 85% 15%, rgba(56, 189, 248, 0.14), transparent 68%), radial-gradient(ellipse 50% 50% at 15% 90%, rgba(118, 85, 232, 0.2), transparent 70%), linear-gradient(155deg, rgba(11, 16, 32, 0.78) 0%, rgba(23, 21, 47, 0.68) 55%, rgba(11, 16, 32, 0.82) 100%)',
              }}
            />
          </div>

          <div className="relative z-10 space-y-5">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0B1020]/90 text-[#38BDF8] text-[12px] font-mono uppercase tracking-wider border border-[#38BDF8]/30 shadow-xs">
              <Terminal className="h-3.5 w-3.5" />
              <span>Môi trường thực hành</span>
            </div>
            <h3 className="text-[20px] font-semibold leading-snug text-white drop-shadow-[0_2px_8px_rgba(11,16,32,0.85)]">
              Viết mã trực tiếp trên trình duyệt và kiểm chứng ngay với bộ test tự động.
            </h3>
            <ul className="space-y-2.5 text-[13.5px] text-[#E2E8F0] drop-shadow-[0_1px_5px_rgba(11,16,32,0.75)]">
              {PRACTICE_HIGHLIGHTS.map((item) => (
                <li key={item} className="flex items-start gap-2.5">
                  <CheckCircle2 className="h-4 w-4 text-[#38BDF8] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <Link to={ROUTES.CLIENT.PROBLEMS} className="inline-block pt-1">
              <Button
                rightIcon={<ArrowRight className="h-4 w-4" />}
                className="bg-[#7655E8] hover:bg-[#9B6DFF] text-white border-transparent"
              >
                Khám phá bài tập
              </Button>
            </Link>
          </div>
        </div>
      </section>

      {/* 6. Learning Progress — Theo dõi hành trình học tập */}
      <section
        aria-labelledby="home-progress-heading"
        className="rounded-[14px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-6 sm:p-8 shadow-xs"
      >
        {user ? (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-center">
            <div className="lg:col-span-5 space-y-2">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-mono font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#9B6DFF]">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Tiến độ học tập của bạn</span>
              </div>
              <h2
                id="home-progress-heading"
                className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC]"
              >
                Theo dõi chặng đường học và luyện tập
              </h2>
              <p className="text-[13.5px] text-[#625B75] dark:text-[#B4ACC9] leading-relaxed">
                Dữ liệu được cập nhật trực tiếp từ khóa học bạn đang theo học và các bài tập bạn đã
                hoàn thành.
              </p>
              <div className="pt-2">
                <Link to={ROUTES.CLIENT.DASHBOARD}>
                  <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                    Xem tổng quan học tập
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-7 grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="rounded-[10px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#17152F] p-4 space-y-1">
                <span className="text-[12px] text-[#625B75] dark:text-[#94A3B8]">
                  Khóa học đã đăng ký
                </span>
                <p className="text-[24px] font-bold text-[#171329] dark:text-[#F8FAFC] tabular-nums">
                  {enrolledCourses.length}
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#17152F] p-4 space-y-1">
                <span className="text-[12px] text-[#625B75] dark:text-[#94A3B8]">
                  Bài học đã hoàn thành
                </span>
                <p className="text-[24px] font-bold text-[#171329] dark:text-[#F8FAFC] tabular-nums">
                  {completedLessonsTotal}
                  <span className="text-[14px] font-normal text-[#625B75] dark:text-[#94A3B8]">
                    /{enrolledLessonsTotal}
                  </span>
                </p>
              </div>
              <div className="rounded-[10px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#17152F] p-4 space-y-1">
                <span className="text-[12px] text-[#625B75] dark:text-[#94A3B8]">
                  Bài tập đã giải
                </span>
                <p className="text-[24px] font-bold text-[#171329] dark:text-[#F8FAFC] tabular-nums">
                  {solvedProblemsCount}
                  <span className="text-[14px] font-normal text-[#625B75] dark:text-[#94A3B8]">
                    /{problems.length}
                  </span>
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center">
            <div className="lg:col-span-7 space-y-3">
              <div className="inline-flex items-center gap-1.5 text-[12px] font-mono font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#9B6DFF]">
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Theo dõi hành trình học tập</span>
              </div>
              <h2
                id="home-progress-heading"
                className="text-[20px] sm:text-[22px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC]"
              >
                Lưu lại tiến độ từng bài học và lịch sử bài làm của riêng bạn
              </h2>
              <p className="text-[14px] text-[#625B75] dark:text-[#B4ACC9] leading-relaxed">
                Đăng nhập để đồng bộ các khóa học đã đăng ký, bài học hoàn thành, lịch sử nộp bài
                chấm tự động và nhận hỗ trợ bám sát ngữ cảnh từ Trợ lý AI.
              </p>
              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link to={ROUTES.REGISTER}>
                  <Button
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="bg-[#7655E8] hover:bg-[#9B6DFF] text-white border-transparent"
                  >
                    Đăng ký tài khoản miễn phí
                  </Button>
                </Link>
                <Link to={ROUTES.LOGIN}>
                  <Button variant="outline">Đăng nhập</Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-5 rounded-[10px] border border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#17152F] p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[12.5px] font-semibold text-[#171329] dark:text-[#F8FAFC]">
                  Xem trước bảng theo dõi
                </span>
                <span className="text-[11px] font-mono px-2 py-0.5 rounded bg-[#E5E1EF]/70 dark:bg-white/10 text-[#625B75] dark:text-[#94A3B8]">
                  Hình minh họa
                </span>
              </div>
              <div className="space-y-2.5 text-[12.5px]">
                <div className="rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-3 space-y-1.5">
                  <div className="flex items-center justify-between text-[#171329] dark:text-[#F8FAFC] font-medium">
                    <span>Tiến độ bài học theo chương</span>
                    <span className="text-[#7655E8] dark:text-[#9B6DFF] font-mono">Tự động lưu</span>
                  </div>
                  <div className="h-1.5 w-full rounded-full bg-[#E5E1EF] dark:bg-white/10 overflow-hidden">
                    <div className="h-full w-2/3 rounded-full bg-[#7655E8]" />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-3">
                    <span className="text-[11.5px] text-[#625B75] dark:text-[#94A3B8]">
                      Lịch sử nộp bài
                    </span>
                    <p className="text-[13px] font-semibold text-[#171329] dark:text-[#F8FAFC] mt-0.5">
                      Chi tiết từng test
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-3">
                    <span className="text-[11.5px] text-[#625B75] dark:text-[#94A3B8]">
                      Ngữ cảnh học tập
                    </span>
                    <p className="text-[13px] font-semibold text-[#171329] dark:text-[#F8FAFC] mt-0.5">
                      Hỏi đáp cùng AI
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
