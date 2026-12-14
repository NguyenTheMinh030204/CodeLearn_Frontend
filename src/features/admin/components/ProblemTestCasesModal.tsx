import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Eye, EyeOff, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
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

export interface ProblemTestCasesModalProps {
  problem: Problem | null;
  onClose: () => void;
  onChanged: () => void;
}

export function ProblemTestCasesModal({
  problem,
  onClose,
  onChanged,
}: ProblemTestCasesModalProps) {
  const { showToast } = useToast();
  const [testCases, setTestCases] = useState<TestCaseRow[]>([]);
  const [typeFilter, setTypeFilter] = useState<'sample' | 'hidden' | ''>('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState<TestCaseRow | null>(null);
  const [input, setInput] = useState('');
  const [expectedOutput, setExpectedOutput] = useState('');
  const [isSample, setIsSample] = useState(true);
  const [explanation, setExplanation] = useState('');
  const [orderIndex, setOrderIndex] = useState(1);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<TestCaseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadTestCases = useCallback(async () => {
    if (!problem) return;
    setLoading(true);
    setError('');
    try {
      setTestCases(await adminService.getTestCases(problem.id));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bộ kiểm thử.');
    } finally {
      setLoading(false);
    }
  }, [problem]);

  useEffect(() => {
    if (problem) {
      setTypeFilter('');
      void loadTestCases();
    }
  }, [problem, loadTestCases]);

  const filtered = testCases.filter((tc) => {
    if (typeFilter === 'sample') return tc.isSample;
    if (typeFilter === 'hidden') return !tc.isSample;
    return true;
  });

  const openCreate = () => {
    setEditing(null);
    setInput('');
    setExpectedOutput('');
    setIsSample(true);
    setExplanation('');
    setOrderIndex(testCases.length + 1);
    setFormOpen(true);
  };

  const openEdit = (row: TestCaseRow) => {
    setEditing(row);
    setInput(row.input);
    setExpectedOutput(row.expectedOutput);
    setIsSample(row.isSample);
    setExplanation(row.explanation ?? '');
    setOrderIndex(row.orderIndex);
    setFormOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!problem || !expectedOutput.trim()) {
      showToast('Vui lòng nhập kết quả mong đợi.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveTestCase({
        id: editing?.id,
        problemId: problem.id,
        input,
        expectedOutput,
        isSample,
        explanation,
        orderIndex,
      });
      showToast(editing ? 'Đã cập nhật test case.' : 'Đã thêm test case mới.', 'success');
      setFormOpen(false);
      await loadTestCases();
      onChanged();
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
      await loadTestCases();
      onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa test case thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<TestCaseRow>[] = [
    {
      key: 'order',
      header: '#',
      width: '60px',
      render: (row) => <span className="text-[13px] font-medium">#{row.orderIndex}</span>,
    },
    {
      key: 'type',
      header: 'Loại',
      width: '120px',
      render: (row) => (
        <Badge
          tone={row.isSample ? 'success' : 'warning'}
          icon={row.isSample ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
        >
          {row.isSample ? 'Sample' : 'Hidden'}
        </Badge>
      ),
    },
    {
      key: 'input',
      header: 'Đầu vào (stdin)',
      render: (row) => (
        <code className="block max-w-[200px] truncate rounded bg-[#F5F5F5] px-1.5 py-0.5 text-[12px] text-[#0A0A0A]">
          {row.input || '(trống)'}
        </code>
      ),
    },
    {
      key: 'output',
      header: 'Kết quả mong đợi',
      render: (row) => (
        <code className="block max-w-[200px] truncate rounded bg-[#F5F5F5] px-1.5 py-0.5 text-[12px] text-[#0A0A0A]">
          {row.expectedOutput}
        </code>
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
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => openEdit(row)}
          >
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
    <>
      <Modal
        open={Boolean(problem)}
        onClose={onClose}
        title={problem ? `Bộ kiểm thử — ${problem.code}: ${problem.title}` : 'Bộ kiểm thử'}
        description="Quản lý Sample Test Case (công khai) và Hidden Test Case (chấm ẩn theo BR-18)."
        size="xl"
        footer={
          <Button variant="outline" onClick={onClose}>
            Đóng
          </Button>
        }
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value as 'sample' | 'hidden' | '')}
              options={[
                { value: 'sample', label: 'Sample Test Case' },
                { value: 'hidden', label: 'Hidden Test Case' },
              ]}
              placeholder="Tất cả loại"
              className="w-48"
            />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm test case
            </Button>
          </div>

          {error ? (
            <ErrorState message={error} onRetry={loadTestCases} />
          ) : (
            <Table
              columns={columns}
              data={filtered}
              rowKey={(r) => r.id}
              loading={loading}
              emptyTitle="Bài tập này chưa có test case nào."
            />
          )}
        </div>
      </Modal>

      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editing ? 'Chỉnh sửa test case' : 'Thêm test case mới'}
        size="lg"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Thứ tự" htmlFor="modal-tc-order">
              <Input
                id="modal-tc-order"
                type="number"
                min={1}
                value={orderIndex}
                onChange={(e) => setOrderIndex(Math.max(1, Number(e.target.value) || 1))}
              />
            </FormField>
            <div className="flex items-end pb-1">
              <Switch
                checked={isSample}
                onChange={setIsSample}
                label="Là Sample Test Case (hiển thị cho học viên)"
              />
            </div>
          </div>
          <FormField label="Đầu vào (stdin)" htmlFor="modal-tc-in">
            <Textarea
              id="modal-tc-in"
              rows={3}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              className="text-[12px]"
            />
          </FormField>
          <FormField label="Kết quả mong đợi (stdout)" htmlFor="modal-tc-out" required>
            <Textarea
              id="modal-tc-out"
              rows={3}
              value={expectedOutput}
              onChange={(e) => setExpectedOutput(e.target.value)}
              className="text-[12px]"
            />
          </FormField>
          <FormField label="Giải thích (chỉ hiện với Sample)" htmlFor="modal-tc-exp">
            <Input
              id="modal-tc-exp"
              value={explanation}
              onChange={(e) => setExplanation(e.target.value)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setFormOpen(false)}>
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
        description={`Bạn có chắc muốn xóa test case #${deleteTarget?.orderIndex}?`}
        confirmLabel="Xóa test case"
      />
    </>
  );
}
