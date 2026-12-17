import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { Bell, Plus, Send, Trash2 } from 'lucide-react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  notificationApiService,
  type AdminNotificationItem,
  type NotificationCategory,
} from '@/services/notification.api-service';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { TableSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import { formatDateTime } from '@/shared/utils/format';

const PAGE_SIZE = 20;

const CATEGORY_META: Record<
  NotificationCategory,
  { label: string; tone: 'brand' | 'success' | 'warning' | 'neutral' }
> = {
  learning: { label: 'Học tập', tone: 'brand' },
  exercise: { label: 'Bài tập', tone: 'success' },
  achievement: { label: 'Thành tích', tone: 'warning' },
  system: { label: 'Hệ thống', tone: 'neutral' },
};

const FILTER_CATEGORY_OPTIONS = [
  { value: '', label: 'Tất cả danh mục' },
  { value: 'learning', label: 'Học tập' },
  { value: 'exercise', label: 'Bài tập' },
  { value: 'achievement', label: 'Thành tích' },
  { value: 'system', label: 'Hệ thống' },
];

const FILTER_READ_OPTIONS = [
  { value: '', label: 'Tất cả trạng thái' },
  { value: 'unread', label: 'Chưa đọc' },
  { value: 'read', label: 'Đã đọc' },
];

const CREATE_CATEGORY_OPTIONS: Array<{ value: NotificationCategory; label: string }> = [
  { value: 'system', label: 'Hệ thống' },
  { value: 'learning', label: 'Học tập' },
  { value: 'exercise', label: 'Bài tập' },
  { value: 'achievement', label: 'Thành tích' },
];

const QUICK_LINK_OPTIONS = [
  { value: '', label: 'Không gắn liên kết' },
  { value: '/app/courses', label: 'Danh sách khóa học (/app/courses)' },
  { value: '/app/problems', label: 'Kho bài tập (/app/problems)' },
  { value: '/app/leaderboard', label: 'Bảng xếp hạng (/app/leaderboard)' },
  { value: '/app/achievements', label: 'Thành tích (/app/achievements)' },
  { value: '/app/faq', label: 'Câu hỏi thường gặp (/app/faq)' },
];

export function AdminNotificationsPage() {
  const { showToast } = useToast();

  const [items, setItems] = useState<AdminNotificationItem[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [totalPages, setTotalPages] = useState(1);
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<NotificationCategory | ''>('');
  const [readFilter, setReadFilter] = useState<'' | 'read' | 'unread'>('');

  const [createOpen, setCreateOpen] = useState(false);
  const [title, setTitle] = useState('');
  const [summary, setSummary] = useState('');
  const [category, setCategory] = useState<NotificationCategory>('system');
  const [to, setTo] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<AdminNotificationItem | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await notificationApiService.getAdminNotifications({
        search,
        category: categoryFilter,
        isRead: readFilter === '' ? undefined : readFilter === 'read',
        page,
        pageSize: PAGE_SIZE,
      });
      setItems(res.items);
      setTotalCount(res.total);
      setTotalPages(Math.max(1, res.totalPages));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách thông báo.');
    } finally {
      setLoading(false);
    }
  }, [search, categoryFilter, readFilter, page]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const openCreateModal = () => {
    setTitle('');
    setSummary('');
    setCategory('system');
    setTo('');
    setCreateOpen(true);
  };

  const handleBroadcast = async (e: FormEvent) => {
    e.preventDefault();
    const trimmedTitle = title.trim();
    const trimmedSummary = summary.trim();

    if (!trimmedTitle || !trimmedSummary) {
      showToast('Vui lòng nhập đầy đủ tiêu đề và nội dung thông báo.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await notificationApiService.broadcast({
        title: trimmedTitle,
        summary: trimmedSummary,
        category,
        to: to.trim() || null,
      });
      setCreateOpen(false);
      showToast(`Đã gửi thông báo tới ${res.recipientCount} học viên.`, 'success');
      if (page !== 1) {
        setPage(1);
      } else {
        await loadData();
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gửi thông báo.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await notificationApiService.deleteAdminNotification(deleteTarget.id);
      setDeleteTarget(null);
      showToast('Đã xóa thông báo.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa thông báo.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[20px] font-bold text-[#0F172A] dark:text-[#F8FAFC] uppercase">
            Quản lý thông báo
          </h1>
          <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            Theo dõi toàn bộ thông báo đã gửi tới học viên ({totalCount} thông báo) và tạo thông báo hệ thống khi cần.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <AdminRefreshButton onRefresh={loadData} loading={loading} />
          <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
            Tạo thông báo
          </Button>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <div className="sm:col-span-6">
          <SearchInput
            value={search}
            onChange={(val) => {
              setSearch(val);
              setPage(1);
            }}
            placeholder="Tìm theo tiêu đề, nội dung, tên hoặc email người nhận..."
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value as NotificationCategory | '');
              setPage(1);
            }}
            options={FILTER_CATEGORY_OPTIONS}
            aria-label="Lọc theo danh mục"
          />
        </div>
        <div className="sm:col-span-3">
          <Select
            value={readFilter}
            onChange={(e) => {
              setReadFilter(e.target.value as '' | 'read' | 'unread');
              setPage(1);
            }}
            options={FILTER_READ_OPTIONS}
            aria-label="Lọc theo trạng thái đọc"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <TableSkeleton rows={6} />
      ) : error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : items.length === 0 ? (
        <EmptyState
          title="Chưa có thông báo nào"
          description="Khi hệ thống phát thông báo hoặc bạn nhấn 'Tạo thông báo', lịch sử gửi sẽ hiển thị tại đây."
          action={
            <Button leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateModal}>
              Tạo thông báo
            </Button>
          }
        />
      ) : (
        <div className="rounded-[12px] border border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#E5E7EB] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] text-[12px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                  <th className="px-4 py-3">Người nhận</th>
                  <th className="px-4 py-3">Danh mục</th>
                  <th className="px-4 py-3">Nội dung thông báo</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Thời gian gửi</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#F1F5F9] dark:divide-[#362666] text-[13px]">
                {items.map((item) => {
                  const cat = CATEGORY_META[item.category] ?? CATEGORY_META.system;
                  return (
                    <tr
                      key={item.id}
                      className="hover:bg-[#FAF8FF] dark:hover:bg-[#2E1F59]/40 transition-colors align-top"
                    >
                      <td className="px-4 py-3 whitespace-nowrap">
                        <p className="font-medium text-[#0F172A] dark:text-[#F8FAFC]">
                          {item.recipientName}
                        </p>
                        {item.recipientEmail && (
                          <p className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                            {item.recipientEmail}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone={cat.tone}>{cat.label}</Badge>
                      </td>
                      <td className="px-4 py-3 max-w-md">
                        <p className="font-semibold text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                          {item.title}
                        </p>
                        <p className="text-[12.5px] text-[#475569] dark:text-[#CBD5E1] mt-0.5 line-clamp-2">
                          {item.summary}
                        </p>
                        {item.to && (
                          <p className="text-[11.5px] text-[#6D28D9] dark:text-[#C4B5FD] mt-1 font-mono">
                            {item.to}
                          </p>
                        )}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap">
                        <Badge tone={item.isRead ? 'success' : 'neutral'}>
                          {item.isRead ? 'Đã đọc' : 'Chưa đọc'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-[12.5px] text-[#475569] dark:text-[#CBD5E1] tabular-nums">
                        {formatDateTime(item.createdAt)}
                      </td>
                      <td className="px-4 py-3 whitespace-nowrap text-right">
                        <Button
                          variant="outline"
                          size="sm"
                          leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                          onClick={() => setDeleteTarget(item)}
                        >
                          Xóa
                        </Button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="px-4 py-3 border-t border-[#E5E7EB] dark:border-[#362666] flex justify-end">
              <Pagination
                page={page}
                totalPages={totalPages}
                totalItems={totalCount}
                pageSize={PAGE_SIZE}
                onPageChange={setPage}
              />
            </div>
          )}
        </div>
      )}

      {/* Modal tạo & gửi thông báo */}
      <Modal
        open={createOpen}
        onClose={() => !submitting && setCreateOpen(false)}
        title="Tạo thông báo mới"
      >
        <form onSubmit={handleBroadcast} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label htmlFor="broadcast-category" className="block text-[13px] font-medium text-[#334155]">
                Danh mục
              </label>
              <Select
                id="broadcast-category"
                value={category}
                onChange={(e) => setCategory(e.target.value as NotificationCategory)}
                options={CREATE_CATEGORY_OPTIONS}
              />
            </div>
            <div className="space-y-1.5">
              <label htmlFor="broadcast-link" className="block text-[13px] font-medium text-[#334155]">
                Liên kết điều hướng (tùy chọn)
              </label>
              <Select
                id="broadcast-link"
                value={to}
                onChange={(e) => setTo(e.target.value)}
                options={QUICK_LINK_OPTIONS}
              />
            </div>
          </div>

          <div className="space-y-1.5">
            <label htmlFor="broadcast-title" className="block text-[13px] font-medium text-[#334155]">
              Tiêu đề thông báo
            </label>
            <Input
              id="broadcast-title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Ví dụ: Bảo trì hệ thống chấm bài vào 23:00 tối nay"
              maxLength={200}
              required
            />
          </div>

          <div className="space-y-1.5">
            <label htmlFor="broadcast-summary" className="block text-[13px] font-medium text-[#334155]">
              Nội dung chi tiết
            </label>
            <Textarea
              id="broadcast-summary"
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Nhập nội dung thông báo gửi tới học viên..."
              rows={4}
              maxLength={1000}
              required
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#F1F5F9]">
            <span className="inline-flex items-center gap-1.5 text-[12px] text-[#64748B]">
              <Bell className="h-3.5 w-3.5 text-[#6D28D9]" />
              Gửi tới toàn bộ học viên đang hoạt động
            </span>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                disabled={submitting}
                onClick={() => setCreateOpen(false)}
              >
                Hủy
              </Button>
              <Button
                type="submit"
                loading={submitting}
                leftIcon={<Send className="h-4 w-4" />}
              >
                Gửi thông báo
              </Button>
            </div>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => !deleting && setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        loading={deleting}
        title="Xóa thông báo"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa thông báo "${deleteTarget.title}" gửi tới ${deleteTarget.recipientName}?`
            : ''
        }
        confirmLabel="Xóa thông báo"
        danger
      />
    </div>
  );
}
