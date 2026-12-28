import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { Eye, EyeOff, FileUp, Pencil, Plus, Trash2 } from 'lucide-react';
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
  const [bulkOpen, setBulkOpen] = useState(false);
  const [bulkRaw, setBulkRaw] = useState('');
  const [bulkSampleDefault, setBulkSampleDefault] = useState(false);
  const [bulkSaving, setBulkSaving] = useState(false);

  const parsedBulkCases = useMemo(() => {
    const trimmed = bulkRaw.trim();
    if (!trimmed) return { items: [] as Array<{ input: string; expectedOutput: string; isSample: boolean; explanation?: string }>, error: '' };

    if (trimmed.startsWith('[')) {
      try {
        const arr = JSON.parse(trimmed) as Array<Record<string, unknown>>;
        if (!Array.isArray(arr)) return { items: [], error: 'JSON phải là một mảng object.' };
        const items = arr
          .filter((item) => typeof item.expectedOutput === 'string' && String(item.expectedOutput).trim() !== '')
          .map((item) => ({
            input: typeof item.input === 'string' ? item.input : '',
            expectedOutput: String(item.expectedOutput),
            isSample: typeof item.isSample === 'boolean' ? item.isSample : bulkSampleDefault,
            explanation: typeof item.explanation === 'string' ? item.explanation : undefined,
          }));
        return { items, error: items.length === 0 ? 'Không tìm thấy test case hợp lệ (cần có expectedOutput).' : '' };
      } catch {
        return { items: [], error: 'Cú pháp JSON không hợp lệ.' };
      }
    }

    const blocks = trimmed.split(/\r?\n---\r?\n/);
    const items: Array<{ input: string; expectedOutput: string; isSample: boolean; explanation?: string }> = [];
    for (const block of blocks) {
      const parts = block.split(/\r?\n===\r?\n/);
      if (parts.length !== 2) continue;
      const [tcInput, tcOutput] = parts;
      if (!tcOutput.trim()) continue;
      items.push({
        input: tcInput.trimEnd(),
        expectedOutput: tcOutput.trimEnd(),
        isSample: bulkSampleDefault,
      });
    }
    return {
      items,
      error: items.length === 0 ? 'Chưa khớp định dạng block (dùng === giữa Input/Output và --- giữa các test).' : '',
    };
  }, [bulkRaw, bulkSampleDefault]);

  const handleBulkImport = async () => {
    if (!problem || parsedBulkCases.items.length === 0) return;
    setBulkSaving(true);
    try {
      const startOrder = testCases.reduce((m, t) => Math.max(m, t.orderIndex), 0) + 1;
      for (let i = 0; i < parsedBulkCases.items.length; i += 1) {
        const item = parsedBulkCases.items[i];
        await adminService.saveTestCase({
          problemId: problem.id,
          input: item.input,
          expectedOutput: item.expectedOutput,
          isSample: item.isSample,
          explanation: item.explanation ?? '',
          orderIndex: startOrder + i,
        });
      }
      showToast(`Đã nhập thành công ${parsedBulkCases.items.length} test case.`, 'success');
      setBulkOpen(false);
      setBulkRaw('');
      await loadTestCases();
      onChanged();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Nhập hàng loạt thất bại.', 'error');
    } finally {
      setBulkSaving(false);
    }
  };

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
            <div className="flex items-center gap-2">
              <Button
                variant="outline"
                size="sm"
                leftIcon={<FileUp className="h-4 w-4" />}
                onClick={() => setBulkOpen(true)}
              >
                Nhập hàng loạt
              </Button>
              <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
                Thêm test case
              </Button>
            </div>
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

      <Modal
        open={bulkOpen}
        onClose={() => !bulkSaving && setBulkOpen(false)}
        title="Nhập test case hàng loạt"
        description="Hỗ trợ mảng JSON hoặc các block Input/Output phân tách bằng === và ---."
        size="lg"
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between gap-2 p-2.5 rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]">
            <span className="text-[12.5px] text-[var(--color-ink-secondary)]">
              Đánh dấu các test case nhập mới là Sample (công khai)?
            </span>
            <Switch checked={bulkSampleDefault} onChange={setBulkSampleDefault} label="" />
          </div>

          <FormField
            label="Dữ liệu test case (JSON hoặc Block)"
            htmlFor="bulk-tc-raw"
          >
            <Textarea
              id="bulk-tc-raw"
              rows={9}
              value={bulkRaw}
              onChange={(e) => setBulkRaw(e.target.value)}
              placeholder={`Ví dụ dạng Block:\n3 5\n===\n8\n---\n-10 25\n===\n15\n\nHoặc JSON:\n[{"input": "3 5", "expectedOutput": "8", "isSample": true}]`}
              className="font-mono text-[12.5px]"
            />
          </FormField>

          {bulkRaw.trim() && (
            <p
              className={`text-[12.5px] font-medium ${
                parsedBulkCases.error ? 'text-[#DC2626]' : 'text-[#15803D]'
              }`}
            >
              {parsedBulkCases.error
                ? parsedBulkCases.error
                : `Nhận diện hợp lệ ${parsedBulkCases.items.length} test case sẵn sàng nhập.`}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="outline"
              onClick={() => setBulkOpen(false)}
              disabled={bulkSaving}
            >
              Hủy
            </Button>
            <Button
              type="button"
              loading={bulkSaving}
              disabled={parsedBulkCases.items.length === 0}
              onClick={() => void handleBulkImport()}
            >
              Nhập {parsedBulkCases.items.length > 0 ? `${parsedBulkCases.items.length} ` : ''}test case
            </Button>
          </div>
        </div>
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
