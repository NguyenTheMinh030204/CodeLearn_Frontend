import { useEffect, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { ProblemTestCasesModal } from '@/features/admin/components/ProblemTestCasesModal';
import { AlertTriangle, CheckCircle2, Eye, EyeOff, FileCode2, FlaskConical, Gauge, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { cn } from '@/shared/utils/cn';
import { Checkbox } from '@/shared/components/ui/Checkbox';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Problem, ProblemDifficulty, ProblemType, ProgrammingLanguage } from '@/shared/types/judge.types';
import type { Category } from '@/shared/types/learning.types';

type ProblemRow = Problem & {
  categoryName: string;
  languageIds: string[];
  languageCount: number;
  testCaseCount: number;
  submissionCount: number;
};

const PAGE_SIZE = 10;

const PROBLEM_TYPE_LABELS: Record<ProblemType, string> = {
  Algorithm: 'Thuật toán & Cấu trúc dữ liệu (Stdin/Stdout)',
  DatabaseSQL: 'Truy vấn SQL (Cơ sở dữ liệu mẫu)',
  ShellScript: 'Lệnh Shell / Bash',
  FrontendLogic: 'Logic Frontend (JS/TS)',
  FrontendUI: 'Giao diện Web (HTML/CSS/React Xem trực tiếp)',
  OOP: 'Lập trình hướng đối tượng (OOP)',
  DebugFix: 'Tìm & sửa lỗi mã nguồn (Debugging)',
  ApiBackend: 'Xử lý logic Backend / API',
};

export function AdminProblemsPage() {
  const { showToast } = useToast();
  const [testCaseProblem, setTestCaseProblem] = useState<ProblemRow | null>(null);

  const [problems, setProblems] = useState<ProblemRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [difficultyFilter, setDifficultyFilter] = useState<ProblemDifficulty | ''>('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProblemRow | null>(null);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [difficulty, setDifficulty] = useState<ProblemDifficulty>('Easy');
  const [problemType, setProblemType] = useState<ProblemType>('Algorithm');
  const [timeLimitMs, setTimeLimitMs] = useState(2000);
  const [attemptDurationMinutes, setAttemptDurationMinutes] = useState('');
  const [descriptionMarkdown, setDescriptionMarkdown] = useState('');
  const [sqlInitScript, setSqlInitScript] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [selectedLangIds, setSelectedLangIds] = useState<string[]>([]);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ProblemRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prbs, cats, langs] = await Promise.all([
        adminService.getProblems(),
        adminService.getCategories(),
        adminService.getLanguages(),
      ]);
      setProblems(prbs);
      setCategories(cats);
      setLanguages(langs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = problems.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || p.title.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
    const matchDiff = !difficultyFilter || p.difficulty === difficultyFilter;
    return matchQ && matchDiff;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const easyCount = problems.filter((p) => p.difficulty === 'Easy').length;
  const mediumCount = problems.filter((p) => p.difficulty === 'Medium').length;
  const hardCount = problems.filter((p) => p.difficulty === 'Hard').length;

  const openCreate = () => {
    let maxNum = 0;
    for (const p of problems) {
      const m = p.code.trim().match(/^CL-(\d+)$/i);
      if (m) {
        maxNum = Math.max(maxNum, Number.parseInt(m[1], 10));
      }
    }
    setEditing(null);
    setCode(`CL-${String(maxNum + 1).padStart(3, '0')}`);
    setTitle('');
    setCategoryId(categories[0]?.id ?? '');
    setDifficulty('Easy');
    setProblemType('Algorithm');
    setTimeLimitMs(2000);
    setAttemptDurationMinutes('');
    setDescriptionMarkdown('### Mô tả bài toán\n\n### Định dạng đầu vào\n\n### Định dạng đầu ra\n');
    setSqlInitScript('');
    setIsPublished(true);
    setSelectedLangIds(languages.slice(0, 3).map((l) => l.id));
    setModalOpen(true);
  };

  const openEdit = (row: ProblemRow) => {
    setEditing(row);
    setCode(row.code);
    setTitle(row.title);
    setCategoryId(row.categoryId);
    setDifficulty(row.difficulty);
    setProblemType(row.problemType);
    setTimeLimitMs(row.timeLimitMs);
    setAttemptDurationMinutes(
      row.attemptDurationMinutes != null ? String(row.attemptDurationMinutes) : ''
    );
    setDescriptionMarkdown(row.descriptionMarkdown);
    setSqlInitScript(row.sqlInitScript ?? '');
    setIsPublished(row.isPublished);
    setSelectedLangIds(row.languageIds);
    setModalOpen(true);
  };

  const toggleLanguage = (id: string) => {
    setSelectedLangIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (
      !title.trim() ||
      !categoryId ||
      !descriptionMarkdown.trim() ||
      selectedLangIds.length === 0
    ) {
      showToast(
        'Vui lòng nhập tên bài, đề bài, danh mục và chọn ít nhất 1 ngôn ngữ.',
        'error'
      );
      return;
    }
    if (timeLimitMs <= 0) {
      showToast('Giới hạn chạy code (ms) phải lớn hơn 0.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveProblem({
        id: editing?.id,
        code: editing ? editing.code : code,
        title,
        categoryId,
        lessonId: editing?.lessonId ?? null,
        difficulty,
        problemType,
        timeLimitMs,
        memoryLimitKb: editing?.memoryLimitKb ?? 262144,
        attemptDurationMinutes: attemptDurationMinutes.trim()
          ? Math.max(1, Number.parseInt(attemptDurationMinutes, 10) || 0)
          : null,
        descriptionMarkdown,
        sqlInitScript: problemType === 'DatabaseSQL' ? sqlInitScript : '',
        isPublished,
        languageIds: selectedLangIds,
      });
      showToast(editing ? 'Đã cập nhật bài tập.' : 'Đã tạo bài tập mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu bài tập thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleTogglePublish = async (row: ProblemRow) => {
    try {
      await adminService.toggleProblemPublish(row.id, !row.isPublished);
      showToast(
        !row.isPublished
          ? `Đã hiển thị bài tập "${row.title}".`
          : `Đã ẩn bài tập "${row.title}".`,
        'success'
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteProblem(deleteTarget.id);
      showToast('Đã xóa bài tập.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa bài tập thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<ProblemRow>[] = [
    {
      key: 'code',
      header: 'Mã bài',
      width: '90px',
      render: (row) => <span className="text-[13px] font-medium">{row.code}</span>,
    },
    {
      key: 'title',
      header: 'Tên bài tập',
      render: (row) => (
        <div>
          <p className="font-medium text-[#0A0A0A]">{row.title}</p>
          <p className="text-[12px] text-[#888888]">{row.categoryName}</p>
        </div>
      ),
    },
    {
      key: 'difficulty',
      header: 'Độ khó',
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
      key: 'meta',
      header: 'Cấu hình',
      render: (row) => (
        <span className="text-[12px] text-[#5A5A5C]">
          {PROBLEM_TYPE_LABELS[row.problemType] ?? row.problemType} • {row.languageCount} ngôn ngữ • {row.testCaseCount} test
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => (
        <Badge tone={row.isPublished ? 'success' : 'warning'}>
          {row.isPublished ? 'Đang hiển thị' : 'Đang ẩn'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FlaskConical className="h-3.5 w-3.5" />}
            onClick={() => setTestCaseProblem(row)}
          >
            Test
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={row.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            onClick={() => handleTogglePublish(row)}
          >
            {row.isPublished ? 'Ẩn' : 'Hiện'}
          </Button>
          <Button variant="outline" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(row)}>
            Sửa
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#D45656]"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setDeleteTarget(row)}
          >
            Xóa
          </Button>
        </div>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý bài tập lập trình"
        description="Quản lý đề bài, độ khó, giới hạn tài nguyên và ngôn ngữ lập trình được phép nộp."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm bài tập
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card
          padding="md"
          hoverable
          onClick={() => {
            setDifficultyFilter('');
            setPage(1);
          }}
          className={cn(
            'cursor-pointer select-none flex items-center justify-between gap-3',
            difficultyFilter === '' &&
              '!bg-[#EDE9FE] dark:!bg-[#3B2673] border-[#6D28D9] dark:border-[#A78BFA] ring-2 ring-[#6D28D9]/35 dark:ring-[#A78BFA]/35 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Tổng bài tập
            </p>
            <p className="text-[22px] font-bold text-[#0F172A] dark:text-[#F8FAFC] tabular-nums mt-0.5">
              {problems.length}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <FileCode2 className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setDifficultyFilter((prev) => (prev === 'Easy' ? '' : 'Easy'));
            setPage(1);
          }}
          className={cn(
            'cursor-pointer select-none flex items-center justify-between gap-3',
            difficultyFilter === 'Easy' &&
              '!bg-[#DCFCE7] dark:!bg-[#14532D]/70 border-[#16A34A] dark:border-[#4ADE80] ring-2 ring-[#16A34A]/35 dark:ring-[#4ADE80]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">Dễ (Easy)</p>
            <p className="text-[22px] font-bold text-[#15803D] dark:text-[#4ADE80] tabular-nums mt-0.5">
              {easyCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
            <CheckCircle2 className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setDifficultyFilter((prev) => (prev === 'Medium' ? '' : 'Medium'));
            setPage(1);
          }}
          className={cn(
            'cursor-pointer select-none flex items-center justify-between gap-3',
            difficultyFilter === 'Medium' &&
              '!bg-[#FEF3C7] dark:!bg-[#78350F]/65 border-[#D97706] dark:border-[#FBBF24] ring-2 ring-[#D97706]/35 dark:ring-[#FBBF24]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
              Trung bình (Medium)
            </p>
            <p className="text-[22px] font-bold text-[#B45309] dark:text-[#FBBF24] tabular-nums mt-0.5">
              {mediumCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
            <Gauge className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setDifficultyFilter((prev) => (prev === 'Hard' ? '' : 'Hard'));
            setPage(1);
          }}
          className={cn(
            'cursor-pointer select-none flex items-center justify-between gap-3',
            difficultyFilter === 'Hard' &&
              '!bg-[#FEE2E2] dark:!bg-[#7F1D1D]/65 border-[#DC2626] dark:border-[#F87171] ring-2 ring-[#DC2626]/35 dark:ring-[#F87171]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">Khó (Hard)</p>
            <p className="text-[22px] font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums mt-0.5">
              {hardCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </span>
        </Card>
      </div>

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Tìm theo mã bài hoặc tên bài..."
          className="flex-1"
        />
        <Select
          value={difficultyFilter}
          onChange={(e) => {
            setDifficultyFilter(e.target.value as ProblemDifficulty | '');
            setPage(1);
          }}
          placeholder="Tất cả độ khó"
          options={[
            { value: 'Easy', label: 'Easy' },
            { value: 'Medium', label: 'Medium' },
            { value: 'Hard', label: 'Hard' },
          ]}
          className="md:w-44"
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
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa bài tập' : 'Thêm bài tập mới'}
        size="xl"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Mã bài (tự sinh)" htmlFor="prb-code">
              <Input
                id="prb-code"
                value={code}
                disabled
                className="bg-[#F8FAFC] text-[#64748B] cursor-not-allowed select-none"
              />
            </FormField>
            <FormField label="Tên bài tập" htmlFor="prb-title" required className="sm:col-span-2">
              <Input id="prb-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormField>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            <FormField label="Danh mục" htmlFor="prb-cat" required>
              <Select
                id="prb-cat"
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </FormField>
            <FormField label="Loại bài tập" htmlFor="prb-type" required>
              <Select
                id="prb-type"
                value={problemType}
                onChange={(e) => setProblemType(e.target.value as ProblemType)}
                options={(Object.keys(PROBLEM_TYPE_LABELS) as ProblemType[]).map((type) => ({
                  value: type,
                  label: PROBLEM_TYPE_LABELS[type],
                }))}
              />
            </FormField>
            <FormField label="Độ khó" htmlFor="prb-diff" required>
              <Select
                id="prb-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as ProblemDifficulty)}
                options={[
                  { value: 'Easy', label: 'Easy' },
                  { value: 'Medium', label: 'Medium' },
                  { value: 'Hard', label: 'Hard' },
                ]}
              />
            </FormField>
            <FormField label="Giới hạn chạy code (ms)" htmlFor="prb-time">
              <Input
                id="prb-time"
                type="number"
                min={100}
                value={timeLimitMs}
                onChange={(e) => setTimeLimitMs(Number(e.target.value) || 0)}
              />
            </FormField>
            <FormField label="Thời lượng làm bài (phút)" htmlFor="prb-duration">
              <Input
                id="prb-duration"
                type="number"
                min={1}
                placeholder="Không giới hạn"
                value={attemptDurationMinutes}
                onChange={(e) => setAttemptDurationMinutes(e.target.value)}
              />
            </FormField>
          </div>

          <FormField label="Đề bài (Markdown)" htmlFor="prb-md" required>
            <Textarea
              id="prb-md"
              rows={6}
              value={descriptionMarkdown}
              onChange={(e) => setDescriptionMarkdown(e.target.value)}
              className="text-[13px]"
            />
          </FormField>

          {problemType === 'DatabaseSQL' && (
            <FormField label="Kịch bản khởi tạo SQL (tùy chọn)" htmlFor="prb-sql">
              <Textarea
                id="prb-sql"
                rows={3}
                value={sqlInitScript}
                onChange={(e) => setSqlInitScript(e.target.value)}
                className="text-[12px]"
              />
            </FormField>
          )}

          <div className="space-y-2">
            <p className="text-[13px] font-medium text-[#1C1C1E]">Ngôn ngữ lập trình cho phép *</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 p-3 rounded-[6px] border border-[#E5E5E5] bg-[#FAFAFA]">
              {languages.map((lang) => (
                <Checkbox
                  key={lang.id}
                  id={`lang-chk-${lang.id}`}
                  checked={selectedLangIds.includes(lang.id)}
                  onChange={() => toggleLanguage(lang.id)}
                  label={lang.name}
                />
              ))}
            </div>
          </div>

          <Switch checked={isPublished} onChange={setIsPublished} label="Hiển thị bài tập cho học viên" />

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu bài tập
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa bài tập"
        description={
          deleteTarget && deleteTarget.submissionCount > 0
            ? `Bài tập "${deleteTarget.title}" đã có ${deleteTarget.submissionCount} lượt nộp bài của học viên nên không thể xóa cứng. Hãy dùng thao tác Ẩn để bảo toàn lịch sử chấm bài.`
            : `Bạn có chắc muốn xóa bài tập "${deleteTarget?.title}"?`
        }
        confirmLabel="Xóa bài tập"
      />

      <ProblemTestCasesModal
        problem={testCaseProblem}
        onClose={() => setTestCaseProblem(null)}
        onChanged={() => void loadData()}
      />
    </div>
  );
}
