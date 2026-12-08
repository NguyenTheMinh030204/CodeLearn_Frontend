import { useEffect, useState } from 'react';
import { BookOpen, Cpu, FileCode2, FileText, Send, Users } from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminService, type AdminDashboardStats } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { SectionHeader } from '@/shared/components/data-display/SectionHeader';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Card } from '@/shared/components/ui/Card';
import { formatDateTime } from '@/shared/utils/format';

export function AdminDashboardPage() {
  const [stats, setStats] = useState<AdminDashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadStats = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getDashboardStats();
      setStats(res);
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
  if (error || !stats) return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadStats} />;

  return (
    <div className="space-y-6">
      <PageHeader
        title="Tổng quan quản trị"
        description="Số liệu tổng hợp từ kho dữ liệu học tập, bài tập lập trình và hoạt động AI."
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard label="Người dùng" value={stats.totalUsers} icon={<Users className="h-4 w-4" />} />
        <StatCard label="Khóa học" value={stats.totalCourses} icon={<BookOpen className="h-4 w-4" />} />
        <StatCard label="Bài học" value={stats.totalLessons} icon={<FileText className="h-4 w-4" />} />
        <StatCard label="Bài tập" value={stats.totalProblems} icon={<FileCode2 className="h-4 w-4" />} />
        <StatCard label="Lượt nộp bài" value={stats.totalSubmissions} icon={<Send className="h-4 w-4" />} />
        <StatCard label="Lượt gọi AI" value={stats.totalAiCalls} icon={<Cpu className="h-4 w-4" />} accent />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <Card padding="md" className="lg:col-span-2">
          <SectionHeader
            title="Lượt nộp bài 7 ngày gần nhất"
            description="Tổng số bài nộp và số bài đạt Accepted theo ngày (đơn vị: lượt)"
            className="mb-4"
          />
          <div className="h-[260px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.submissionsByDay} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EDEDED" vertical={false} />
                <XAxis dataKey="dateLabel" tick={{ fontSize: 12, fill: '#5A5A5C' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: '#5A5A5C' }} />
                <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid #E5E5E5', fontSize: 13 }} />
                <Bar dataKey="submissions" name="Tổng lượt nộp" fill="#0A0A0A" radius={[4, 4, 0, 0]} />
                <Bar dataKey="accepted" name="Accepted" fill="#00B48A" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card padding="md">
          <SectionHeader title="Hoạt động nộp bài gần đây" className="mb-3" />
          <ul className="divide-y divide-[#EDEDED]">
            {stats.recentSubmissions.map((item) => (
              <li key={item.id} className="py-2.5 flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-[#0A0A0A] truncate">{item.userName}</p>
                  <p className="text-[12px] text-[#5A5A5C] truncate">{item.problemTitle}</p>
                  <p className="text-[11px] text-[#888888]">{formatDateTime(item.submittedAt)}</p>
                </div>
                <SubmissionStatusBadge status={item.status} />
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
