import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { adminService, type AdminFaqItem } from '@/services';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { TableSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';

const DEFAULT_CATEGORIES = ['Chung', 'Khóa học', 'Luyện tập & Chấm bài', 'Tài khoản'];

export function AdminFaqsPage() {
  const { showToast } = useToast();

  const [faqs, setFaqs] = useState<AdminFaqItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<AdminFaqItem | null>(null);
  const [question, setQuestion] = useState('');
  const [answer, setAnswer] = useState('');
  const [category, setCategory] = useState('Chung');
  const [displayOrder, setDisplayOrder] = useState(0);
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminFaqItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminService.getFaqs();
      setFaqs(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách FAQ.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredFaqs = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return faqs;
    return faqs.filter(
      (f) =>
        f.question.toLowerCase().includes(term) ||
        f.answer.toLowerCase().includes(term) ||
        f.category.toLowerCase().includes(term)
    );
  }, [faqs, search]);

  const openCreateModal = () => {
    setEditing(null);
    setQuestion('');
    setAnswer('');
    setCategory('Chung');
    setDisplayOrder(faqs.length + 1);
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEditModal = (item: AdminFaqItem) => {
    setEditing(item);
    setQuestion(item.question);
    setAnswer(item.answer);
    setCategory(item.category);
    setDisplayOrder(item.displayOrder);
    setIsPublished(item.isPublished);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;
    setSaving(true);
    try {
      await adminService.saveFaq(
        {
          question: question.trim(),
          answer: answer.trim(),
          category: category.trim() || 'Chung',
          displayOrder: Number(displayOrder) || 0,
          isPublished,
        },
        editing?.id
      );
      setModalOpen(false);
      await loadData();
      showToast(editing ? 'Đã cập nhật câu hỏi FAQ.' : 'Đã thêm câu hỏi FAQ mới.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu FAQ.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteFaq(deleteTarget.id);
      setFaqs((prev) => prev.filter((f) => f.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Đã xóa câu hỏi FAQ.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa FAQ.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase">
            Quản lý FAQ (Câu hỏi thường gặp)
          </h1>
          <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            Quản lý các câu hỏi và giải đáp hiển thị trên trang FAQ của học viên.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminRefreshButton onRefresh={loadData} loading={loading} />
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Thêm câu hỏi
          </Button>
        </div>
      </div>

      <SearchInput
        value={search}
        onChange={setSearch}
        placeholder="Tìm kiếm câu hỏi, câu trả lời hoặc nhóm..."
      />

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : filteredFaqs.length === 0 ? (
        <EmptyState
          title="Chưa có câu hỏi FAQ nào"
          description="Nhấn 'Thêm câu hỏi' để tạo câu hỏi thường gặp đầu tiên."
        />
      ) : (
        <div className="space-y-3">
          {filteredFaqs.map((item) => (
            <div
              key={item.id}
              className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1 min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="brand">{item.category}</Badge>
                    <Badge tone={item.isPublished ? 'success' : 'neutral'}>
                      {item.isPublished ? 'Đang hiển thị' : 'Đang ẩn'}
                    </Badge>
                    <span className="text-[12px] text-[#64748B]">
                      Thứ tự: {item.displayOrder}
                    </span>
                  </div>
                  <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                    {item.question}
                  </h2>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Pencil className="h-3.5 w-3.5" />}
                    onClick={() => openEditModal(item)}
                  >
                    Sửa
                  </Button>
                  <Button
                    variant="outline"
                    size="sm"
                    leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                    onClick={() => setDeleteTarget(item)}
                  >
                    Xóa
                  </Button>
                </div>
              </div>

              <p className="text-[13.5px] text-[#475569] dark:text-[#CBD5E1] whitespace-pre-line">
                {item.answer}
              </p>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa câu hỏi FAQ' : 'Thêm câu hỏi FAQ mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="space-y-1.5">
            <label
              htmlFor="faq-question"
              className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Câu hỏi
            </label>
            <Input
              id="faq-question"
              required
              maxLength={300}
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder="Ví dụ: Làm thế nào để đăng ký khóa học?"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label
                htmlFor="faq-category"
                className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Nhóm FAQ
              </label>
              <input
                id="faq-category"
                list="faq-category-suggestions"
                maxLength={100}
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="w-full h-9 rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#140D2B] px-3 text-[13.5px] focus:border-[#6D28D9] focus:outline-none"
              />
              <datalist id="faq-category-suggestions">
                {DEFAULT_CATEGORIES.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="faq-display-order"
                className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
              >
                Thứ tự hiển thị
              </label>
              <Input
                id="faq-display-order"
                type="number"
                min={0}
                value={String(displayOrder)}
                onChange={(e) => setDisplayOrder(Number(e.target.value))}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label
              htmlFor="faq-answer"
              className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Câu trả lời
            </label>
            <textarea
              id="faq-answer"
              required
              rows={4}
              maxLength={4000}
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              placeholder="Nhập nội dung giải đáp chi tiết..."
              className="w-full rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#140D2B] px-3 py-2 text-[13.5px] focus:border-[#6D28D9] focus:outline-none"
            />
          </div>

          <label className="inline-flex items-center gap-2 text-[13.5px] text-[#0F172A] dark:text-[#F8FAFC] cursor-pointer">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-[#6D28D9]"
            />
            <span>Hiển thị trên trang FAQ của học viên</span>
          </label>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Lưu thay đổi' : 'Tạo câu hỏi'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa câu hỏi FAQ"
        description="Bạn có chắc chắn muốn xóa câu hỏi này?"
        confirmLabel="Xóa"
        danger
      />
    </div>
  );
}
