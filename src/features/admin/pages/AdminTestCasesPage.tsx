import { useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { adminService } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Problem, TestCase } from '@/shared/types/judge.types';

type TestCaseRow = TestCase & { problemCode: string; problemTitle: string };
const PAGE_SIZE = 12;

export function AdminTestCasesPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [problemFilter, setProblemFilter] = useState(searchParams.get('problemId') ?? '');
  const [typeFilter, setTypeFilter] = useState<'sample' | 'hidden' | ''>('');
  const [problems, setProblems] = useState<Problem[]>([]);
  const [testCases, setTestCases] = useState<TestCaseRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<TestCaseRow | null>(null);
  const [formProblemId, setFormProblemId] = useState('');
  const [input, setInput] = useState('');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [isSample, setIsSample] = useState(true);
  const [explanation, setExplanation] = useState('');
  const [orderIndex, setOrderIndex] = useState(1);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TestCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [prbs, tcs] = await Promise.all([
        adminService.getProblems(),
        adminService.getTestCases(problemFilter || undefined),
      ]);
      setProblems(prbs);
      setTestCases(tcs);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bộ kiểm thử.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [problemFilter]);

  const filtered = testCases.filter((tc) => {
    if (typeFilter === 'sample') return tc.isSample;
    if (typeFilter === 'hidden') return !tc.isSample;
    return true;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setEditing(null);
    setFormProblemId(problemFilter || problems[0]?.id || '');
    setInput('');
    setExpectedOutput('');
    setIsSample(true);
    setExplanation('');
    setOrderIndex(1);
    setModalOpen(true);
  };

  const openEdit = (row: TestCaseRow) => {
    setEditing(row);
    setFormProblemId(row.problemId);
    setInput(row.input);
    setExpectedOutput(row.expectedOutput);
    setIsSample(row.isSample);
    setExplanation(row.explanation ?? '');
    setOrderIndex(row.orderIndex);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formProblemId || !expectedOutput.trim()) {
      showToast('Vui lòng chọn bài tập và nhập kết quả mong đợi.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveTestCase({
        id: editing?.id,
        problemId: formProblemId,
        input,
        expectedOutput,
        isSample,
        explanation,
        orderIndex,
      });
      showToast(editing ? 'Đã cập nhật test case.' : 'Đã thêm test case mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu test case thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteTestCase(deleteTarget.id);
      showToast('Đã xóa test case.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa test case thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<TestCaseRow>[] = [
    {
      key: 'problem',
      header: 'Bài tập',
      render: (row) => (
        <div>
          <span className="font-mono text-[12px] text-[#5A5A5C] mr-1.5">{row.problemCode}</span>
          <span className="font-medium text-[#0A0A0A]">{row.problemTitle}</span>
        </div>
      ),
    },
    {
      key: 'order',
      header: 'Thứ tự',
      width: '80px',
      render: (row) => <span className="font-mono">#{row.orderIndex}</span>,
    },
    {
      key: 'type',
      header: 'Phân loại',
      render: (row) =>
        row.isSample ? (
          <Badge tone="info" icon={<Eye className="h-3 w-3" />}>
            Công khai (Sample)
          </Badge>
        ) : (
          <Badge tone="warning" icon={<EyeOff className="h-3 w-3" />}>
            Ẩn (Hidden)
          </Badge>
        ),
    },
    {
      key: 'input',
      header: 'Input',
      render: (row) => (
        <pre className="font-mono text-[12px] text-[#3A3A3C] max-w-[180px] truncate m-0">
          {row.input || '(trống)'}
        </pre>
      ),
    },
    {
      key: 'output',
      header: 'Expected Output',
      render: (row) => (
        <pre className="font-mono text-[12px] text-[#0A0A0A] max-w-[180px] truncate m-0">
          {row.expectedOutput}
        </pre>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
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
        title="Quản lý bộ kiểm thử (Test Cases)"
        description="Phân biệt rõ Sample Test Case (công khai cho Client) và Hidden Test Case (chỉ Admin xem và chấm ẩn theo BR-18)."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Thêm test case
          </Button>
        }
      />

      <FilterBar>
        <Select
          value={problemFilter}
          onChange={(e) => {
            const v = e.target.value;
            setProblemFilter(v);
            setSearchParams(v ? { problemId: v } : {});
          }}
          placeholder="Tất cả bài tập"
          options={problems.map((p) => ({ value: p.id, label: `${p.code} — ${p.title}` }))}
          className="md:w-80"
        />
        <Select
          value={typeFilter}
          onChange={(e) => {
            setTypeFilter(e.target.value as 'sample' | 'hidden' | '');
            setPage(1);
          }}
          placeholder="Tất cả loại test"
          options={[
            { value: 'sample', label: 'Công khai (Sample)' },
            { value: 'hidden', label: 'Ẩn (Hidden)' },
          ]}
          className="md:w-48"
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
        title={editing ? 'Chỉnh sửa test case' : 'Thêm test case mới'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Bài tập" htmlFor="tc-prb" required className="sm:col-span-2">
              <Select
                id="tc-prb"
                value={formProblemId}
                onChange={(e) => setFormProblemId(e.target.value)}
                options={problems.map((p) => ({ value: p.id, label: `${p.code} — ${p.title}` }))}
              />
            </FormField>
            <FormField label="Thứ tự" htmlFor="tc-order">
              <Input
                id="tc-order"
                type="number"
                min={1}
                value={orderIndex}
                onChange={(e) => setOrderIndex(Number(e.target.value) || 1)}
              />
            </FormField>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Input (stdin)" htmlFor="tc-in">
              <Textarea
                id="tc-in"
                rows={4}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                className="font-mono text-[12px]"
              />
            </FormField>
            <FormField label="Expected Output" htmlFor="tc-out" required>
              <Textarea
                id="tc-out"
                rows={4}
                value={expectedOutput}
                onChange={(e) => setExpectedOutput(e.target.value)}
                className="font-mono text-[12px]"
              />
            </FormField>
          </div>
          <Switch
            checked={isSample}
            onChange={setIsSample}
            label="Hiển thị công khai cho học viên (Sample Test Case)"
          />
          {isSample && (
            <FormField label="Giải thích ví dụ (tùy chọn)" htmlFor="tc-exp">
              <Input id="tc-exp" value={explanation} onChange={(e) => setExplanation(e.target.value)} />
            </FormField>
          )}
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu test case
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa test case"
        description={`Bạn có chắc muốn xóa test case #${deleteTarget?.orderIndex} của bài ${deleteTarget?.problemCode}? Các test case gắn với bài đã có lượt nộp bài sẽ được bảo vệ không cho xóa để tránh mất lịch sử chấm.`}
        confirmLabel="Xóa test case"
      />
    </div>
  );
}
