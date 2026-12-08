import { useEffect, useState } from 'react';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { analyticsService, type LeaderboardEntry, type LeaderboardPeriod } from '@/services';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Tabs } from '@/shared/components/ui/Tabs';
import { cn } from '@/shared/utils/cn';

export function LeaderboardPage() {
  const { user } = useAuth();
  const [period, setPeriod] = useState<LeaderboardPeriod>('all');
  const [entries, setEntries] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await analyticsService.getLeaderboard(user?.id ?? '', period);
      setEntries(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bảng xếp hạng.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id, period]);

  const topThree = entries.slice(0, 3);

  const columns: ColumnDef<LeaderboardEntry>[] = [
    {
      key: 'rank',
      header: 'Hạng',
      width: '80px',
      render: (row) => (
        <span className="font-mono font-semibold text-[#0A0A0A]">#{row.rank}</span>
      ),
    },
    {
      key: 'user',
      header: 'Học viên',
      render: (row) => (
        <div className="flex items-center gap-2.5">
          <Avatar name={row.fullName} src={row.avatarUrl} size="sm" />
          <span className="font-medium text-[#0A0A0A]">{row.fullName}</span>
          {row.isCurrentUser && <Badge tone="brand">Bạn</Badge>}
        </div>
      ),
    },
    {
      key: 'solved',
      header: 'Bài đã giải',
      align: 'right',
      render: (row) => <span className="font-mono">{row.solvedCount}</span>,
    },
    {
      key: 'accepted',
      header: 'Lượt Accepted',
      align: 'right',
      render: (row) => <span className="font-mono text-[#5A5A5C]">{row.acceptedCount}</span>,
    },
    {
      key: 'points',
      header: 'Điểm tích lũy',
      align: 'right',
      render: (row) => <span className="font-mono font-semibold text-[#008C6B]">{row.totalPoints}</span>,
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Bảng xếp hạng' },
        ]}
      />

      <div className="pb-5 border-b border-[#EDEDED] space-y-1.5">
        <span className="text-[12px] font-mono font-medium uppercase tracking-wider text-[#008C6B]">
          Cộng đồng học tập
        </span>
        <h1 className="text-[28px] font-bold tracking-tight text-[#0A0A0A]">Bảng xếp hạng</h1>
        <p className="text-[14px] text-[#5A5A5C]">
          Xếp hạng theo điểm tích lũy và số bài tập Accepted duy nhất của từng học viên.
        </p>
      </div>

      <Tabs
        activeKey={period}
        onChange={(k) => setPeriod(k as LeaderboardPeriod)}
        items={[
          { key: 'week', label: 'Tuần này' },
          { key: 'month', label: 'Tháng này' },
          { key: 'all', label: 'Toàn thời gian' },
        ]}
      />

      {!loading && !error && topThree.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {topThree.map((entry) => (
            <div
              key={entry.userId}
              className={cn(
                'p-5 rounded-[10px] border bg-white flex items-center justify-between gap-4',
                entry.rank === 1 ? 'border-[#0A0A0A]' : 'border-[#E5E5E5]',
                entry.isCurrentUser && 'bg-[#E6FBF5]/30'
              )}
            >
              <div className="flex items-center gap-3 min-w-0">
                <span className="font-mono text-[14px] font-bold text-[#5A5A5C] w-6">
                  #{entry.rank}
                </span>
                <Avatar name={entry.fullName} src={entry.avatarUrl} size="md" />
                <div className="min-w-0">
                  <p className="text-[14px] font-semibold text-[#0A0A0A] truncate">
                    {entry.fullName}
                  </p>
                  <p className="text-[12px] text-[#5A5A5C]">
                    {entry.solvedCount} bài đã giải
                  </p>
                </div>
              </div>
              <div className="text-right shrink-0">
                <strong className="font-mono text-[18px] text-[#008C6B]">
                  {entry.totalPoints}
                </strong>
                <span className="block text-[11px] text-[#888888]">điểm</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <Table
          columns={columns}
          data={entries}
          rowKey={(r) => r.userId}
          loading={loading}
          highlightedRowKey={user?.id}
          emptyTitle="Chưa có dữ liệu xếp hạng"
        />
      )}
    </div>
  );
}
