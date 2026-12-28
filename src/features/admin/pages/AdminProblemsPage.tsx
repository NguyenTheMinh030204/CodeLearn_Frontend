import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  InlineTestCasesEditor,
  saveDraftTestCases,
  type DraftTestCase,
} from '@/features/admin/components/InlineTestCasesEditor';
import { ProblemTestCasesModal } from '@/features/admin/components/ProblemTestCasesModal';
import { AlertTriangle, CheckCircle2, Copy, Eye, EyeOff, FileCode2, FlaskConical, Gauge, Pencil, Plus, Trash2 } from 'lucide-react';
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
import { MarkdownSplitEditor } from '@/shared/components/ui/MarkdownSplitEditor';
import { Modal } from '@/shared/components/ui/Modal';
import { useUnsavedChangesWarning } from '@/shared/hooks/useUnsavedChangesWarning';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import {
  getProblemDifficultyLabel,
  type Problem,
  type ProblemDifficulty,
  type ProblemType,
  type ProblemTypeMeta,
  type ProgrammingLanguage,
} from '@/shared/types/judge.types';
import type { Category } from '@/shared/types/learning.types';

type ProblemRow = Problem & {
  categoryName: string;
  languageIds: string[];
  languageCount: number;
  testCaseCount: number;
  submissionCount: number;
};

const PAGE_SIZE = 10;

