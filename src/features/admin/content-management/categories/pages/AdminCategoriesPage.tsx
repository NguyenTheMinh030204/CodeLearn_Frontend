import { useEffect, useState, type FormEvent } from 'react';
import { Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Category, CategoryCode } from '@/shared/types/learning.types';

type CategoryRow = Category & { courseCount: number };

const CATEGORY_CODES: CategoryCode[] = [
  'PROGRAMMING',
  'DSA',
  'LANGUAGES',
  'FRONTEND',
  'BACKEND',
  'DATABASE',
  'DEVTOOLS',
];

export function AdminCategoriesPage() {
  const { showToast } = useToast();
  const [items, setItems] = useState<CategoryRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CategoryRow | null>(null);
  const [code, setCode] = useState<CategoryCode>('PROGRAMMING');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [displayOrder, setDisplayOrder] = useState(1);
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<CategoryRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      setItems(await adminService.getCategories());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh mục.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setCode('PROGRAMMING');
    setName('');
    setDescription('');
    setThumbnailUrl('');
    setDisplayOrder(items.length + 1);
    setModalOpen(true);
  };

  const openEdit = (row: CategoryRow) => {
    setEditing(row);
    setCode(row.code);
    setName(row.name);
    setDescription(row.description ?? '');
    setThumbnailUrl(row.thumbnailUrl ?? '');
    setDisplayOrder(row.displayOrder);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      showToast('Tên danh mục không được để trống.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveCategory({
        id: editing?.id,
        code,
        name,
        description,
        thumbnailUrl: thumbnailUrl || null,
        displayOrder,
      });
      showToast(editing ? 'Đã cập nhật danh mục.' : 'Đã tạo danh mục mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu danh mục thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteCategory(deleteTarget.id);
      showToast('Đã xóa danh mục.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa danh mục.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<CategoryRow>[] = [
    {
      key: 'order',
      header: 'Thứ tự',
      width: '80px',
      render: (row) => <span className="font-mono text-[#5A5A5C]">{row.displayOrder}</span>,
    },
    {
      key: 'code',
      header: 'Mã danh mục',
      render: (row) => <span className="font-mono text-[13px] font-medium">{row.code}</span>,
    },
    {
      key: 'name',
      header: 'Tên danh mục',
      render: (row) => (
        <div className="flex items-center gap-3">
          {row.thumbnailUrl ? (
            <img
              src={row.thumbnailUrl}
              alt={row.name}
              className="h-8 w-8 rounded-[6px] object-cover border border-[#EDEDED] shrink-0"
            />
          ) : (
            <div className="h-8 w-8 rounded-[6px] border border-[#EDEDED] bg-[#F7F9FC] flex items-center justify-center text-[11px] font-mono text-[#637189] shrink-0">
              {row.code.slice(0, 2)}
            </div>
          )}
          <span className="font-medium text-[#0A0A0A]">{row.name}</span>
        </div>
      ),
    },
    {
      key: 'courseCount',
      header: 'Số khóa học',
      align: 'right',
      render: (row) => <span className="font-mono">{row.courseCount}</span>,
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button variant="outline" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(row)}>
            Sửa
          </Button>
          <Button variant="ghost" size="sm" className="text-[#D45656]" leftIcon={<Trash2 className="h-3.5 w-3.5" />} onClick={() => setDeleteTarget(row)}>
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
        description="Danh mục môn học hệ thống theo chuẩn nghiệp vụ (7 nhóm danh mục chính)."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Thêm danh mục
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <Table columns={columns} data={items} rowKey={(r) => r.id} loading={loading} />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa danh mục' : 'Thêm danh mục mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Mã danh mục" htmlFor="cat-code" required>
            <Select
              id="cat-code"
              value={code}
              disabled={Boolean(editing)}
              onChange={(e) => setCode(e.target.value as CategoryCode)}
              options={CATEGORY_CODES.map((c) => ({ value: c, label: c }))}
            />
          </FormField>
          <FormField label="Tên danh mục" htmlFor="cat-name" required>
            <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Mô tả" htmlFor="cat-desc">
            <Textarea id="cat-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          <FormField label="Ảnh đại diện (URL)" htmlFor="cat-thumb">
            <Input
              id="cat-thumb"
              placeholder="https://..."
              value={thumbnailUrl}
              onChange={(e) => setThumbnailUrl(e.target.value)}
            />
          </FormField>
          <FormField label="Thứ tự hiển thị" htmlFor="cat-order">
            <Input
              id="cat-order"
              type="number"
              min={1}
              value={displayOrder}
              onChange={(e) => setDisplayOrder(Number(e.target.value) || 1)}
            />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu danh mục
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa danh mục"
        description={`Bạn có chắc muốn xóa danh mục "${deleteTarget?.name}"? Danh mục đang có khóa học sẽ không thể xóa.`}
        confirmLabel="Xóa danh mục"
      />
    </div>
  );
}
