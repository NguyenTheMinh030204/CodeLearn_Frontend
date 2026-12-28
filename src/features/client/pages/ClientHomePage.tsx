import { useEffect, useMemo, useState } from 'react';
import {
  ArrowRight,
  BookmarkCheck,
  CheckCircle2,
  Clock,
  Code2,
  Compass,
  Cpu,
  FileCode2,
  Flame,
  Layers,
  PlayCircle,
  RefreshCw,
  Star,
  Users,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CodeShowcase, type CodeShowcaseTab } from '@/features/client/components/CodeShowcase';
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

const HERO_CODE_TABS: CodeShowcaseTab[] = [
  {
    id: 'cpp',
    label: 'C++',
    filename: 'two_sum.cpp',
    language: 'C++ 17',
    output: '[0, 1]',
    code: `#include <iostream>
#include <unordered_map>
#include <vector>
using namespace std;

pair<int, int> twoSum(const vector<int>& a, int target) {
    unordered_map<int, int> seen;
    for (int i = 0; i < (int)a.size(); ++i) {
        int need = __CHALLENGE__;
        if (seen.count(need)) return {seen[need], i};
        seen[a[i]] = i;
    }
    return {-1, -1};
}`,
    challenge: {
      prompt: 'Thử thách 10s — Chọn biểu thức tìm giá trị còn thiếu:',
      placeholder: '__CHALLENGE__',
      options: [
        { id: 'cpp-ok', code: 'target - a[i]', isCorrect: true, output: '[0, 1]' },
        { id: 'cpp-w1', code: 'target + a[i]', isCorrect: false, output: '[-1, -1]' },
        { id: 'cpp-w2', code: 'a[i] - target', isCorrect: false, output: '[-1, -1]' },
      ],
    },
  },
  {
    id: 'python',
    label: 'Python',
    filename: 'two_sum.py',
    language: 'Python 3',
    output: '[0, 1]',
    code: `def two_sum(nums: list[int], target: int) -> list[int]:
    seen: dict[int, int] = {}
    for i, num in enumerate(nums):
        need = __CHALLENGE__
        if need in seen:
            return [seen[need], i]
        seen[num] = i
    return [-1, -1]`,
    challenge: {
      prompt: 'Thử thách 10s — Chọn biểu thức tìm giá trị còn thiếu:',
      placeholder: '__CHALLENGE__',
      options: [
        { id: 'py-ok', code: 'target - num', isCorrect: true, output: '[0, 1]' },
        { id: 'py-w1', code: 'target + num', isCorrect: false, output: '[-1, -1]' },
        { id: 'py-w2', code: 'num - target', isCorrect: false, output: '[-1, -1]' },
      ],
    },
  },
  {
    id: 'csharp',
    label: 'C#',
    filename: 'TwoSum.cs',
    language: 'C# (.NET)',
    output: '[0, 1]',
    code: `public class Solution {
    public int[] TwoSum(int[] nums, int target) {
        var seen = new Dictionary<int, int>();
        for (int i = 0; i < nums.Length; i++) {
            int need = __CHALLENGE__;
            if (seen.TryGetValue(need, out int idx))
                return new[] { idx, i };
            seen[nums[i]] = i;
        }
        return Array.Empty<int>();
    }
}`,
    challenge: {
      prompt: 'Thử thách 10s — Chọn biểu thức tìm giá trị còn thiếu:',
      placeholder: '__CHALLENGE__',
      options: [
        { id: 'cs-ok', code: 'target - nums[i]', isCorrect: true, output: '[0, 1]' },
        { id: 'cs-w1', code: 'target + nums[i]', isCorrect: false, output: '[]' },
        { id: 'cs-w2', code: 'nums[i] - target', isCorrect: false, output: '[]' },
      ],
    },
  },
];

const PRACTICE_HIGHLIGHTS = [
  'Trình soạn thảo mã nguồn trực tuyến hỗ trợ đa ngôn ngữ theo từng danh mục.',
  'Tách biệt rõ bước Chạy thử với test mẫu và Nộp bài chấm điểm tự động.',
  'Lưu đầy đủ lịch sử nộp bài, trạng thái kết quả và mã nguồn để xem lại.',
];

