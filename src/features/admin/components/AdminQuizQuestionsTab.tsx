import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Pencil, Plus, Trash2 } from 'lucide-react';
import {
  quizApiService,
  type AdminQuizQuestion,
} from '@/services/quiz.api-service';
import type { Lesson } from '@/shared/types/learning.types';
import { Button } from '@/shared/components/ui/Button';
import { Badge } from '@/shared/components/ui/Badge';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import { useToast } from '@/shared/components/feedback/Toast';

interface AdminQuizQuestionsTabProps {
  lessonId: string;
  chapterLessons: Lesson[];
}

interface OptionDraft {
  content: string;
  isCorrect: boolean;
}

const DEFAULT_OPTIONS: OptionDraft[] = [
  { content: '', isCorrect: true },
  { content: '', isCorrect: false },
  { content: '', isCorrect: false },
  { content: '', isCorrect: false },
];

export function AdminQuizQuestionsTab({ lessonId, chapterLessons }: AdminQuizQuestionsTabProps) {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState<AdminQuizQuestion[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [editingId, setEditingId] = useState<string | null>(null);
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [explanation, setExplanation] = useState('');
  const [relatedLessonId, setRelatedLessonId] = useState('');
  const [orderIndex, setOrderIndex] = useState(1);
  const [isActive, setIsActive] = useState(true);
  const [options, setOptions] = useState<OptionDraft[]>(DEFAULT_OPTIONS);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const list = await quizApiService.adminGetQuestions(lessonId);
      setQuestions(list);
      setOrderIndex(list.length + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải danh sách câu hỏi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [lessonId, showToast]);

  useEffect(() => {
    void loadQuestions();
  }, [loadQuestions]);

  const resetForm = (nextOrder: number) => {
    setEditingId(null);
    setContentMarkdown('');
    setExplanation('');
    setRelatedLessonId('');
    setOrderIndex(nextOrder);
    setIsActive(true);
    setOptions(DEFAULT_OPTIONS.map((o) => ({ ...o })));
  };

  const handleEdit = (q: AdminQuizQuestion) => {
    setEditingId(q.id);
    setContentMarkdown(q.contentMarkdown);
    setExplanation(q.explanation ?? '');
    setRelatedLessonId(q.relatedLessonId ?? '');
    setOrderIndex(q.orderIndex);
    setIsActive(q.isActive);
    setOptions(
      q.options.map((o) => ({
        content: o.content,
        isCorrect: o.isCorrect,
      }))
    );
  };

  const handleSave = async () => {
    if (!contentMarkdown.trim()) {
      showToast('Nội dung câu hỏi không được để trống.', 'warning');
      return;
    }
    const validOptions = options.filter((o) => o.content.trim().length > 0);
    if (validOptions.length < 2) {
      showToast('Cần ít nhất 2 đáp án có nội dung.', 'warning');
      return;
    }
    if (validOptions.filter((o) => o.isCorrect).length !== 1) {
      showToast('Phải chọn đúng 1 đáp án đúng.', 'warning');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        contentMarkdown: contentMarkdown.trim(),
        explanation: explanation.trim() || null,
        relatedLessonId: relatedLessonId || null,
        orderIndex,
        isActive,
        options: validOptions.map((o, idx) => ({
          content: o.content.trim(),
          isCorrect: o.isCorrect,
          orderIndex: idx + 1,
        })),
      };

      if (editingId) {
        await quizApiService.adminUpdateQuestion(editingId, payload);
        showToast('Đã cập nhật câu hỏi Quiz.', 'success');
      } else {
        await quizApiService.adminCreateQuestion(lessonId, payload);
        showToast('Đã thêm câu hỏi Quiz mới.', 'success');
      }

      const list = await quizApiService.adminGetQuestions(lessonId);
      setQuestions(list);
      resetForm(list.length + 1);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu câu hỏi thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (questionId: string) => {
    try {
      await quizApiService.adminDeleteQuestion(questionId);
      showToast('Đã xóa câu hỏi.', 'success');
      const list = await quizApiService.adminGetQuestions(lessonId);
      setQuestions(list);
      if (editingId === questionId) {
        resetForm(list.length + 1);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa câu hỏi thất bại.', 'error');
    }
  };

  const otherLessonsInChapter = chapterLessons.filter((l) => l.id !== lessonId);

  return (
    <div className="space-y-5">
      {/* Form tạo / sửa câu hỏi */}
      <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F8FAFC] p-4 space-y-3.5">
        <div className="flex items-center justify-between">
          <h4 className="text-[14px] font-semibold text-[#111827]">
            {editingId ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới'}
          </h4>
          {editingId && (
            <Button size="sm" variant="ghost" onClick={() => resetForm(questions.length + 1)}>
              Hủy sửa
            </Button>
          )}
        </div>

        <FormField label="Nội dung câu hỏi (hỗ trợ Markdown)" htmlFor="quiz-q-md" required>
          <Textarea
            id="quiz-q-md"
            rows={3}
            value={contentMarkdown}
            onChange={(e) => setContentMarkdown(e.target.value)}
            placeholder="Ví dụ: Kết quả của đoạn code sau là gì?"
          />
        </FormField>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <FormField
            label="Bài học liên quan (gợi ý khi sai)"
            htmlFor="quiz-q-related"
            hint="Khi học viên làm sai, hệ thống gợi ý ôn lại bài này thay vì lộ đáp án."
          >
            <Select
              id="quiz-q-related"
              value={relatedLessonId}
              onChange={(e) => setRelatedLessonId(e.target.value)}
              options={[
                { value: '', label: '-- Không gắn bài học --' },
                ...otherLessonsInChapter.map((l) => ({
                  value: l.id,
                  label: `${l.orderIndex}. ${l.title}`,
                })),
              ]}
            />
          </FormField>

          <FormField label="Thứ tự" htmlFor="quiz-q-order">
            <Input
              id="quiz-q-order"
              type="number"
              min={1}
              value={orderIndex}
              onChange={(e) => setOrderIndex(Math.max(1, Number(e.target.value) || 1))}
            />
          </FormField>

          <div className="pt-6">
            <Switch checked={isActive} onChange={setIsActive} label="Đưa vào ngân hàng đề" />
          </div>
        </div>

        <div className="space-y-2">
          <div className="flex items-center justify-between">
            <span className="text-[12.5px] font-medium text-[#374151]">
              Danh sách đáp án (chọn 1 đáp án đúng)
            </span>
            {options.length < 6 && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<Plus className="h-3.5 w-3.5" />}
                onClick={() => setOptions((prev) => [...prev, { content: '', isCorrect: false }])}
              >
                Thêm đáp án
              </Button>
            )}
          </div>

          <div className="space-y-2">
            {options.map((opt, idx) => (
              <div key={idx} className="flex items-center gap-2">
                <input
                  type="radio"
                  name="quiz-correct-opt"
                  checked={opt.isCorrect}
                  onChange={() =>
                    setOptions((prev) =>
                      prev.map((item, i) => ({ ...item, isCorrect: i === idx }))
                    )
                  }
                  className="h-4 w-4 accent-[#6D28D9] cursor-pointer"
                  title="Đánh dấu là đáp án đúng"
                />
                <Input
                  value={opt.content}
                  onChange={(e) =>
                    setOptions((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, content: e.target.value } : item
                      )
                    )
                  }
                  placeholder={`Đáp án ${String.fromCharCode(65 + idx)}`}
                />
                {options.length > 2 && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() =>
                      setOptions((prev) => prev.filter((_, i) => i !== idx))
                    }
                    title="Xóa đáp án"
                  >
                    <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                  </Button>
                )}
              </div>
            ))}
          </div>
        </div>

        <FormField
          label="Giải thích đáp án (chỉ hiển thị sau khi học viên ĐẠT)"
          htmlFor="quiz-q-exp"
        >
          <Textarea
            id="quiz-q-exp"
            rows={2}
            value={explanation}
            onChange={(e) => setExplanation(e.target.value)}
            placeholder="Giải thích ngắn gọn tại sao đáp án đúng là lựa chọn đó..."
          />
        </FormField>

        <div className="flex justify-end">
          <Button
            size="sm"
            variant="primary"
            loading={saving}
            leftIcon={<Plus className="h-3.5 w-3.5" />}
            onClick={handleSave}
          >
            {editingId ? 'Cập nhật câu hỏi' : 'Thêm câu hỏi'}
          </Button>
        </div>
      </div>

      {/* Danh sách câu hỏi hiện có */}
      <div className="space-y-2.5">
        <h4 className="text-[13.5px] font-semibold text-[#111827]">
          Ngân hàng câu hỏi ({questions.length} câu)
        </h4>
        {loading ? (
          <p className="text-[13px] text-[#6B7280]">Đang tải...</p>
        ) : questions.length === 0 ? (
          <p className="text-[13px] text-[#6B7280]">Chưa có câu hỏi nào cho bài Quiz này.</p>
        ) : (
          questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-[10px] border border-[#E5E7EB] bg-white p-3.5 space-y-2"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[12px] font-semibold text-[#6D28D9]">
                      Câu {idx + 1}
                    </span>
                    {!q.isActive && <Badge tone="neutral">Đang ẩn</Badge>}
                    {q.relatedLessonTitle && (
                      <Badge tone="info">Ôn lại: {q.relatedLessonTitle}</Badge>
                    )}
                  </div>
                  <p className="text-[13.5px] font-medium text-[#111827] whitespace-pre-wrap">
                    {q.contentMarkdown}
                  </p>
                </div>
                <div className="flex items-center gap-1 shrink-0">
                  <Button size="sm" variant="ghost" onClick={() => handleEdit(q)}>
                    <Pencil className="h-3.5 w-3.5" />
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => handleDelete(q.id)}>
                    <Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />
                  </Button>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pt-1">
                {q.options.map((o, oIdx) => (
                  <div
                    key={o.id}
                    className={`flex items-center gap-1.5 rounded-[6px] px-2.5 py-1 text-[12.5px] border ${
                      o.isCorrect
                        ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#166534] font-medium'
                        : 'border-[#E5E7EB] bg-[#F9FAFB] text-[#4B5563]'
                    }`}
                  >
                    {o.isCorrect && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />}
                    <span>
                      {String.fromCharCode(65 + oIdx)}. {o.content}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
