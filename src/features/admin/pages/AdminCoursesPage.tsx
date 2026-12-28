import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import {
  BookOpen,
  Eye,
  EyeOff,
  Image as ImageIcon,
  Layers,
  Pencil,
  Plus,
  RotateCcw,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { adminService } from '@/services';
import { CourseEnrollmentsModal } from '@/features/admin/components/CourseEnrollmentsModal';
import { ThumbnailField } from '@/features/admin/components/ThumbnailField';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Textarea } from '@/shared/components/ui/Textarea';
import {
  COURSE_LEVELS,
  getCourseLevelMeta,
  type Category,
  type Course,
  type CourseLevel,
} from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';

type CourseRow = Course & {
  categoryName: string;
  chapterCount: number;
  lessonCount: number;
  enrolledCount: number;
};

type StatusFilter = '' |'published' |'draft' |'deleted';
type SortOption =
  |'newest'
  |'oldest'
  |'title_asc'
  |'title_desc'
  |'enrolled_desc'
  |'enrolled_asc';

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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('');
  const [sortBy, setSortBy] = useState<SortOption>('newest');
  const [page, setPage] = useState(1);

  // Quản lý trạng thái modal tạo/sửa khóa học
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<CourseRow | null>(null);
  const [code, setCode] = useState('');
  const [title, setTitle] = useState('');
  const [formCategoryId, setFormCategoryId] = useState('');
  const [level, setLevel] = useState<CourseLevel>('Beginner');
  const [description, setDescription] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [saving, setSaving] = useState(false);

  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<CourseRow | null>(null);
  const [deleting, setDeleting] = useState(false);
  const [enrollmentCourse, setEnrollmentCourse] = useState<CourseRow | null>(null);

  const includeDeleted = statusFilter === 'deleted';

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [crs, cats] = await Promise.all([
        adminService.getCourses({ includeDeleted }),
        adminService.getCategories(),
      ]);
      setCourses(crs);
      setCategories(cats);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.');
    } finally {
      setLoading(false);
    }
  }, [includeDeleted]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Thống kê tổng quan chỉ tính các khóa học chưa bị xóa mềm
  const activeCourses = courses.filter((c) => !c.deletedAt);
  const totalActiveCourses = activeCourses.length;
  const publishedCount = activeCourses.filter((c) => c.isPublished).length;
  const hiddenCount = activeCourses.filter((c) => !c.isPublished).length;
  const totalEnrollments = activeCourses.reduce((sum, c) => sum + c.enrolledCount, 0);

  const filtered = courses.filter((c) => {
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q || c.title.toLowerCase().includes(q) || c.code.toLowerCase().includes(q);
    const matchCat = !categoryId || c.categoryId === categoryId;
    const matchStatus =
      !statusFilter
        ? !c.deletedAt
        : statusFilter === 'deleted'
          ? Boolean(c.deletedAt)
          : !c.deletedAt && (statusFilter === 'published' ? c.isPublished : !c.isPublished);
    return matchSearch && matchCat && matchStatus;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return a.createdAt.localeCompare(b.createdAt);
      case 'title_asc':
        return a.title.localeCompare(b.title, 'vi');
      case 'title_desc':
        return b.title.localeCompare(a.title, 'vi');
      case 'enrolled_desc':
        return b.enrolledCount - a.enrolledCount;
      case 'enrolled_asc':
        return a.enrolledCount - b.enrolledCount;
      case 'newest':
      default:
        return b.createdAt.localeCompare(a.createdAt);
    }
  });

  const hasActiveFilter = Boolean(search.trim() || categoryId || statusFilter || sortBy !== 'newest');
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleResetFilters = () => {
    setSearch('');
    setCategoryId('');
    setStatusFilter('');
    setSortBy('newest');
    setPage(1);
  };

  const openCreate = () => {
    let seq = courses.length + 1;
    let nextCode = `CRS-${String(seq).padStart(3, '0')}`;
    const existingCodes = new Set(courses.map((c) => c.code.toUpperCase()));
    while (existingCodes.has(nextCode)) {
      seq += 1;
      nextCode = `CRS-${String(seq).padStart(3, '0')}`;
    }

    setEditing(null);
    setCode(nextCode);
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
    setCode(row.code);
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
    if (saving) return;
    if (!title.trim() || !formCategoryId) {
      showToast('Vui lòng nhập tên khóa học và chọn danh mục.', 'error');
      return;
    }
    setSaving(true);
    try {
      await adminService.saveCourse({
        id: editing?.id,
        categoryId: formCategoryId,
        code: editing ? editing.code : code,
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
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteCourse(deleteTarget.id);
      showToast(`Đã xóa mềm khóa học"${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa mềm khóa học thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleTogglePublish = async (row: CourseRow) => {
    if (togglingId) return;
    setTogglingId(row.id);
    try {
      await adminService.toggleCoursePublish(row.id, !row.isPublished);
      showToast(
        !row.isPublished
          ? `Đã hiển thị khóa học"${row.title}".`
          : `Đã ẩn khóa học"${row.title}".`,
'success'
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleRestore = async (row: CourseRow) => {
    try {
      await adminService.restoreCourse(row.id);
      showToast(`Đã khôi phục khóa học"${row.title}".`, 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Khôi phục khóa học thất bại.', 'error');
    }
  };

  const columns: ColumnDef<CourseRow>[] = [
    {
      key: 'title',
      header: 'Tên khóa học',
      render: (row) => (
        <div className="flex items-center gap-3 min-w-[220px]">
          {row.thumbnailUrl ? (
            <img
              src={row.thumbnailUrl}
              alt={row.title}
              className="h-10 w-16 rounded-[7px] object-cover border border-[#E5E7EB] shrink-0"
            />
          ) : (
            <div className="h-10 w-16 rounded-[7px] border border-[#E5E7EB] bg-[#F8FAFC] flex items-center justify-center text-[#94A3B8] shrink-0">
              <ImageIcon className="h-4 w-4" />
            </div>
          )}
          <div className="min-w-0">
            <p className="font-semibold text-[#0F172A] leading-snug line-clamp-2">{row.title}</p>
            <p className="text-[12px] text-[#64748B] truncate mt-0.5">
              <span>{row.code}</span> · {row.categoryName}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: 'level',
      header: 'Mức độ',
      width: '124px',
      render: (row) => {
        const meta = getCourseLevelMeta(row.level);
        return (
          <Badge tone={meta.tone} className="whitespace-nowrap">
            {meta.label}
          </Badge>
        );
      },
    },
    {
      key: 'counts',
      header: 'Cấu trúc',
      width: '140px',
      render: (row) => (
        <span className="text-[13px] text-[#475569] whitespace-nowrap tabular-nums">
          {row.chapterCount} chương • {row.lessonCount} bài
        </span>
      ),
    },
    {
      key: 'enrolledCount',
      header: 'Học viên',
      width: '96px',
      align: 'center',
      render: (row) => (
        <button
          type="button"
          onClick={() => setEnrollmentCourse(row)}
          title="Xem danh sách học viên đăng ký"
          className="inline-flex items-center gap-1.5 rounded-[6px] px-2 py-1 text-[13px] font-medium text-[#334155] hover:bg-[#F5F3FF] hover:text-[#6D28D9] transition-colors tabular-nums"
        >
          <Users className="h-3.5 w-3.5 text-[#64748B]" />
          <span>{row.enrolledCount}</span>
        </button>
      ),
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '128px',
      render: (row) =>
        row.deletedAt ? (
          <Badge tone="error">Đã xóa mềm</Badge>
        ) : row.isPublished ? (
          <Badge tone="success">Đang hiển thị</Badge>
        ) : (
          <Badge tone="neutral">Đang ẩn</Badge>
        ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      width: '286px',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          {row.deletedAt ? (
            <Button
              variant="outline"
              size="sm"
              leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={() => handleRestore(row)}
            >
              Khôi phục
            </Button>
          ) : (
            <>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Users className="h-3.5 w-3.5" />}
                onClick={() => setEnrollmentCourse(row)}
              >
                Học viên
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Layers className="h-3.5 w-3.5" />}
                onClick={() => navigate(`${ROUTES.ADMIN.CHAPTERS}?courseId=${row.id}`)}
              >
                Chương
              </Button>
              <Button
                variant="outline"
                size="sm"
                leftIcon={<Pencil className="h-3.5 w-3.5" />}
                onClick={() => openEdit(row)}
              >
                Sửa
              </Button>
              <button
                type="button"
                disabled={togglingId === row.id}
                onClick={() => handleTogglePublish(row)}
                title={row.isPublished ? 'Ẩn khóa học' : 'Hiển thị khóa học'}
                aria-label={row.isPublished ? 'Ẩn khóa học' : 'Hiển thị khóa học'}
                className="h-8 w-8 rounded-[7px] border border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F5F3FF] hover:text-[#6D28D9] hover:border-[#DDD6FE] disabled:opacity-50 inline-flex items-center justify-center transition-colors"
              >
                {row.isPublished ? (
                  <EyeOff className="h-3.5 w-3.5" />
                ) : (
                  <Eye className="h-3.5 w-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => setDeleteTarget(row)}
                title="Xóa mềm khóa học"
                aria-label="Xóa mềm khóa học"
                className="h-8 w-8 rounded-[7px] text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C] inline-flex items-center justify-center transition-colors"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </>
          )}
        </div>
      ),
    },
  ];

  const selectedCategoryName = categories.find((c) => c.id === categoryId)?.name;
  const [selectedKeys, setSelectedKeys] = useState<Set<string>>(new Set());
  const [bulkPublishing, setBulkPublishing] = useState(false);

  const handleBulkPublish = async (publish: boolean) => {
    const targets = courses.filter((c) => selectedKeys.has(c.id) && !c.deletedAt);
    if (targets.length === 0) return;
    setBulkPublishing(true);
    try {
      await Promise.all(targets.map((c) => adminService.toggleCoursePublish(c.id, publish)));
      showToast(
        `Đã ${publish ? 'công khai' : 'ẩn'} ${targets.length} khóa học.`,
        'success'
      );
      setSelectedKeys(new Set());
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thao tác hàng loạt thất bại.', 'error');
    } finally {
      setBulkPublishing(false);
    }
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý khóa học"
        description="Tạo mới, chỉnh sửa, ẩn/hiện khóa học, theo dõi học viên đăng ký và điều hướng quản lý chương học."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm khóa học
            </Button>
          </div>
        }
      />

      {/* 4 Overview Stat Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card
          padding="md"
          hoverable
          onClick={() => {
            setStatusFilter('');
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            statusFilter === '' && '!bg-[#EDE9FE] dark:!bg-[#3B2673] border-[#6D28D9] dark:border-[#A78BFA] ring-2 ring-[#6D28D9]/35 dark:ring-[#A78BFA]/35 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Tổng khóa học</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {totalActiveCourses}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <BookOpen className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setStatusFilter((prev) => (prev === 'published' ? '' : 'published'));
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            statusFilter === 'published' && '!bg-[#DCFCE7] dark:!bg-[#14532D]/70 border-[#16A34A] dark:border-[#4ADE80] ring-2 ring-[#16A34A]/35 dark:ring-[#4ADE80]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Đang hiển thị</p>
            <p className="text-[22px] font-bold text-[#15803D] tabular-nums mt-0.5">
              {publishedCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F0FDF4] text-[#15803D] flex items-center justify-center shrink-0">
            <Eye className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setStatusFilter((prev) => (prev === 'draft' ? '' : 'draft'));
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            statusFilter === 'draft' && '!bg-[#E2E8F0] dark:!bg-[#334155]/75 border-[#475569] dark:border-[#94A3B8] ring-2 ring-[#475569]/35 dark:ring-[#94A3B8]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Đang ẩn</p>
            <p className="text-[22px] font-bold text-[#475569] tabular-nums mt-0.5">
              {hiddenCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F1F5F9] text-[#64748B] flex items-center justify-center shrink-0">
            <EyeOff className="h-4 w-4" />
          </span>
        </Card>

        <Card padding="md" className="flex items-center justify-between gap-3">
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Tổng học viên</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {totalEnrollments}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Users className="h-4 w-4" />
          </span>
        </Card>
      </div>

      {/* Search, Filter & Sort Panel */}
      <div className="rounded-[10px] border border-[#E5E7EB] bg-white p-3.5 space-y-2.5">
        <div className="flex flex-col lg:flex-row gap-2.5">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Tìm theo mã hoặc tên khóa học..."
            className="flex-1"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex gap-2.5">
            <Select
              value={categoryId}
              onChange={(e) => {
                setCategoryId(e.target.value);
                setPage(1);
              }}
              placeholder="Tất cả danh mục"
              options={categories.map((c) => ({ value: c.id, label: c.name }))}
              className="lg:w-48"
              aria-label="Lọc theo danh mục"
            />
            <Select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as StatusFilter);
                setPage(1);
              }}
              placeholder="Đang hoạt động"
              options={[
                { value: 'published', label: 'Đang hiển thị' },
                { value: 'draft', label: 'Đang ẩn' },
                { value: 'deleted', label: 'Đã xóa mềm' },
              ]}
              className="lg:w-40"
              aria-label="Lọc theo trạng thái"
            />
            <Select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as SortOption);
                setPage(1);
              }}
              options={[
                { value: 'newest', label: 'Mới nhất' },
                { value: 'oldest', label: 'Cũ nhất' },
                { value: 'title_asc', label: 'Tên A → Z' },
                { value: 'title_desc', label: 'Tên Z → A' },
                { value: 'enrolled_desc', label: 'Nhiều học viên nhất' },
                { value: 'enrolled_asc', label: 'Ít học viên nhất' },
              ]}
              className="lg:w-44"
              aria-label="Sắp xếp khóa học"
            />
          </div>
        </div>

        {hasActiveFilter && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-[12.5px]">
            <span className="text-[#64748B]">
              Hiển thị <strong className="font-semibold text-[#0F172A]">{sorted.length}</strong> khóa học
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
      ) : !loading && courses.length === 0 && !hasActiveFilter ? (
        <EmptyState
          title="Chưa có khóa học nào"
          description="Hãy tạo khóa học đầu tiên để bắt đầu xây dựng chương trình học trên CodeLearn."
          action={
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm khóa học
            </Button>
          }
        />
      ) : !loading && sorted.length === 0 ? (
        <EmptyState
          title={
            selectedCategoryName && !search.trim() && !statusFilter
              ? `Danh mục"${selectedCategoryName}" chưa có khóa học nào`
              : 'Không tìm thấy khóa học phù hợp'
          }
          description={
            selectedCategoryName && !search.trim() && !statusFilter
              ? 'Bạn có thể tạo khóa học mới trong danh mục này hoặc quay lại xem toàn bộ khóa học.'
              : 'Thử thay đổi từ khóa tìm kiếm hoặc xóa các bộ lọc đang áp dụng.'
          }
          action={
            <Button variant="outline" size="sm" onClick={handleResetFilters}>
              {selectedCategoryName && !search.trim() && !statusFilter
                ? 'Xem tất cả danh mục'
                : 'Xóa bộ lọc'}
            </Button>
          }
        />
      ) : (
        <>
          {selectedKeys.size > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5 rounded-[8px] border border-[var(--color-brand)]/30 bg-[var(--color-brand-soft)] text-[13px]">
              <span className="font-medium text-[var(--color-ink)]">
                Đã chọn <strong>{selectedKeys.size}</strong> khóa học
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  loading={bulkPublishing}
                  leftIcon={<Eye className="h-3.5 w-3.5" />}
                  onClick={() => void handleBulkPublish(true)}
                >
                  Công khai hàng loạt
                </Button>
                <Button
                  variant="outline"
                  size="sm"
                  loading={bulkPublishing}
                  leftIcon={<EyeOff className="h-3.5 w-3.5" />}
                  onClick={() => void handleBulkPublish(false)}
                >
                  Ẩn hàng loạt
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  leftIcon={<X className="h-3.5 w-3.5" />}
                  onClick={() => setSelectedKeys(new Set())}
                >
                  Bỏ chọn
                </Button>
              </div>
            </div>
          )}

          <Table
            columns={columns}
            data={paged}
            rowKey={(r) => r.id}
            loading={loading}
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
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

      {/* Create / Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editing ? 'Chỉnh sửa khóa học' : 'Thêm khóa học mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <FormField label="Mã khóa học (tự sinh)" htmlFor="crs-code">
              <Input
                id="crs-code"
                value={code}
                disabled
                className="bg-[#F8FAFC] text-[#64748B] cursor-not-allowed select-none"
              />
            </FormField>
            <FormField label="Tên khóa học" htmlFor="crs-title" required className="sm:col-span-2">
              <Input id="crs-title" value={title} onChange={(e) => setTitle(e.target.value)} />
            </FormField>
          </div>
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
                  ...COURSE_LEVELS.map((item) => ({ value: item.value, label: item.label })),
                  ...(!getCourseLevelMeta(level).isStandard && level
                    ? [{ value: level, label: `${level} (Giá trị cũ)` }]
                    : []),
                ]}
              />
            </FormField>
          </div>
          <FormField label="Mô tả khóa học" htmlFor="crs-desc">
            <Textarea
              id="crs-desc"
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
            />
          </FormField>
          <ThumbnailField
            id="crs-thumb"
            label="Ảnh đại diện khóa học"
            value={thumbnailUrl}
            onChange={setThumbnailUrl}
            aspect="landscape"
          />
          <Switch
            id="crs-pub"
            checked={isPublished}
            onChange={setIsPublished}
            label="Hiển thị khóa học cho học viên"
          />
          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Lưu khóa học
            </Button>
          </div>
        </form>
      </Modal>

      {/* Soft Delete Confirmation */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa mềm khóa học"
        description={
          deleteTarget
            ? `Khóa học"${deleteTarget.title}" (${deleteTarget.chapterCount} chương, ${deleteTarget.lessonCount} bài học, ${deleteTarget.enrolledCount} học viên đăng ký) sẽ được chuyển sang trạng thái xóa mềm — ẩn khỏi học viên nhưng vẫn bảo toàn lịch sử đăng ký và tiến độ học. Bạn có thể khôi phục lại từ bộ lọc"Đã xóa mềm".`
            : ''
        }
        confirmLabel="Xác nhận xóa mềm"
      />

      <CourseEnrollmentsModal
        open={Boolean(enrollmentCourse)}
        course={enrollmentCourse}
        onClose={() => setEnrollmentCourse(null)}
        onEnrollmentChanged={() => {
          void loadData();
        }}
      />
    </div>
  );
}
