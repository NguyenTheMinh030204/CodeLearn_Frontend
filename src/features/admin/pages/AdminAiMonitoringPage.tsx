import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { adminService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import type { Lesson } from '@/shared/types/learning.types';
import { formatDateTime } from '@/shared/utils/format';

type RagLessonRow = Pick<
  Lesson,
  'id' | 'chapterId' | 'title' | 'embeddingStatus' | 'lastEmbeddedAt'
> & { courseTitle: string; chunkCount: number };
const PAGE_SIZE = 12;

export function AdminAiMonitoringPage() {
  const { showToast } = useToast();
  const [lessons, setLessons] = useState<RagLessonRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [syncingAll, setSyncingAll] = useState(false);
  const [syncProgress, setSyncProgress] = useState<{ done: number; total: number }>({
    done: 0,
    total: 0,
  });
  const [page, setPage] = useState(1);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await adminService.getAiMonitoringData();
      setLessons(res.lessons);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải trạng thái AI/RAG.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const handleSync = async (lessonId: string) => {
    setSyncingId(lessonId);
    try {
      await adminService.triggerLessonEmbedding(lessonId);
      showToast('Đã đồng bộ vector embedding cho bài học.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đồng bộ thất bại.', 'error');
    } finally {
      setSyncingId(null);
    }
  };

  const handleSyncAll = async () => {
    if (syncingAll || lessons.length === 0) return;
    const unsynced = lessons.filter((l) => l.embeddingStatus !== 'Synced');
    const targets = unsynced.length > 0 ? unsynced : lessons;

    setSyncingAll(true);
    setSyncProgress({ done: 0, total: targets.length });

    let successCount = 0;
    let failCount = 0;
    const batchSize = 3;

    try {
      for (let i = 0; i < targets.length; i += batchSize) {
        const batch = targets.slice(i, i + batchSize);
        const results = await Promise.allSettled(
          batch.map((item) => adminService.triggerLessonEmbedding(item.id))
        );
        for (const r of results) {
          if (r.status === 'fulfilled') successCount++;
          else failCount++;
        }
        setSyncProgress({ done: Math.min(i + batch.length, targets.length), total: targets.length });
      }

      if (failCount === 0) {
        showToast(`Đã đồng bộ xong ${successCount}/${targets.length} bài học.`, 'success');
      } else {
        showToast(
          `Đồng bộ xong ${successCount}/${targets.length} bài học (${failCount} bài lỗi).`,
          'warning'
        );
      }
      await loadData();
    } finally {
      setSyncingAll(false);
      setSyncProgress({ done: 0, total: 0 });
    }
  };

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadData} />;

  const syncedCount = lessons.filter((l) => l.embeddingStatus === 'Synced').length;
  const pendingCount = lessons.filter(
    (l) => l.embeddingStatus === 'Pending' || l.embeddingStatus === 'Processing'
  ).length;
  const failedCount = lessons.filter((l) => l.embeddingStatus === 'Failed').length;

  const totalPages = Math.max(1, Math.ceil(lessons.length / PAGE_SIZE));
  const paged = lessons.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<RagLessonRow>[] = [
    {
      key: 'title',
      header: 'Bài học',
      render: (row) => (
        <div>
          <p className="font-medium text-[var(--color-ink)]">{row.title}</p>
          <p className="text-[12px] text-[var(--color-muted)]">{row.courseTitle}</p>
        </div>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái RAG',
      render: (row) => (
        <Badge
          tone={
            row.embeddingStatus === 'Synced'
              ? 'success'
              : row.embeddingStatus === 'Failed'
                ? 'error'
                : 'warning'
          }
        >
          {row.embeddingStatus}
        </Badge>
      ),
    },
    {
      key: 'chunks',
      header: 'Số đoạn văn bản',
      align: 'right',
      render: (row) => <span >{row.chunkCount}</span>,
    },
    {
      key: 'lastEmbeddedAt',
      header: 'Cập nhật gần nhất',
      render: (row) => <span className="text-[13px] text-[var(--color-stone)]">{formatDateTime(row.lastEmbeddedAt)}</span>,
    },
    {
      key: 'action',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          loading={syncingId === row.id}
          disabled={syncingAll || (syncingId !== null && syncingId !== row.id)}
          leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
          onClick={() => handleSync(row.id)}
        >
          Đồng bộ lại
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Theo dõi đồng bộ AI / RAG"
        description="Giám sát trạng thái tạo vector embedding (pgvector) cho nội dung bài học Markdown."
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <Button
              variant="primary"
              size="sm"
              loading={syncingAll}
              disabled={lessons.length === 0 || syncingId !== null}
              leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
              onClick={() => void handleSyncAll()}
            >
              {syncingAll
                ? `Đang đồng bộ ${syncProgress.done}/${syncProgress.total}...`
                : pendingCount + failedCount > 0
                  ? `Đồng bộ tất cả (${pendingCount + failedCount})`
                  : 'Đồng bộ lại tất cả'}
            </Button>
            <AdminRefreshButton onRefresh={loadData} loading={loading || syncingAll} />
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="Bài học đã đồng bộ (Synced)" value={syncedCount} accent />
        <StatCard label="Đang chờ / Đang xử lý" value={pendingCount} />
        <StatCard label="Đồng bộ lỗi (Failed)" value={failedCount} />
      </div>

      <Table columns={columns} data={paged} rowKey={(r) => r.id} />
      <Pagination
        page={page}
        totalPages={totalPages}
        totalItems={lessons.length}
        pageSize={PAGE_SIZE}
        onPageChange={setPage}
      />
    </div>
  );
}
