import { useEffect, useState } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { adminService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { SectionHeader } from '@/shared/components/data-display/SectionHeader';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Card } from '@/shared/components/ui/Card';
import type { AiMode, AiUsageLog } from '@/shared/types/ai-badge.types';
import { formatDateTime } from '@/shared/utils/format';

type UsageRow = AiUsageLog & { userName: string };

const AI_STATS_PAGE_SIZE = 10;

export function AdminAiStatsPage() {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);
  const [data, setData] = useState<{
    totalConversations: number;
    usageLogs: UsageRow[];
    modeDistribution: Array<{ mode: AiMode; count: number; tokens: number }>;
  } | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getAiMonitoringData();
      setData({
        totalConversations:
          'totalConversations' in res && typeof res.totalConversations === 'number'
            ? res.totalConversations
            : (res.conversations?.length ?? 0),
        usageLogs: res.usageLogs,
        modeDistribution: res.modeDistribution,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thống kê AI.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  if (loading) return <PageSkeleton />;
  if (error || !data) return <ErrorState message={error || 'Chưa có dữ liệu.'} onRetry={loadData} />;

  const totalCalls = data.usageLogs.length;
  const totalTokens = data.usageLogs.reduce((sum, l) => sum + l.totalTokens, 0);
  const successCalls = data.usageLogs.filter((l) => l.status === 'Success').length;
  const successRate = totalCalls > 0 ? Math.round((successCalls / totalCalls) * 100) : 0;

  const columns: ColumnDef<UsageRow>[] = [
    {
      key: 'user',
      header: 'Người dùng',
      render: (row) => <span className="font-medium text-[var(--color-ink)]">{row.userName}</span>,
    },
    {
      key: 'mode',
      header: 'Chế độ AI',
      render: (row) => <Badge tone="neutral">{row.mode}</Badge>,
    },
    {
      key: 'tokens',
      header: 'Token tiêu thụ',
      align: 'right',
      render: (row) => <span >{row.totalTokens}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => (
        <Badge tone={row.status === 'Success' ? 'success' : 'error'}>
          {row.status === 'Success' ? 'Thành công' : 'Thất bại'}
        </Badge>
      ),
    },
    {
      key: 'createdAt',
      header: 'Thời điểm',
      render: (row) => <span className="text-[13px] text-[var(--color-stone)]">{formatDateTime(row.createdAt)}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Thống kê sử dụng AI"
        description="Theo dõi số lượt gọi AI, phân bố theo chế độ và mức tiêu thụ token phục vụ kiểm soát chi phí (BR-12)."
        actions={<AdminRefreshButton onRefresh={loadData} loading={loading} />}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard label="Tổng lượt gọi AI" value={totalCalls} />
        <StatCard label="Số cuộc hội thoại" value={data.totalConversations} />
        <StatCard label="Tổng token ghi nhận" value={totalTokens.toLocaleString('vi-VN')} />
        <StatCard label="Tỷ lệ phản hồi thành công" value={`${successRate}%`} accent />
      </div>

      <Card padding="md">
        <SectionHeader
          title="Phân bố lượt sử dụng theo chế độ AI"
          description="Số lượt gọi theo từng chế độ hỗ trợ học tập (đơn vị: lượt)"
          className="mb-4"
        />
        <div className="h-[250px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data.modeDistribution} margin={{ top: 8, right: 12, left: -16, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--color-hairline)" vertical={false} />
              <XAxis dataKey="mode" tick={{ fontSize: 12, fill: 'var(--color-stone)' }} />
              <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: 'var(--color-stone)' }} />
              <Tooltip contentStyle={{ borderRadius: 8, border: '1px solid var(--color-hairline)', backgroundColor: 'var(--color-surface)', color: 'var(--color-ink)', fontSize: 13 }} />
              <Bar dataKey="count" name="Số lượt gọi" fill="#6D28D9" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Card>

      <div className="space-y-3">
        <SectionHeader title="Nhật ký gọi AI gần đây" />
        <Table
          columns={columns}
          data={data.usageLogs.slice((page - 1) * AI_STATS_PAGE_SIZE, page * AI_STATS_PAGE_SIZE)}
          rowKey={(r) => r.id}
        />
        <Pagination
          page={page}
          totalPages={Math.max(1, Math.ceil(data.usageLogs.length / AI_STATS_PAGE_SIZE))}
          totalItems={data.usageLogs.length}
          pageSize={AI_STATS_PAGE_SIZE}
          onPageChange={setPage}
        />
      </div>
    </div>
  );
}
