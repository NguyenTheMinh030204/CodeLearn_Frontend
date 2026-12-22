import { Plus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';

export interface DraftTestCase {
  localId: string;
  input: string;
  expectedOutput: string;
  isSample: boolean;
  explanation: string;
  orderIndex: number;
}

export function createEmptyDraftTestCase(orderIndex: number): DraftTestCase {
  return {
    localId: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    input: '',
    expectedOutput: '',
    isSample: orderIndex === 1,
    explanation: '',
    orderIndex,
  };
}

export async function saveDraftTestCases(problemId: string, drafts: DraftTestCase[]) {
  for (const tc of drafts) {
    await adminService.saveTestCase({
      problemId,
      input: tc.input,
      expectedOutput: tc.expectedOutput,
      isSample: tc.isSample,
      explanation: tc.explanation,
      orderIndex: tc.orderIndex,
    });
  }
}

interface InlineTestCasesEditorProps {
  drafts: DraftTestCase[];
  onChange: (drafts: DraftTestCase[]) => void;
}

export function InlineTestCasesEditor({ drafts, onChange }: InlineTestCasesEditorProps) {
  const handleAdd = () => {
    const nextOrder =
      drafts.length > 0 ? Math.max(...drafts.map((d) => d.orderIndex)) + 1 : 1;
    onChange([...drafts, createEmptyDraftTestCase(nextOrder)]);
  };

  const handleUpdate = (localId: string, patch: Partial<DraftTestCase>) => {
    onChange(drafts.map((d) => (d.localId === localId ? { ...d, ...patch } : d)));
  };

  const handleRemove = (localId: string) => {
    onChange(drafts.filter((d) => d.localId !== localId));
  };

  return (
    <div className="space-y-3 rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-[13px] font-medium text-[#1C1C1E]">
            Test cases ban đầu ({drafts.length})
          </p>
          <p className="text-[11.5px] text-[#64748B]">
            Có thể thêm ngay khi tạo bài hoặc bổ sung/chỉnh sửa sau ở nút Test.
          </p>
        </div>
        <Button
          type="button"
          variant="outline"
          size="sm"
          leftIcon={<Plus className="h-3.5 w-3.5" />}
          onClick={handleAdd}
        >
          Thêm test case
        </Button>
      </div>

      {drafts.length > 0 && (
        <div className="space-y-3">
          {drafts.map((tc, index) => (
            <div
              key={tc.localId}
              className="rounded-[6px] border border-[#E2E8F0] bg-white p-3 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="text-[12px] font-semibold text-[#0F172A]">
                  Test #{index + 1}
                </span>
                <div className="flex items-center gap-3">
                  <Switch
                    checked={tc.isSample}
                    onChange={(val) => handleUpdate(tc.localId, { isSample: val })}
                    label="Test mẫu"
                  />
                  <button
                    type="button"
                    onClick={() => handleRemove(tc.localId)}
                    className="inline-flex items-center gap-1 text-[12px] text-[#DC2626] hover:text-[#B91C1C] cursor-pointer"
                    title="Xóa test case này"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Xóa</span>
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <FormField label="Dữ liệu đầu vào (Input)" htmlFor={`tc-in-${tc.localId}`}>
                  <Textarea
                    id={`tc-in-${tc.localId}`}
                    rows={2}
                    value={tc.input}
                    onChange={(e) => handleUpdate(tc.localId, { input: e.target.value })}
                    placeholder="Để trống nếu không có stdin"
                    className="font-mono text-[12px]"
                  />
                </FormField>
                <FormField
                  label="Kết quả mong đợi (Expected Output)"
                  htmlFor={`tc-out-${tc.localId}`}
                  required
                >
                  <Textarea
                    id={`tc-out-${tc.localId}`}
                    rows={2}
                    value={tc.expectedOutput}
                    onChange={(e) =>
                      handleUpdate(tc.localId, { expectedOutput: e.target.value })
                    }
                    placeholder="Bắt buộc nhập kết quả mong đợi"
                    className="font-mono text-[12px]"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                <FormField label="Thứ tự" htmlFor={`tc-ord-${tc.localId}`}>
                  <Input
                    id={`tc-ord-${tc.localId}`}
                    type="number"
                    min={1}
                    value={tc.orderIndex}
                    onChange={(e) =>
                      handleUpdate(tc.localId, {
                        orderIndex: Math.max(1, Number(e.target.value) || 1),
                      })
                    }
                  />
                </FormField>
                <FormField
                  label="Giải thích (tùy chọn)"
                  htmlFor={`tc-exp-${tc.localId}`}
                  className="sm:col-span-3"
                >
                  <Input
                    id={`tc-exp-${tc.localId}`}
                    value={tc.explanation}
                    onChange={(e) => handleUpdate(tc.localId, { explanation: e.target.value })}
                    placeholder="Giải thích ngắn cho test mẫu..."
                  />
                </FormField>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
