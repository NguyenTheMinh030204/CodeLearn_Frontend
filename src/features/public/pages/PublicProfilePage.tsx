import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  BookOpen,
  Calendar,
  CheckCircle2,
  Code2,
  Download,
  GraduationCap,
  Target,
  Trophy,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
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
import {
  BadgeDetailModal,
  type BadgeDetailModalData,
} from '@/shared/components/ui/BadgeDetailModal';
import {
  analyticsService,
  type ActivityHeatmapData,
  type PublicLearnerProfile,
} from '@/services';
import { AchievementShareCardModal } from '@/features/public/components/AchievementShareCardModal';
import { ActivityHeatmap } from '@/shared/components/data-display/ActivityHeatmap';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { Button } from '@/shared/components/ui/Button';
import { formatDate } from '@/shared/utils/format';

const COURSE_LEVEL_LABELS: Record<string, string> = {
  Beginner: 'Cơ bản',
  Intermediate: 'Trung cấp',
  Advanced: 'Nâng cao',
};

export function PublicProfilePage() {
  const { userId } = useParams<{ userId: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const isAuthenticated = Boolean(user);

  const [profile, setProfile] = useState<PublicLearnerProfile | null>(null);
  const [heatmap, setHeatmap] = useState<ActivityHeatmapData | null>(null);
  const [shareOpen, setShareOpen] = useState(false);
  const [selectedBadge, setSelectedBadge] = useState<BadgeDetailModalData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    if (!userId) {
      setError('Không tìm thấy mã học viên.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const [profileData, heatmapData] = await Promise.all([
        analyticsService.getPublicProfile(userId),
        analyticsService.getPublicActivityHeatmap(userId, 365),
      ]);
      setProfile(profileData);
      setHeatmap(heatmapData);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải hồ sơ năng lực học viên.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [userId]);

  const categorySkills = profile?.categorySkills ?? [];
  const completedCourses = profile?.completedCourses ?? [];
  const recentContests = profile?.recentContests ?? [];
  const hasAnySkillActivity = categorySkills.some(
    (s) => s.lessonsCompleted > 0 || s.problemsSolved > 0
  );

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#130D24] text-[#171329] dark:text-[#F8FAFC]">
      {/* Top action bar (hidden when printing) */}
      <header className="sticky top-0 z-20 border-b border-[#E5E1EF] dark:border-[#32225C] bg-white/95 dark:bg-[#1A1230]/95 backdrop-blur-xs print:hidden">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 h-15 flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to={isAuthenticated ? ROUTES.CLIENT.HOME : ROUTES.HOME}
              className="shrink-0"
              aria-label="Về trang chủ CodeLearn"
            >
              <BrandLogo size="sm" />
            </Link>
            <span className="h-4 w-px bg-[#E5E1EF] dark:bg-[#32225C] hidden sm:inline-block" />
            <button
              type="button"
              onClick={() => navigate(-1)}
              className="hidden sm:inline-flex items-center gap-1.5 text-[13.5px] font-medium text-[#625B75] dark:text-[#B4ACC9] hover:text-[#171329] dark:hover:text-white transition-colors"
            >
              <ArrowLeft className="h-4 w-4" />
              <span>Quay lại</span>
            </button>
          </div>

          {profile && (
            <Button
              size="sm"
              variant="outline"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() => setShareOpen(true)}
            >
              Xuất thẻ thành tích (PNG)
            </Button>
          )}
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-7 print:max-w-none print:p-0">
        {loading ? (
          <PageSkeleton />
        ) : error || !profile ? (
          <div className="max-w-xl mx-auto pt-8">
            <ErrorState message={error || 'Không tìm thấy hồ sơ học viên.'} onRetry={loadData} />
          </div>
        ) : (
          <div id="portfolio-print-sheet" className="space-y-6 print:space-y-4">
            {/* A. Portfolio Header Card */}
            <section className="rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] shadow-2xs overflow-hidden print:shadow-none">
              <div className="p-6 sm:p-7 space-y-6">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <Avatar
                      name={profile.fullName}
                      src={profile.avatarUrl}
                      size="lg"
                      className="h-16 w-16 text-[20px] ring-2 ring-[#E5E1EF] dark:ring-[#362666] shrink-0"
                    />
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <h1 className="text-[24px] sm:text-[26px] font-bold tracking-tight text-[#171329] dark:text-[#F8FAFC] leading-tight truncate">
                          {profile.fullName}
                        </h1>
                        {profile.rank > 0 && (
                          <Badge tone="purple" icon={<Trophy className="h-3 w-3" />}>
                            Hạng #{profile.rank}
                          </Badge>
                        )}
                        {user?.id === profile.userId && (
                          <Badge tone="teal" className="print:hidden">
                            Hồ sơ của bạn
                          </Badge>
                        )}
                      </div>
                      <p className="inline-flex items-center gap-1.5 text-[13px] text-[#625B75] dark:text-[#B4ACC9]">
                        <Calendar className="h-3.5 w-3.5 shrink-0" />
                        <span>Tham gia CodeLearn từ {formatDate(profile.joinedAt)}</span>
                      </p>
                      {profile.bio && (
                        <p className="text-[14px] text-[#3B3254] dark:text-[#CBD5E1] leading-relaxed max-w-2xl pt-0.5">
                          {profile.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Difficulty Donut Ring */}
                  {(() => {
                    const { easy, medium, hard } = profile.solvedByDifficulty;
                    const total = easy + medium + hard;
                    const r = 34;
                    const c = 2 * Math.PI * r;
                    const easyLen = total > 0 ? (easy / total) * c : 0;
                    const medLen = total > 0 ? (medium / total) * c : 0;
                    const hardLen = total > 0 ? (hard / total) * c : 0;

                    return (
                      <div className="flex items-center gap-4 px-4 py-3 rounded-[10px] border border-[#E5E1EF] dark:border-[#32225C] bg-[#FAFAFC] dark:bg-[#241747]/70 shrink-0">
                        <div className="relative h-20 w-20 shrink-0 flex items-center justify-center">
                          <svg className="h-20 w-20 -rotate-90" viewBox="0 0 84 84" aria-hidden="true">
                            <circle
                              cx="42"
                              cy="42"
                              r={r}
                              fill="none"
                              strokeWidth="7"
                              className="stroke-[#E5E1EF] dark:stroke-[#32225C]"
                            />
                            {easyLen > 0 && (
                              <circle
                                cx="42"
                                cy="42"
                                r={r}
                                fill="none"
                                strokeWidth="7"
                                stroke="#16A34A"
                                strokeDasharray={`${easyLen} ${c}`}
                                strokeDashoffset={0}
                              />
                            )}
                            {medLen > 0 && (
                              <circle
                                cx="42"
                                cy="42"
                                r={r}
                                fill="none"
                                strokeWidth="7"
                                stroke="#F59E0B"
                                strokeDasharray={`${medLen} ${c}`}
                                strokeDashoffset={-easyLen}
                              />
                            )}
                            {hardLen > 0 && (
                              <circle
                                cx="42"
                                cy="42"
                                r={r}
                                fill="none"
                                strokeWidth="7"
                                stroke="#DC2626"
                                strokeDasharray={`${hardLen} ${c}`}
                                strokeDashoffset={-(easyLen + medLen)}
                              />
                            )}
                          </svg>
                          <div className="absolute inset-0 flex flex-col items-center justify-center">
                            <span className="text-[16px] font-bold tabular-nums leading-none">
                              {total}
                            </span>
                            <span className="text-[10px] text-[#64748B] dark:text-[#94A3B8]">
                              đã giải
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 text-[12px] tabular-nums">
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-[#15803D] dark:text-[#4ADE80] font-medium">
                              <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                              Dễ
                            </span>
                            <strong className="text-[#171329] dark:text-[#F8FAFC]">{easy}</strong>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-[#B45309] dark:text-[#FBBF24] font-medium">
                              <span className="h-2 w-2 rounded-full bg-[#F59E0B]" />
                              Trung bình
                            </span>
                            <strong className="text-[#171329] dark:text-[#F8FAFC]">{medium}</strong>
                          </div>
                          <div className="flex items-center justify-between gap-4">
                            <span className="inline-flex items-center gap-1.5 text-[#DC2626] dark:text-[#F87171] font-medium">
                              <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                              Khó
                            </span>
                            <strong className="text-[#171329] dark:text-[#F8FAFC]">{hard}</strong>
                          </div>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* 4 KPI tiles */}
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5 pt-5 border-t border-[#F1F5F9] dark:border-[#2D2052]">
                  <div className="p-4 rounded-[10px] border border-[#E5E1EF] dark:border-[#32225C] bg-[#FAFAFC] dark:bg-[#241747]/70">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#625B75] dark:text-[#B4ACC9]">
                      <Trophy className="h-3.5 w-3.5 text-[#008C6B] dark:text-[#34D399]" />
                      <span>Điểm tích lũy</span>
                    </span>
                    <strong className="block tabular-nums text-[24px] font-bold text-[#008C6B] dark:text-[#34D399] mt-1">
                      {profile.totalPoints}
                    </strong>
                    <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                      Toàn thời gian
                    </span>
                  </div>

                  <div className="p-4 rounded-[10px] border border-[#E5E1EF] dark:border-[#32225C] bg-[#FAFAFC] dark:bg-[#241747]/70">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#625B75] dark:text-[#B4ACC9]">
                      <Code2 className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                      <span>Bài tập đã giải</span>
                    </span>
                    <strong className="block tabular-nums text-[24px] font-bold text-[#171329] dark:text-[#F8FAFC] mt-1">
                      {profile.solvedCount}
                    </strong>
                    <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      Dễ {profile.solvedByDifficulty.easy} · TB {profile.solvedByDifficulty.medium} · Khó{' '}
                      {profile.solvedByDifficulty.hard}
                    </span>
                  </div>

                  <div className="p-4 rounded-[10px] border border-[#E5E1EF] dark:border-[#32225C] bg-[#FAFAFC] dark:bg-[#241747]/70">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#625B75] dark:text-[#B4ACC9]">
                      <Target className="h-3.5 w-3.5 text-[#0EA5E9]" />
                      <span>Tỷ lệ Accepted</span>
                    </span>
                    <strong className="block tabular-nums text-[24px] font-bold text-[#171329] dark:text-[#F8FAFC] mt-1">
                      {profile.acceptedRatePercent}%
                    </strong>
                    <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      {profile.acceptedCount}/{profile.totalSubmissionsCount} lượt nộp
                    </span>
                  </div>

                  <div className="p-4 rounded-[10px] border border-[#E5E1EF] dark:border-[#32225C] bg-[#FAFAFC] dark:bg-[#241747]/70">
                    <span className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#625B75] dark:text-[#B4ACC9]">
                      <BookOpen className="h-3.5 w-3.5 text-[#0D9488] dark:text-[#2DD4BF]" />
                      <span>Tiến độ học tập</span>
                    </span>
                    <strong className="block tabular-nums text-[24px] font-bold text-[#171329] dark:text-[#F8FAFC] mt-1">
                      {profile.lessonsCompleted}
                    </strong>
                    <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                      bài học · {profile.coursesCompleted}/{profile.enrolledCoursesCount} khóa hoàn thành
                    </span>
                  </div>
                </div>
              </div>
            </section>

            {/* B. Activity Heatmap & Streak */}
            {heatmap && (
              <ActivityHeatmap
                data={heatmap}
                title="Nhịp độ luyện tập 12 tháng gần nhất"
                className="print:break-inside-avoid print:shadow-none"
              />
            )}

            {/* C. Skills Chart + Badges */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
              <section className="lg:col-span-7 rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] shadow-2xs p-5 sm:p-6 flex flex-col justify-between space-y-4 print:break-inside-avoid print:shadow-none">
                <div className="space-y-1">
                  <h2 className="text-[17px] font-semibold tracking-tight text-[#171329] dark:text-[#F8FAFC]">
                    Phân bố kỹ năng theo lĩnh vực
                  </h2>
                  <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9]">
                    Số bài học hoàn thành và bài tập đã giải theo 7 danh mục chuẩn CodeLearn.
                  </p>
                </div>

                {!hasAnySkillActivity ? (
                  <div className="py-10 text-center rounded-[10px] border border-dashed border-[#E5E1EF] dark:border-[#362666] text-[13.5px] text-[#625B75] dark:text-[#94A3B8]">
                    Học viên chưa có hoạt động hoàn thành bài học hoặc bài tập theo danh mục.
                  </div>
                ) : (
                  <div className="space-y-3">
                    <div className="flex flex-wrap items-center gap-4 text-[12.5px] text-[#625B75] dark:text-[#B4ACC9]">
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-[2px] bg-[#0D9488]" />
                        <span>Bài học hoàn thành</span>
                      </span>
                      <span className="inline-flex items-center gap-1.5">
                        <span className="h-2.5 w-2.5 rounded-[2px] bg-[#6D28D9]" />
                        <span>Bài tập đã giải</span>
                      </span>
                    </div>

                    <div className="h-[260px] w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart
                          data={categorySkills}
                          margin={{ top: 8, right: 12, left: -16, bottom: 0 }}
                        >
                          <CartesianGrid strokeDasharray="3 3" stroke="#ECEEF4" vertical={false} />
                          <XAxis
                            dataKey="categoryCode"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11, fill: '#625B75' }}
                          />
                          <YAxis
                            allowDecimals={false}
                            axisLine={false}
                            tickLine={false}
                            tick={{ fontSize: 11.5, fill: '#625B75' }}
                          />
                          <Tooltip
                            contentStyle={{
                              borderRadius: 10,
                              border: '1px solid #E5E1EF',
                              fontSize: 13,
                              padding: '8px 12px',
                            }}
                          />
                          <Bar
                            dataKey="lessonsCompleted"
                            name="Bài học hoàn thành"
                            fill="#0D9488"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={24}
                          />
                          <Bar
                            dataKey="problemsSolved"
                            name="Bài tập đã giải"
                            fill="#6D28D9"
                            radius={[4, 4, 0, 0]}
                            maxBarSize={24}
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </section>

              <section className="lg:col-span-5 rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] shadow-2xs p-5 sm:p-6 space-y-4 print:break-inside-avoid print:shadow-none">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[17px] font-semibold tracking-tight text-[#171329] dark:text-[#F8FAFC] inline-flex items-center gap-2">
                    <Award className="h-4.5 w-4.5 text-[#008C6B] dark:text-[#34D399]" />
                    <span>Huy hiệu đạt được</span>
                  </h2>
                  <span className="text-[12.5px] tabular-nums text-[#625B75] dark:text-[#94A3B8]">
                    {profile.earnedBadges.length}/{profile.totalBadgesCount}
                  </span>
                </div>

                {profile.earnedBadges.length === 0 ? (
                  <div className="py-10 text-center rounded-[10px] border border-dashed border-[#E5E1EF] dark:border-[#362666] text-[13.5px] text-[#625B75] dark:text-[#94A3B8]">
                    Chưa mở khóa huy hiệu nào.
                  </div>
                ) : (
                  <div className="flex flex-wrap gap-2.5">
                    {profile.earnedBadges.map((badge) => (
                      <button
                        key={badge.id}
                        type="button"
                        onClick={() =>
                          setSelectedBadge({
                            ...badge,
                            isEarned: true,
                          })
                        }
                        className="inline-flex items-center gap-2 px-3 py-2 rounded-[8px] border border-[#A7F3D0] dark:border-[#065F46] bg-[#ECFDF5]/60 dark:bg-[#052E16]/30 hover:border-[#10B981] dark:hover:border-[#34D399] transition-colors cursor-pointer text-left"
                      >
                        <div className="h-7 w-7 rounded-[6px] bg-white dark:bg-[#241747] border border-[#A7F3D0] dark:border-[#065F46] flex items-center justify-center shrink-0 overflow-hidden">
                          {badge.iconUrl ? (
                            <img
                              src={badge.iconUrl}
                              alt={badge.name}
                              className="h-full w-full object-cover"
                            />
                          ) : (
                            <Award className="h-4 w-4 text-[#008C6B] dark:text-[#34D399]" />
                          )}
                        </div>
                        <span className="text-[13px] font-medium text-[#171329] dark:text-[#F8FAFC]">
                          {badge.name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}
              </section>
            </div>

            {/* D. Completed Courses + Recent Contests */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <section className="lg:col-span-6 rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] shadow-2xs p-5 sm:p-6 space-y-4 print:break-inside-avoid print:shadow-none">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[17px] font-semibold tracking-tight text-[#171329] dark:text-[#F8FAFC] inline-flex items-center gap-2">
                    <GraduationCap className="h-4.5 w-4.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                    <span>Khóa học đã hoàn thành</span>
                  </h2>
                  <span className="text-[12.5px] tabular-nums text-[#625B75] dark:text-[#94A3B8]">
                    {completedCourses.length} khóa
                  </span>
                </div>

                {completedCourses.length === 0 ? (
                  <div className="py-8 text-center rounded-[10px] border border-dashed border-[#E5E1EF] dark:border-[#362666] text-[13.5px] text-[#625B75] dark:text-[#94A3B8]">
                    Chưa có khóa học nào hoàn thành 100%.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F1F5F9] dark:divide-[#2D2052]">
                    {completedCourses.map((course) => (
                      <li
                        key={course.courseId}
                        className="py-3 first:pt-0 last:pb-0 flex items-start justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-[12px] font-mono text-[#625B75] dark:text-[#94A3B8]">
                              {course.code}
                            </span>
                            <Badge tone="neutral">
                              {COURSE_LEVEL_LABELS[course.level] ?? course.level}
                            </Badge>
                          </div>
                          <p className="text-[14.5px] font-semibold text-[#171329] dark:text-[#F8FAFC]">
                            {course.title}
                          </p>
                          <p className="text-[12.5px] text-[#625B75] dark:text-[#94A3B8]">
                            {course.categoryName} · Hoàn thành {formatDate(course.completedAt)}
                          </p>
                        </div>
                        <CheckCircle2 className="h-4.5 w-4.5 text-[#008C6B] dark:text-[#34D399] shrink-0 mt-1" />
                      </li>
                    ))}
                  </ul>
                )}
              </section>

              <section className="lg:col-span-6 rounded-[12px] border border-[#E5E1EF] dark:border-[#32225C] bg-white dark:bg-[#1E1638] shadow-2xs p-5 sm:p-6 space-y-4 print:break-inside-avoid print:shadow-none">
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[17px] font-semibold tracking-tight text-[#171329] dark:text-[#F8FAFC] inline-flex items-center gap-2">
                    <Trophy className="h-4.5 w-4.5 text-[#D97706] dark:text-[#FBBF24]" />
                    <span>Kỳ thi lập trình đã tham gia</span>
                  </h2>
                  <span className="text-[12.5px] tabular-nums text-[#625B75] dark:text-[#94A3B8]">
                    {recentContests.length} kỳ thi
                  </span>
                </div>

                {recentContests.length === 0 ? (
                  <div className="py-8 text-center rounded-[10px] border border-dashed border-[#E5E1EF] dark:border-[#362666] text-[13.5px] text-[#625B75] dark:text-[#94A3B8]">
                    Chưa tham gia kỳ thi lập trình nào.
                  </div>
                ) : (
                  <ul className="divide-y divide-[#F1F5F9] dark:divide-[#2D2052]">
                    {recentContests.map((contest) => (
                      <li
                        key={contest.contestId}
                        className="py-3 first:pt-0 last:pb-0 flex items-center justify-between gap-3"
                      >
                        <div className="min-w-0 space-y-0.5">
                          <span className="text-[12px] font-mono text-[#625B75] dark:text-[#94A3B8]">
                            {contest.code} · {formatDate(contest.startAt)}
                          </span>
                          <p className="text-[14.5px] font-semibold text-[#171329] dark:text-[#F8FAFC] truncate">
                            {contest.title}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <strong className="block tabular-nums text-[15px] font-bold text-[#008C6B] dark:text-[#34D399]">
                            {contest.totalPoints} điểm
                          </strong>
                          <span className="text-[12px] tabular-nums text-[#625B75] dark:text-[#94A3B8]">
                            {contest.solvedCount}/{contest.totalProblems} bài
                          </span>
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Print-only attribution footer */}
            <footer className="hidden print:flex items-center justify-between pt-3 border-t border-[#E5E1EF] text-[11px] text-[#64748B]">
              <span>Hồ sơ năng lực lập trình viên — CodeLearn</span>
              <span>{window.location.href}</span>
            </footer>
          </div>
        )}
      </main>

      {profile && (
        <AchievementShareCardModal
          open={shareOpen}
          onClose={() => setShareOpen(false)}
          profile={profile}
          heatmap={heatmap}
        />
      )}

      <BadgeDetailModal badge={selectedBadge} onClose={() => setSelectedBadge(null)} />
    </div>
  );
}