// Rút gọn đề bài Markdown thành đoạn xem trước thuần chữ trên thẻ gợi ý.
function extractProblemExcerpt(markdown: string | undefined): string {
  if (!markdown) return '';
  return markdown
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#*_>`~]/g, '')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/\s+/g, ' ')
    .trim();
}

export function ClientHomePage() {
  const { user, openAuthModal } = useAuth();
  const [courses, setCourses] = useState<CourseListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [roadmaps, setRoadmaps] = useState<RoadmapItem[]>([]);
  const [streakInfo, setStreakInfo] = useState<ActivityHeatmapData | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string>('all');
  const [spotlightIndex, setSpotlightIndex] = useState(0);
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

  const trackCourses = useMemo(() => {
    if (selectedTrackId === 'all') return featuredCourses;
    return (coursesByCategory.get(selectedTrackId) ?? []).slice(0, MAX_HOME_COURSES);
  }, [selectedTrackId, featuredCourses, coursesByCategory]);

  if (loading) return <PageSkeleton />;

  const popularProblems = problems.slice(0, 5);
  const unsolvedProblems = problems.filter((p) => !p.isSolved);
  const spotlightPool = unsolvedProblems.length > 0 ? unsolvedProblems : problems;
  const spotlightProblem =
    spotlightPool.length > 0 ? spotlightPool[spotlightIndex % spotlightPool.length] : null;
  const spotlightExcerpt = extractProblemExcerpt(spotlightProblem?.descriptionMarkdown);
  const spotlightMemoryMb = spotlightProblem
    ? Math.max(1, Math.round(spotlightProblem.memoryLimitKb / 1024))
    : 256;

  const showKeepStreakHint =
    Boolean(user) &&
    streakInfo !== null &&
    streakInfo.currentStreak > 0 &&
    !streakInfo.isActiveToday;

  return (
    <div className="space-y-14 sm:space-y-16">
      <div className="space-y-4">
        {/* 1. Hero Section — Deep Slate Blueprint (tương phản cao, không blur/gradient kiểu AI) */}
        <section
          className="relative overflow-hidden rounded-[16px] border border-[#2E2656] bg-[#131024] text-[#F8FAFC] p-6 sm:p-8 lg:p-10 shadow-md"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(255, 255, 255, 0.035) 1px, transparent 1px), linear-gradient(to bottom, rgba(255, 255, 255, 0.035) 1px, transparent 1px)',
            backgroundSize: '28px 28px',
          }}
        >
          <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
            <div className="lg:col-span-6 min-w-0 flex flex-col items-start text-left space-y-5">
              <div className="inline-flex flex-wrap items-center gap-2 px-3 py-1 rounded-full border border-white/15 bg-white/5 text-[12px] font-medium text-[#CBD5E1]">
                <span className="h-2 w-2 rounded-full bg-[#4ADE80]" />
                {user ? (
                  <span>Xin chào, {user.fullName}</span>
                ) : (
                  <span className="font-mono">
                    {courses.length} khóa học • {problems.length} bài tập chấm tự động
                  </span>
                )}
              </div>

              <h1 className="text-[32px] sm:text-[40px] lg:text-[44px] font-extrabold tracking-[-0.03em] text-white leading-[1.15] max-w-[540px]">
                {user && activeCourse ? (
                  <>
                    Tiếp tục hành trình
                    <br />
                    <span className="text-[#C4B5FD]">làm chủ lập trình.</span>
                  </>
                ) : (
                  <>
                    Học lập trình bài bản,
                    <br />
                    <span className="text-[#C4B5FD]">thực hành thực chiến.</span>
                  </>
                )}
              </h1>

              <p className="text-[15px] sm:text-[16px] text-[#CBD5E1] leading-[1.65] max-w-[490px]">
                Lộ trình rõ ràng theo từng chương, trình soạn thảo code trực tuyến với bộ test tự
                động và theo dõi tiến độ học tập hằng ngày.
              </p>

              {/* Bento gọn: Chuỗi ngày học + Khóa học đang dở */}
              {user && (showKeepStreakHint || activeCourse) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 w-full max-w-[520px]">
                  {activeCourse && (
                    <Link
                      to={ROUTES.CLIENT.COURSE_DETAIL(activeCourse.id)}
                      className={cn(
                        'block rounded-[10px] border border-white/15 bg-white/5 hover:border-[#A78BFA] p-3.5 transition-colors',
                        !showKeepStreakHint && 'sm:col-span-2'
                      )}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1.5">
                        <span className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#C4B5FD]">
                          <PlayCircle className="h-3.5 w-3.5" />
                          Học tiếp
                        </span>
                        <span className="text-[11.5px] font-mono text-[#94A3B8]">
                          {activeCourse.completedLessonsCount}/{activeCourse.lessonCount} bài
                        </span>
                      </div>
                      <p className="text-[13.5px] font-semibold text-white truncate mb-2">
                        {activeCourse.title}
                      </p>
                      <div className="h-1.5 w-full rounded-full bg-white/15 overflow-hidden">
                        <div
                          className="h-full rounded-full bg-[#8B5CF6] transition-all"
                          style={{
                            width: `${
                              activeCourse.lessonCount > 0
                                ? Math.round(
                                    (activeCourse.completedLessonsCount / activeCourse.lessonCount) *
                                      100
                                  )
                                : 0
                            }%`,
                          }}
                        />
                      </div>
                    </Link>
                  )}

                  {showKeepStreakHint && streakInfo && (
                    <Link
                      to={
                        activeCourse
                          ? ROUTES.CLIENT.COURSE_DETAIL(activeCourse.id)
                          : ROUTES.CLIENT.PROBLEMS
                      }
                      className="flex flex-col justify-between rounded-[10px] border border-[#F59E0B]/50 bg-[#451A03]/70 hover:border-[#FBBF24] p-3.5 transition-colors"
                    >
                      <div className="flex items-center gap-2">
                        <span className="h-6 w-6 rounded-[6px] bg-[#F59E0B] text-[#0B1020] flex items-center justify-center shrink-0">
                          <Flame className="h-3.5 w-3.5" />
                        </span>
                        <span className="text-[13px] font-bold text-[#FDE68A]">
                          Chuỗi {streakInfo.currentStreak} ngày
                        </span>
                      </div>
                      <p className="text-[12px] text-[#FEF3C7]/90 mt-1.5 leading-snug">
                        Hoàn thành 1 bài hôm nay để giữ chuỗi.
                      </p>
                    </Link>
                  )}
                </div>
              )}

              <div className="flex flex-wrap items-center gap-3 pt-1">
                <Link
                  to={
                    user && activeCourse
                      ? ROUTES.CLIENT.COURSE_DETAIL(activeCourse.id)
                      : ROUTES.CLIENT.COURSES
                  }
                >
                  <Button size="lg" leftIcon={<Compass className="h-4 w-4" />}>
                    {user && activeCourse ? 'Tiếp tục học' : 'Khám phá khóa học'}
                  </Button>
                </Link>
                <Link to={ROUTES.CLIENT.PROBLEMS}>
                  <Button
                    variant="ghost"
                    size="lg"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="!bg-white !text-[#131024] hover:!bg-[#EDE9FE] border-transparent font-semibold"
                  >
                    Bắt đầu luyện tập
                  </Button>
                </Link>
              </div>
            </div>

            <div className="lg:col-span-6 min-w-0">
              <CodeShowcase
                tabs={HERO_CODE_TABS}
                animated
                caption="Two Sum — Nhấn Chạy mẫu để kiểm thử"
              />
            </div>
          </div>
        </section>
      </div>

      {/* 2. Featured Courses Showcase + Track Explorer */}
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
              Khám phá theo nhánh công nghệ
            </h2>
            <p className="text-[14px] text-[#475569] dark:text-[#94A3B8]">
              Chọn nhanh lĩnh vực bạn quan tâm hoặc xem toàn bộ khóa học từ nền tảng đến chuyên sâu.
            </p>
          </div>
          <Link
            to={
              selectedTrackId === 'all'
                ? ROUTES.CLIENT.COURSES
                : `${ROUTES.CLIENT.COURSES}?category=${encodeURIComponent(selectedTrackId)}`
            }
            className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline shrink-0"
          >
            <span>
              {selectedTrackId === 'all'
                ? `Xem tất cả ${courses.length} khóa học`
                : 'Xem tất cả trong nhánh này'}
            </span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {categories.length > 0 && (
          <div className="flex items-center gap-2 overflow-x-auto pb-1 scrollbar-none">
            <button
              type="button"
              onClick={() => setSelectedTrackId('all')}
              className={cn(
                'shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer',
                selectedTrackId === 'all'
                  ? 'border-[#6D28D9] bg-[#6D28D9] text-white dark:border-[#8B5CF6] dark:bg-[#8B5CF6]'
                  : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-stone)] hover:text-[var(--color-ink)] hover:border-[#6D28D9]/40'
              )}
            >
              Tất cả ({courses.length})
            </button>
            {categories.map((cat) => {
              const count = coursesByCategory.get(cat.id)?.length ?? 0;
              if (count === 0) return null;
              const active = selectedTrackId === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedTrackId(cat.id)}
                  className={cn(
                    'shrink-0 px-3.5 py-1.5 rounded-full text-[13px] font-medium border transition-colors cursor-pointer',
                    active
                      ? 'border-[#6D28D9] bg-[#6D28D9] text-white dark:border-[#8B5CF6] dark:bg-[#8B5CF6]'
                      : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-stone)] hover:text-[var(--color-ink)] hover:border-[#6D28D9]/40'
                  )}
                >
                  {cat.name} ({count})
                </button>
              );
            })}
          </div>
        )}

        {trackCourses.length === 0 ? (
          <EmptyState
            title="Chưa có khóa học để hiển thị"
            description="Các khóa học lập trình sẽ xuất hiện tại đây sau khi được xuất bản."
          />
        ) : (
          <div className="space-y-5">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {trackCourses.map((course) => {
                const theme = getCategoryTheme(course.categoryId);
                return (
                  <Link
                    key={course.id}
                    to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                    className="group min-w-0 rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden hover:border-[#7655E8] dark:hover:border-[#9B6DFF] hover:-translate-y-0.5 hover:shadow-md transition-all duration-200 flex flex-col justify-between"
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
                              : 'Mới ra mắt'}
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

        <div className="lg:col-span-5 min-w-0 overflow-hidden rounded-[14px] border-2 border-[var(--color-primary)] bg-[var(--color-surface)] shadow-md flex flex-col">
          {/* Dải tiêu đề nền đặc theo màu chủ đạo giúp nhận diện ngay là thẻ bài tập gợi ý */}
          <div className="bg-[var(--color-primary)] text-[var(--color-on-primary)] px-5 py-3.5 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2.5 min-w-0">
              <span className="h-8 w-8 rounded-[8px] bg-white/15 flex items-center justify-center shrink-0">
                <BookmarkCheck className="h-4.5 w-4.5" />
              </span>
              <div className="min-w-0">
                <p className="text-[12.5px] font-bold uppercase tracking-wider leading-tight">
                  {spotlightProblem ? 'Bài tập gợi ý hôm nay' : 'Môi trường thực hành'}
                </p>
                <p className="text-[11.5px] opacity-85 truncate mt-0.5">
                  {spotlightProblem
                    ? spotlightProblem.isSolved
                      ? 'Ôn tập lại bài tập tiêu biểu'
                      : 'Đề xuất cho bạn luyện tập ngay'
                    : 'Chạy thử và chấm điểm tự động'}
                </p>
              </div>
            </div>

            {spotlightProblem && (
              <span className="shrink-0 font-mono text-[12px] font-bold px-2.5 py-1 rounded-[6px] bg-white/15 border border-white/25">
                {spotlightProblem.code}
              </span>
            )}
          </div>

          <div className="p-5 sm:p-6 space-y-5 flex-1 flex flex-col justify-between">
            {spotlightProblem ? (
              <div className="space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge
                      tone={
                        spotlightProblem.difficulty === 'Easy'
                          ? 'success'
                          : spotlightProblem.difficulty === 'Medium'
                            ? 'warning'
                            : 'error'
                      }
                    >
                      {getProblemDifficultyLabel(spotlightProblem.difficulty)}
                    </Badge>
                    <span className="text-[12px] font-medium px-2.5 py-0.5 rounded-full bg-[var(--color-surface-soft)] text-[var(--color-stone)] border border-[var(--color-hairline)]">
                      {spotlightProblem.categoryName}
                    </span>
                  </div>

                  {spotlightPool.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setSpotlightIndex((prev) => prev + 1)}
                      className="inline-flex items-center gap-1 text-[12px] font-medium text-[var(--color-primary)] hover:underline cursor-pointer"
                      title="Xem bài tập gợi ý khác"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>Đổi bài khác</span>
                    </button>
                  )}
                </div>

                <h3 className="text-[20px] sm:text-[22px] font-bold leading-snug tracking-tight text-[var(--color-ink)]">
                  {spotlightProblem.title}
                </h3>

                {spotlightExcerpt && (
                  <div className="rounded-[8px] bg-[var(--color-surface-soft)] border-l-[3px] border-[var(--color-primary)] px-3.5 py-2.5">
                    <p className="text-[13.5px] text-[var(--color-slate)] dark:text-[var(--color-stone)] leading-relaxed line-clamp-2">
                      {spotlightExcerpt}
                    </p>
                  </div>
                )}

                {/* Thông số kỹ thuật thực tế của bài tập */}
                <div className="grid grid-cols-3 gap-2.5">
                  <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/60 px-3 py-2">
                    <div className="flex items-center gap-1 text-[11px] text-[var(--color-stone)]">
                      <Clock className="h-3 w-3" />
                      <span>Thời gian</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[13px] font-bold text-[var(--color-ink)] tabular-nums">
                      {spotlightProblem.timeLimitMs} ms
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/60 px-3 py-2">
                    <div className="flex items-center gap-1 text-[11px] text-[var(--color-stone)]">
                      <Cpu className="h-3 w-3" />
                      <span>Bộ nhớ</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[13px] font-bold text-[var(--color-ink)] tabular-nums">
                      {spotlightMemoryMb} MB
                    </p>
                  </div>
                  <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/60 px-3 py-2">
                    <div className="flex items-center gap-1 text-[11px] text-[var(--color-stone)]">
                      <Code2 className="h-3 w-3" />
                      <span>Ngôn ngữ</span>
                    </div>
                    <p className="mt-0.5 font-mono text-[13px] font-bold text-[var(--color-ink)] tabular-nums">
                      {spotlightProblem.allowedLanguageCount} hỗ trợ
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                <h3 className="text-[20px] font-semibold leading-snug text-[var(--color-ink)]">
                  Viết mã trực tiếp trên trình duyệt và kiểm chứng ngay với bộ test tự động.
                </h3>
                <ul className="space-y-2.5 text-[13.5px] text-[var(--color-stone)]">
                  {PRACTICE_HIGHLIGHTS.map((item) => (
                    <li key={item} className="flex items-start gap-2.5">
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-2 border-t border-[var(--color-hairline)]">
              {spotlightProblem && (
                <Link
                  to={ROUTES.CLIENT.PROBLEM_WORKSPACE(spotlightProblem.id)}
                  className="flex-1"
                  onClick={(e) => {
                    if (!user) {
                      e.preventDefault();
                      openAuthModal({
                        mode: 'login',
                        message: 'Vui lòng đăng nhập hoặc đăng ký để vào làm bài tập.',
                        redirectTo: ROUTES.CLIENT.PROBLEM_WORKSPACE(spotlightProblem.id),
                      });
                    }
                  }}
                >
                  <Button
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                    className="w-full font-semibold"
                  >
                    Giải bài này ngay
                  </Button>
                </Link>
              )}
              <Link to={ROUTES.CLIENT.PROBLEMS}>
                <Button variant="secondary">Tất cả bài tập</Button>
              </Link>
            </div>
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
