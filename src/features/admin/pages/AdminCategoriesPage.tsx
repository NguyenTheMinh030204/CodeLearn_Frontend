import { useEffect, useState, type FormEvent } from 'react';
import { Pencil } from 'lucide-react';
import { adminService } from '@/services';
import { ThumbnailField } from '@/features/admin/components/ThumbnailField';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { Category, CategoryCode } from '@/shared/types/learning.types';

type CategoryRow = Category & { courseCount: number };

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
    if (!editing) return;
    if (!name.trim()) {
      showToast('Tên danh mục không được để trống.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveCategory({
        id: editing.id,
        name,
        description,
        thumbnailUrl: thumbnailUrl || null,
        displayOrder,
      });
      showToast('Đã cập nhật danh mục.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu danh mục thất bại.', 'error');
    } finally {
      setSaving(false);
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
            <div className="h-8 w-8 rounded-[6px] border border-[#EDEDED] bg-[#F8FAFC] flex items-center justify-center text-[11px] font-mono text-[#64748B] shrink-0">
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
        <Button variant="outline" size="sm" leftIcon={<Pencil className="h-3.5 w-3.5" />} onClick={() => openEdit(row)}>
          Sửa
        </Button>
      ),
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý danh mục"
        description="Quản lý 7 danh mục môn học cố định theo chuẩn nghiệp vụ (BR-15): chỉnh sửa tên, mô tả, ảnh đại diện và thứ tự hiển thị."
      />

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <Table columns={columns} data={items} rowKey={(r) => r.id} loading={loading} />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Chỉnh sửa danh mục"
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Mã danh mục" htmlFor="cat-code">
            <Input id="cat-code" value={code} disabled className="font-mono" />
          </FormField>
          <FormField label="Tên danh mục" htmlFor="cat-name" required>
            <Input id="cat-name" value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Mô tả" htmlFor="cat-desc">
            <Textarea id="cat-desc" rows={3} value={description} onChange={(e) => setDescription(e.target.value)} />
          </FormField>
          <ThumbnailField
            id="cat-thumb"
            label="Ảnh đại diện danh mục"
            value={thumbnailUrl}
            onChange={setThumbnailUrl}
            aspect="square"
          />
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
    </div>
  );
}
