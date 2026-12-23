import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  CheckCircle2,
  Clock,
  Compass,
  FileCode2,
  Flame,
  Layers,
  PlayCircle,
  Star,
  Terminal,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import homeHeroBgUrl from '@/assets/images/home-hero-bg.webp';
import homePracticeBgUrl from '@/assets/images/home-practice-bg.webp';
import { CodeShowcase } from '@/features/client/components/CodeShowcase';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { HomeAiShowcase } from '@/features/client/components/HomeAiShowcase';
import { getProblemDifficultyLabel } from '@/shared/types/judge.types';
import {
  analyticsService,
  judgeService,
  learningService,
  roadmapService,
  type ActivityHeatmapData,
  type CourseListItem,
  type ProblemListItem,
} from '@/services';
import type { RoadmapItem } from '@/services/roadmap.api-service';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { getCourseLevelMeta, type Category } from '@/shared/types/learning.types';
import { getCategoryTheme } from '@/shared/utils/category-theme';
import { cn } from '@/shared/utils/cn';
import { formatCourseDuration } from '@/shared/utils/format';

const MAX_HOME_COURSES = 6;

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
  const [roadmaps, setRoadmaps] = useState<RoadmapItem[]>([]);
  const [streakInfo, setStreakInfo] = useState<ActivityHeatmapData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const userId = user?.id ?? '';
    let active = true;
    Promise.all([
      learningService.getCourses(userId),
      learningService.getCategories(),
      judgeService.getProblems(userId),
      roadmapService.getRoadmaps().catch(() => [] as RoadmapItem[]),
      user ? analyticsService.getMyActivityHeatmap(30).catch(() => null) : Promise.resolve(null),
    ])
      .then(([crs, cats, prbs, rms, heatmap]) => {
        if (!active) return;
        setCourses(crs);
        setCategories(cats);
        setProblems(prbs);
        setRoadmaps(rms);
        setStreakInfo(heatmap);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [user]);

  const enrolledCourses = useMemo(() => courses.filter((c) => c.isEnrolled), [courses]);

  const activeCourse = useMemo(
    () =>
      enrolledCourses.find((c) => c.completedLessonsCount < c.lessonCount) ??
      enrolledCourses[0] ??
      null,
    [enrolledCourses]
  );

  const coursesByCategory = useMemo(() => {
    const grouped = new Map<string, CourseListItem[]>();
    for (const c of courses) {
      const list = grouped.get(c.categoryId);
      if (list) {
        list.push(c);
      } else {
        grouped.set(c.categoryId, [c]);
      }
    }
    return grouped;
  }, [courses]);

  // Ưu tiên chọn 1 khóa học đại diện cho mỗi danh mục để trang chủ hiển thị đủ các nhánh.
  const featuredCourses = useMemo(() => {
    const picked: CourseListItem[] = [];
    const seen = new Set<string>();
    for (const cat of categories) {
      const first = coursesByCategory.get(cat.id)?.[0];
      if (first && !seen.has(first.id)) {
        seen.add(first.id);
        picked.push(first);
      }
      if (picked.length >= MAX_HOME_COURSES) break;
    }
    if (picked.length < MAX_HOME_COURSES) {
      for (const c of courses) {
        if (!seen.has(c.id)) {
          seen.add(c.id);
          picked.push(c);
        }
        if (picked.length >= MAX_HOME_COURSES) break;
      }
    }
    return picked;
  }, [categories, courses, coursesByCategory]);

  if (loading) return <PageSkeleton />;

  const popularProblems = problems.slice(0, 5);

  const showKeepStreakHint =
    Boolean(user) &&
    streakInfo !== null &&
    streakInfo.currentStreak > 0 &&
    !streakInfo.isActiveToday;

  return (
    <div className="space-y-14 sm:space-y-16">
      <div className="space-y-4">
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

            {/* Streak reminder callout — đặt ngay trong Hero để người dùng thấy ngay khi vào trang */}
            {showKeepStreakHint && streakInfo && (
              <Link
                to={
                  activeCourse
                    ? ROUTES.CLIENT.COURSE_DETAIL(activeCourse.id)
                    : ROUTES.CLIENT.PROBLEMS
                }
                className="flex items-center justify-between gap-3 w-full max-w-[460px] text-left rounded-[10px] border border-[#F59E0B]/70 bg-[#451A03]/85 hover:border-[#FBBF24] hover:bg-[#451A03] px-3.5 py-2.5 transition-colors shadow-sm"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="h-8 w-8 rounded-[8px] bg-[#F59E0B] text-[#0B1020] flex items-center justify-center shrink-0">
                    <Flame className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[13px] font-bold text-[#FDE68A] leading-tight">
                      Đang giữ chuỗi {streakInfo.currentStreak} ngày
                    </p>
                    <p className="text-[12px] text-[#FEF3C7]/90 leading-snug mt-0.5">
                      Hoàn thành 1 bài học hoặc nộp 1 bài tập hôm nay để nối dài chuỗi.
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-[6px] bg-[#F59E0B] text-[#0B1020] px-2.5 py-1 text-[12px] font-semibold">
                  Học ngay
                </span>
              </Link>
            )}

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
      </div>

      {/* 2. Featured Courses Showcase — Khóa học nổi bật (6 khóa / 2 hàng gọn gàng) */}
      <section aria-labelledby="home-courses-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
              Chương trình học
            </span>
            <h2
              id="home-courses-heading"
              className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC]"
            >
              Khóa học nổi bật
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-[#94A3B8]">
              Các khóa học tiêu biểu từ nền tảng đến chuyên sâu. Xem và lọc đầy đủ theo danh mục tại trang Khóa học.
            </p>
          </div>
          <Link
            to={ROUTES.CLIENT.COURSES}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline shrink-0"
          >
            <span>Xem tất cả {courses.length} khóa học</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {featuredCourses.length === 0 ? (
          <EmptyState
            title="Chưa có khóa học để hiển thị"
            description="Các khóa học lập trình sẽ xuất hiện tại đây sau khi được xuất bản."
          />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {featuredCourses.map((course) => {
                const theme = getCategoryTheme(course.categoryId);
                return (
                  <Link
                    key={course.id}
                    to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                    className="group min-w-0 rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden hover:border-[#7655E8] dark:hover:border-[#9B6DFF] hover:shadow-sm transition-all duration-200 flex flex-col justify-between"
                  >
                    <div>
                      <CourseIllustration
                        categoryCode={course.categoryCode}
                        thumbnailUrl={course.thumbnailUrl}
                        title={course.title}
                        className="h-36"
                      />
                      <div className="px-5 pt-3.5 pb-4 space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <Badge tone={theme.badgeTone}>{course.categoryName}</Badge>
                          <span className="text-[12px] font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                            {getCourseLevelMeta(course.level).label}
                          </span>
                        </div>
                        <h3 className="text-[15.5px] font-semibold text-[#171329] dark:text-[#F8FAFC] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors line-clamp-2 leading-snug">
                          {course.title}
                        </h3>
                        <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9] line-clamp-2 leading-relaxed">
                          {course.description}
                        </p>
                        <div className="pt-1 flex flex-wrap items-center gap-x-3.5 gap-y-1 text-[12px] text-[#625B75] dark:text-[#B4ACC9] tabular-nums">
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
                              : 'Chưa có đánh giá'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="px-5 pb-4 pt-3 border-t border-[#F1F5F9] dark:border-[#362666]">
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
                            <Layers className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                            {course.chapterCount} chương • {course.lessonCount} bài học
                          </span>
                          <span className="font-medium text-[#6D28D9] dark:text-[#C4B5FD] group-hover:translate-x-0.5 transition-transform">
                            Xem khóa học →
                          </span>
                        </div>
                      )}
                    </div>
                  </Link>
                );
              })}
            </div>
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
              <span className="text-[12px] font-semibold uppercase tracking-wider text-[#7655E8] dark:text-[#9B6DFF]">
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
                        <span className="text-[#625B75] dark:text-[#94A3B8] mr-2">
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
                    {getProblemDifficultyLabel(p.difficulty)}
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
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#0B1020]/90 text-[#38BDF8] text-[12px] uppercase tracking-wider border border-[#38BDF8]/30 shadow-xs">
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

      {/* 6. Learning Roadmaps — Lộ trình học tập */}
      <section aria-labelledby="home-roadmap-heading" className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div className="space-y-1 max-w-2xl">
            <span className="text-[12px] font-semibold uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
              Lộ trình học tập
            </span>
            <h2
              id="home-roadmap-heading"
              className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC]"
            >
              Học theo lộ trình bài bản
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-[#94A3B8]">
              Các khóa học được sắp xếp sẵn theo trình tự từ nền tảng đến nâng cao để bạn luôn biết bước tiếp theo cần học gì.
            </p>
          </div>
          <Link
            to={ROUTES.CLIENT.ROADMAP}
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline shrink-0"
          >
            <span>Xem tất cả lộ trình</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {roadmaps.length > 0 ? (
          <div
            className={cn(
              'grid grid-cols-1 gap-5',
              roadmaps.length === 1
                ? 'max-w-2xl'
                : roadmaps.length === 2
                  ? 'md:grid-cols-2'
                  : 'md:grid-cols-2 lg:grid-cols-3'
            )}
          >
            {roadmaps.slice(0, 3).map((rm) => (
              <Link
                key={rm.id}
                to={ROUTES.CLIENT.ROADMAP}
                className="group rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-5 hover:border-[#7655E8] dark:hover:border-[#9B6DFF] transition-colors flex flex-col justify-between gap-5"
              >
                <div className="space-y-3.5">
                  <div className="flex items-center justify-between gap-2 text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    <span className="font-mono font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                      {rm.code}
                    </span>
                    <span>
                      {rm.courseCount} khóa học • {formatCourseDuration(rm.totalDurationMinutes)}
                    </span>
                  </div>

                  <div className="space-y-1">
                    <h3 className="text-[16.5px] font-bold text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors leading-snug">
                      {rm.title}
                    </h3>
                    {rm.description && (
                      <p className="text-[13px] text-[#475569] dark:text-[#94A3B8] line-clamp-2 leading-relaxed">
                        {rm.description}
                      </p>
                    )}
                  </div>

                  <ol className="space-y-2 pt-1">
                    {rm.courses.slice(0, 3).map((course, idx) => (
                      <li
                        key={course.courseId}
                        className="flex items-center gap-2.5 text-[13px] text-[#334155] dark:text-[#E2E8F0]"
                      >
                        <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-[#F5F3FF] dark:bg-[#1A1033] text-[#6D28D9] dark:text-[#C4B5FD] text-[11px] font-semibold shrink-0 tabular-nums">
                          {idx + 1}
                        </span>
                        <span className="truncate">{course.courseTitle}</span>
                      </li>
                    ))}
                    {rm.courses.length > 3 && (
                      <li className="pl-7 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                        +{rm.courses.length - 3} khóa học tiếp theo
                      </li>
                    )}
                  </ol>
                </div>

                <div className="pt-3.5 border-t border-[#F1F5F9] dark:border-[#362666]">
                  {user && rm.progressPercent > 0 ? (
                    <ProgressBar
                      value={rm.progressPercent}
                      max={100}
                      label={`${rm.completedCoursesCount}/${rm.courseCount} khóa hoàn thành`}
                      showPercent
                      size="sm"
                    />
                  ) : (
                    <div className="flex items-center justify-between text-[13px]">
                      <span className="text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {rm.totalLessons} bài học
                      </span>
                      <span className="inline-flex items-center gap-1 font-medium text-[#6D28D9] dark:text-[#C4B5FD] group-hover:translate-x-0.5 transition-transform">
                        <span>Xem lộ trình</span>
                        <ArrowRight className="h-3.5 w-3.5" />
                      </span>
                    </div>
                  )}
                </div>
              </Link>
            ))}
          </div>
        ) : (
          <div className="rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] p-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <ol className="grid grid-cols-1 sm:grid-cols-3 gap-4 flex-1">
              <li className="flex items-start gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F5F3FF] dark:bg-[#1A1033] text-[#6D28D9] dark:text-[#C4B5FD] text-[12px] font-bold shrink-0">
                  1
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Chọn đúng định hướng
                  </p>
                  <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Lựa chọn lộ trình phù hợp với mục tiêu học tập của bạn.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F5F3FF] dark:bg-[#1A1033] text-[#6D28D9] dark:text-[#C4B5FD] text-[12px] font-bold shrink-0">
                  2
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Học theo đúng trình tự
                  </p>
                  <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Hoàn thành từng khóa học nối tiếp từ cơ bản đến chuyên sâu.
                  </p>
                </div>
              </li>
              <li className="flex items-start gap-3">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#F5F3FF] dark:bg-[#1A1033] text-[#6D28D9] dark:text-[#C4B5FD] text-[12px] font-bold shrink-0">
                  3
                </span>
                <div>
                  <p className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    Theo dõi tiến độ liền mạch
                  </p>
                  <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                    Cập nhật tự động số khóa và bài học bạn đã hoàn thành.
                  </p>
                </div>
              </li>
            </ol>

            <Link to={ROUTES.CLIENT.ROADMAP} className="shrink-0">
              <Button variant="outline" size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                Khám phá lộ trình
              </Button>
            </Link>
          </div>
        )}
      </section>
    </div>
  );
}
