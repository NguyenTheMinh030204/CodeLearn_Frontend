import { useCallback, useEffect, useState } from 'react';
import { Users } from 'lucide-react';
import { adminService } from '@/services';
import type { AdminCourseEnrollmentItem } from '@/services/admin-learning.api-service';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { formatDateTime, maskEmail } from '@/shared/utils/format';

export interface CourseEnrollmentsModalProps {
  open: boolean;
  course: { id: string; code: string; title: string } | null;
  onClose: () => void;
  onEnrollmentChanged?: () => void;
}

export function CourseEnrollmentsModal({
  open,
  course,
  onClose,
}: CourseEnrollmentsModalProps) {
  const [items, setItems] = useState<AdminCourseEnrollmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'in_progress' |'completed' |''>('');

  const loadEnrollments = useCallback(async () => {
    if (!course) return;
    setLoading(true);
    setError('');
    try {
      const data = await adminService.getCourseEnrollments(course.id, {
        search: search.trim() || undefined,
        status: statusFilter || undefined,
      });
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách học viên.');
    } finally {
      setLoading(false);
    }
  }, [course, search, statusFilter]);

  useEffect(() => {
    if (open && course) {
      void loadEnrollments();
    }
  }, [open, course, loadEnrollments]);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setStatusFilter('');
      setError('');
    }
  }, [open]);

  const completedCount = items.filter((i) => Boolean(i.completedAt)).length;

  return (
      <Modal
        open={open}
        onClose={onClose}
        title={course ? `Học viên khóa học — ${course.title}` : 'Danh sách học viên'}
        size="xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#EDEDED] bg-[#FAFAFA] px-4 py-2.5 text-[13px] text-[#5A5A5C]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0A0A0A]">
              <Users className="h-4 w-4 text-[#432371]" />
              Hiển thị {items.length} học viên
            </span>
            <span>
              Đã hoàn thành: <strong className="text-[#0A0A0A]">{completedCount}</strong> • Đang học:{''}
              <strong className="text-[#0A0A0A]">{items.length - completedCount}</strong>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Tìm theo họ tên hoặc email học viên..."
              className="flex-1"
            />
            <Select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as'in_progress' |'completed' |'')}
              placeholder="Tất cả trạng thái"
              options={[
                { value: 'in_progress', label: 'Đang học' },
                { value: 'completed', label: 'Đã hoàn thành' },
              ]}
              className="sm:w-48"
            />
          </div>

          {error ? (
            <ErrorState message={error} onRetry={loadEnrollments} />
          ) : loading ? (
            <div className="py-10 text-center text-[13px] text-[#888888]">
              Đang tải danh sách học viên...
            </div>
          ) : items.length === 0 ? (
            <EmptyState
              title="Chưa có học viên nào"
              description={
                search || statusFilter
                  ? 'Không tìm thấy học viên khớp với bộ lọc hiện tại.'
                  : 'Khóa học này hiện chưa có học viên đăng ký.'
              }
            />
          ) : (
            <div className="max-h-[52vh] overflow-y-auto rounded-[8px] border border-[#EDEDED] divide-y divide-[#EDEDED]">
              {items.map((item) => (
                <div
                  key={item.userId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar name={item.fullName} src={item.avatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#0A0A0A] truncate">
                        {item.fullName}
                      </p>
                      <p className="text-[12px] text-[#888888] truncate">{maskEmail(item.email)}</p>
                      <p className="text-[11px] text-[#888888] mt-0.5">
                        Đăng ký: {formatDateTime(item.enrolledAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 shrink-0">
                    <div className="w-36">
                      <ProgressBar
                        value={item.completedLessonsCount}
                        max={Math.max(1, item.totalLessonsCount)}
                        label={`${item.completedLessonsCount}/${item.totalLessonsCount} bài`}
                        showPercent
                        size="sm"
                      />
                    </div>
                    <Badge tone={item.completedAt ? 'success' : 'info'}>
                      {item.completedAt ? 'Hoàn thành' : 'Đang học'}
                    </Badge>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-1">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      </Modal>
  );
}
