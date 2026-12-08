import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { adminService, judgeService, type SubmissionListItem } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Button } from '@/shared/components/ui/Button';
import { Select } from '@/shared/components/ui/Select';
import type { ProgrammingLanguage, SubmissionStatus } from '@/shared/types/judge.types';
import { formatDateTime, formatMemoryKb } from '@/shared/utils/format';

const PAGE_SIZE = 12;

export function SubmissionHistoryPage() {
  const { user } = useAuth();
  const navigate = useNavigate();

  const [submissions, setSubmissions] = useState<SubmissionListItem[]>([]);
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [languageId, setLanguageId] = useState('');
  const [status, setStatus] = useState<SubmissionStatus | ''>('');
  const [page, setPage] = useState(1);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [langs, subs] = await Promise.all([
        adminService.getLanguages(),
        judgeService.getSubmissions(user.id, { languageId, status }),
      ]);
      setLanguages(langs);
      setSubmissions(subs);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải lịch sử nộp bài.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id, languageId, status]);

  const totalPages = Math.max(1, Math.ceil(submissions.length / PAGE_SIZE));
  const paged = submissions.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const acceptedCount = submissions.filter((s) => s.status === 'Accepted').length;
  const acceptedRate =
    submissions.length > 0 ? Math.round((acceptedCount / submissions.length) * 100) : 0;

  const columns: ColumnDef<SubmissionListItem>[] = [
    {
      key: 'problem',
      header: 'Bài tập',
      render: (row) => (
        <Link
          to={ROUTES.CLIENT.PROBLEM_WORKSPACE(row.problemId)}
          onClick={(e) => e.stopPropagation()}
          className="font-medium text-[#0A0A0A] hover:underline"
        >
          {row.problemCode} — {row.problemTitle}
        </Link>
      ),
    },
    {
      key: 'language',
      header: 'Ngôn ngữ',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{row.languageName}</span>,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => <SubmissionStatusBadge status={row.status} />,
    },
    {
      key: 'runtime',
      header: 'Thời gian',
      render: (row) => (
        <span className="text-[13px] font-mono text-[#5A5A5C]">
          {row.executionTimeMs != null ? `${row.executionTimeMs} ms` : '—'}
        </span>
      ),
    },
    {
      key: 'memory',
      header: 'Bộ nhớ',
      render: (row) => (
        <span className="text-[13px] font-mono text-[#5A5A5C]">
          {formatMemoryKb(row.memoryUsedKb)}
        </span>
      ),
    },
    {
      key: 'submittedAt',
      header: 'Thời điểm nộp',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{formatDateTime(row.submittedAt)}</span>,
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      render: (row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(ROUTES.CLIENT.SUBMISSION_DETAIL(row.id));
          }}
        >
          Chi tiết
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Lịch sử nộp bài' },
        ]}
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#EDEDED]">
        <div className="space-y-1.5">
          <span className="text-[12px] font-mono font-medium uppercase tracking-wider text-[#008C6B]">
            Nhật ký thực hành
          </span>
          <h1 className="text-[28px] font-bold tracking-tight text-[#0A0A0A]">Lịch sử nộp bài</h1>
          <p className="text-[14px] text-[#5A5A5C]">
            Tra cứu các lần nộp bài chính thức (Submit Code), trạng thái chấm và mã nguồn đã nộp.
          </p>
        </div>

        <div className="flex items-center gap-4 px-4 py-2.5 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] text-[13px]">
          <div>
            <span className="text-[#888888] block text-[11px]">Tổng lượt nộp</span>
            <strong className="font-mono text-[#0A0A0A]">{submissions.length}</strong>
          </div>
          <div className="h-7 w-px bg-[#E5E5E5]" />
          <div>
            <span className="text-[#888888] block text-[11px]">Accepted</span>
            <strong className="font-mono text-[#1BA673]">{acceptedCount}</strong>
          </div>
          <div className="h-7 w-px bg-[#E5E5E5]" />
          <div>
            <span className="text-[#888888] block text-[11px]">Tỷ lệ đúng</span>
            <strong className="font-mono text-[#0A0A0A]">{acceptedRate}%</strong>
          </div>
        </div>
      </div>

      <FilterBar>
        <Select
          value={languageId}
          onChange={(e) => setLanguageId(e.target.value)}
          placeholder="Tất cả ngôn ngữ"
          options={languages.map((l) => ({ value: l.id, label: l.name }))}
          className="md:w-56"
          aria-label="Lọc theo ngôn ngữ"
        />
        <Select
          value={status}
          onChange={(e) => setStatus(e.target.value as SubmissionStatus | '')}
          placeholder="Tất cả trạng thái"
          options={[
            { value: 'Accepted', label: 'Accepted' },
            { value: 'Wrong Answer', label: 'Wrong Answer' },
            { value: 'Compilation Error', label: 'Compilation Error' },
            { value: 'Runtime Error', label: 'Runtime Error' },
            { value: 'Time Limit Exceeded', label: 'Time Limit Exceeded' },
          ]}
          className="md:w-52"
          aria-label="Lọc theo trạng thái"
        />
      </FilterBar>

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <Table
            columns={columns}
            data={paged}
            rowKey={(r) => r.id}
            loading={loading}
            onRowClick={(row) => navigate(ROUTES.CLIENT.SUBMISSION_DETAIL(row.id))}
            emptyTitle="Chưa có bài nộp nào"
            emptyDescription="Hãy mở một bài tập và nhấn Nộp bài để xem kết quả tại đây."
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={submissions.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
