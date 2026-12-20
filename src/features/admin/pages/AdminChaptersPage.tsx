import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  BookOpen,
  FileText,
  FolderKanban,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { adminService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Chapter, Course } from '@/shared/types/learning.types';

type ChapterRow = Chapter & { courseTitle: string; lessonCount: number };
type LessonUsageFilter = '' |'has_lessons' |'empty';
type ChapterSortOption = 'order' |'title_asc' |'title_desc' |'lessons_desc' |'lessons_asc';

interface ChapterFormErrors {
  courseId?: string;
  title?: string;
  orderIndex?: string;
}

const PAGE_SIZE = 12;

export function AdminChaptersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialCourseId = searchParams.get('courseId') ?? '';
  const [courseFilter, setCourseFilter] = useState(initialCourseId);
  const [search, setSearch] = useState('');
  const [lessonUsageFilter, setLessonUsageFilter] = useState<LessonUsageFilter>('');
  const [sortBy, setSortBy] = useState<ChapterSortOption>('order');

  const [courses, setCourses] = useState<Course[]>([]);
  const [chapters, setChapters] = useState<ChapterRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ChapterRow | null>(null);
  const [formCourseId, setFormCourseId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [orderIndex, setOrderIndex] = useState(1);
  const [fieldErrors, setFieldErrors] = useState<ChapterFormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ChapterRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [crs, chs] = await Promise.all([
        adminService.getCourses(),
        adminService.getChapters(courseFilter || undefined),
      ]);
      setCourses(crs);
      setChapters(chs);
      setPage(1);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách chương.');
    } finally {
      setLoading(false);
    }
  }, [courseFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Thống kê tổng quan theo khóa học đang lọc (hoặc toàn bộ khóa học)
  const totalChapters = chapters.length;
  const totalLessons = chapters.reduce((sum, ch) => sum + ch.lessonCount, 0);
  const coursesWithChaptersCount = new Set(chapters.map((ch) => ch.courseId)).size;

  const filtered = chapters.filter((ch) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      ch.title.toLowerCase().includes(q) ||
      (ch.description ?? '').toLowerCase().includes(q);
    const matchUsage =
      !lessonUsageFilter ||
      (lessonUsageFilter === 'has_lessons' ? ch.lessonCount > 0 : ch.lessonCount === 0);
    return matchSearch && matchUsage;
  });

  const sorted =
    sortBy === 'order'
      ? filtered
      : [...filtered].sort((a, b) => {
          switch (sortBy) {
            case 'title_asc':
              return a.title.localeCompare(b.title, 'vi');
            case 'title_desc':
              return b.title.localeCompare(a.title, 'vi');
            case 'lessons_desc':
              return b.lessonCount - a.lessonCount;
            case 'lessons_asc':
              return a.lessonCount - b.lessonCount;
            default:
              return 0;
          }
        });

  const hasActiveFilter = Boolean(
    search.trim() || courseFilter || lessonUsageFilter || sortBy !== 'order'
  );
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const selectedCourseName = courses.find((c) => c.id === courseFilter)?.title;

  const handleResetFilters = () => {
    setSearch('');
    setCourseFilter('');
    setSearchParams({});
    setLessonUsageFilter('');
    setSortBy('order');
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    const targetCourseId = courseFilter || courses[0]?.id || '';
    setFormCourseId(targetCourseId);
    setTitle('');
    setDescription('');
    const courseChapters = chapters.filter((ch) => ch.courseId === targetCourseId);
    const maxOrder = courseChapters.reduce((max, ch) => Math.max(max, ch.orderIndex), 0);
    setOrderIndex(maxOrder + 1);
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (row: ChapterRow) => {
    setEditing(row);
    setFormCourseId(row.courseId);
    setTitle(row.title);
    setDescription(row.description ?? '');
    setOrderIndex(row.orderIndex);
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: ChapterFormErrors = {};
    if (!formCourseId) {
      nextErrors.courseId = 'Vui lòng chọn khóa học.';
    }
    if (!title.trim()) {
      nextErrors.title = 'Tên chương không được để trống.';
    }
    if (!Number.isInteger(orderIndex) || orderIndex < 1) {
      nextErrors.orderIndex = 'Thứ tự chương phải là số nguyên lớn hơn hoặc bằng 1.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await adminService.saveChapter({
        id: editing?.id,
        courseId: formCourseId,
        title: title.trim(),
        description,
        orderIndex,
      });
      showToast(editing ? 'Đã cập nhật chương học.' : 'Đã thêm chương học mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu chương học thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteChapter(deleteTarget.id);
      showToast(`Đã xóa chương"${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa chương thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<ChapterRow>[] = [
    {
      key: 'order',
      header: 'Thứ tự',
      width: '84px',
      align: 'center',
      render: (row) => (
        <span className="inline-flex h-7 min-w-7 items-center justify-center rounded-[6px] bg-[#F8FAFC] border border-[#E5E7EB] px-1.5 text-[12.5px] font-semibold text-[#475569] tabular-nums">
          {row.orderIndex}
        </span>
      ),
    },
    {
      key: 'title',
      header: 'Tên chương',
      render: (row) => (
        <div className="min-w-[200px]">
          <p className="font-semibold text-[#0F172A] leading-snug" title={row.title}>
            {row.title}
          </p>
          {row.description && (
            <p
              className="text-[12px] text-[#64748B] truncate max-w-md mt-0.5"
              title={row.description}
            >
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'course',
      header: 'Thuộc khóa học',
      render: (row) => (
        <span
          className="text-[13px] text-[#475569] line-clamp-2 max-w-xs"
          title={row.courseTitle}
        >
          {row.courseTitle}
        </span>
      ),
    },
    {
      key: 'lessonCount',
      header: 'Số bài học',
      width: '120px',
      align: 'center',
      render: (row) => (
        <button
          type="button"
          onClick={() => navigate(`${ROUTES.ADMIN.LESSONS}?chapterId=${row.id}`)}
          title="Xem danh sách bài học của chương này"
          className={
            row.lessonCount > 0
              ? 'inline-flex min-w-8 items-center justify-center rounded-full bg-[#F5F3FF] px-2.5 py-0.5 text-[13px] font-semibold text-[#6D28D9] hover:bg-[#EDE9FE] transition-colors tabular-nums'
              : 'inline-flex min-w-8 items-center justify-center rounded-full px-2.5 py-0.5 text-[13px] text-[#94A3B8] hover:bg-[#F1F5F9] transition-colors tabular-nums'
          }
        >
          {row.lessonCount}
        </button>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '234px',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<FileText className="h-3.5 w-3.5" />}
            onClick={() => navigate(`${ROUTES.ADMIN.LESSONS}?chapterId=${row.id}`)}
          >
            Bài học
          </Button>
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
            className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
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
        title="Quản lý chương học"
        description="Quản lý cấu trúc chương học, sắp xếp nội dung và điều hướng bài học trong từng khóa học."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm chương học
            </Button>
          </div>
        }
      />

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card padding="md" className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-[#64748B]">
              {courseFilter ? 'Số chương của khóa học' : 'Tổng số chương'}
            </p>
            <p className="text-[24px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {totalChapters}
            </p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </span>
        </Card>

        <Card padding="md" className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-[#64748B]">Tổng số bài học</p>
            <p className="text-[24px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {totalLessons}
            </p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5" />
          </span>
        </Card>

        <Card padding="md" className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12.5px] font-medium text-[#64748B]">
              {courseFilter ? 'Chương đã có bài học' : 'Khóa học có chương'}
            </p>
            <p className="text-[24px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {courseFilter
                ? chapters.filter((ch) => ch.lessonCount > 0).length
                : coursesWithChaptersCount}
            </p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F1F5F9] text-[#475569] flex items-center justify-center shrink-0">
            <FolderKanban className="h-5 w-5" />
          </span>
        </Card>
      </div>

      {/* Search, Course Filter, Lesson Filter & Sort */}
      <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-3.5 space-y-2.5">
        <div className="flex flex-col lg:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Tìm theo tên chương..."
            className="flex-1"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex gap-2.5">
            <Select
              value={courseFilter}
              onChange={(e) => {
                const val = e.target.value;
                setCourseFilter(val);
                setSearchParams(val ? { courseId: val } : {});
                setPage(1);
              }}
              placeholder="Tất cả khóa học"
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
              className="lg:w-60"
              aria-label="Lọc theo khóa học"
            />
            <Select
              value={lessonUsageFilter}
              onChange={(e) => {
                setLessonUsageFilter(e.target.value as LessonUsageFilter);
                setPage(1);
              }}
              placeholder="Tất cả chương"
              options={[
                { value: 'has_lessons', label: 'Có bài học' },
                { value: 'empty', label: 'Chưa có bài học' },
              ]}
              className="lg:w-40"
              aria-label="Lọc theo bài học"
            />
            <Select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as ChapterSortOption);
                setPage(1);
              }}
              options={[
                { value: 'order', label: 'Theo thứ tự chương' },
                { value: 'title_asc', label: 'Tên chương A → Z' },
                { value: 'title_desc', label: 'Tên chương Z → A' },
                { value: 'lessons_desc', label: 'Nhiều bài học nhất' },
                { value: 'lessons_asc', label: 'Ít bài học nhất' },
              ]}
              className="lg:w-44"
              aria-label="Sắp xếp chương học"
            />
          </div>
        </div>

        {hasActiveFilter && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-[12.5px]">
            <span className="text-[#64748B]">
              Hiển thị <strong className="font-semibold text-[#0F172A]">{sorted.length}</strong> chương học
              {selectedCourseName ? ` trong"${selectedCourseName}"` : ''}
            </span>
            <button
              type="button"
              onClick={handleResetFilters}
              className="inline-flex items-center gap-1 font-medium text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Xóa bộ lọc
            </button>
          </div>
        )}
      </div>

      {/* Table & States */}
      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : !loading && chapters.length === 0 ? (
        <EmptyState
          title={
            selectedCourseName
              ? `Khóa học"${selectedCourseName}" chưa có chương học nào`
              : 'Chưa có chương học nào trong hệ thống'
          }
          description={
            selectedCourseName
              ? 'Hãy thêm chương đầu tiên để xây dựng cấu trúc bài học cho khóa học này.'
              : 'Hãy tạo chương học đầu tiên cho khóa học của bạn.'
          }
          action={
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm chương học
            </Button>
          }
        />
      ) : !loading && sorted.length === 0 ? (
        <EmptyState
          title="Không tìm thấy chương học phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc xóa các bộ lọc đang áp dụng."
          action={
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              Xóa bộ lọc
            </Button>
          }
        />
      ) : (
        <>
          <Table
            columns={columns}
            data={paged}
            rowKey={(r) => r.id}
            loading={loading}
            className="rounded-[10px] border-[#E5E7EB]"
          />
          <Pagination
            page={page}
            totalPages={totalPages}
            totalItems={sorted.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Add / Edit Chapter Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editing ? 'Chỉnh sửa chương học' : 'Thêm chương học mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField
            label="Thuộc khóa học"
            htmlFor="ch-course"
            required
            error={fieldErrors.courseId}
          >
            <Select
              id="ch-course"
              value={formCourseId}
              onChange={(e) => {
                setFormCourseId(e.target.value);
                if (fieldErrors.courseId) {
                  setFieldErrors((prev) => ({ ...prev, courseId: undefined }));
                }
              }}
              placeholder="Chọn khóa học..."
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
            />
          </FormField>
          <FormField label="Tên chương" htmlFor="ch-title" required error={fieldErrors.title}>
            <Input
              id="ch-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: undefined }));
              }}
              placeholder="VD: Chương 1: Giới thiệu và cài đặt môi trường"
            />
          </FormField>
          <FormField label="Mô tả" htmlFor="ch-desc">
            <Textarea
              id="ch-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn nội dung của chương học..."
            />
          </FormField>
          <FormField
            label="Thứ tự chương"
            htmlFor="ch-order"
            hint="Nếu trùng số hiện có, hệ thống sẽ tự động hoán đổi hoặc đẩy thứ tự."
            error={fieldErrors.orderIndex}
          >
            <Input
              id="ch-order"
              type="number"
              min={1}
              value={orderIndex}
              onChange={(e) => {
                setOrderIndex(Number(e.target.value) || 1);
                if (fieldErrors.orderIndex) {
                  setFieldErrors((prev) => ({ ...prev, orderIndex: undefined }));
                }
              }}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu chương học
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Chapter Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa chương học"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa chương"${deleteTarget.title}" thuộc khóa học"${deleteTarget.courseTitle}" (${deleteTarget.lessonCount} bài học)? Chương có bài học đã phát sinh tiến độ học viên hoặc liên kết bài tập sẽ bị hệ thống chặn xóa để bảo toàn dữ liệu.`
            : ''
        }
        confirmLabel="Xác nhận xóa"
      />
    </div>
  );
}