export function AdminProblemsPage() {
  const { showToast } = useToast();
  const [testCaseProblem, setTestCaseProblem] = useState<ProblemRow | null>(null);

  const [problems, setProblems] = useState<ProblemRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [languages, setLanguages] = useState<ProgrammingLanguage[]>([]);
  const [problemTypes, setProblemTypes] = useState<ProblemTypeMeta[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [scopeFilter, setScopeFilter] = useState<'all' | 'Practice' | 'Lesson' | 'Contest'>('all');
  const [difficultyFilter, setDifficultyFilter] = useState<ProblemDifficulty | ''>('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ProblemRow | null>(null);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [scope, setScope] = useState<'Practice' | 'Lesson' | 'Contest'>('Practice');
  const [difficulty, setDifficulty] = useState<ProblemDifficulty>('Easy');
  const [problemType, setProblemType] = useState<ProblemType>('Algorithm');
  const [timeLimitMs, setTimeLimitMs] = useState(2000);
  const [attemptDurationMinutes, setAttemptDurationMinutes] = useState('');
  const [descriptionMarkdown, setDescriptionMarkdown] = useState('');
  const [sqlInitScript, setSqlInitScript] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [selectedLangIds, setSelectedLangIds] = useState<string[]>([]);
  const [draftTestCases, setDraftTestCases] = useState<DraftTestCase[]>([]);
  const [initialFormSnapshot, setInitialFormSnapshot] = useState('');
  const [discardConfirmOpen, setDiscardConfirmOpen] = useState(false);

  const currentFormSnapshot = useMemo(
    () =>
      JSON.stringify({
        title,
        categoryId,
        scope,
        difficulty,
        problemType,
        timeLimitMs,
        attemptDurationMinutes,
        descriptionMarkdown,
        sqlInitScript,
        isPublished,
        selectedLangIds,
        draftTestCasesCount: draftTestCases.length,
      }),
    [
      title,
      categoryId,
      scope,
      difficulty,
      problemType,
      timeLimitMs,
      attemptDurationMinutes,
      descriptionMarkdown,
      sqlInitScript,
      isPublished,
      selectedLangIds,
      draftTestCases.length,
    ]
  );

  const isFormDirty = modalOpen && initialFormSnapshot !== '' && currentFormSnapshot !== initialFormSnapshot;
  useUnsavedChangesWarning(isFormDirty);

  const handleRequestCloseModal = () => {
    if (isFormDirty) {
      setDiscardConfirmOpen(true);
      return;
    }
    setModalOpen(false);
  };
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ProblemRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [cloneTarget, setCloneTarget] = useState<ProblemRow | null>(null);
  const [cloneScope, setCloneScope] = useState<'Practice' | 'Lesson' | 'Contest'>('Lesson');
  const [cloneTitle, setCloneTitle] = useState('');
  const [cloning, setCloning] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prbs, cats, langs, types] = await Promise.all([
        adminService.getProblems(),
        adminService.getCategories(),
        adminService.getLanguages(),
        adminService.getProblemTypes(),
      ]);
      setProblems(prbs);
      setCategories(cats);
      setLanguages(langs);
      setProblemTypes(types);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài tập.');
    } finally {
      setLoading(false);
    }
  };

  const problemTypeLabels = Object.fromEntries(
    problemTypes.map((t) => [t.code, t.label])
  ) as Partial<Record<ProblemType, string>>;

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = problems.filter((p) => {
    const q = search.trim().toLowerCase();
    const matchQ = !q || p.title.toLowerCase().includes(q) || p.code.toLowerCase().includes(q);
    const matchDiff = !difficultyFilter || p.difficulty === difficultyFilter;
    const itemScope = p.scope ?? (p.lessonId ? 'Lesson' : 'Practice');
    const matchScope = scopeFilter === 'all' || itemScope === scopeFilter;
    return matchQ && matchDiff && matchScope;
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
    const starterMd = '### Mô tả bài toán\n\n### Định dạng đầu vào\n\n### Định dạng đầu ra\n';
    const defaultCategoryId = categories[0]?.id ?? '';
    const defaultScope = scopeFilter === 'all' ? 'Practice' : scopeFilter;
    const defaultLangIds = languages.slice(0, 3).map((l) => l.id);

    setEditing(null);
    setCode(`CL-${String(maxNum + 1).padStart(3, '0')}`);
    setTitle('');
    setCategoryId(defaultCategoryId);
    setScope(defaultScope);
    setDifficulty('Easy');
    setProblemType('Algorithm');
    setTimeLimitMs(2000);
    setAttemptDurationMinutes('');
    setDescriptionMarkdown(starterMd);
    setSqlInitScript('');
    setIsPublished(true);
    setSelectedLangIds(defaultLangIds);
    setDraftTestCases([]);
    setInitialFormSnapshot(
      JSON.stringify({
        title: '',
        categoryId: defaultCategoryId,
        scope: defaultScope,
        difficulty: 'Easy',
        problemType: 'Algorithm',
        timeLimitMs: 2000,
        attemptDurationMinutes: '',
        descriptionMarkdown: starterMd,
        sqlInitScript: '',
        isPublished: true,
        selectedLangIds: defaultLangIds,
        draftTestCasesCount: 0,
      })
    );
    setModalOpen(true);
  };

  const openEdit = (row: ProblemRow) => {
    const resolvedScope = row.scope ?? (row.lessonId ? 'Lesson' : 'Practice');
    const resolvedDuration = row.attemptDurationMinutes != null ? String(row.attemptDurationMinutes) : '';
    const resolvedSql = row.sqlInitScript ?? '';

    setEditing(row);
    setCode(row.code);
    setTitle(row.title);
    setCategoryId(row.categoryId);
    setScope(resolvedScope);
    setDifficulty(row.difficulty);
    setProblemType(row.problemType);
    setTimeLimitMs(row.timeLimitMs);
    setAttemptDurationMinutes(resolvedDuration);
    setDescriptionMarkdown(row.descriptionMarkdown);
    setSqlInitScript(resolvedSql);
    setIsPublished(row.isPublished);
    setSelectedLangIds(row.languageIds);
    setDraftTestCases([]);
    setInitialFormSnapshot(
      JSON.stringify({
        title: row.title,
        categoryId: row.categoryId,
        scope: resolvedScope,
        difficulty: row.difficulty,
        problemType: row.problemType,
        timeLimitMs: row.timeLimitMs,
        attemptDurationMinutes: resolvedDuration,
        descriptionMarkdown: row.descriptionMarkdown,
        sqlInitScript: resolvedSql,
        isPublished: row.isPublished,
        selectedLangIds: row.languageIds,
        draftTestCasesCount: 0,
      })
    );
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
    if (!editing && draftTestCases.some((tc) => !tc.expectedOutput.trim())) {
      showToast('Vui lòng nhập kết quả mong đợi cho tất cả test case.', 'error');
      return;
    }
    setSaving(true);
    try {
      const saved = await adminService.saveProblem({
        id: editing?.id,
        code: editing ? editing.code : code,
        title,
        categoryId,
        scope,
        lessonId: scope === 'Lesson' ? (editing?.lessonId ?? null) : null,
        difficulty,
        problemType,
        timeLimitMs,
        memoryLimitKb: editing?.memoryLimitKb ?? 262144,
        attemptDurationMinutes:
          scope === 'Practice' && attemptDurationMinutes.trim()
            ? Math.max(1, Number.parseInt(attemptDurationMinutes, 10) || 0)
            : null,
        descriptionMarkdown,
        sqlInitScript: problemType === 'DatabaseSQL' ? sqlInitScript : '',
        isPublished,
        languageIds: selectedLangIds,
      });
      if (!editing && draftTestCases.length > 0) {
        await saveDraftTestCases(saved.id, draftTestCases);
      }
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

  const handleConfirmClone = async (e: FormEvent) => {
    e.preventDefault();
    if (!cloneTarget || cloning) return;
    setCloning(true);
    try {
      const cloned = await adminService.cloneProblem(cloneTarget.id, {
        targetScope: cloneScope,
        title: cloneTitle.trim() || null,
      });
      showToast(`Đã nhân bản thành bài "${cloned.code}" (${cloneScope}).`, 'success');
      setCloneTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Nhân bản bài tập thất bại.', 'error');
    } finally {
      setCloning(false);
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
      render: (row) => {
        const sc = row.scope ?? (row.lessonId ? 'Lesson' : 'Practice');
        const scopeLabel = sc === 'Lesson' ? 'Khóa học' : sc === 'Contest' ? 'Kỳ thi' : 'Luyện tập';
        return (
          <div>
            <p className="font-medium text-[#0A0A0A]">{row.title}</p>
            <p className="text-[12px] text-[#888888]">
              {row.categoryName} • {scopeLabel}
            </p>
          </div>
        );
      },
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
          {getProblemDifficultyLabel(row.difficulty)}
        </Badge>
      ),
    },
    {
      key: 'meta',
      header: 'Cấu hình',
      render: (row) => (
        <span className="text-[12px] text-[#5A5A5C]">
          {problemTypeLabels[row.problemType] ?? row.problemType} • {row.languageCount} ngôn ngữ • {row.testCaseCount} test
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
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Copy className="h-3.5 w-3.5" />}
            onClick={() => {
              setCloneTarget(row);
              setCloneScope('Lesson');
              setCloneTitle('');
            }}
          >
            Nhân bản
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
            <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">Dễ</p>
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
              Trung bình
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
            <p className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">Khó</p>
            <p className="text-[22px] font-bold text-[#DC2626] dark:text-[#F87171] tabular-nums mt-0.5">
              {hardCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#FEF2F2] text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertTriangle className="h-4 w-4" />
          </span>
        </Card>
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-b border-[#E5E7EB] pb-2">
        {(
          [
            { key: 'all', label: 'Tất cả', count: problems.length },
            {
              key: 'Practice',
              label: 'Luyện tập',
              count: problems.filter((p) => (p.scope ?? (p.lessonId ? 'Lesson' : 'Practice')) === 'Practice').length,
            },
            {
              key: 'Lesson',
              label: 'Khóa học',
              count: problems.filter((p) => (p.scope ?? (p.lessonId ? 'Lesson' : 'Practice')) === 'Lesson').length,
            },
            {
              key: 'Contest',
              label: 'Kỳ thi',
              count: problems.filter((p) => p.scope === 'Contest').length,
            },
          ] as const
        ).map((tab) => {
          const active = scopeFilter === tab.key;
          return (
            <button
              key={tab.key}
              type="button"
              onClick={() => {
                setScopeFilter(tab.key);
                setPage(1);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-[7px] px-3 py-1.5 text-[13px] font-medium transition-colors cursor-pointer',
                active
                  ? 'bg-[#111827] text-white'
                  : 'bg-[#F1F5F9] text-[#475569] hover:bg-[#E2E8F0]'
              )}
            >
              <span>{tab.label}</span>
              <span className="text-[11.5px] opacity-80 tabular-nums">({tab.count})</span>
            </button>
          );
        })}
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
            { value: 'Easy', label: 'Dễ' },
            { value: 'Medium', label: 'Trung bình' },
            { value: 'Hard', label: 'Khó' },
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
        onClose={handleRequestCloseModal}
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
            <FormField label="Phạm vi bài tập" htmlFor="prb-scope" required>
              <Select
                id="prb-scope"
                value={scope}
                onChange={(e) => setScope(e.target.value as 'Practice' | 'Lesson' | 'Contest')}
                options={[
                  { value: 'Practice', label: 'Luyện tập công khai (Practice)' },
                  { value: 'Lesson', label: 'Bài tập khóa học (Lesson)' },
                  { value: 'Contest', label: 'Bài tập kỳ thi (Contest)' },
                ]}
              />
            </FormField>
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
                options={problemTypes.map((type) => ({
                  value: type.code,
                  label: type.label,
                }))}
              />
            </FormField>
            <FormField label="Độ khó" htmlFor="prb-diff" required>
              <Select
                id="prb-diff"
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as ProblemDifficulty)}
                options={[
                  { value: 'Easy', label: 'Dễ' },
                  { value: 'Medium', label: 'Trung bình' },
                  { value: 'Hard', label: 'Khó' },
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
            {scope === 'Practice' && (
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
            )}
          </div>

          <FormField label="Đề bài (Markdown)" htmlFor="prb-md" required>
            <MarkdownSplitEditor
              id="prb-md"
              rows={7}
              value={descriptionMarkdown}
              onChange={setDescriptionMarkdown}
              placeholder="### Mô tả bài toán..."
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

          {!editing && (
            <InlineTestCasesEditor drafts={draftTestCases} onChange={setDraftTestCases} />
          )}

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
        open={discardConfirmOpen}
        onClose={() => setDiscardConfirmOpen(false)}
        onConfirm={() => {
          setDiscardConfirmOpen(false);
          setModalOpen(false);
        }}
        title="Bỏ qua thay đổi chưa lưu?"
        description="Biểu mẫu bài tập đang có thay đổi chưa được lưu. Nếu đóng ngay, toàn bộ nội dung vừa chỉnh sửa sẽ bị mất."
        confirmLabel="Đóng và bỏ thay đổi"
      />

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

      <Modal
        open={Boolean(cloneTarget)}
        onClose={() => !cloning && setCloneTarget(null)}
        title="Nhân bản bài tập sang phạm vi khác"
        size="sm"
      >
        <form onSubmit={handleConfirmClone} className="space-y-4">
          <FormField label="Phạm vi đích" htmlFor="admin-clone-scope">
            <Select
              id="admin-clone-scope"
              value={cloneScope}
              onChange={(e) => setCloneScope(e.target.value as 'Practice' | 'Lesson' | 'Contest')}
              options={[
                { value: 'Practice', label: 'Luyện tập (Practice)' },
                { value: 'Lesson', label: 'Khóa học (Lesson)' },
                { value: 'Contest', label: 'Kỳ thi (Contest)' },
              ]}
            />
          </FormField>
          <FormField label="Tiêu đề mới (tùy chọn)" htmlFor="admin-clone-title">
            <Input
              id="admin-clone-title"
              value={cloneTitle}
              onChange={(e) => setCloneTitle(e.target.value)}
              placeholder="Để trống để giữ nguyên tên bài gốc"
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setCloneTarget(null)}
              disabled={cloning}
            >
              Hủy
            </Button>
            <Button type="submit" loading={cloning}>
              Nhân bản
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
