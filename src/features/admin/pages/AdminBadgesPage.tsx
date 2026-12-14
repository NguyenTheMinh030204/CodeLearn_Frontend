import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { Award, Pencil, Plus, Trash2 } from 'lucide-react';
import { adminService } from '@/services';
import { ThumbnailField } from '@/features/admin/components/ThumbnailField';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { StatCard } from '@/shared/components/data-display/StatCard';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { BadgeCriteriaType, BadgeEntity } from '@/shared/types/ai-badge.types';

type BadgeRow = BadgeEntity & { earnedCount: number };

const CRITERIA_META: Record<
  BadgeCriteriaType,
  { label: string; unit: string; tone: BadgeTone }
> = {
  SolvedCount: { label: 'Bài tập đã giải', unit: 'bài tập', tone: 'info' },
  TotalPoints: { label: 'Điểm tích lũy', unit: 'điểm', tone: 'purple' },
  LessonsCompleted: { label: 'Bài học hoàn thành', unit: 'bài học', tone: 'success' },
  CoursesCompleted: { label: 'Khóa học hoàn thành', unit: 'khóa học', tone: 'warning' },
};

const CRITERIA_OPTIONS = [
  { value: 'SolvedCount', label: 'Số bài tập đã giải (SolvedCount)' },
  { value: 'TotalPoints', label: 'Điểm tích lũy (TotalPoints)' },
  { value: 'LessonsCompleted', label: 'Số bài học hoàn thành (LessonsCompleted)' },
  { value: 'CoursesCompleted', label: 'Số khóa học hoàn thành (CoursesCompleted)' },
];

const CRITERIA_FILTER_OPTIONS = [
  { value: 'ALL', label: 'Tất cả tiêu chí' },
  ...CRITERIA_OPTIONS,
];

