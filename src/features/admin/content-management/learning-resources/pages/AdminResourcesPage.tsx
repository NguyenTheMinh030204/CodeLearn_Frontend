import { useEffect, useState, type FormEvent } from 'react';
import { ExternalLink, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { Select } from '@/shared/components/ui/Select';
import type { LearningResource, LearningResourceType, Lesson } from '@/shared/types/learning.types';
import { formatFileSize } from '@/shared/utils/format';

type ResourceRow = LearningResource & { lessonTitle: string };

export function AdminResourcesPage() {
  const { showToast } = useToast();
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceRow | null>(null);
  const [lessonId, setLessonId] = useState('');
  const [title, setTitle] = useState('');
  const [resourceType, setResourceType] = useState<LearningResourceType>('Link');
  const [url, setUrl] = useState('');
  const [saving, setSaving] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<ResourceRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [resList, lesList] = await Promise.all([
        adminService.getResources(),
        adminService.getLessons(),
      ]);
      setResources(resList);
      setLessons(lesList);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải tài nguyên học tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setLessonId(lessons[0]?.id ?? '');
    setTitle('');
    setResourceType('Link');
    setUrl('');
    setModalOpen(true);
  };

  const openEdit = (row: ResourceRow) => {
    setEditing(row);
    setLessonId(row.lessonId);
    setTitle(row.title);
    setResourceType(row.resourceType);
    setUrl(row.url);
    setModalOpen(true);
  };

  const isValidUrl = (val: string) => {
    try {
      const parsed = new URL(val);
      return parsed.protocol === 'http:' || parsed.protocol === 'https:';
    } catch {
      return false;
    }
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!lessonId || !title.trim() || !isValidUrl(url.trim())) {
      showToast('Vui lòng nhập tên tài nguyên và URL hợp lệ (http/https).', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveResource({
        id: editing?.id,
        lessonId,
        title,
        resourceType,
        url,
        fileSizeBytes: editing?.fileSizeBytes ?? null,
      });
      showToast(editing ? 'Đã cập nhật tài nguyên.' : 'Đã thêm tài nguyên mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu tài nguyên thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteResource(deleteTarget.id);
      showToast('Đã xóa tài nguyên.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa tài nguyên thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<ResourceRow>[] = [
    {
      key: 'title',
      header: 'Tên tài nguyên',
      render: (row) => (
        <div>
          <p className="font-medium text-[#0A0A0A]">{row.title}</p>
          <p className="text-[12px] text-[#888888] truncate max-w-md">{row.lessonTitle}</p>
        </div>
      ),
    },
    {
      key: 'type',
      header: 'Loại',
      render: (row) => <Badge tone="neutral">{row.resourceType}</Badge>,
    },
    {
      key: 'size',
      header: 'Kích thước',
      render: (row) => <span className="text-[13px] text-[#5A5A5C]">{formatFileSize(row.fileSizeBytes)}</span>,
    },
    {
      key: 'url',
      header: 'Liên kết',
      render: (row) => (
        <a
          href={row.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-[13px] text-[#3772CF] hover:underline"
        >
          <span>Mở</span>
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5">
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
        title="Quản lý tài nguyên học tập"
        description="Quản lý tài liệu, slide, mã nguồn mẫu và liên kết đính kèm theo từng bài học."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
            Thêm tài nguyên
          </Button>
        }
      />

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <Table columns={columns} data={resources} rowKey={(r) => r.id} loading={loading} />
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa tài nguyên' : 'Thêm tài nguyên mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField label="Bài học liên kết" htmlFor="res-lesson" required>
            <Select
              id="res-lesson"
              value={lessonId}
              onChange={(e) => setLessonId(e.target.value)}
              options={lessons.slice(0, 40).map((l) => ({ value: l.id, label: l.title }))}
            />
          </FormField>
          <FormField label="Tên tài nguyên" htmlFor="res-title" required>
            <Input id="res-title" value={title} onChange={(e) => setTitle(e.target.value)} />
          </FormField>
          <FormField label="Loại tài nguyên" htmlFor="res-type" required>
            <Select
              id="res-type"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value as LearningResourceType)}
              options={[
                { value: 'Link', label: 'Liên kết ngoài (Link)' },
                { value: 'Slide', label: 'Slide bài giảng' },
                { value: 'File', label: 'Tệp tài liệu (File)' },
                { value: 'SourceCode', label: 'Mã nguồn mẫu (SourceCode)' },
              ]}
            />
          </FormField>
          <FormField label="URL tài nguyên" htmlFor="res-url" required>
            <Input id="res-url" value={url} onChange={(e) => setUrl(e.target.value)} placeholder="https://..." />
          </FormField>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu tài nguyên
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa tài nguyên"
        description={`Bạn có chắc muốn xóa tài nguyên "${deleteTarget?.title}"?`}
        confirmLabel="Xóa tài nguyên"
      />
    </div>
  );
}
