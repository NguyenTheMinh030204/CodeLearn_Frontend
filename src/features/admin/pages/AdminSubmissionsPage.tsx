import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { Download, Eye } from 'lucide-react';
import { exportToCsv } from '@/shared/utils/csv';
import { adminService } from '@/services';
import { CodeBlock } from '@/shared/components/data-display/CodeBlock';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import {
  SUBMISSION_STATUS_OPTIONS,
  SubmissionStatusBadge,
} from '@/shared/components/data-display/SubmissionStatusBadge';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { InlineLoadingSkeleton } from '@/shared/components/feedback/LoadingState';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import type { SubmissionStatus } from '@/shared/types/judge.types';
import { formatDateTime } from '@/shared/utils/format';

type AdminSubmissionRow = Awaited<ReturnType<typeof adminService.getSubmissions>>[number];
type AdminSubmissionDetail = Awaited<ReturnType<typeof adminService.getSubmissionDetail>>;

const PAGE_SIZE = 12;

export function AdminSubmissionsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rows, setRows] = useState<AdminSubmissionRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const [statusFilter, setStatusFilter] = useState(() => searchParams.get('status') ?? '');
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page'));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('q', search.trim());
    if (statusFilter) next.set('status', statusFilter);
    if (page > 1) next.set('page', String(page));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [search, statusFilter, page, searchParams, setSearchParams]);

  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detail, setDetail] = useState<AdminSubmissionDetail | null>(null);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminService.getSubmissions();
      setRows(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài nộp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openDetail = async (id: string) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await adminService.getSubmissionDetail(id);
      setDetail(res);
    } catch {
      setDetail(null);
    } finally {
      setDetailLoading(false);
    }
  };

  const filtered = rows.filter((r) => {
    const q = search.trim().toLowerCase();
    const matchText =
      !q ||
      r.userName.toLowerCase().includes(q) ||
      r.userEmail.toLowerCase().includes(q) ||
      r.problemCode.toLowerCase().includes(q) ||
      r.problemTitle.toLowerCase().includes(q);
    const matchStatus = !statusFilter || r.status === statusFilter;
    return matchText && matchStatus;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<AdminSubmissionRow>[] = [
    {
      key: 'user',
      header: 'Học viên',
      render: (r) => (
        <div>
          <p className="font-medium text-[#111827]">{r.userName}</p>
          <p className="text-[12px] text-[#64748B]">{r.userEmail}</p>
        </div>
      ),
    },
    {
      key: 'problem',
      header: 'Bài tập',
      render: (r) => (
        <div>
          <span className="text-[12px] text-[#64748B]">{r.problemCode}</span>
          <p className="font-medium text-[#111827]">{r.problemTitle}</p>
        </div>
      ),
    },
    {
      key: 'language',
      header: 'Ngôn ngữ',
      render: (r) => <Badge tone="neutral">{r.languageName}</Badge>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (r) => <SubmissionStatusBadge status={r.status as SubmissionStatus} />,
    },
    {
      key: 'metrics',
      header: 'Tài nguyên',
      render: (r) => (
        <span className="text-[13px] text-[#475569]">
          {r.executionTimeMs != null ? `${r.executionTimeMs} ms` : '—'} •{' '}
          {r.memoryUsedKb != null ? `${r.memoryUsedKb} KB` : '—'}
        </span>
      ),
    },
    {
      key: 'time',
      header: 'Thời gian nộp',
      render: (r) => <span className="text-[13px] text-[#64748B]">{formatDateTime(r.submittedAt)}</span>,
    },
    {
      key: 'actions',
      header: 'Chi tiết',
      align: 'right',
      render: (r) => (
        <Button
          variant="outline"
          size="sm"
          leftIcon={<Eye className="h-3.5 w-3.5" />}
          onClick={() => void openDetail(r.id)}
        >
          Xem
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Theo dõi bài nộp & kết quả chấm"
        description="Kiểm tra chi tiết các lượt Submit chính thức, mã nguồn đã nộp và kết quả từng test case (bao gồm Hidden Test Case theo quyền Admin)."
        actions={
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<Download className="h-4 w-4" />}
              onClick={() =>
                exportToCsv(
                  `bai-nop-${new Date().toISOString().slice(0, 10)}.csv`,
                  ['Học viên', 'Email', 'Mã bài', 'Bài tập', 'Ngôn ngữ', 'Trạng thái', 'Thời gian (ms)', 'Bộ nhớ (KB)', 'Thời điểm nộp'],
                  filtered.map((r) => [
                    r.userName,
                    r.userEmail,
                    r.problemCode,
                    r.problemTitle,
                    r.languageName,
                    r.status,
                    r.executionTimeMs ?? '',
                    r.memoryUsedKb ?? '',
                    formatDateTime(r.submittedAt),
                  ])
                )
              }
            >
              Xuất CSV
            </Button>
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
          </div>
        }
      />

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Tìm theo học viên, email, mã bài hoặc tên bài..."
          className="flex-1"
        />
        <Select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Tất cả trạng thái"
          options={SUBMISSION_STATUS_OPTIONS}
          className="md:w-56"
        />
      </FilterBar>

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <Table columns={columns} data={paged} rowKey={(r) => r.id} loading={loading} />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        title={detail ? `Chi tiết bài nộp — ${detail.problemCode}: ${detail.problemTitle}` : 'Chi tiết bài nộp'}
        size="xl"
      >
        {detailLoading ? (
          <InlineLoadingSkeleton label="Đang tải chi tiết bài nộp..." />
        ) : !detail ? (
          <p className="text-[14px] text-[#C73535] py-6">Không thể tải thông tin bài nộp.</p>
        ) : (
          <div className="space-y-5 max-h-[75vh] overflow-y-auto pr-1">
            <div className="flex flex-wrap items-center justify-between gap-3 p-3.5 rounded-[8px] bg-[#F8FAFC] border border-[#E2E8F0]">
              <div className="space-y-0.5">
                <p className="text-[14px] font-semibold text-[#111827]">
                  {detail.userName} ({detail.userEmail})
                </p>
                <p className="text-[12px] text-[#64748B]">
                  Ngôn ngữ: {detail.languageName} • Nộp lúc {formatDateTime(detail.submission.submittedAt)}
                </p>
              </div>
              <SubmissionStatusBadge status={detail.submission.status} />
            </div>

            {(detail.submission.compileOutput || detail.submission.errorMessage) && (
              <div className="p-3.5 rounded-[8px] border border-[#F8C2C2] bg-[#FDECEC] space-y-1">
                <p className="text-[13px] font-semibold text-[#C73535]">Thông báo lỗi biên dịch / thực thi</p>
                <pre className="text-[12px] text-[#111827] whitespace-pre-wrap">
                  {detail.submission.compileOutput || detail.submission.errorMessage}
                </pre>
              </div>
            )}

            <div className="space-y-2">
              <p className="text-[13px] font-semibold text-[#111827]">Mã nguồn đã nộp</p>
              <CodeBlock code={detail.submission.sourceCode} language={detail.languageName} />
            </div>

            <div className="space-y-2">
              <p className="text-[13px] font-semibold text-[#111827]">
                Kết quả từng Test Case ({detail.testResults.length})
              </p>
              {detail.testResults.length === 0 ? (
                <p className="text-[13px] text-[#64748B]">Chưa có kết quả chi tiết từng test.</p>
              ) : (
                <div className="space-y-2">
                  {detail.testResults.map((tr, i) => (
                    <div
                      key={tr.id}
                      className="p-3 rounded-[8px] border border-[#E2E8F0] bg-white space-y-2 text-[13px]"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-[#111827]">Test #{i + 1}</span>
                          <Badge tone={tr.isSample ? 'info' : 'purple'}>
                            {tr.isSample ? 'Sample' : 'Hidden (Admin)'}
                          </Badge>
                        </div>
                        <SubmissionStatusBadge status={tr.status} />
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 text-[12px]">
                        <div className="p-2 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                          <span className="text-[#64748B] block mb-0.5">Input:</span>
                          <span className="whitespace-pre-wrap">{tr.input}</span>
                        </div>
                        <div className="p-2 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                          <span className="text-[#64748B] block mb-0.5">Expected:</span>
                          <span className="whitespace-pre-wrap">{tr.expectedOutput}</span>
                        </div>
                        <div className="p-2 rounded bg-[#F8FAFC] border border-[#E2E8F0]">
                          <span className="text-[#64748B] block mb-0.5">Actual:</span>
                          <span className="whitespace-pre-wrap">{tr.actualOutput ?? '—'}</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}
      </Modal>
    </div>
  );
}
