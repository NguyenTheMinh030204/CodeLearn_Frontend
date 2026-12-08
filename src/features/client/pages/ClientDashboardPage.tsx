import { useEffect, useState } from 'react';
import { ArrowRight, Award, BookOpen, CheckCircle2, Code2, Compass } from 'lucide-react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { analyticsService, type ClientDashboardData } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';

export function ClientDashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<ClientDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getClientDashboard(user.id);
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu học tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id]);

  if (loading) return <PageSkeleton />;
  if (error || !data || !user) {
    return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadData} />;
  }

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Bảng điều khiển' },
        ]}
      />

      {/* Personal Learning Header */}
      <section className="rounded-[12px] border border-[#E5E5E5] bg-[#FAFAFA] p-6 sm:p-8 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="flex items-center gap-4">
          <Avatar name={user.fullName} src={user.avatarUrl} size="lg" />
          <div className="space-y-1">
            <span className="text-[12px] font-mono font-medium uppercase tracking-wider text-[#008C6B]">
              Hồ sơ học tập cá nhân
            </span>
            <h1 className="text-[24px] font-bold tracking-tight text-[#0A0A0A]">
              Chào {user.fullName}
            </h1>
            <p className="text-[14px] text-[#5A5A5C]">
              Theo dõi quá trình hoàn thành khóa học và kết quả luyện tập của bạn.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 lg:gap-6 pt-4 lg:pt-0 border-t lg:border-t-0 border-[#E5E5E5]">
          <div>
            <span className="text-[12px] text-[#5A5A5C] block">Khóa đang học</span>
            <strong className="text-[20px] font-semibold text-[#0A0A0A]">
              {data.enrolledCoursesCount}
            </strong>
          </div>
          <div>
            <span className="text-[12px] text-[#5A5A5C] block">Bài đã hoàn thành</span>
            <strong className="text-[20px] font-semibold text-[#0A0A0A]">
              {data.completedLessonsCount}
            </strong>
          </div>
          <div>
            <span className="text-[12px] text-[#5A5A5C] block">Bài tập Accepted</span>
            <strong className="text-[20px] font-semibold text-[#008C6B]">
              {data.solvedProblemsCount}
            </strong>
          </div>
          <div>
            <span className="text-[12px] text-[#5A5A5C] block">Tỷ lệ đúng</span>
            <strong className="text-[20px] font-semibold text-[#0A0A0A]">
              {data.acceptedRatePercent}%
            </strong>
          </div>
        </div>
      </section>

      {/* Active Courses */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="text-[20px] font-semibold text-[#0A0A0A]">Khóa học đang theo học</h2>
            <p className="text-[13px] text-[#5A5A5C]">
              Tiếp tục từ bài học gần nhất để duy trì nhịp độ học tập.
            </p>
          </div>
          <Link to={ROUTES.CLIENT.MY_COURSES} className="text-[13px] font-medium text-[#0A0A0A] hover:underline">
            Xem tất cả →
          </Link>
        </div>

        {data.recentCourses.length === 0 ? (
          <EmptyState
            title="Bạn chưa đăng ký khóa học nào"
            description="Khám phá thư viện khóa học để bắt đầu lộ trình học lập trình."
            action={
              <Link to={ROUTES.CLIENT.COURSES}>
                <Button size="sm" leftIcon={<Compass className="h-4 w-4" />}>
                  Khám phá khóa học
                </Button>
              </Link>
            }
          />
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {data.recentCourses.map((course) => (
              <Link
                key={course.id}
                to={ROUTES.CLIENT.COURSE_DETAIL(course.id)}
                className="group rounded-[10px] border border-[#E5E5E5] bg-white overflow-hidden hover:border-[#0A0A0A] transition-colors flex flex-col justify-between"
              >
                <div>
                  <CourseIllustration
                    categoryCode={course.categoryCode}
                    thumbnailUrl={course.thumbnailUrl}
                    title={course.title}
                    compact
                  />
                  <div className="p-5 space-y-1.5">
                    <span className="text-[12px] text-[#5A5A5C]">{course.categoryName}</span>
                    <h3 className="text-[15px] font-semibold text-[#0A0A0A] group-hover:underline">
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
                  <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#0A0A0A]">
                    Tiếp tục học <ArrowRight className="h-3.5 w-3.5" />
                  </span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </section>

      {/* Activity Chart & Recommended Problems */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 rounded-[10px] border border-[#E5E5E5] bg-white p-5 space-y-4">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h2 className="text-[17px] font-semibold text-[#0A0A0A]">
                Nhịp độ luyện tập 7 ngày gần nhất
              </h2>
              <p className="text-[12px] text-[#5A5A5C]">
                Bài học hoàn thành và lượt nộp bài (đơn vị: lượt)
              </p>
            </div>
            <Badge tone="neutral">{data.totalPoints} điểm tích lũy</Badge>
          </div>

          <div className="h-[240px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={data.activityChart} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEDED" vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#5A5A5C' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5A5A5C' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E5', fontSize: 13 }} />
                <Bar dataKey="submissionsCount" name="Lượt nộp bài" fill="#0A0A0A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="lessonsCompleted" name="Bài học hoàn thành" fill="#00B48A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 rounded-[10px] border border-[#E5E5E5] bg-white p-5 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[17px] font-semibold text-[#0A0A0A]">Bài tập gợi ý tiếp theo</h2>
              <Link to={ROUTES.CLIENT.PROBLEMS} className="text-[13px] text-[#3772CF] hover:underline">
                Tất cả
              </Link>
            </div>

            {data.recommendedProblems.length === 0 ? (
              <EmptyState title="Bạn đã hoàn thành hết bài gợi ý" className="py-6" />
            ) : (
              <ul className="divide-y divide-[#EDEDED]">
                {data.recommendedProblems.map((p) => (
                  <li key={p.id} className="py-2.5 flex items-center justify-between gap-2">
                    <Link
                      to={ROUTES.CLIENT.PROBLEM_WORKSPACE(p.id)}
                      className="min-w-0 group flex items-center gap-2"
                    >
                      <Code2 className="h-4 w-4 text-[#5A5A5C] shrink-0" />
                      <span className="text-[13px] font-medium text-[#0A0A0A] group-hover:underline truncate">
                        {p.code} — {p.title}
                      </span>
                    </Link>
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
                  </li>
                ))}
              </ul>
            )}
          </div>

          <div className="pt-3 border-t border-[#EDEDED] flex items-center justify-between text-[13px]">
            <Link
              to={ROUTES.CLIENT.ACHIEVEMENTS}
              className="inline-flex items-center gap-1.5 text-[#3A3A3C] hover:text-[#0A0A0A]"
            >
              <Award className="h-4 w-4 text-[#008C6B]" />
              <span>Xem huy hiệu thành tích</span>
            </Link>
            <Link
              to={ROUTES.CLIENT.SUBMISSIONS}
              className="inline-flex items-center gap-1.5 text-[#3A3A3C] hover:text-[#0A0A0A]"
            >
              <CheckCircle2 className="h-4 w-4 text-[#5A5A5C]" />
              <span>Lịch sử nộp bài</span>
            </Link>
          </div>
        </div>
      </section>

      <div className="flex flex-wrap items-center justify-between gap-3 pt-2 text-[13px] text-[#5A5A5C]">
        <span className="inline-flex items-center gap-1.5">
          <BookOpen className="h-4 w-4" />
          Số liệu được tính trực tiếp từ lịch sử học tập và bài nộp của bạn.
        </span>
      </div>
    </div>
  );
}
