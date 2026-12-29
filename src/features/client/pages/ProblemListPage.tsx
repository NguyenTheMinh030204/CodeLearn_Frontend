import { useEffect, useState } from 'react';
import { ArrowRight, CalendarCheck2, CheckCircle2, Circle, RotateCcw } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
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
import { Button } from '@/shared/components/ui/Button';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import type { ProblemDifficulty } from '@/shared/types/judge.types';
import type { Category } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';

const PAGE_SIZE = 12;

const DIFFICULTY_STYLES: Record<
  ProblemDifficulty,
  { label: string; textClass: string; dotClass: string }
> = {
  Easy: {
    label: 'Dễ',
    textClass: 'text-[#15803D] dark:text-[#4ADE80]',
    dotClass: 'bg-[#16A34A]',
  },
  Medium: {
    label: 'Trung bình',
    textClass: 'text-[#B45309] dark:text-[#FACC15]',
    dotClass: 'bg-[#EAB308]',
  },
  Hard: {
    label: 'Khó',
    textClass: 'text-[#DC2626] dark:text-[#F87171]',
    dotClass: 'bg-[#DC2626]',
  },
};

export function ProblemListPage() {
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();

  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState(() => searchParams.get('q') ?? '');
  const [difficulty, setDifficulty] = useState<ProblemDifficulty | ''>(
    () => (searchParams.get('difficulty') as ProblemDifficulty | '') ?? ''
  );
  const [categoryId, setCategoryId] = useState(() => searchParams.get('category') ?? '');
  const [status, setStatus] = useState<'solved' | 'unsolved' | ''>(
    () => (searchParams.get('status') as 'solved' | 'unsolved' | '') ?? ''
  );
  const [page, setPage] = useState(() => {
    const p = Number(searchParams.get('page'));
    return Number.isFinite(p) && p >= 1 ? Math.floor(p) : 1;
  });

  useEffect(() => {
    const next = new URLSearchParams();
    if (search.trim()) next.set('q', search.trim());
    if (difficulty) next.set('difficulty', difficulty);
    if (categoryId) next.set('category', categoryId);
    if (status) next.set('status', status);
    if (page > 1) next.set('page', String(page));
    if (next.toString() !== searchParams.toString()) {
      setSearchParams(next, { replace: true });
    }
  }, [search, difficulty, categoryId, status, page, searchParams, setSearchParams]);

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
    setPage(1);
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

  const unsolvedPool = problems.filter((p) => !p.isSolved);
  const pickPool = unsolvedPool.length > 0 ? unsolvedPool : problems;
  const dailyPick =
    !hasActiveFilters && pickPool.length > 0
      ? pickPool[new Date().getDate() % pickPool.length]
      : null;

  const totalPages = Math.max(1, Math.ceil(totalCount / PAGE_SIZE));
  const paged = problems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<ProblemListItem>[] = [
    {
      key: 'status',
      header: 'Trạng thái',
      width: '112px',
      render: (row) =>
        row.isSolved ? (
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#15803D] dark:text-[#4ADE80] whitespace-nowrap">
            <CheckCircle2 className="h-4 w-4 shrink-0" />
            Đã giải
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#94A3B8] whitespace-nowrap">
            <Circle className="h-3.5 w-3.5 shrink-0" />
            Chưa giải
          </span>
        ),
    },
    {
      key: 'code',
      header: 'Mã bài',
      width: '92px',
      render: (row) => (
        <span className="font-mono text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8] whitespace-nowrap">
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
          className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC] hover:text-[#6D28D9] dark:hover:text-[#C4B5FD] transition-colors leading-snug"
        >
          {row.title}
        </Link>
      ),
    },
    {
      key: 'category',
      header: 'Chủ đề',
      width: '220px',
      render: (row) => (
        <span className="block text-[13px] text-[#475569] dark:text-[#CBD5E1] truncate max-w-[210px]" title={row.categoryName}>
          {row.categoryName}
        </span>
      ),
    },
    {
      key: 'difficulty',
      header: 'Độ khó',
      width: '96px',
      render: (row) => {
        const meta = DIFFICULTY_STYLES[row.difficulty];
        return (
          <span
            className={cn(
              'inline-flex items-center gap-1.5 text-[13px] font-medium whitespace-nowrap',
              meta.textClass
            )}
          >
            <span className={cn('h-1.5 w-1.5 rounded-full shrink-0', meta.dotClass)} />
            {meta.label}
          </span>
        );
      },
    },
    {
      key: 'points',
      header: 'Điểm',
      width: '74px',
      align: 'right',
      render: (row) => (
        <span className="text-[13px] font-medium text-[#475569] dark:text-[#CBD5E1] tabular-nums whitespace-nowrap">
          +{APP_CONFIG.pointsByDifficulty[row.difficulty]}đ
        </span>
      ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      width: '132px',
      render: (row) => (
        <Button
          variant={row.isSolved ? 'outline' : 'primary'}
          size="sm"
          className="h-8 min-w-[104px] justify-center rounded-[7px] text-[12.5px] whitespace-nowrap"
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
    <div className="max-w-6xl mx-auto space-y-5 pb-10">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Bài tập lập trình' },
        ]}
      />

      {/* Compact Intro & Balanced Progress Block */}
      <header className="pb-5 border-b border-[var(--color-hairline)] flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div className="space-y-1.5 max-w-2xl">
          <h1 className="font-display text-[24px] sm:text-[28px] font-bold tracking-[-0.025em] text-[var(--color-ink)] leading-tight">
            Ngân hàng bài tập thực hành
          </h1>
          <p className="text-[14px] text-[var(--color-stone)] leading-relaxed">
            Rèn luyện thuật toán, xử lý dữ liệu, truy vấn SQL và kịch bản Bash với hệ thống chấm bài tự động.
          </p>
          {!loading && !error && (
            <p className="pt-0.5 text-[12.5px] text-[var(--color-stone)] tabular-nums">
              <strong className="font-semibold text-[var(--color-ink)]">
                {totalCount}
              </strong>{' '}
              bài tập
              <span className="mx-2 opacity-50">•</span>
              <strong className="font-semibold text-[var(--color-ink)]">
                {earnedPoints}
              </strong>{' '}
              điểm tích lũy
            </p>
          )}
        </div>

        {/* Balanced Progress Summary + Stacked Difficulty Distribution */}
        <div className="w-full lg:w-[360px] shrink-0 rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface)] px-4 py-3.5 space-y-2.5 shadow-2xs">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-[12.5px] font-medium text-[var(--color-stone)]">
              Tiến độ hoàn thành
            </span>
            <div className="flex items-baseline gap-1.5 tabular-nums">
              <span className="text-[15px] font-bold text-[var(--color-ink)]">
                {solvedCount}/{totalCount}
              </span>
              <span className="text-[12px] font-semibold text-[var(--color-brand)]">
                ({progressPercent}%)
              </span>
            </div>
          </div>

          <ProgressBar value={solvedCount} max={Math.max(1, totalCount)} size="sm" />

          {/* Stacked difficulty ratio bar */}
          {totalCount > 0 && (
            <div className="h-1.5 w-full rounded-full bg-[var(--color-surface-soft)] overflow-hidden flex gap-0.5">
              {easySolved > 0 && (
                <div
                  className="h-full bg-[#16A34A] transition-all"
                  style={{ width: `${(easySolved / totalCount) * 100}%` }}
                  title={`Dễ: ${easySolved}/${easyTotal}`}
                />
              )}
              {mediumSolved > 0 && (
                <div
                  className="h-full bg-[#F59E0B] transition-all"
                  style={{ width: `${(mediumSolved / totalCount) * 100}%` }}
                  title={`Trung bình: ${mediumSolved}/${mediumTotal}`}
                />
              )}
              {hardSolved > 0 && (
                <div
                  className="h-full bg-[#DC2626] transition-all"
                  style={{ width: `${(hardSolved / totalCount) * 100}%` }}
                  title={`Khó: ${hardSolved}/${hardTotal}`}
                />
              )}
            </div>
          )}

          <div className="flex items-center justify-between gap-2 pt-0.5 text-[12px] tabular-nums text-[var(--color-stone)]">
            <span>
              <span className="font-medium text-[#15803D] dark:text-[#4ADE80]">Dễ</span>{' '}
              {easySolved}/{easyTotal}
            </span>
            <span>
              <span className="font-medium text-[#B45309] dark:text-[#FACC15]">Trung bình</span>{' '}
              {mediumSolved}/{mediumTotal}
            </span>
            <span>
              <span className="font-medium text-[#DC2626] dark:text-[#F87171]">Khó</span>{' '}
              {hardSolved}/{hardTotal}
            </span>
          </div>
        </div>
      </header>

      {/* Thử thách gợi ý hôm nay */}
      {!loading && !error && dailyPick && (
        <div className="rounded-[10px] border border-[var(--color-primary)]/35 bg-[var(--color-brand-soft)]/70 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="h-8 w-8 rounded-[8px] bg-[var(--color-primary)] text-[var(--color-on-primary)] flex items-center justify-center shrink-0">
              <CalendarCheck2 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2 text-[11.5px]">
                <span className="font-bold uppercase tracking-wider text-[var(--color-brand)]">
                  Thử thách hôm nay
                </span>
                <span className="font-mono font-semibold text-[var(--color-stone)]">
                  {dailyPick.code}
                </span>
                <span
                  className={cn(
                    'font-medium',
                    DIFFICULTY_STYLES[dailyPick.difficulty].textClass
                  )}
                >
                  • {DIFFICULTY_STYLES[dailyPick.difficulty].label}
                </span>
              </div>
              <p className="text-[14px] font-semibold text-[var(--color-ink)] truncate">
                {dailyPick.title}
              </p>
            </div>
          </div>
          <Button
            size="sm"
            variant="primary"
            rightIcon={<ArrowRight className="h-3.5 w-3.5" />}
            onClick={() => handleOpenProblem(dailyPick.id)}
            className="shrink-0 w-full sm:w-auto"
          >
            {dailyPick.isSolved ? 'Làm lại bài này' : 'Giải bài ngay'}
          </Button>
        </div>
      )}

      {/* Unified Search & Filter Toolbar */}
      <section aria-label="Tìm kiếm và lọc bài tập" className="space-y-2.5">
        <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Tìm theo mã bài hoặc tên bài tập..."
            className="flex-1 min-w-0"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 md:flex items-center gap-2.5 shrink-0">
            <Select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              placeholder="Tất cả chủ đề"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              className="md:w-48"
              aria-label="Lọc theo chủ đề"
            />
            <Select
              value={difficulty}
              onChange={(e) => {
                setDifficulty(e.target.value as ProblemDifficulty | '');
                setPage(1);
              }}
              placeholder="Độ khó"
              options={[
                { value: 'Easy', label: 'Dễ (+10đ)' },
                { value: 'Medium', label: 'Trung bình (+20đ)' },
                { value: 'Hard', label: 'Khó (+30đ)' },
              ]}
              className="md:w-36"
              aria-label="Lọc theo độ khó"
            />
            <Select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as 'solved' | 'unsolved' | '');
                setPage(1);
              }}
              placeholder="Trạng thái"
              options={[
                { value: 'solved', label: 'Đã giải' },
                { value: 'unsolved', label: 'Chưa giải' },
              ]}
              className="md:w-36"
              aria-label="Lọc theo trạng thái"
            />
          </div>
        </div>

        {hasActiveFilters && (
          <div className="flex items-center justify-between gap-2 text-[12.5px]">
            <span className="text-[var(--color-stone)]">
              Hiển thị{' '}
              <strong className="font-semibold text-[var(--color-ink)] tabular-nums">
                {totalCount}
              </strong>{' '}
              bài tập phù hợp
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 font-medium text-[var(--color-brand)] hover:underline cursor-pointer"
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
        <div className="space-y-3.5">
          <Table
            columns={columns}
            data={paged}
            rowKey={(r) => r.id}
            loading={loading}
            onRowClick={(row) => handleOpenProblem(row.id)}
            className="rounded-[10px]"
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
