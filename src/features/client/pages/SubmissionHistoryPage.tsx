import { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { LearningSpaceTabs } from '@/features/client/components/HubNavTabs';
import { judgeService, type SubmissionListItem } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { LanguageBadge } from '@/shared/components/data-display/LanguageBadge';
import {
  SUBMISSION_STATUS_OPTIONS,
  SubmissionStatusBadge,
} from '@/shared/components/data-display/SubmissionStatusBadge';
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
  const [searchParams, setSearchParams] = useSearchParams();

  const [submissions, setSubmissions] = useState<SubmissionListItem[]>([]);
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [languageId, setLanguageId] = useState(() => searchParams.get('language') ?? '');
  const [status, setStatus] = useState<SubmissionStatus | ''>(
    () => (searchParams.get('status') as SubmissionStatus | '') ?? ''
  );
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page'));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });

  useEffect(() => {
    const next = new URLSearchParams();
    if (languageId) next.set('language', languageId);
    if (status) next.set('status', status);
    if (page > 1) next.set('page', String(page));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [languageId, status, page, searchParams, setSearchParams]);

  const loadData = async () => {
    if (!user) return;
    setLoading(true);
    setError('');
    try {
      const [langs, subs] = await Promise.all([
        judgeService.getLanguages(),
        judgeService.getSubmissions(user.id, { languageId, status }),
      ]);
      setLanguages(langs);
      setSubmissions(subs);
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
          className="font-medium text-[var(--color-ink)] hover:underline"
        >
          {row.problemCode} — {row.problemTitle}
        </Link>
      ),
    },
    {
      key: 'language',
      header: 'Ngôn ngữ',
      render: (row) => <LanguageBadge name={row.languageName} />,
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => (
        <div className="flex flex-wrap items-center gap-1.5">
          <SubmissionStatusBadge status={row.status} />
          {row.isOvertime && (
            <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
              Quá thời gian
            </span>
          )}
        </div>
      ),
    },
    {
      key: 'runtime',
      header: 'Thời gian',
      render: (row) => (
        <span className="text-[13px] text-[var(--color-stone)]">
          {row.executionTimeMs != null ? `${row.executionTimeMs} ms` : '—'}
        </span>
      ),
    },
    {
      key: 'memory',
      header: 'Bộ nhớ',
      render: (row) => (
        <span className="text-[13px] text-[var(--color-stone)]">
          {formatMemoryKb(row.memoryUsedKb)}
        </span>
      ),
    },
    {
      key: 'submittedAt',
      header: 'Thời điểm nộp',
      render: (row) => <span className="text-[13px] text-[var(--color-stone)]">{formatDateTime(row.submittedAt)}</span>,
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

      <LearningSpaceTabs />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[var(--color-hairline)]">
        <div className="space-y-1.5">
          <span className="text-[12px] font-medium uppercase tracking-wider text-[#008C6B] dark:text-[#34D399]">
            Nhật ký thực hành
          </span>
          <h1 className="text-[28px] font-bold tracking-tight text-[var(--color-ink)] uppercase">Lịch sử nộp bài</h1>
          <p className="text-[14px] text-[var(--color-stone)]">
            Tra cứu các lần nộp bài chính thức (Submit Code), trạng thái chấm và mã nguồn đã nộp.
          </p>
        </div>

        <div className="flex items-center gap-4 px-4 py-2.5 rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] text-[13px]">
          <div>
            <span className="text-[var(--color-muted)] block text-[11px]">Tổng lượt nộp</span>
            <strong className="text-[var(--color-ink)]">{submissions.length}</strong>
          </div>
          <div className="h-7 w-px bg-[var(--color-hairline)]" />
          <div>
            <span className="text-[var(--color-muted)] block text-[11px]">Accepted</span>
            <strong className="text-[#1BA673] dark:text-[#4ADE80]">{acceptedCount}</strong>
          </div>
          <div className="h-7 w-px bg-[var(--color-hairline)]" />
          <div>
            <span className="text-[var(--color-muted)] block text-[11px]">Tỷ lệ đúng</span>
            <strong className="text-[var(--color-ink)]">{acceptedRate}%</strong>
          </div>
        </div>
      </div>

      <FilterBar>
        <Select
          value={languageId}
          onChange={(e) => {
            setLanguageId(e.target.value);
            setPage(1);
          }}
          placeholder="Tất cả ngôn ngữ"
          options={languages.map((l) => ({ value: l.id, label: l.name }))}
          className="md:w-56"
          aria-label="Lọc theo ngôn ngữ"
        />
        <Select
          value={status}
          onChange={(e) => {
            setStatus(e.target.value as SubmissionStatus | '');
            setPage(1);
          }}
          placeholder="Tất cả trạng thái"
          options={SUBMISSION_STATUS_OPTIONS}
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
