import { useEffect, useState } from 'react';
import { CheckCircle2, Circle } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { APP_CONFIG } from '@/config/app-config';
import { judgeService, learningService, type ProblemListItem } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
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

export function ProblemListPage() {
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();

  const [problems, setProblems] = useState<ProblemListItem[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [difficulty, setDifficulty] = useState<ProblemDifficulty | ''>('');
  const [categoryId, setCategoryId] = useState('');
  const [status, setStatus] = useState<'solved' | 'unsolved' | ''>('');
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

  const solvedCount = problems.filter((p) => p.isSolved).length;
  const totalPages = Math.max(1, Math.ceil(problems.length / PAGE_SIZE));
  const paged = problems.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const columns: ColumnDef<ProblemListItem>[] = [
    {
      key: 'status',
      header: 'Trạng thái',
      width: '100px',
      render: (row) =>
        row.isSolved ? (
          <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#1BA673]">
            <CheckCircle2 className="h-4 w-4" />
            Đã giải
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-[13px] text-[#888888]">
            <Circle className="h-4 w-4" />
            Chưa giải
          </span>
        ),
    },
    {
      key: 'code',
      header: 'Mã bài',
      width: '92px',
      render: (row) => <span className="font-mono text-[13px] text-[#5A5A5C]">{row.code}</span>,
    },
    {
      key: 'title',
      header: 'Tên bài tập',
      render: (row) => (
        <Link
          to={ROUTES.CLIENT.PROBLEM_WORKSPACE(row.id)}
          className="font-medium text-[#0A0A0A] hover:underline"
        >
          {row.title}
        </Link>
      ),
    },
    {
      key: 'category',
      header: 'Chủ đề',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{row.categoryName}</span>,
    },
    {
      key: 'difficulty',
      header: 'Độ khó',
      width: '100px',
      render: (row) => (
        <Badge
          tone={
            row.difficulty === 'Easy' ? 'success' : row.difficulty === 'Medium' ? 'warning' : 'error'
          }
        >
          {row.difficulty}
        </Badge>
      ),
    },
    {
      key: 'points',
      header: 'Điểm',
      width: '76px',
      align: 'right',
      render: (row) => (
        <span className="font-mono text-[13px] text-[#3A3A3C]">
          +{APP_CONFIG.pointsByDifficulty[row.difficulty]}
        </span>
      ),
    },
    {
      key: 'action',
      header: '',
      align: 'right',
      width: '110px',
      render: (row) => (
        <Button
          variant={row.isSolved ? 'outline' : 'primary'}
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            navigate(ROUTES.CLIENT.PROBLEM_WORKSPACE(row.id));
          }}
        >
          {row.isSolved ? 'Luyện lại' : 'Giải bài'}
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Bài tập lập trình' },
        ]}
      />

      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 border-b border-[#EDEDED]">
        <div className="space-y-1.5">
          <span className="text-[12px] font-mono font-medium uppercase tracking-wider text-[#008C6B]">
            Luyện tập lập trình
          </span>
          <h1 className="text-[28px] font-bold tracking-tight text-[#0A0A0A]">
            Ngân hàng bài tập thực hành
          </h1>
          <p className="text-[14px] text-[#5A5A5C]">
            Rèn luyện tư duy thuật toán, xử lý chuỗi, truy vấn SQL và kịch bản Bash với trình chấm tự động.
          </p>
        </div>

        <div className="w-full md:w-64 p-3.5 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA]">
          <ProgressBar
            value={solvedCount}
            max={Math.max(1, problems.length)}
            label={`Tiến độ giải (${solvedCount}/${problems.length})`}
            showPercent
            size="sm"
          />
        </div>
      </div>

      <FilterBar>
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
          onChange={(e) => setDifficulty(e.target.value as ProblemDifficulty | '')}
          placeholder="Độ khó"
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
          onChange={(e) => setStatus(e.target.value as 'solved' | 'unsolved' | '')}
          placeholder="Trạng thái"
          options={[
            { value: 'solved', label: 'Đã giải' },
            { value: 'unsolved', label: 'Chưa giải' },
          ]}
          className="md:w-36"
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
            onRowClick={(row) => {
              if (!user) {
                openAuthModal({
                  mode: 'login',
                  message: 'Vui lòng đăng nhập hoặc đăng ký để vào làm bài tập.',
                  redirectTo: ROUTES.CLIENT.PROBLEM_WORKSPACE(row.id),
                });
                return;
              }
              navigate(ROUTES.CLIENT.PROBLEM_WORKSPACE(row.id));
            }}
            emptyTitle="Không tìm thấy bài tập"
            emptyDescription="Thử thay đổi bộ lọc hoặc từ khóa tìm kiếm."
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={problems.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}
    </div>
  );
}
