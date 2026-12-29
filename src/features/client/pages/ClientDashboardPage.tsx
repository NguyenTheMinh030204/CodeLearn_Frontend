import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Code2,
  Compass,
  Target,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import {
  analyticsService,
  learningService,
  type ActivityHeatmapData,
  type ClientDashboardData,
} from '@/services';
import { ActivityHeatmap } from '@/shared/components/data-display/ActivityHeatmap';
import { LearningSpaceTabs } from '@/features/client/components/HubNavTabs';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { getProblemDifficultyLabel } from '@/shared/types/judge.types';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { useCountUp } from '@/shared/hooks/useCountUp';

export function ClientDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ClientDashboardData | null>(null);
  const [heatmap, setHeatmap] = useState<ActivityHeatmapData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [res, enrolledCourses, heatmapRes] = await Promise.all([
        analyticsService.getClientDashboard(user.id),
        learningService.getCourses(user.id, { enrolledOnly: true }),
        analyticsService.getMyActivityHeatmap(365).catch(() => null),
      ]);
      const completedLessonsCount = enrolledCourses.reduce(
        (sum, course) => sum + course.completedLessonsCount,
        0
      );
      setData({
        ...res,
        enrolledCoursesCount: enrolledCourses.length,
        completedLessonsCount,
        recentCourses: enrolledCourses.slice(0, 3),
      });
      setHeatmap(heatmapRes);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu học tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id]);

  const animEnrolled = useCountUp(data?.enrolledCoursesCount ?? 0);
  const animLessons = useCountUp(data?.completedLessonsCount ?? 0);
  const animSolved = useCountUp(data?.solvedProblemsCount ?? 0);
  const animRate = useCountUp(data?.acceptedRatePercent ?? 0);

  if (loading) return <PageSkeleton />;
  if (error || !data || !user) {
    return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadData} />;
  }

  return (
    <div className="space-y-7">
      <Breadcrumb
        className="text-[13.5px]"
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Không gian học tập' },
        ]}
      />

      <LearningSpaceTabs />

      {/* A. Personal Learning Overview */}
      <section className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xs overflow-hidden">
        <div className="p-6 sm:p-7 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4 min-w-0">
            <Avatar
              name={user.fullName}
              src={user.avatarUrl}
              size="lg"
              className="ring-2 ring-[var(--color-hairline)] shrink-0"
            />
            <div className="space-y-1 min-w-0">
              <span className="inline-block text-[12px] font-semibold uppercase tracking-wider text-[#0D9488] dark:text-[#2DD4BF]">
                Hồ sơ học tập cá nhân
              </span>
              <h1 className="font-display text-[24px] sm:text-[26px] font-bold tracking-[-0.02em] text-[var(--color-ink)] leading-tight truncate">
                Chào {user.fullName}
              </h1>
              <p className="text-[14.5px] text-[var(--color-stone)] leading-relaxed">
                Theo dõi quá trình hoàn thành khóa học và kết quả luyện tập của bạn.
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] divide-y sm:divide-y-0 sm:divide-x divide-[var(--color-hairline)] shrink-0">
            <div className="px-4 py-3.5 sm:px-5 space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-stone)]">
                <BookOpen className="h-3.5 w-3.5 text-[var(--color-brand)] shrink-0" />
                <span>Khóa đang học</span>
              </span>
              <strong className="block font-display tabular-nums text-[22px] font-bold text-[var(--color-ink)] leading-tight">
                {animEnrolled}
              </strong>
            </div>

            <div className="px-4 py-3.5 sm:px-5 space-y-1 border-l sm:border-l-0 border-[var(--color-hairline)]">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-stone)]">
                <CheckCircle2 className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF] shrink-0" />
                <span>Bài đã hoàn thành</span>
              </span>
              <strong className="block font-display tabular-nums text-[22px] font-bold text-[var(--color-ink)] leading-tight">
                {animLessons}
              </strong>
            </div>

            <div className="px-4 py-3.5 sm:px-5 space-y-1">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-stone)]">
                <Code2 className="h-3.5 w-3.5 text-[#008C6B] dark:text-[#34D399] shrink-0" />
                <span>Bài tập Accepted</span>
              </span>
              <strong className="block font-display tabular-nums text-[22px] font-bold text-[#008C6B] dark:text-[#34D399] leading-tight">
                {animSolved}
              </strong>
            </div>

            <div className="px-4 py-3.5 sm:px-5 space-y-1 border-l sm:border-l-0 border-[var(--color-hairline)]">
              <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[var(--color-stone)]">
                <Target className="h-3.5 w-3.5 text-[#0EA5E9] shrink-0" />
                <span>Tỷ lệ đúng</span>
              </span>
              <strong className="block font-display tabular-nums text-[22px] font-bold text-[var(--color-ink)] leading-tight">
                {animRate}%
              </strong>
            </div>
          </div>
        </div>
      </section>

      {/* B. Chuỗi ngày luyện tập & Biểu đồ nhiệt */}
      {heatmap && <ActivityHeatmap data={heatmap} />}

      {/* C. Khóa học đang theo học */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-0.5">
            <h2 className="font-display text-[19px] font-semibold tracking-tight text-[var(--color-ink)]">
              Khóa học đang theo học
            </h2>
            <p className="text-[13.5px] text-[var(--color-stone)]">
              Tiếp tục từ bài học gần nhất để duy trì nhịp độ học tập.
            </p>
          </div>
          <Link
            to={ROUTES.CLIENT.MY_COURSES}
            className="inline-flex items-center gap-1 text-[13.5px] font-medium text-[var(--color-ink)] hover:text-[var(--color-brand)] transition-colors"
          >
            Xem tất cả →
          </Link>
        </div>

        {data.recentCourses.length === 0 ? (
          <div className="rounded-[12px] border border-dashed border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-6 py-10">
            <div className="max-w-md mx-auto text-center space-y-4">
              <div className="mx-auto h-12 w-12 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xs flex items-center justify-center">
                <BookOpen className="h-6 w-6 text-[var(--color-brand)]" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-[16px] font-semibold text-[var(--color-ink)]">
                  Bạn chưa đăng ký khóa học nào
                </h3>
                <p className="text-[13.5px] text-[var(--color-stone)] leading-relaxed">
                  Khám phá thư viện khóa học để bắt đầu lộ trình học lập trình.
                </p>
              </div>
              <div className="pt-1">
                <Link to={ROUTES.CLIENT.COURSES}>
                  <Button size="sm" leftIcon={<Compass className="h-4 w-4" />}>
                    Khám phá khóa học
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div
            className={
              data.recentCourses.length === 1
                ? 'grid grid-cols-1 max-w-xl gap-5'
                : data.recentCourses.length === 2
                  ? 'grid grid-cols-1 md:grid-cols-2 gap-5'
                  : 'grid grid-cols-1 md:grid-cols-3 gap-5'
            }
          >
            {data.recentCourses.map((course) => (
              <Link
                key={course.id}
                to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                className="group rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xs overflow-hidden hover:border-[var(--color-primary)]/60 hover:shadow-[var(--shadow-md)] transition-all duration-150 flex flex-col justify-between"
              >
                <div>
                  <CourseIllustration
                    categoryCode={course.categoryCode}
                    thumbnailUrl={course.thumbnailUrl}
                    title={course.title}
                    compact
                  />
                  <div className="px-5 pt-3.5 pb-5 space-y-1.5">
                    <span className="text-[12px] font-medium text-[var(--color-stone)]">
                      {course.categoryName}
                    </span>
                    <h3 className="text-[15.5px] font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-brand)] transition-colors leading-snug">
                      {course.title}
                    </h3>
                  </div>
                </div>
                <div className="px-5 pb-5 space-y-3">
                  <ProgressBar
                    value={course.completedLessonsCount}
                    max={course.lessonCount}
                    label={`${course.completedLessonsCount}/${course.lessonCount} bài học`}
                    showPercent
                    size="sm"
                  />
                  <span className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[var(--color-ink)] group-hover:text-[var(--color-brand)] transition-colors">
                    Tiếp tục học <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* C. Nhịp độ luyện tập 7 ngày gần nhất & D. Bài tập gợi ý tiếp theo */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* C. Activity Chart */}
        <div className="lg:col-span-7 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xs p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[var(--color-ink)]">
                Nhịp độ luyện tập 7 ngày gần nhất
              </h2>
              <p className="text-[13px] text-[var(--color-stone)]">
                Bài học hoàn thành và lượt nộp bài (đơn vị: lượt)
              </p>
            </div>
            <Badge tone="teal" className="tabular-nums">
              {data.totalPoints} điểm tích lũy
            </Badge>
          </div>

          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[var(--color-stone)]">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-primary)]" />
                <span>Lượt nộp bài</span>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2.5 w-2.5 rounded-full bg-[#0D9488]" />
                <span>Bài học hoàn thành</span>
              </span>
            </div>

            <div className="h-[250px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={data.activityChart}
                  margin={{ top: 10, right: 12, left: -18, bottom: 0 }}
                >
                  <defs>
                    <linearGradient id="submissionsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="var(--color-primary)" stopOpacity={0.22} />
                      <stop offset="95%" stopColor="var(--color-primary)" stopOpacity={0} />
                    </linearGradient>
                    <linearGradient id="lessonsArea" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#0D9488" stopOpacity={0.2} />
                      <stop offset="95%" stopColor="#0D9488" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--color-hairline-soft)" vertical={false} />
                  <XAxis
                    dataKey="dateLabel"
                    axisLine={false}
                    tickLine={false}
                    tick={{ fontSize: 12, fill: 'var(--color-stone)' }}
                    dy={8}
                  />
                  <YAxis
                    allowDecimals={false}
                    axisLine={false}
                    tickLine={false}
                    domain={[0, (dataMax: number) => Math.max(4, dataMax)]}
                    tick={{ fontSize: 12, fill: 'var(--color-stone)' }}
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: 'var(--color-surface)',
                      borderRadius: 10,
                      border: '1px solid var(--color-hairline)',
                      boxShadow: 'var(--shadow-md)',
                      color: 'var(--color-ink)',
                      fontSize: 13,
                      padding: '8px 12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="submissionsCount"
                    name="Lượt nộp bài"
                    stroke="var(--color-primary)"
                    strokeWidth={2}
                    fill="url(#submissionsArea)"
                    activeDot={{ r: 4, strokeWidth: 0, fill: 'var(--color-primary)' }}
                  />
                  <Area
                    type="monotone"
                    dataKey="lessonsCompleted"
                    name="Bài học hoàn thành"
                    stroke="#0D9488"
                    strokeWidth={2}
                    fill="url(#lessonsArea)"
                    activeDot={{ r: 4, strokeWidth: 0, fill: '#0D9488' }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* D. Recommended Problems */}
        <div className="lg:col-span-5 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] shadow-2xs p-5 sm:p-6 flex flex-col justify-between space-y-5">
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-[17.5px] font-semibold tracking-tight text-[var(--color-ink)]">
                Bài tập gợi ý tiếp theo
              </h2>
              <Link
                to={ROUTES.CLIENT.PROBLEMS}
                className="text-[13.5px] font-medium text-[var(--color-brand)] hover:underline"
              >
                Tất cả
              </Link>
            </div>

            {data.recommendedProblems.length === 0 ? (
              <EmptyState title="Bạn đã hoàn thành hết bài gợi ý" className="py-8" />
            ) : (
              <ul className="divide-y divide-[var(--color-hairline-soft)]">
                {data.recommendedProblems.map((p) => (
                  <li key={p.id}>
                    <Link
                      to={ROUTES.CLIENT.PROBLEM_WORKSPACE(p.id)}
                      className="group py-3 px-2.5 -mx-2.5 rounded-[8px] flex items-center justify-between gap-3 hover:bg-[var(--color-brand-soft)]/55 transition-colors duration-150"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <div className="h-7 w-7 rounded-[6px] bg-[var(--color-surface-soft)] border border-[var(--color-hairline)] flex items-center justify-center shrink-0">
                          <Code2 className="h-3.5 w-3.5 text-[var(--color-brand)]" />
                        </div>
                        <div className="min-w-0 flex items-center gap-2">
                          <span className="font-mono text-[12px] font-medium text-[var(--color-stone)] shrink-0">
                            {p.code}
                          </span>
                          <span className="text-[14px] font-medium text-[var(--color-ink)] group-hover:text-[var(--color-brand)] transition-colors truncate">
                            {p.title}
                          </span>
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
                        className="shrink-0"
                      >
                        {getProblemDifficultyLabel(p.difficulty)}
                      </Badge>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-3.5 border-t border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-3 text-[13.5px]">
            <Link
              to={ROUTES.CLIENT.ACHIEVEMENTS}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-secondary)] hover:text-[#008C6B] dark:hover:text-[#34D399] transition-colors"
            >
              <Award className="h-4 w-4 text-[#008C6B] dark:text-[#34D399]" />
              <span>Xem huy hiệu thành tích</span>
            </Link>
            <Link
              to={ROUTES.CLIENT.SUBMISSIONS}
              className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] transition-colors"
            >
              <CheckCircle2 className="h-4 w-4 text-[var(--color-stone)]" />
              <span>Lịch sử nộp bài</span>
            </Link>
          </div>
        </div>
      </section>

      {/* E. Ghi chú cuối trang */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1 text-[13px] text-[var(--color-stone)]">
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-3.5 w-3.5 shrink-0" />
          Số liệu được tính trực tiếp từ lịch sử học tập và bài nộp của bạn.
        </span>
      </div>
    </div>
  );
}
