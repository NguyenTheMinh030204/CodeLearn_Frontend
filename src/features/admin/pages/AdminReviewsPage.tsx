import { useEffect, useState, type FormEvent } from 'react';
import { CornerDownRight, MessageSquareReply, ShieldCheck, Star, Trash2 } from 'lucide-react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  adminService,
  type AdminCourseReviewItem,
} from '@/services';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { TableSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { cn } from '@/shared/utils/cn';
import { formatRelativeTime } from '@/shared/utils/format';

export function AdminReviewsPage() {
  const { showToast } = useToast();

  const [reviews, setReviews] = useState<AdminCourseReviewItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [ratingFilter, setRatingFilter] = useState('');
  const [replyStatus, setReplyStatus] = useState<'' | 'replied' | 'unreplied'>('');

  const [replyTarget, setReplyTarget] = useState<AdminCourseReviewItem | null>(null);
  const [replyText, setReplyText] = useState('');
  const [savingReply, setSavingReply] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminCourseReviewItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const list = await adminService.getCourseReviews({
        rating: ratingFilter ? Number(ratingFilter) : undefined,
        replyStatus: replyStatus || undefined,
        search: search.trim() || undefined,
      });
      setReviews(list);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách đánh giá.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [ratingFilter, replyStatus, search]);

  const openReplyModal = (item: AdminCourseReviewItem) => {
    setReplyTarget(item);
    setReplyText(item.adminReply ?? '');
  };

  const handleSaveReply = async (e: FormEvent) => {
    e.preventDefault();
    if (!replyTarget || savingReply) return;
    setSavingReply(true);
    try {
      const updated = await adminService.replyCourseReview(
        replyTarget.id,
        replyText.trim() || null
      );
      setReviews((prev) => prev.map((r) => (r.id === updated.id ? updated : r)));
      setReplyTarget(null);
      showToast(
        updated.adminReply ? 'Đã gửi phản hồi đánh giá.' : 'Đã xóa phản hồi.',
        'success'
      );
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu phản hồi.', 'error');
    } finally {
      setSavingReply(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteCourseReview(deleteTarget.id);
      setReviews((prev) => prev.filter((r) => r.id !== deleteTarget.id));
      setDeleteTarget(null);
      showToast('Đã xóa đánh giá khóa học.', 'success');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa đánh giá.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase">
            Quản lý đánh giá khóa học
          </h1>
          <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            Xem đánh giá từ học viên và phản hồi trực tiếp từng nhận xét.
          </p>
        </div>
        <AdminRefreshButton onRefresh={loadData} loading={loading} />
      </div>

      <div className="flex flex-col md:flex-row gap-3">
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo khóa học, học viên, email hoặc nội dung..."
          className="flex-1"
        />
        <Select
          value={ratingFilter}
          onChange={(e) => setRatingFilter(e.target.value)}
          placeholder="Tất cả số sao"
          options={[
            { value: '5', label: '5 sao' },
            { value: '4', label: '4 sao' },
            { value: '3', label: '3 sao' },
            { value: '2', label: '2 sao' },
            { value: '1', label: '1 sao' },
          ]}
          className="md:w-40"
        />
        <Select
          value={replyStatus}
          onChange={(e) => setReplyStatus(e.target.value as '' | 'replied' | 'unreplied')}
          placeholder="Tất cả trạng thái"
          options={[
            { value: 'unreplied', label: 'Chưa phản hồi' },
            { value: 'replied', label: 'Đã phản hồi' },
          ]}
          className="md:w-44"
        />
      </div>

      {loading ? (
        <TableSkeleton rows={5} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="Chưa có đánh giá nào"
          description="Chưa có đánh giá nào khớp với bộ lọc hiện tại."
        />
      ) : (
        <div className="space-y-3">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] p-4 space-y-3"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <Avatar name={rev.userFullName} src={rev.userAvatarUrl} size="sm" />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-[14px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                        {rev.userFullName}
                      </span>
                      <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                        ({rev.userEmail})
                      </span>
                    </div>
                    <p className="text-[12.5px] text-[#6D28D9] dark:text-[#C4B5FD] font-medium truncate">
                      {rev.courseTitle}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <div className="inline-flex items-center gap-0.5">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <Star
                        key={star}
                        className={cn(
                          'h-3.5 w-3.5',
                          star <= rev.rating
                            ? 'text-[#F59E0B] fill-[#F59E0B]'
                            : 'text-[#E2E8F0] dark:text-[#362666]'
                        )}
                      />
                    ))}
                  </div>
                  <Badge tone={rev.adminReply ? 'success' : 'warning'}>
                    {rev.adminReply ? 'Đã phản hồi' : 'Chưa phản hồi'}
                  </Badge>
                  <span className="text-[11.5px] text-[#64748B]">
                    {formatRelativeTime(rev.updatedAt)}
                  </span>
                </div>
              </div>

              {rev.comment && (
                <p className="pl-10 text-[13.5px] text-[#334155] dark:text-[#CBD5E1] whitespace-pre-line">
                  {rev.comment}
                </p>
              )}

              {rev.adminReply && (
                <div className="ml-6 sm:ml-10 pl-3.5 border-l-2 border-[#C4B5FD] dark:border-[#5B21B6]">
                  <div className="rounded-[8px] border border-[#EDE9FE] dark:border-[#362666] bg-[#FAF8FF] dark:bg-[#1D133A] p-3 space-y-1">
                    <p className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD]">
                      <CornerDownRight className="h-3.5 w-3.5 shrink-0" />
                      <ShieldCheck className="h-3.5 w-3.5 shrink-0" />
                      <span>Phản hồi của bạn</span>
                    </p>
                    <p className="pl-5 text-[13px] text-[#334155] dark:text-[#CBD5E1] whitespace-pre-line">
                      {rev.adminReply}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex items-center justify-end gap-2 pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<MessageSquareReply className="h-3.5 w-3.5" />}
                  onClick={() => openReplyModal(rev)}
                >
                  {rev.adminReply ? 'Sửa phản hồi' : 'Phản hồi'}
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                  onClick={() => setDeleteTarget(rev)}
                >
                  Xóa
                </Button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={Boolean(replyTarget)}
        onClose={() => setReplyTarget(null)}
        title={replyTarget ? `Phản hồi đánh giá của ${replyTarget.userFullName}` : 'Phản hồi đánh giá'}
      >
        <form onSubmit={handleSaveReply} className="space-y-4">
          {replyTarget && (
            <div className="rounded-[8px] bg-[#F8FAFC] dark:bg-[#1D133A] p-3 text-[13px] space-y-1">
              <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                {replyTarget.courseTitle} • {replyTarget.rating}/5 sao
              </p>
              <p className="text-[#475569] dark:text-[#CBD5E1]">
                {replyTarget.comment || '(Học viên không để lại nhận xét)'}
              </p>
            </div>
          )}

          <div className="space-y-1.5">
            <label
              htmlFor="admin-reply-input"
              className="block text-[13px] font-medium text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Nội dung phản hồi (để trống nếu muốn xóa phản hồi)
            </label>
            <textarea
              id="admin-reply-input"
              rows={4}
              maxLength={1000}
              value={replyText}
              onChange={(e) => setReplyText(e.target.value)}
              placeholder="Nhập phản hồi gửi tới học viên..."
              className="w-full rounded-[8px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#140D2B] px-3 py-2 text-[13.5px] focus:border-[#6D28D9] focus:outline-none"
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => setReplyTarget(null)}>
              Hủy
            </Button>
            <Button type="submit" loading={savingReply}>
              Lưu phản hồi
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa đánh giá khóa học"
        description="Bạn có chắc chắn muốn xóa đánh giá này? Hành động này không thể hoàn tác."
        confirmLabel="Xóa đánh giá"
        danger
      />
    </div>
  );
}
