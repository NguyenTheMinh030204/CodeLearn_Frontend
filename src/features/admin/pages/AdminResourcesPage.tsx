import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ExternalLink,
  Eye,
  FileCode2,
  FileText,
  FolderOpen,
  Link2,
  Pencil,
  Plus,
  Presentation,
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
import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import type {
  LearningResource,
  LearningResourceType,
  Lesson,
} from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';
import { formatDate, formatDateTime, formatFileSize } from '@/shared/utils/format';

type ResourceRow = LearningResource & { lessonTitle: string };
type LessonOption = Lesson & { chapterTitle: string; courseTitle: string };
type ResourceSortOption = 'newest' |'oldest' |'title_asc' |'title_desc';

interface ResourceFormErrors {
  lessonId?: string;
  title?: string;
  url?: string;
  fileSizeKb?: string;
}

const PAGE_SIZE = 12;

const RESOURCE_TYPE_META: Record<
  LearningResourceType,
  {
    label: string;
    shortLabel: string;
    tone: BadgeTone;
    icon: typeof FileText;
    urlLabel: string;
    urlPlaceholder: string;
    urlHint: string;
    supportsSize: boolean;
  }
> = {
  Link: {
    label: 'Liên kết ngoài (Link)',
    shortLabel: 'Link',
    tone: 'neutral',
    icon: Link2,
    urlLabel: 'URL liên kết ngoài',
    urlPlaceholder: 'https://developer.mozilla.org/...',
    urlHint: 'Đường dẫn trang tài liệu tham khảo bên ngoài (http/https).',
    supportsSize: false,
  },
  Slide: {
    label: 'Slide bài giảng (Slide)',
    shortLabel: 'Slide',
    tone: 'purple',
    icon: Presentation,
    urlLabel: 'URL Slide bài giảng',
    urlPlaceholder: 'https://.../slide-bai-giang.pdf',
    urlHint: 'Đường dẫn Google Slides, Canva hoặc tệp PDF trình chiếu (http/https).',
    supportsSize: true,
  },
  File: {
    label: 'Tệp tài liệu (File)',
    shortLabel: 'File',
    tone: 'info',
    icon: FileText,
    urlLabel: 'URL tệp tài liệu',
    urlPlaceholder: 'https://.../tai-lieu-tham-khao.pdf',
    urlHint: 'Đường dẫn tải hoặc xem trực tiếp tệp tài liệu (PDF, DOCX, ZIP...).',
    supportsSize: true,
  },
  SourceCode: {
    label: 'Mã nguồn mẫu (SourceCode)',
    shortLabel: 'Source Code',
    tone: 'success',
    icon: FileCode2,
    urlLabel: 'URL mã nguồn mẫu',
    urlPlaceholder: 'https://github.com/...',
    urlHint: 'Đường dẫn GitHub repository, Gist hoặc tệp nén mã nguồn mẫu.',
    supportsSize: true,
  },
};

function isValidHttpUrl(val: string): boolean {
  try {
    const parsed = new URL(val);
    return parsed.protocol === 'http: ' || parsed.protocol === 'https: ';
  } catch {
    return false;
  }
}

function extractDomain(val: string): string | null {
  try {
    return new URL(val).hostname.replace(/^www\./, '');
  } catch {
    return null;
  }
}

