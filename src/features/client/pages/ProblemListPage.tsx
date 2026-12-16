import { useEffect, useState } from 'react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Circle,
  Code2,
  RotateCcw,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { APP_CONFIG } from '@/config/app-config';
import { judgeService, learningService, type ProblemListItem } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import type { ProblemDifficulty } from '@/shared/types/judge.types';
import type { Category } from '@/shared/types/learning.types';

const PAGE_SIZE = 12;

function ProgressRing({ percent }: { percent: number }) {
  const size = 56;
  const strokeWidth = 5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative h-14 w-14 shrink-0 flex items-center justify-center">
      <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E5E1EF"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#6D28D9"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          className="transition-[stroke-dashoffset] duration-300"
        />
      </svg>
      <span className="absolute text-[12px] font-bold text-[#0F172A] tabular-nums">
        {clamped}%
      </span>
    </div>
  );
}

export function ProblemListPage() {
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<ProblemDifficulty |''>('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<'solved' |'unsolved' |''>('');
  const [page, setPage] = useState(1);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [cats, list] = await Promise.all([
        learningService.getCategories(),
        judgeService.getProblems(user?.id ?? '', { search, difficulty, categoryId, status }),
      ]);
      setCategories(cats);
      setProblems(list);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [user?.id, search, difficulty, categoryId, status]);

  const hasActiveFilters = Boolean(search.trim() || categoryId || difficulty || status);

  const handleResetFilters = () => {
    setSearch('');
    setCategoryId('');
    setDifficulty('');
    setStatus('');
  };

  const handleOpenProblem = (problemId: string) => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập hoặc đăng ký để vào làm bài tập.',
        redirectTo: ROUTES.CLIENT.PROBLEM_WORKSPACE(problemId),
      });
      return;
    }
    navigate(ROUTES.CLIENT.PROBLEM_WORKSPACE(problemId));
  };

  const totalCount = problems.length;
  const solvedCount = problems.filter((p) => p.isSolved).length;
  const progressPercent = totalCount > 0 ? Math.round((solvedCount / totalCount) * 100) : 0;
  const earnedPoints = problems
    .filter((p) => p.isSolved)
    .reduce((sum, p) => sum + (APP_CONFIG.pointsByDifficulty[p.difficulty] ?? 0), 0);

  const easyTotal = problems.filter((p) => p.difficulty === 'Easy').length;
  const easySolved = problems.filter((p) => p.difficulty === 'Easy' && p.isSolved).length;
  const mediumTotal = problems.filter((p) => p.difficulty === 'Medium').length;
  const mediumSolved = problems.filter((p) => p.difficulty === 'Medium' && p.isSolved).length;
  const hardTotal = problems.filter((p) => p.difficulty === 'Hard').length;
  const hardSolved = problems.filter((p) => p.difficulty === 'Hard' && p.isSolved).length;

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const paged = problems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<ProblemListItem>[] = [
    {
      key: 'status',
      header: 'Trạng thái',
      width: '122px',
      render: (row) =>
        row.isSolved ? (
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#15803D] whitespace-nowrap">
            <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
            Đã giải
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#64748B] whitespace-nowrap">
            <Circle className="h-4 w-4 text-[#94A3B8] shrink-0" />
            Chưa giải
          </span>
        ),
    },
    {
      key: 'code',
      header: 'Mã bài',
      width: '104px',
      render: (row) => (
        <span className="inline-flex items-center rounded-[5px] border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[12px] font-medium text-[#64748B] whitespace-nowrap">
          {row.code}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Tên bài tập',
      render: (row) => (
        <Link
          to={ROUTES.CLIENT.PROBLEM_WORKSPACE(row.id)}
          onClick={(e) => {
            if (!user) {
              e.preventDefault();
              handleOpenProblem(row.id);
            }
          }}
          className="font-semibold text-[#0F172A] hover:text-[#6D28D9] hover:underline transition-colors leading-snug"
        >
          {row.title}
        </Link>
      ),
    },
    {
      key: 'category',
      header: 'Chủ đề',
      render: (row) => (
        <span className="inline-flex items-center rounded-[6px] border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[12px] text-[#475569] whitespace-nowrap">
          {row.categoryName}
        </span>
      ),
    },
    {
      key: 'difficulty',
      header: 'Độ khó',
      width: '104px',
      render: (row) => (
        <Badge
          tone={
            row.difficulty === 'Easy' ? 'success' : row.difficulty === 'Medium' ? 'warning' : 'error'
          }
          className="min-w-[74px] justify-center"
        >
          {row.difficulty}
        </Badge>
      ),
    },
    {
      key: 'points',
      header: 'Điểm',
      width: '84px',
      align: 'right',
      render: (row) => (
        <span className="text-[13px] font-semibold text-[#334155] tabular-nums whitespace-nowrap">
          +{APP_CONFIG.pointsByDifficulty[row.difficulty]}đ
        </span>
      ),
    },
    {
      key: 'action',
      header: 'Hành động',
      align: 'right',
      width: '148px',
      render: (row) => (
        <Button
          variant={row.isSolved ? 'outline' : 'primary'}
          size="sm"
          className="whitespace-nowrap"
          rightIcon={!row.isSolved ? <ArrowRight className="h-3.5 w-3.5" /> : undefined}
          onClick={(e) => {
            e.stopPropagation();
            handleOpenProblem(row.id);
          }}
        >
          {row.isSolved ? 'Xem lại' : row.hasStartedAttempt ? 'Tiếp tục giải' : 'Giải bài'}
        </Button>
      ),
    },
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Bài tập lập trình' },
        ]}
      />

      {/* Practice Header & Progress Summary */}
      <header className="rounded-[12px] border border-[#E5E1EF] bg-white p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2.5 max-w-2xl">
          <span className="inline-block text-[11.5px] font-semibold uppercase tracking-wider text-[#6D28D9]">
            Luyện tập lập trình
          </span>
          <h1 className="text-[26px] sm:text-[30px] font-bold tracking-tight text-[#0F172A] leading-tight uppercase">
            Ngân hàng bài tập thực hành
          </h1>
          <p className="text-[14.5px] text-[#475569] leading-relaxed">
            Rèn luyện tư duy thuật toán, xử lý chuỗi, truy vấn SQL và kịch bản Bash với hệ thống chấm bài tự động.
          </p>

          {!loading && !error && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1 text-[12.5px] text-[#64748B]">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-[#6D28D9]" />
                <strong className="font-semibold text-[#0F172A]">{totalCount}</strong> bài tập
              </span>
              <span aria-hidden="true">•</span>
              <span className="inline-flex items-center gap-1.5">
                <Award className="h-3.5 w-3.5 text-[#6D28D9]" />
                <strong className="font-semibold text-[#0F172A]">{earnedPoints}</strong> điểm tích lũy
              </span>
              <span aria-hidden="true" className="hidden sm:inline">•</span>
              <span className="inline-flex items-center gap-3">
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#16A34A]" />
                  Easy {easySolved}/{easyTotal}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#D97706]" />
                  Medium {mediumSolved}/{mediumTotal}
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="h-2 w-2 rounded-full bg-[#DC2626]" />
                  Hard {hardSolved}/{hardTotal}
                </span>
              </span>
            </div>
          )}
        </div>

        <div className="w-full lg:w-72 rounded-[10px] border border-[#E5E1EF] bg-[#FAF8FF] p-4 flex items-center gap-4 shrink-0">
          <ProgressRing percent={progressPercent} />
          <div className="flex-1 min-w-0 space-y-1.5">
            <div className="flex items-baseline justify-between gap-2">
              <span className="text-[12px] font-medium text-[#64748B]">Tiến độ giải bài</span>
              <span className="text-[13px] font-bold text-[#0F172A] tabular-nums">
                {solvedCount}/{totalCount}
              </span>
            </div>
            <ProgressBar value={solvedCount} max={Math.max(1, totalCount)} size="sm" />
            <p className="text-[11.5px] text-[#64748B]">
              Còn <strong className="text-[#0F172A]">{Math.max(0, totalCount - solvedCount)}</strong> bài chưa giải
            </p>
          </div>
        </div>
      </header>

      {/* Search & Filter Panel */}
      <section
        aria-label="Tìm kiếm và lọc bài tập"
        className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-3"
      >
        <div className="flex flex-col md:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Tìm theo mã bài hoặc tên bài..."
            className="flex-1"
          />
          <Select
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
            placeholder="Tất cả chủ đề"
            options={categories.map((c) => ({ value: c.id, label: c.name }))}
            className="md:w-56"
            aria-label="Lọc theo chủ đề"
          />
          <Select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value as ProblemDifficulty |'')}
            placeholder="Tất cả độ khó"
            options={[
              { value: 'Easy', label: 'Easy (+10đ)' },
              { value: 'Medium', label: 'Medium (+20đ)' },
              { value: 'Hard', label: 'Hard (+30đ)' },
            ]}
            className="md:w-40"
            aria-label="Lọc theo độ khó"
          />
          <Select
            value={status}
            onChange={(e) => setStatus(e.target.value as'solved' |'unsolved' |'')}
            placeholder="Tất cả trạng thái"
            options={[
              { value: 'solved', label: 'Đã giải' },
              { value: 'unsolved', label: 'Chưa giải' },
            ]}
            className="md:w-40"
            aria-label="Lọc theo trạng thái"
          />
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-[#F1F5F9] text-[12.5px]">
            <span className="text-[#64748B]">
              Tìm thấy <strong className="font-semibold text-[#0F172A]">{totalCount}</strong> bài tập phù hợp
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa bộ lọc
            </button>
          </div>
        )}
      </section>

      {/* Exercise Table & Pagination */}
      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : !loading && paged.length === 0 ? (
        <EmptyState
          title={hasActiveFilters ? 'Không tìm thấy bài tập phù hợp' : 'Chưa có bài tập nào'}
          description={
            hasActiveFilters
              ? 'Thử thay đổi từ khóa tìm kiếm hoặc xóa bộ lọc để xem thêm bài tập.'
              : 'Ngân hàng bài tập đang được cập nhật.'
          }
          action={
            hasActiveFilters ? (
              <Button variant="outline" size="sm" onClick={handleResetFilters}>
                Xóa bộ lọc
              </Button>
            ) : undefined
          }
        />
      ) : (
        <div className="space-y-3">
          <Table
            columns={columns}
            data={paged}
            rowKey={(r) => r.id}
            loading={loading}
            onRowClick={(row) => handleOpenProblem(row.id)}
            className="rounded-[12px] border-[#E5E7EB]"
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={totalCount}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </div>
      )}
    </div>
  );
}
