import { useEffect, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  BookOpen,
  FolderOpen,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
} from 'lucide-react';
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
import type { Category } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';

type CategoryRow = Category & { courseCount: number };
type UsageFilter = '' |'has_courses' |'empty';

interface FormErrors {
  code?: string;
  name?: string;
}

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [usageFilter, setUsageFilter] = useState<UsageFilter>('');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [fieldErrors, setFieldErrors] = useState<FormErrors>({});
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<CategoryRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await adminService.getCategories());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách danh mục.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const totalCount = items.length;
  const withCoursesCount = items.filter((c) => c.courseCount > 0).length;
  const emptyCount = totalCount - withCoursesCount;

  const filteredItems = items.filter((cat) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      cat.code.toLowerCase().includes(q) ||
      cat.name.toLowerCase().includes(q);
    const matchUsage =
      !usageFilter ||
      (usageFilter === 'has_courses' ? cat.courseCount > 0 : cat.courseCount === 0);
    return matchSearch && matchUsage;
  });

  const hasActiveFilter = Boolean(search.trim() || usageFilter);

  const handleResetFilters = () => {
    setSearch('');
    setUsageFilter('');
  };

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setName('');
    setDescription('');
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (row: CategoryRow) => {
    setEditing(row);
    setCode(row.code);
    setName(row.name);
    setDescription(row.description ?? '');
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleCloseModal = () => {
    if (saving) return;
    setModalOpen(false);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: FormErrors = {};
    if (!editing && !code.trim()) {
      nextErrors.code = 'Mã danh mục không được để trống.';
    }
    if (!name.trim()) {
      nextErrors.name = 'Tên danh mục không được để trống.';
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      const nextDisplayOrder = editing
        ? editing.displayOrder
        : items.reduce((max, item) => Math.max(max, item.displayOrder), 0) + 1;
      await adminService.saveCategory({
        id: editing?.id,
        code: editing ? editing.code : code.trim(),
        name: name.trim(),
        description,
        displayOrder: nextDisplayOrder,
      });
      showToast(editing ? 'Đã cập nhật danh mục.' : 'Đã thêm danh mục mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu danh mục thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting || deleteLoading) return;
    setDeleteLoading(true);
    try {
      await adminService.deleteCategory(deleting.id);
      showToast(`Đã xóa danh mục"${deleting.name}".`, 'success');
      setDeleting(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa danh mục thất bại.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: ColumnDef<CategoryRow>[] = [
    {
      key: 'code',
      header: 'Mã danh mục',
      width: '150px',
      render: (row) => (
        <span className="inline-flex items-center rounded-[5px] border border-[#E5E7EB] bg-[#F8FAFC] px-2 py-0.5 text-[12px] font-medium text-[#475569]">
          {row.code}
        </span>
      ),
    },
    {
      key: 'name',
      header: 'Tên danh mục',
      render: (row) => (
        <div className="min-w-0">
          <p className="font-medium text-[#0F172A] truncate">{row.name}</p>
          {row.description && (
            <p className="text-[12px] text-[#64748B] truncate max-w-md mt-0.5">
              {row.description}
            </p>
          )}
        </div>
      ),
    },
    {
      key: 'courseCount',
      header: 'Số khóa học',
      width: '124px',
      align: 'center',
      render: (row) =>
        row.courseCount > 0 ? (
          <span className="inline-flex min-w-8 items-center justify-center rounded-full bg-[#F5F3FF] px-2.5 py-0.5 text-[13px] font-semibold text-[#6D28D9] tabular-nums">
            {row.courseCount}
          </span>
        ) : (
          <span className="text-[13px] text-[#94A3B8] tabular-nums">0</span>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '170px',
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
            className="text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C]"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setDeleting(row)}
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
        title="Quản lý danh mục"
        description="Quản lý danh mục môn học (7 danh mục khởi tạo mặc định, cho phép mở rộng thêm mới, chỉnh sửa và xóa khi chưa có khóa học tham chiếu)."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm danh mục
            </Button>
          </div>
        }
      />

      {/* Overview Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card
          padding="md"
          hoverable
          onClick={() => setUsageFilter('')}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            usageFilter === '' && '!bg-[#EDE9FE] dark:!bg-[#3B2673] border-[#6D28D9] dark:border-[#A78BFA] ring-2 ring-[#6D28D9]/35 dark:ring-[#A78BFA]/35 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#64748B]">Tổng danh mục</p>
            <p className="text-[24px] font-bold text-[#0F172A] tabular-nums mt-0.5">{totalCount}</p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Layers className="h-5 w-5" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => setUsageFilter((prev) => (prev === 'has_courses' ? '' : 'has_courses'))}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            usageFilter === 'has_courses' && '!bg-[#DCFCE7] dark:!bg-[#14532D]/70 border-[#16A34A] dark:border-[#4ADE80] ring-2 ring-[#16A34A]/35 dark:ring-[#4ADE80]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#64748B]">Danh mục có khóa học</p>
            <p className="text-[24px] font-bold text-[#15803D] tabular-nums mt-0.5">
              {withCoursesCount}
            </p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
            <BookOpen className="h-5 w-5" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => setUsageFilter((prev) => (prev === 'empty' ? '' : 'empty'))}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            usageFilter === 'empty' && '!bg-[#E2E8F0] dark:!bg-[#334155]/75 border-[#475569] dark:border-[#94A3B8] ring-2 ring-[#475569]/35 dark:ring-[#94A3B8]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12.5px] font-medium text-[#64748B]">Chưa có khóa học</p>
            <p className="text-[24px] font-bold text-[#475569] tabular-nums mt-0.5">{emptyCount}</p>
          </div>
          <span className="h-10 w-10 rounded-[10px] bg-[#F1F5F9] text-[#64748B] flex items-center justify-center shrink-0">
            <FolderOpen className="h-5 w-5" />
          </span>
        </Card>
      </div>

      {/* Search & Usage Filter */}
      <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-3.5 space-y-2.5">
        <div className="flex flex-col md:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={setSearch}
            placeholder="Tìm theo mã hoặc tên danh mục..."
            className="flex-1"
          />
          <Select
            value={usageFilter}
            onChange={(e) => setUsageFilter(e.target.value as UsageFilter)}
            placeholder="Tất cả danh mục"
            options={[
              { value: 'has_courses', label: 'Có khóa học' },
              { value: 'empty', label: 'Chưa có khóa học' },
            ]}
            className="md:w-48"
            aria-label="Lọc theo trạng thái sử dụng"
          />
          {hasActiveFilter && (
            <Button
              variant="ghost"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={handleResetFilters}
              className="shrink-0"
            >
              Xóa bộ lọc
            </Button>
          )}
        </div>
      </div>

      {/* Table & States */}
      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : !loading && items.length === 0 ? (
        <EmptyState
          title="Chưa có danh mục nào"
          description="Hãy tạo danh mục đầu tiên để phân loại các khóa học trên CodeLearn."
          action={
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm danh mục
            </Button>
          }
        />
      ) : !loading && filteredItems.length === 0 ? (
        <EmptyState
          title="Không tìm thấy danh mục phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc xóa bộ lọc đang áp dụng."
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
            data={filteredItems.slice(
              (Math.min(page, Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))) - 1) * PAGE_SIZE,
              Math.min(page, Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))) * PAGE_SIZE
            )}
            rowKey={(r) => r.id}
            loading={loading}
            className="rounded-[10px] border-[#E5E7EB]"
          />
          <Pagination
            page={Math.min(page, Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE)))}
            totalPages={Math.max(1, Math.ceil(filteredItems.length / PAGE_SIZE))}
            totalItems={filteredItems.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={handleCloseModal}
        title={editing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Mã danh mục" htmlFor="cat-code" required error={fieldErrors.code}>
            <Input
              id="cat-code"
              value={code}
              onChange={(e) => {
                setCode(e.target.value.toUpperCase());
                if (fieldErrors.code) setFieldErrors((prev) => ({ ...prev, code: undefined }));
              }}
              disabled={Boolean(editing)}
              placeholder="VD: AI_ML, MOBILE, DEVOPS"
             
            />
          </FormField>
          <FormField label="Tên danh mục" htmlFor="cat-name" required error={fieldErrors.name}>
            <Input
              id="cat-name"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                if (fieldErrors.name) setFieldErrors((prev) => ({ ...prev, name: undefined }));
              }}
              placeholder="Nhập tên danh mục môn học..."
            />
          </FormField>
          <FormField label="Mô tả" htmlFor="cat-desc">
            <Textarea
              id="cat-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Mô tả ngắn gọn nội dung của danh mục..."
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
            <Button variant="outline" onClick={handleCloseModal} disabled={saving}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu danh mục
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Delete Dialog */}
      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => {
          if (!deleteLoading) setDeleting(null);
        }}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Xác nhận xóa danh mục"
        description={
          deleting
            ? deleting.courseCount > 0
              ? `Danh mục"${deleting.name}" hiện đang có ${deleting.courseCount} khóa học tham chiếu. Theo quy tắc bảo toàn dữ liệu, hệ thống sẽ từ chối xóa cho đến khi các khóa học được chuyển sang danh mục khác.`
              : `Bạn có chắc chắn muốn xóa danh mục"${deleting.name}"? Hành động này không thể hoàn tác.`
            : ''
        }
        confirmLabel="Xác nhận xóa"
      />
    </div>
  );
}