export function AdminResourcesPage() {
  const { showToast } = useToast();
  const [resources, setResources] = useState<ResourceRow[]>([]);
  const [lessons, setLessons] = useState<LessonOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [search, setSearch] = useState('');
  const [lessonFilter, setLessonFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState<LearningResourceType |''>('');
  const [sortBy, setSortBy] = useState<ResourceSortOption>('newest');
  const [page, setPage] = useState(1);

  // Create / Edit Modal state
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<ResourceRow | null>(null);
  const [lessonId, setLessonId] = useState('');
  const [title, setTitle] = useState('');
  const [resourceType, setResourceType] = useState<LearningResourceType>('Link');
  const [url, setUrl] = useState('');
  const [fileSizeKb, setFileSizeKb] = useState('');
  const [fieldErrors, setFieldErrors] = useState<ResourceFormErrors>({});
  const [saving, setSaving] = useState(false);

  // Preview & Delete state
  const [previewTarget, setPreviewTarget] = useState<ResourceRow | null>(null);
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

  const lessonById = useMemo(
    () => new Map(lessons.map((l) => [l.id, l])),
    [lessons]
  );

  // Overview stats
  const totalCount = resources.length;
  const fileCount = resources.filter((r) => r.resourceType === 'File').length;
  const slideCount = resources.filter((r) => r.resourceType === 'Slide').length;
  const linkCount = resources.filter((r) => r.resourceType === 'Link').length;

  const filtered = resources.filter((r) => {
    const lesson = lessonById.get(r.lessonId);
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      r.title.toLowerCase().includes(q) ||
      r.lessonTitle.toLowerCase().includes(q) ||
      (lesson?.chapterTitle ?? '').toLowerCase().includes(q) ||
      (lesson?.courseTitle ?? '').toLowerCase().includes(q);
    const matchLesson = !lessonFilter || r.lessonId === lessonFilter;
    const matchType = !typeFilter || r.resourceType === typeFilter;
    return matchSearch && matchLesson && matchType;
  });

  const sorted = [...filtered].sort((a, b) => {
    switch (sortBy) {
      case 'oldest':
        return a.createdAt.localeCompare(b.createdAt);
      case 'title_asc':
        return a.title.localeCompare(b.title, 'vi');
      case 'title_desc':
        return b.title.localeCompare(a.title, 'vi');
      case 'newest':
      default:
        return b.createdAt.localeCompare(a.createdAt);
    }
  });

  const hasActiveFilter = Boolean(
    search.trim() || lessonFilter || typeFilter || sortBy !== 'newest'
  );
  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedLesson = lessonFilter ? lessonById.get(lessonFilter) : undefined;

  const handleResetFilters = () => {
    setSearch('');
    setLessonFilter('');
    setTypeFilter('');
    setSortBy('newest');
    setPage(1);
  };

  const openCreate = () => {
    setEditing(null);
    setLessonId(lessonFilter || lessons[0]?.id || '');
    setTitle('');
    setResourceType('Link');
    setUrl('');
    setFileSizeKb('');
    setFieldErrors({});
    setModalOpen(true);
  };

  const openEdit = (row: ResourceRow) => {
    setEditing(row);
    setLessonId(row.lessonId);
    setTitle(row.title);
    setResourceType(row.resourceType);
    setUrl(row.url);
    setFileSizeKb(
      row.fileSizeBytes != null && row.fileSizeBytes > 0
        ? String(Math.round(row.fileSizeBytes / 1024))
        : ''
    );
    setFieldErrors({});
    setModalOpen(true);
  };

  const handleSave = async (e: FormEvent) => {
    e.preventDefault();
    if (saving) return;

    const nextErrors: ResourceFormErrors = {};
    if (!lessonId) nextErrors.lessonId = 'Vui lòng chọn bài học liên kết.';
    if (!title.trim()) nextErrors.title = 'Tên tài nguyên không được để trống.';
    if (!url.trim() || !isValidHttpUrl(url.trim())) {
      nextErrors.url = 'Vui lòng nhập URL hợp lệ bắt đầu bằng http:// hoặc https://.';
    }

    const typeMeta = RESOURCE_TYPE_META[resourceType];
    let parsedBytes: number | null = null;
    if (typeMeta.supportsSize && fileSizeKb.trim() !== '') {
      const kbNum = Number(fileSizeKb);
      if (!Number.isFinite(kbNum) || kbNum < 0) {
        nextErrors.fileSizeKb = 'Dung lượng phải là số không âm (đơn vị KB).';
      } else {
        parsedBytes = Math.round(kbNum * 1024);
      }
    }

    if (Object.keys(nextErrors).length > 0) {
      setFieldErrors(nextErrors);
      return;
    }

    setFieldErrors({});
    setSaving(true);
    try {
      await adminService.saveResource({
        id: editing?.id,
        lessonId,
        title: title.trim(),
        resourceType,
        url: url.trim(),
        fileSizeBytes: typeMeta.supportsSize ? parsedBytes : null,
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
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteResource(deleteTarget.id);
      showToast(`Đã xóa tài nguyên"${deleteTarget.title}".`, 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa tài nguyên thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const activeTypeMeta = RESOURCE_TYPE_META[resourceType];

  const columns: ColumnDef<ResourceRow>[] = [
    {
      key: 'title',
      header: 'Tên tài nguyên',
      render: (row) => {
        const meta = RESOURCE_TYPE_META[row.resourceType] ?? RESOURCE_TYPE_META.Link;
        const Icon = meta.icon;
        const domain = extractDomain(row.url);
        return (
          <div className="flex items-center gap-3 min-w-[200px]">
            <span className="h-8 w-8 rounded-[7px] border border-[#E5E7EB] bg-[#F8FAFC] text-[#475569] flex items-center justify-center shrink-0">
              <Icon className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="font-semibold text-[#0F172A] truncate max-w-xs" title={row.title}>
                {row.title}
              </p>
              {domain && (
                <p className="text-[11.5px] text-[#64748B] truncate max-w-xs">{domain}</p>
              )}
            </div>
          </div>
        );
      },
    },
    {
      key: 'lesson',
      header: 'Bài học',
      render: (row) => {
        const lesson = lessonById.get(row.lessonId);
        return (
          <div className="min-w-[160px]">
            <p
              className="text-[13px] font-medium text-[#334155] truncate max-w-xs"
              title={row.lessonTitle}
            >
              {row.lessonTitle}
            </p>
            {lesson && (
              <p
                className="text-[11.5px] text-[#64748B] truncate max-w-xs"
                title={`${lesson.courseTitle} · ${lesson.chapterTitle}`}
              >
                {lesson.courseTitle} · {lesson.chapterTitle}
              </p>
            )}
          </div>
        );
      },
    },
    {
      key: 'type',
      header: 'Loại',
      width: '120px',
      render: (row) => {
        const meta = RESOURCE_TYPE_META[row.resourceType] ?? RESOURCE_TYPE_META.Link;
        return <Badge tone={meta.tone}>{meta.shortLabel}</Badge>;
      },
    },
    {
      key: 'size',
      header: 'Kích thước',
      width: '104px',
      align: 'center',
      render: (row) => (
        <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
          {row.resourceType === 'Link' ? '—' : formatFileSize(row.fileSizeBytes)}
        </span>
      ),
    },
    {
      key: 'url',
      header: 'Liên kết',
      width: '92px',
      render: (row) =>
        isValidHttpUrl(row.url) ? (
          <a
            href={row.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-[#6D28D9] hover:text-[#5B21B6] hover:underline whitespace-nowrap"
          >
            <span>Mở</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        ) : (
          <span className="text-[12px] text-[#94A3B8]">—</span>
        ),
    },
    {
      key: 'createdAt',
      header: 'Ngày tạo',
      width: '110px',
      render: (row) => (
        <span className="text-[12.5px] text-[#64748B] tabular-nums whitespace-nowrap">
          {formatDate(row.createdAt)}
        </span>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '176px',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <button
            type="button"
            onClick={() => setPreviewTarget(row)}
            title="Xem chi tiết tài nguyên"
            aria-label="Xem chi tiết tài nguyên"
            className="h-8 w-8 rounded-[7px] border border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F5F3FF] hover:text-[#6D28D9] hover:border-[#DDD6FE] inline-flex items-center justify-center transition-colors"
          >
            <Eye className="h-3.5 w-3.5" />
          </button>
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
            onClick={() => setDeleteTarget(row)}
            title="Xóa tài nguyên"
            aria-label="Xóa tài nguyên"
            className="h-8 w-8 rounded-[7px] text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C] inline-flex items-center justify-center transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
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

      {/* 4 Compact Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card
          padding="md"
          hoverable
          onClick={() => {
            setTypeFilter('');
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            typeFilter === '' && 'ring-2 ring-[#6D28D9]/25 border-[#6D28D9]'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Tổng tài nguyên</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">{totalCount}</p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <FolderOpen className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setTypeFilter((prev) => (prev === 'File' ? '' : 'File'));
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            typeFilter === 'File' && 'ring-2 ring-[#0EA5E9]/25 border-[#0EA5E9]'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Tài liệu / File</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">{fileCount}</p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center shrink-0">
            <FileText className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setTypeFilter((prev) => (prev === 'Slide' ? '' : 'Slide'));
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            typeFilter === 'Slide' && 'ring-2 ring-[#6D28D9]/25 border-[#6D28D9]'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Slide bài giảng</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">{slideCount}</p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F5F3FF] text-[#6D28D9] flex items-center justify-center shrink-0">
            <Presentation className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            setTypeFilter((prev) => (prev === 'Link' ? '' : 'Link'));
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            typeFilter === 'Link' && 'ring-2 ring-[#64748B]/25 border-[#64748B]'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Liên kết ngoài</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">{linkCount}</p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F1F5F9] text-[#475569] flex items-center justify-center shrink-0">
            <Link2 className="h-4 w-4" />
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
            placeholder="Tìm theo tên tài nguyên hoặc bài học..."
            className="flex-1"
          />
          <div className="grid grid-cols-1 sm:grid-cols-3 lg:flex gap-2.5">
            <Select
              value={lessonFilter}
              onChange={(e) => {
                setLessonFilter(e.target.value);
                setPage(1);
              }}
              placeholder="Tất cả bài học"
              options={lessons.map((l) => ({
                value: l.id,
                label: `${l.title} (${l.courseTitle})`,
              }))}
              className="lg:w-60"
              aria-label="Lọc theo bài học"
            />
            <Select
              value={typeFilter}
              onChange={(e) => {
                setTypeFilter(e.target.value as LearningResourceType |'');
                setPage(1);
              }}
              placeholder="Tất cả loại tài nguyên"
              options={[
                { value: 'File', label: 'File' },
                { value: 'Slide', label: 'Slide' },
                { value: 'Link', label: 'Link' },
                { value: 'SourceCode', label: 'Source Code' },
              ]}
              className="lg:w-44"
              aria-label="Lọc theo loại tài nguyên"
            />
            <Select
              value={sortBy}
              onChange={(e) => {
                setSortBy(e.target.value as ResourceSortOption);
                setPage(1);
              }}
              options={[
                { value: 'newest', label: 'Mới nhất' },
                { value: 'oldest', label: 'Cũ nhất' },
                { value: 'title_asc', label: 'Tên A → Z' },
                { value: 'title_desc', label: 'Tên Z → A' },
              ]}
              className="lg:w-40"
              aria-label="Sắp xếp tài nguyên"
            />
          </div>
        </div>

        {hasActiveFilter && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-[12.5px]">
            <span className="text-[#64748B]">
              Hiển thị <strong className="font-semibold text-[#0F172A]">{sorted.length}</strong> tài nguyên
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
      ) : !loading && resources.length === 0 ? (
        <EmptyState
          title="Chưa có tài nguyên học tập"
          description="Hãy thêm tài nguyên đầu tiên để bổ sung tài liệu, slide hoặc mã nguồn mẫu cho các bài học."
          action={
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreate}>
              Thêm tài nguyên
            </Button>
          }
        />
      ) : !loading && sorted.length === 0 ? (
        <EmptyState
          title={
            selectedLesson && !search.trim() && !typeFilter
              ? `Bài học"${selectedLesson.title}" chưa có tài nguyên nào`
              : 'Không tìm thấy tài nguyên phù hợp'
          }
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

      {/* Shared Create / Edit Resource Modal (Type-Aware Form) */}
      <Modal
        open={modalOpen}
        onClose={() => {
          if (!saving) setModalOpen(false);
        }}
        title={editing ? 'Chỉnh sửa tài nguyên' : 'Thêm tài nguyên mới'}
      >
        <form onSubmit={handleSave} className="space-y-4">
          <FormField
            label="Bài học liên kết"
            htmlFor="res-lesson"
            required
            error={fieldErrors.lessonId}
          >
            <Select
              id="res-lesson"
              value={lessonId}
              onChange={(e) => {
                setLessonId(e.target.value);
                if (fieldErrors.lessonId) setFieldErrors((p) => ({ ...p, lessonId: undefined }));
              }}
              placeholder={lessons.length === 0 ? 'Chưa có bài học nào' : 'Chọn bài học...'}
              options={lessons.map((l) => ({
                value: l.id,
                label: `${l.title} (${l.courseTitle} — ${l.chapterTitle})`,
              }))}
            />
          </FormField>

          <FormField
            label="Tên tài nguyên"
            htmlFor="res-title"
            required
            error={fieldErrors.title}
          >
            <Input
              id="res-title"
              value={title}
              onChange={(e) => {
                setTitle(e.target.value);
                if (fieldErrors.title) setFieldErrors((p) => ({ ...p, title: undefined }));
              }}
              placeholder="VD: Slide tổng hợp Big-O, Source code mẫu..."
            />
          </FormField>

          <FormField label="Loại tài nguyên" htmlFor="res-type" required>
            <Select
              id="res-type"
              value={resourceType}
              onChange={(e) => setResourceType(e.target.value as LearningResourceType)}
              options={[
                { value: 'Link', label: RESOURCE_TYPE_META.Link.label },
                { value: 'Slide', label: RESOURCE_TYPE_META.Slide.label },
                { value: 'File', label: RESOURCE_TYPE_META.File.label },
                { value: 'SourceCode', label: RESOURCE_TYPE_META.SourceCode.label },
              ]}
            />
          </FormField>

          <FormField
            label={activeTypeMeta.urlLabel}
            htmlFor="res-url"
            required
            hint={activeTypeMeta.urlHint}
            error={fieldErrors.url}
          >
            <Input
              id="res-url"
              value={url}
              onChange={(e) => {
                setUrl(e.target.value);
                if (fieldErrors.url) setFieldErrors((p) => ({ ...p, url: undefined }));
              }}
              placeholder={activeTypeMeta.urlPlaceholder}
            />
          </FormField>

          {activeTypeMeta.supportsSize && (
            <FormField
              label="Dung lượng tệp (KB — tùy chọn)"
              htmlFor="res-size"
              hint="Nhập dung lượng ước tính tính bằng KB nếu có (VD: 2048 cho 2 MB)."
              error={fieldErrors.fileSizeKb}
            >
              <Input
                id="res-size"
                type="number"
                min={0}
                value={fileSizeKb}
                onChange={(e) => {
                  setFileSizeKb(e.target.value);
                  if (fieldErrors.fileSizeKb) {
                    setFieldErrors((p) => ({ ...p, fileSizeKb: undefined }));
                  }
                }}
                placeholder="VD: 1024"
              />
            </FormField>
          )}

          <div className="flex justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
            <Button variant="outline" onClick={() => setModalOpen(false)} disabled={saving}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              {editing ? 'Cập nhật tài nguyên' : 'Lưu tài nguyên'}
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quick Resource Preview Modal */}
      <Modal
        open={Boolean(previewTarget)}
        onClose={() => setPreviewTarget(null)}
        title="Chi tiết tài nguyên học tập"
        size="md"
      >
        {previewTarget && (
          <div className="space-y-4 text-[13.5px]">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={RESOURCE_TYPE_META[previewTarget.resourceType].tone}>
                  {RESOURCE_TYPE_META[previewTarget.resourceType].shortLabel}
                </Badge>
                {previewTarget.resourceType !== 'Link' && previewTarget.fileSizeBytes != null && (
                  <span className="text-[12px] text-[#64748B]">
                    {formatFileSize(previewTarget.fileSizeBytes)}
                  </span>
                )}
              </div>
              <h3 className="text-[17px] font-semibold text-[#0F172A]">{previewTarget.title}</h3>
            </div>

            <dl className="divide-y divide-[#F1F5F9] rounded-[8px] border border-[#E5E7EB] bg-[#FAFAFC] px-4">
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#64748B]">Bài học liên kết</dt>
                <dd className="font-medium text-[#0F172A] text-right">{previewTarget.lessonTitle}</dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#64748B]">Tên miền</dt>
                <dd className="text-[12.5px] text-[#334155]">
                  {extractDomain(previewTarget.url) ?? '—'}
                </dd>
              </div>
              <div className="py-2.5 flex items-center justify-between gap-3">
                <dt className="text-[#64748B]">Ngày tạo</dt>
                <dd className="text-[#334155]">{formatDateTime(previewTarget.createdAt)}</dd>
              </div>
            </dl>

            <div className="space-y-1">
              <span className="text-[12px] font-medium text-[#64748B]">Đường dẫn tài nguyên</span>
              <div className="rounded-[7px] border border-[#E5E7EB] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#334155] break-all">
                {previewTarget.url}
              </div>
            </div>

            <div className="flex items-center justify-end gap-2 pt-2 border-t border-[#F1F5F9]">
              <Button variant="outline" size="sm" onClick={() => setPreviewTarget(null)}>
                Đóng
              </Button>
              {isValidHttpUrl(previewTarget.url) && (
                <a
                  href={previewTarget.url}
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  <Button size="sm" rightIcon={<ExternalLink className="h-3.5 w-3.5" />}>
                    Mở trong tab mới
                  </Button>
                </a>
              )}
            </div>
          </div>
        )}
      </Modal>

      {/* Safe Delete Confirmation Dialog */}
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa tài nguyên"
        description={
          deleteTarget
            ? `Bạn có chắc chắn muốn xóa tài nguyên"${deleteTarget.title}" (${RESOURCE_TYPE_META[deleteTarget.resourceType].shortLabel}) khỏi bài học"${deleteTarget.lessonTitle}"? Hành động này có thể ảnh hưởng đến khả năng truy cập tài liệu trong bài học.`
            : ''
        }
        confirmLabel="Xác nhận xóa"
      />
    </div>
  );
}
