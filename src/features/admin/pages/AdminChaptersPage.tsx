import { useEffect, useState, type FormEvent } from 'react';
import { FileText, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { adminService } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Chapter, Course } from '@/shared/types/learning.types';

type ChapterRow = Chapter & { courseTitle: string; lessonCount: number };
const PAGE_SIZE = 12;

export function AdminChaptersPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const initialCourseId = searchParams.get('courseId') ?? '';
  const [courseFilter, setCourseFilter] = useState(initialCourseId);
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
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ChapterRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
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
  };

  useEffect(() => {
    void loadData();
  }, [courseFilter]);

  const totalPages = Math.max(1, Math.ceil(chapters.length / PAGE_SIZE));
  const paged = chapters.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setEditing(null);
    setFormCourseId(courseFilter || courses[0]?.id || '');
    setTitle('');
    setDescription('');
    setOrderIndex(chapters.length + 1);
    setModalOpen(true);
  };

  const openEdit = (row: ChapterRow) => {
    setEditing(row);
    setFormCourseId(row.courseId);
    setTitle(row.title);
    setDescription(row.description ?? '');
    setOrderIndex(row.orderIndex);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!formCourseId || !title.trim()) {
      showToast('Vui lòng chọn khóa học và nhập tên chương.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveChapter({
        id: editing?.id,
        courseId: formCourseId,
        title,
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
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteChapter(deleteTarget.id);
      showToast('Đã xóa chương học.', 'success');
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
      width: '80px',
      render: (row) => <span className="font-mono text-[#5A5A5C]">{row.orderIndex}</span>,
    },
    {
      key: 'title',
      header: 'Tên chương',
      render: (row) => <span className="font-medium text-[#0A0A0A]">{row.title}</span>,
    },
    {
      key: 'course',
      header: 'Thuộc khóa học',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{row.courseTitle}</span>,
    },
    {
      key: 'lessonCount',
      header: 'Số bài học',
      align: 'right',
      render: (row) => <span className="font-mono">{row.lessonCount}</span>,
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
            leftIcon={<FileText className="h-3.5 w-3.5" />}
            onClick={() => navigate(`${ROUTES.ADMIN.LESSONS}?chapterId=${row.id}`)}
          >
            Bài học
          </Button>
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
        title="Quản lý chương học"
        description="Tổ chức các chương thuộc khóa học và thứ tự hiển thị."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Thêm chương học
          </Button>
        }
      />

      <FilterBar>
        <Select
          value={courseFilter}
          onChange={(e) => {
            const val = e.target.value;
            setCourseFilter(val);
            setSearchParams(val ? { courseId: val } : {});
          }}
          placeholder="Tất cả khóa học"
          options={courses.map((c) => ({ value: c.id, label: c.title }))}
          className="md:w-80"
          aria-label="Lọc theo khóa học"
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
            totalItems={chapters.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa chương học' : 'Thêm chương học mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Thuộc khóa học" htmlFor="ch-course" required>
            <Select
              id="ch-course"
              value={formCourseId}
              onChange={(e) => setFormCourseId(e.target.value)}
              options={courses.map((c) => ({ value: c.id, label: c.title }))}
            />
          </FormField>
          <FormField label="Tên chương" htmlFor="ch-title" required>
            <Input id="ch-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </FormField>
          <FormField label="Mô tả" htmlFor="ch-desc">
            <Textarea id="ch-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          <FormField label="Thứ tự" htmlFor="ch-order">
            <Input
              id="ch-order"
              type="number"
              min={1}
              value={orderIndex}
              onChange={(e) => setOrderIndex(Number(e.target.value) || 1)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu chương học
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa chương học"
        description={`Xóa "${deleteTarget?.title}" sẽ xóa các bài học chưa có tiến độ trong chương này. Chương có bài học đã phát sinh tiến độ học viên sẽ bị chặn xóa để bảo toàn dữ liệu.`}
        confirmLabel="Xóa chương"
      />
    </div>
  );
}
