import { useEffect, useState } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  AlertTriangle,
  ArrowRight,
  BookOpen,
  Cpu,
  FileCode2,
  FileText,
  History,
  Send,
  Trophy,
  Users,
} from 'lucide-react';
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
import { ROUTES } from '@/app/routes/route-paths';
import { adminService, type AdminDashboardStats } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { SectionHeader } from '@/shared/components/data-display/SectionHeader';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Card } from '@/shared/components/ui/Card';
import { formatDateTime } from '@/shared/utils/format';

interface DashboardOverviewExtras {
  lockedUsers: number;
  publishedCourses: number;
  publishedProblems: number;
  ragSynced: number;
  totalRagLessons: number;
  totalConversations: number;
  totalSubmissionsAll: number;
  acceptedSubmissionsAll: number;
}

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [extras, setExtras] = useState<DashboardOverviewExtras | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = async () => {
    setLoading(true);
    setError('');
    try {
      const [dashboardRes, users, courses, problems, aiData, submissions] =
        await Promise.all([
          adminService.getDashboardStats(),
          adminService.getUsers(),
          adminService.getCourses(),
          adminService.getProblems(),
          adminService.getAiMonitoringData(),
          adminService.getSubmissions(),
        ]);

      setStats(dashboardRes);
      setExtras({
        lockedUsers: users.filter((u) => u.isLocked).length,
        publishedCourses: courses.filter((c) => c.isPublished).length,
        publishedProblems: problems.filter((p) => p.isPublished).length,
        ragSynced: aiData.lessons.filter((l) => l.embeddingStatus === 'Synced').length,
        totalRagLessons: aiData.lessons.length,
        totalConversations:
          'totalConversations' in aiData && typeof aiData.totalConversations === 'number'
            ? aiData.totalConversations
            : (aiData.conversations?.length ?? 0),
        totalSubmissionsAll: submissions.length,
        acceptedSubmissionsAll: submissions.filter((s) => s.status === 'Accepted').length,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu quản trị.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadStats();
  }, []);

  if (loading) return <PageSkeleton />;
  if (error || !stats || !extras) {
    return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadStats} />;
  }

  const acceptedRate =
    extras.totalSubmissionsAll > 0
      ? Math.round((extras.acceptedSubmissionsAll / extras.totalSubmissionsAll) * 100)
      : 0;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan quản trị"
        description="Số liệu tổng hợp từ kho dữ liệu học tập, bài tập lập trình và hoạt động AI. Nhấn vào từng thẻ để đi tới trang quản lý tương ứng."
        actions={<AdminRefreshButton onRefresh={loadStats} loading={loading} />}
      />

      {/* Actionable Quick Ops */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          to={ROUTES.ADMIN.COURSES}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[7px] border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50 hover:text-[var(--color-brand)] text-[12.5px] font-medium text-[var(--color-ink-secondary)] transition-colors"
        >
          <BookOpen className="h-3.5 w-3.5" />
          <span>Quản lý khóa học</span>
        </Link>
        <Link
          to={ROUTES.ADMIN.PROBLEMS}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[7px] border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50 hover:text-[var(--color-brand)] text-[12.5px] font-medium text-[var(--color-ink-secondary)] transition-colors"
        >
          <FileCode2 className="h-3.5 w-3.5" />
          <span>Ngân hàng bài tập</span>
        </Link>
        <Link
          to={ROUTES.ADMIN.CONTESTS}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[7px] border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50 hover:text-[var(--color-brand)] text-[12.5px] font-medium text-[var(--color-ink-secondary)] transition-colors"
        >
          <Trophy className="h-3.5 w-3.5" />
          <span>Điều phối kỳ thi</span>
        </Link>
        <Link
          to={ROUTES.ADMIN.AUDIT_LOGS}
          className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[7px] border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/50 hover:text-[var(--color-brand)] text-[12.5px] font-medium text-[var(--color-ink-secondary)] transition-colors"
        >
          <History className="h-3.5 w-3.5" />
          <span>Nhật ký kiểm toán</span>
        </Link>
      </div>

      {(extras.lockedUsers > 0 ||
        stats.totalCourses - extras.publishedCourses > 0 ||
        extras.totalRagLessons - extras.ragSynced > 0) && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
          {extras.lockedUsers > 0 && (
            <Link
              to={`${ROUTES.ADMIN.USERS}?status=locked`}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] dark:border-[#991B1B] dark:bg-[#450A0A]/45 hover:brightness-98 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <AlertTriangle className="h-4 w-4 text-[#DC2626] dark:text-[#F87171] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#991B1B] dark:text-[#FCA5A5] truncate">
                    {extras.lockedUsers} tài khoản đang bị khóa
                  </p>
                  <p className="text-[11.5px] text-[#B91C1C]/80 dark:text-[#FCA5A5]/75">
                    Kiểm tra hoặc mở khóa ngay
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#DC2626] dark:text-[#F87171] shrink-0" />
            </Link>
          )}

          {stats.totalCourses - extras.publishedCourses > 0 && (
            <Link
              to={ROUTES.ADMIN.COURSES}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] dark:border-[#92400E] dark:bg-[#451A03]/45 hover:brightness-98 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <BookOpen className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[#92400E] dark:text-[#FDE68A] truncate">
                    {stats.totalCourses - extras.publishedCourses} khóa học chưa công khai
                  </p>
                  <p className="text-[11.5px] text-[#B45309]/80 dark:text-[#FDE68A]/75">
                    Rà soát và phát hành
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[#D97706] dark:text-[#FBBF24] shrink-0" />
            </Link>
          )}

          {extras.totalRagLessons - extras.ragSynced > 0 && (
            <Link
              to={ROUTES.ADMIN.AI_MONITORING}
              className="flex items-center justify-between gap-3 px-4 py-3 rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:border-[var(--color-brand)]/40 transition"
            >
              <div className="flex items-center gap-2.5 min-w-0">
                <Cpu className="h-4 w-4 text-[var(--color-brand)] shrink-0" />
                <div className="min-w-0">
                  <p className="text-[13px] font-semibold text-[var(--color-ink)] truncate">
                    {extras.totalRagLessons - extras.ragSynced} bài học chờ đồng bộ RAG
                  </p>
                  <p className="text-[11.5px] text-[var(--color-stone)]">
                    Mở trang theo dõi đồng bộ
                  </p>
                </div>
              </div>
              <ArrowRight className="h-4 w-4 text-[var(--color-brand)] shrink-0" />
            </Link>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard
          label="Người dùng"
          value={stats.totalUsers}
          subtext={extras.lockedUsers > 0 ? `${extras.lockedUsers} đang khóa` : 'Tất cả đang hoạt động'}
          icon={<Users className="h-4 w-4" />}
          to={ROUTES.ADMIN.USERS}
        />
        <StatCard
          label="Khóa học"
          value={stats.totalCourses}
          subtext={`${extras.publishedCourses} đang hiển thị`}
          icon={<BookOpen className="h-4 w-4" />}
          to={ROUTES.ADMIN.COURSES}
        />
        <StatCard
          label="Bài học"
          value={stats.totalLessons}
          subtext={`${extras.ragSynced}/${extras.totalRagLessons} đồng bộ RAG`}
          icon={<FileText className="h-4 w-4" />}
          to={ROUTES.ADMIN.LESSONS}
        />
        <StatCard
          label="Bài tập"
          value={stats.totalProblems}
          subtext={`${extras.publishedProblems} đang mở`}
          icon={<FileCode2 className="h-4 w-4" />}
          to={ROUTES.ADMIN.PROBLEMS}
        />
        <StatCard
          label="Lượt nộp bài"
          value={stats.totalSubmissions}
          subtext={`Tỷ lệ Accepted ${acceptedRate}%`}
          icon={<Send className="h-4 w-4" />}
          to={ROUTES.ADMIN.SUBMISSIONS}
        />
        <StatCard
          label="Lượt gọi AI"
          value={stats.totalAiCalls}
          subtext={`${extras.totalConversations} hội thoại`}
          icon={<Cpu className="h-4 w-4" />}
          accent
          to={ROUTES.ADMIN.AI_STATS}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card padding="md" className="lg:col-span-2">
          <SectionHeader
            title="Lượt nộp bài 7 ngày gần nhất"
            description="Tổng số bài nộp và số bài đạt Accepted theo ngày (đơn vị: lượt)"
            className="mb-4"
            actions={
              <Link
                to={ROUTES.ADMIN.SUBMISSIONS}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--color-brand)] hover:underline"
              >
                <span>Chi tiết bài nộp</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.submissionsByDay} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--color-hairline-soft)" vertical={false} />
                <XAxis dataKey="dateLabel" axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--color-stone)' }} />
                <YAxis allowDecimals={false} axisLine={false} tickLine={false} tick={{ fontSize: 12, fill: 'var(--color-stone)' }} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: 'var(--color-surface)',
                    borderRadius: 8,
                    border: '1px solid var(--color-hairline)',
                    color: 'var(--color-ink)',
                    fontSize: 13,
                  }}
                />
                <Bar dataKey="submissions" name="Tổng lượt nộp" fill="var(--color-primary)" radius={[4, 4, 0, 0]} />
                <Bar dataKey="accepted" name="Accepted" fill="#10B981" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card padding="md">
          <SectionHeader
            title="Hoạt động nộp bài gần đây"
            className="mb-3"
            actions={
              <Link
                to={ROUTES.ADMIN.SUBMISSIONS}
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[var(--color-brand)] hover:underline"
              >
                <span>Xem tất cả</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <ul className="divide-y divide-[var(--color-hairline-soft)]">
            {stats.recentSubmissions.map((item) => (
              <li key={item.id}>
                <Link
                  to={ROUTES.ADMIN.SUBMISSIONS}
                  className="py-2.5 flex items-center justify-between gap-2 hover:bg-[var(--color-surface-soft)] rounded-[6px] px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[var(--color-ink)] truncate">{item.userName}</p>
                    <p className="text-[12px] text-[var(--color-stone)] truncate">{item.problemTitle}</p>
                    <p className="text-[11px] text-[var(--color-muted)]">{formatDateTime(item.submittedAt)}</p>
                  </div>
                  <SubmissionStatusBadge status={item.status} />
                </Link>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