export function AdminBadgesPage() {
  const { showToast } = useToast();
  const [badges, setBadges] = useState<BadgeRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [criteriaFilter, setCriteriaFilter] = useState<'ALL' | BadgeCriteriaType>('ALL');
  const [page, setPage] = useState(1);
  const PAGE_SIZE = 10;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<BadgeRow | null>(null);
  const [code, setCode] = useState('');
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [iconUrl, setIconUrl] = useState('');
  const [criteriaType, setCriteriaType] = useState<BadgeCriteriaType>('SolvedCount');
  const [criteriaThreshold, setCriteriaThreshold] = useState(1);
  const [saving, setSaving] = useState(false);

  const [deleting, setDeleting] = useState<BadgeRow | null>(null);
  const [deleteLoading, setDeleteLoading] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      setBadges(await adminService.getBadges());
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách huy hiệu.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, []);

  const filteredBadges = useMemo(() => {
    const q = search.trim().toLowerCase();
    return badges.filter((item) => {
      if (criteriaFilter !== 'ALL' && item.criteriaType !== criteriaFilter) return false;
      if (!q) return true;
      return (
        item.code.toLowerCase().includes(q) ||
        item.name.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q)
      );
    });
  }, [badges, search, criteriaFilter]);

  const totalEarned = useMemo(
    () => badges.reduce((sum, item) => sum + item.earnedCount, 0),
    [badges]
  );

  const usedCriteriaCount = useMemo(
    () => new Set(badges.map((item) => item.criteriaType)).size,
    [badges]
  );

  const openCreate = () => {
    setEditing(null);
    setCode('');
    setName('');
    setDescription('');
    setIconUrl('');
    setCriteriaType('SolvedCount');
    setCriteriaThreshold(1);
    setModalOpen(true);
  };

  const openEdit = (row: BadgeRow) => {
    setEditing(row);
    setCode(row.code);
    setName(row.name);
    setDescription(row.description);
    setIconUrl(row.iconUrl ?? '');
    setCriteriaType(row.criteriaType);
    setCriteriaThreshold(row.criteriaThreshold);
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (!code.trim() || !name.trim()) {
      showToast('Vui lòng nhập đầy đủ mã và tên huy hiệu.', 'error');
      return;
    }
    if (!Number.isInteger(criteriaThreshold) || criteriaThreshold < 1) {
      showToast('Ngưỡng đạt được phải là số nguyên lớn hơn hoặc bằng 1.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveBadge({
        id: editing?.id,
        code,
        name,
        description,
        iconUrl: iconUrl || null,
        criteriaType,
        criteriaThreshold,
      });
      showToast(editing ? 'Đã cập nhật huy hiệu.' : 'Đã thêm huy hiệu mới.', 'success');
      setModalOpen(false);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu huy hiệu thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleting) return;
    setDeleteLoading(true);
    try {
      await adminService.deleteBadge(deleting.id);
      showToast(`Đã xóa huy hiệu "${deleting.name}".`, 'success');
      setDeleting(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa huy hiệu thất bại.', 'error');
    } finally {
      setDeleteLoading(false);
    }
  };

  const columns: ColumnDef<BadgeRow>[] = [
    {
      key: 'code',
      header: 'Mã huy hiệu',
      render: (row) => <span className="text-[13px] font-medium">{row.code}</span>,
    },
    {
      key: 'name',
      header: 'Huy hiệu',
      render: (row) => (
        <div className="flex items-start gap-2.5 min-w-0">
          {row.iconUrl ? (
            <img
              src={row.iconUrl}
              alt={row.name}
              className="h-8 w-8 rounded-[8px] object-cover border border-[#E5E1EF] shrink-0 mt-0.5"
            />
          ) : (
            <div className="h-8 w-8 rounded-[8px] border border-[#E5E1EF] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0 mt-0.5">
              <Award className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <p className="font-medium text-[#0A0A0A] truncate">{row.name}</p>
            <p className="text-[12px] text-[#5A5A5C] line-clamp-1">{row.description || '—'}</p>
          </div>
        </div>
      ),
    },
    {
      key: 'criteria',
      header: 'Tiêu chí mở khóa',
      render: (row) => {
        const meta = CRITERIA_META[row.criteriaType];
        return <Badge tone={meta.tone}>{meta.label}</Badge>;
      },
    },
    {
      key: 'threshold',
      header: 'Ngưỡng đạt',
      align: 'right',
      render: (row) => (
        <span className="text-[13px] text-[#0A0A0A]">
          {row.criteriaThreshold} {CRITERIA_META[row.criteriaType].unit}
        </span>
      ),
    },
    {
      key: 'earnedCount',
      header: 'Đã đạt',
      align: 'right',
      render: (row) => (
        <span className="text-[13px] text-[#5A5A5C]">{row.earnedCount} học viên</span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => openEdit(row)}
          >
            Sửa
          </Button>
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setDeleting(row)}
          >
            Xóa
          </Button>
        </div>
      ),
    },
  ];

  useEffect(() => {
    setPage(1);
  }, [search, criteriaFilter]);

  const totalBadgePages = Math.max(1, Math.ceil(filteredBadges.length / PAGE_SIZE));
  const safeBadgePage = Math.min(page, totalBadgePages);
  const pagedBadges = filteredBadges.slice((safeBadgePage - 1) * PAGE_SIZE, safeBadgePage * PAGE_SIZE);

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý thành tích & huy hiệu"
        description="Thiết lập danh mục huy hiệu, tiêu chí mở khóa và ngưỡng đạt được hiển thị trên trang Thành tích của học viên."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm huy hiệu
            </Button>
          </div>
        }
      />

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard
          label="Tổng số huy hiệu"
          value={badges.length}
          icon={<Award className="h-4 w-4" />}
          accent
        />
        <StatCard
          label="Lượt học viên mở khóa"
          value={totalEarned}
          subtext="Tính trên các huy hiệu hiện có"
        />
        <StatCard
          label="Nhóm tiêu chí đang dùng"
          value={`${usedCriteriaCount}/4`}
          subtext="Bài tập, điểm, bài học, khóa học"
        />
      </div>

      <FilterBar>
        <SearchInput
          value={search}
          onChange={setSearch}
          placeholder="Tìm theo mã, tên hoặc mô tả huy hiệu..."
          className="md:w-80"
        />
        <Select
          value={criteriaFilter}
          onChange={(e) => setCriteriaFilter(e.target.value as 'ALL' | BadgeCriteriaType)}
          options={CRITERIA_FILTER_OPTIONS}
          className="md:w-72"
          aria-label="Lọc theo tiêu chí mở khóa"
        />
      </FilterBar>

      {error ? (
        <ErrorState message={error} onRetry={loadData} />
      ) : (
        <>
          <Table
            columns={columns}
            data={pagedBadges}
            rowKey={(r) => r.id}
            loading={loading}
            emptyTitle="Chưa có huy hiệu nào khớp điều kiện lọc."
          />
          <Pagination
            page={safeBadgePage}
            totalPages={totalBadgePages}
            totalItems={filteredBadges.length}
            pageSize={PAGE_SIZE}
            onPageChange={setPage}
          />
        </>
      )}

      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Chỉnh sửa huy hiệu' : 'Thêm huy hiệu mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Mã huy hiệu" htmlFor="badge-code" required>
              <Input
                id="badge-code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                placeholder="SOLVER_20"
                
              />
            </FormField>
            <FormField label="Tên huy hiệu" htmlFor="badge-name" required>
              <Input
                id="badge-name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Vượt thử thách"
              />
            </FormField>
          </div>

          <FormField label="Mô tả điều kiện" htmlFor="badge-desc">
            <Textarea
              id="badge-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Giải thành công 20 bài tập lập trình khác nhau."
            />
          </FormField>

          <ThumbnailField
            id="badge-icon"
            label="Icon / Ảnh đại diện huy hiệu"
            value={iconUrl}
            onChange={setIconUrl}
            aspect="square"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <FormField label="Loại tiêu chí" htmlFor="badge-criteria" required>
              <Select
                id="badge-criteria"
                value={criteriaType}
                onChange={(e) => setCriteriaType(e.target.value as BadgeCriteriaType)}
                options={CRITERIA_OPTIONS}
              />
            </FormField>
            <FormField
              label={`Ngưỡng đạt (${CRITERIA_META[criteriaType].unit})`}
              htmlFor="badge-threshold"
              required
            >
              <Input
                id="badge-threshold"
                type="number"
                min={1}
                step={1}
                value={criteriaThreshold}
                onChange={(e) => setCriteriaThreshold(Number(e.target.value) || 0)}
              />
            </FormField>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => setModalOpen(false)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu huy hiệu
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deleting)}
        onClose={() => setDeleting(null)}
        onConfirm={handleConfirmDelete}
        loading={deleteLoading}
        title="Xóa huy hiệu"
        description={
          deleting
            ? deleting.earnedCount > 0
              ? `Huy hiệu "${deleting.name}" hiện đã có ${deleting.earnedCount} học viên đạt được. Bạn có chắc chắn muốn xóa huy hiệu này khỏi hệ thống?`
              : `Bạn có chắc chắn muốn xóa huy hiệu "${deleting.name}"?`
            : ''
        }
        confirmLabel="Xóa huy hiệu"
      />
    </div>
  );
}
