import { useEffect, useState } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  ArrowRight,
  BookOpen,
  Cpu,
  FileCode2,
  FileText,
  Send,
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
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6D28D9] hover:underline"
              >
                <span>Chi tiết bài nộp</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.submissionsByDay} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEDED" vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#5A5A5C' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5A5A5C' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E5', fontSize: 13 }} />
                <Bar dataKey="submissions" name="Tổng lượt nộp" fill="#6D28D9" radius={[4, 4, 0, 0]} />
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
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#6D28D9] hover:underline"
              >
                <span>Xem tất cả</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            }
          />
          <ul className="divide-y divide-[#EDEDED]">
            {stats.recentSubmissions.map((item) => (
              <li key={item.id}>
                <Link
                  to={ROUTES.ADMIN.SUBMISSIONS}
                  className="py-2.5 flex items-center justify-between gap-2 hover:bg-[#F8FAFC] rounded-[6px] px-1.5 -mx-1.5 transition-colors"
                >
                  <div className="min-w-0">
                    <p className="text-[13px] font-medium text-[#0A0A0A] truncate">{item.userName}</p>
                    <p className="text-[12px] text-[#5A5A5C] truncate">{item.problemTitle}</p>
                    <p className="text-[11px] text-[#888888]">{formatDateTime(item.submittedAt)}</p>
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
