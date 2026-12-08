import { useEffect, useState, type FormEvent } from 'react';
import { Layers, Pencil, Plus, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { adminService } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Category, Course, CourseLevel } from '@/shared/types/learning.types';

type CourseRow = Course & { categoryName: string; chapterCount: number; lessonCount: number };

const PAGE_SIZE = 10;

export function AdminCoursesPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [courses, setCourses] = useState<CourseRow[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const [pubFilter, setPubFilter] = useState<'published' | 'draft' | ''>('');
  const [page, setPage] = useState(1);

  // Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseRow | null>(null);
  const [title, setTitle] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [level, setLevel] = useState<CourseLevel>('Beginner');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CourseRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [crs, cats] = await Promise.all([
        adminService.getCourses(),
        adminService.getCategories(),
      ]);
      setCourses(crs);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filtered = courses.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchSearch = !q || c.title.toLowerCase().includes(q);
    const matchCat = !categoryId || c.categoryId === categoryId;
    const matchPub =
      !pubFilter || (pubFilter === 'published' ? c.isPublished : !c.isPublished);
    return matchSearch && matchCat && matchPub;
  });

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreate = () => {
    setEditing(null);
    setTitle('');
    setFormCategoryId(categories[0]?.id ?? '');
    setLevel('Beginner');
    setDescription('');
    setThumbnailUrl('');
    setIsPublished(true);
    setModalOpen(true);
  };

  const openEdit = (row: CourseRow) => {
    setEditing(row);
    setTitle(row.title);
    setFormCategoryId(row.categoryId);
    setLevel(row.level);
    setDescription(row.description ?? '');
    setThumbnailUrl(row.thumbnailUrl ?? '');
    setIsPublished(row.isPublished);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !formCategoryId) {
      showToast('Vui lòng nhập tên khóa học và chọn danh mục.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveCourse({
        id: editing?.id,
        categoryId: formCategoryId,
        title,
        description,
        thumbnailUrl: thumbnailUrl || null,
        level,
        isPublished,
      });
      showToast(editing ? 'Đã cập nhật khóa học.' : 'Đã tạo khóa học mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu khóa học thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteCourse(deleteTarget.id);
      showToast('Đã xóa khóa học.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa khóa học thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<CourseRow>[] = [
    {
      key: 'title',
      header: 'Tên khóa học',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.thumbnailUrl ? (
            <img
              src={row.thumbnailUrl}
              alt={row.title}
              className="h-9 w-14 rounded-[6px] object-cover border border-[#EDEDED] shrink-0"
            />
          ) : (
            <div className="h-9 w-14 rounded-[6px] border border-[#EDEDED] bg-[#F8FAFC] flex items-center justify-center text-[10px] font-mono text-[#64748B] shrink-0">
              IMG
            </div>
          )}
          <div>
            <p className="font-medium text-[#0A0A0A]">{row.title}</p>
            <p className="text-[12px] text-[#888888]">{row.categoryName}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Mức độ',
      render: (row) => <Badge tone="neutral">{row.level}</Badge>,
    },
    {
      key: 'counts',
      header: 'Cấu trúc',
      render: (row) => (
        <span className="text-[13px] text-[#5A5A5C]">
          {row.chapterCount} chương • {row.lessonCount} bài
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (row) => (
        <Badge tone={row.isPublished ? 'success' : 'warning'}>
          {row.isPublished ? 'Đang hiển thị' : 'Đang ẩn'}
        </Badge>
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
            leftIcon={<Layers className="h-3.5 w-3.5" />}
            onClick={() => navigate(`${ROUTES.ADMIN.CHAPTERS}?courseId=${row.id}`)}
          >
            Chương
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
        title="Quản lý khóa học"
        description="Tạo mới, chỉnh sửa, ẩn/hiện khóa học và điều hướng sang quản lý chương học."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Thêm khóa học
          </Button>
        }
      />

      <FilterBar>
        <SearchInput
          value={search}
          onChange={(v) => {
            setSearch(v);
            setPage(1);
          }}
          placeholder="Tìm theo tên khóa học..."
          className="flex-1"
        />
        <Select
          value={categoryId}
          onChange={(e) => {
            setCategoryId(e.target.value);
            setPage(1);
          }}
          placeholder="Tất cả danh mục"
          options={categories.map((c) => ({ value: c.id, label: c.name }))}
          className="md:w-56"
        />
        <Select
          value={pubFilter}
          onChange={(e) => {
            setPubFilter(e.target.value as 'published' | 'draft' | '');
            setPage(1);
          }}
          placeholder="Trạng thái"
          options={[
            { value: 'published', label: 'Đang hiển thị' },
            { value: 'draft', label: 'Đang ẩn' },
          ]}
          className="md:w-40"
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
            totalItems={filtered.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa khóa học' : 'Thêm khóa học mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Tên khóa học" htmlFor="crs-title" required>
            <Input id="crs-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </FormField>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Danh mục" htmlFor="crs-cat" required>
              <Select
                id="crs-cat"
                value={formCategoryId}
                onChange={(e) => setFormCategoryId(e.target.value)}
                options={categories.map((c) => ({ value: c.id, label: c.name }))}
              />
            </FormField>
            <FormField label="Mức độ" htmlFor="crs-level" required>
              <Select
                id="crs-level"
                value={level}
                onChange={(e) => setLevel(e.target.value as CourseLevel)}
                options={[
                  { value: 'Beginner', label: 'Beginner' },
                  { value: 'Intermediate', label: 'Intermediate' },
                  { value: 'Advanced', label: 'Advanced' },
                ]}
              />
            </FormField>
          </div>
          <FormField label="Mô tả khóa học" htmlFor="crs-desc">
            <Textarea id="crs-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          <FormField label="Ảnh đại diện (URL)" htmlFor="crs-thumb">
            <Input
              id="crs-thumb"
              placeholder="https://..."
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
            />
          </FormField>
          <Switch
            id="crs-pub"
            checked={isPublished}
            onChange={setIsPublished}
            label="Hiển thị khóa học cho học viên"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu khóa học
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa khóa học"
        description={`Bạn có chắc muốn xóa khóa học "${deleteTarget?.title}"?`}
        confirmLabel="Xóa khóa học"
      />
    </div>
  );
}
