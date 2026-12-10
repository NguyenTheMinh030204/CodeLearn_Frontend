import { useEffect, useMemo, useState, type FormEvent } from 'react';
import {
  ArrowLeft,
  Code,
  Eye,
  EyeOff,
  FileCode2,
  Heading2,
  Link2,
  ListOrdered,
  Paperclip,
  Pencil,
  Plus,
  Quote,
  RefreshCw,
  Save,
  Table as TableIcon,
  Trash2,
  Video,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { LESSON_EDITOR_METADATA } from '@/mocks/data/lesson-metadata.mock';
import { adminService } from '@/services';
import { FilterBar } from '@/shared/components/data-display/FilterBar';
import {
  extractMarkdownHeadings,
  MarkdownRenderer,
} from '@/shared/components/data-display/MarkdownRenderer';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { VideoPlayer } from '@/shared/components/data-display/VideoPlayer';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Pagination } from '@/shared/components/navigation/Pagination';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Tabs } from '@/shared/components/ui/Tabs';
import { Textarea } from '@/shared/components/ui/Textarea';
import type {
  Chapter,
  LearningResource,
  LearningResourceType,
  Lesson,
} from '@/shared/types/learning.types';
import type { Problem } from '@/shared/types/judge.types';
import { formatDateTime, slugify } from '@/shared/utils/format';

type LessonRow = Lesson & { chapterTitle: string; courseTitle: string };
type StudioTab = 'content' | 'video' | 'resources' | 'preview';
const PAGE_SIZE = 12;

export function AdminLessonsPage() {
  const [searchParams] = useSearchParams();
  const { showToast } = useToast();

  const [chapterFilter, setChapterFilter] = useState(searchParams.get('chapterId') ?? '');
  const [search, setSearch] = useState('');
  const [chapters, setChapters] = useState<Array<Chapter & { courseTitle: string }>>([]);
  const [lessons, setLessons] = useState<LessonRow[]>([]);
  const [resources, setResources] = useState<Array<LearningResource & { lessonTitle: string }>>([]);
  const [problems, setProblems] = useState<Array<Problem & { categoryName: string }>>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [page, setPage] = useState(1);

  // Studio Mode state
  const [studioOpen, setStudioOpen] = useState(false);
  const [studioTab, setStudioTab] = useState<StudioTab>('content');
  const [editing, setEditing] = useState<LessonRow | null>(null);
  const [formChapterId, setFormChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [orderIndex, setOrderIndex] = useState(1);
  const [isPublished, setIsPublished] = useState(true);

  // View-model editor metadata (not DB columns)
  const [objectivesText, setObjectivesText] = useState('');
  const [prerequisitesText, setPrerequisitesText] = useState('');
  const [summaryText, setSummaryText] = useState('');

  // Inline resource creation inside Studio
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<LearningResourceType>('Link');
  const [resUrl, setResUrl] = useState('');
  const [savingResource, setSavingResource] = useState(false);

  const [saving, setSaving] = useState(false);
  const [syncingRag, setSyncingRag] = useState(false);
  const [deleteTarget, setDeleteTarget] = useState<LessonRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [chs, les, rsrc, prbs] = await Promise.all([
        adminService.getChapters(),
        adminService.getLessons(chapterFilter || undefined),
        adminService.getResources(),
        adminService.getProblems(),
      ]);
      setChapters(chs);
      setLessons(les);
      setResources(rsrc);
      setProblems(prbs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadData();
  }, [chapterFilter]);

  const headings = useMemo(() => extractMarkdownHeadings(contentMarkdown), [contentMarkdown]);

  const lessonResources = useMemo(
    () => (editing ? resources.filter((r) => r.lessonId === editing.id) : []),
    [editing, resources]
  );

  const relatedProblems = useMemo(
    () => (editing ? problems.filter((p) => p.lessonId === editing.id) : []),
    [editing, problems]
  );

  const filtered = lessons.filter((l) => {
    const q = search.trim().toLowerCase();
    return !q || l.title.toLowerCase().includes(q) || l.courseTitle.toLowerCase().includes(q);
  });
  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const openCreateStudio = () => {
    setEditing(null);
    setStudioTab('content');
    setFormChapterId(chapterFilter || chapters[0]?.id || '');
    setTitle('');
    setContentMarkdown(
      `# Tiêu đề bài học\n\n## 1. Mục tiêu bài học\n\n- Mục tiêu 1\n- Mục tiêu 2\n\n## 2. Nội dung trọng tâm\n\nGiải thích chi tiết khái niệm...\n\n\`\`\`csharp\n// Ví dụ minh họa\nConsole.WriteLine("Xin chào CodeLearn");\n\`\`\`\n`
    );
    setVideoUrl('');
    setDurationMinutes(20);
    setOrderIndex(1);
    setIsPublished(true);
    setObjectivesText('');
    setPrerequisitesText('');
    setSummaryText('');
    setStudioOpen(true);
  };

  const openEditStudio = (row: LessonRow) => {
    const meta = LESSON_EDITOR_METADATA[row.id];
    setEditing(row);
    setStudioTab('content');
    setFormChapterId(row.chapterId);
    setTitle(row.title);
    setContentMarkdown(row.contentMarkdown);
    setVideoUrl(row.videoUrl ?? '');
    setDurationMinutes(row.durationMinutes);
    setOrderIndex(row.orderIndex);
    setIsPublished(row.isPublished);
    setObjectivesText(meta?.objectives.join('\n') ?? '');
    setPrerequisitesText(meta?.prerequisites.join('\n') ?? '');
    setSummaryText(meta?.summary ?? '');
    setStudioOpen(true);
  };

  const insertSnippet = (snippet: string) => {
    setContentMarkdown((prev) => `${prev.trimEnd()}\n\n${snippet}\n`);
  };

  const handleSave = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!formChapterId || !title.trim() || !contentMarkdown.trim()) {
      showToast('Vui lòng nhập đầy đủ chương, tiêu đề và nội dung Markdown.', 'error');
      return;
    }
    setSaving(true);
    try {
      const autoSlug = slugify(title);
      const saved = await adminService.saveLesson({
        id: editing?.id,
        chapterId: formChapterId,
        title,
        slug: autoSlug,
        contentMarkdown,
        videoUrl,
        durationMinutes,
        orderIndex,
        isPublished,
      });
      showToast(
        editing
          ? 'Đã lưu bài học (trạng thái RAG chuyển sang chờ đồng bộ).'
          : 'Đã tạo bài học mới.',
        'success'
      );
      await loadData();
      if (!editing) {
        const ch = chapters.find((c) => c.id === saved.chapterId);
        setEditing({
          ...saved,
          chapterTitle: ch?.title ?? '',
          courseTitle: ch?.courseTitle ?? '',
        });
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lưu bài học thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncRag = async () => {
    if (!editing) return;
    setSyncingRag(true);
    try {
      const updated = await adminService.triggerLessonEmbedding(editing.id);
      setEditing((prev) => (prev ? { ...prev, ...updated } : null));
      showToast('Đã chạy đồng bộ RAG Embedding (mô phỏng).', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đồng bộ RAG thất bại.', 'error');
    } finally {
      setSyncingRag(false);
    }
  };

  const handleAddResource = async () => {
    if (!editing) {
      showToast('Vui lòng lưu bài học trước khi gắn tài nguyên.', 'error');
      return;
    }
    if (!resTitle.trim() || !resUrl.trim()) {
      showToast('Vui lòng nhập tiêu đề và URL tài nguyên.', 'error');
      return;
    }
    try {
      new URL(resUrl.trim());
    } catch {
      showToast('URL tài nguyên không hợp lệ.', 'error');
      return;
    }
    setSavingResource(true);
    try {
      await adminService.saveResource({
        lessonId: editing.id,
        title: resTitle.trim(),
        resourceType: resType,
        url: resUrl.trim(),
        fileSizeBytes: null,
      });
      setResTitle('');
      setResUrl('');
      showToast('Đã thêm tài nguyên cho bài học.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Thêm tài nguyên thất bại.', 'error');
    } finally {
      setSavingResource(false);
    }
  };

  const handleDeleteResource = async (resId: string) => {
    try {
      await adminService.deleteResource(resId);
      showToast('Đã xóa tài nguyên.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa tài nguyên thất bại.', 'error');
    }
  };

  const handleTogglePublish = async (row: LessonRow) => {
    try {
      await adminService.toggleLessonPublish(row.id, !row.isPublished);
      showToast(
        !row.isPublished
          ? `Đã hiển thị bài học "${row.title}".`
          : `Đã ẩn bài học "${row.title}".`,
        'success'
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await adminService.deleteLesson(deleteTarget.id);
      showToast('Đã xóa bài học.', 'success');
      setDeleteTarget(null);
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa bài học thất bại.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const columns: ColumnDef<LessonRow>[] = [
    {
      key: 'title',
      header: 'Bài học',
      render: (row) => (
        <div>
          <p className="font-medium text-[#171329]">{row.title}</p>
          <p className="text-[12px] text-[#64748B]">
            {row.courseTitle} • {row.chapterTitle}
          </p>
        </div>
      ),
    },
    {
      key: 'video',
      header: 'Video',
      render: (row) => (
        <Badge tone={row.videoUrl ? 'info' : 'neutral'}>
          {row.videoUrl ? 'Có video' : 'Chưa có'}
        </Badge>
      ),
    },
    {
      key: 'duration',
      header: 'Thời lượng',
      render: (row) => <span className="text-[13px] text-[#475569]">{row.durationMinutes} phút</span>,
    },
    {
      key: 'rag',
      header: 'RAG Embedding',
      render: (row) => (
        <Badge
          tone={
            row.embeddingStatus === 'Synced'
              ? 'success'
              : row.embeddingStatus === 'Failed'
                ? 'error'
                : 'warning'
          }
        >
          {row.embeddingStatus}
        </Badge>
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
            leftIcon={row.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
            onClick={() => handleTogglePublish(row)}
          >
            {row.isPublished ? 'Ẩn' : 'Hiện'}
          </Button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => openEditStudio(row)}
          >
            Lesson Studio
          </Button>
          <Button
            variant="ghost"
            size="sm"
            className="text-[#C73535]"
            leftIcon={<Trash2 className="h-3.5 w-3.5" />}
            onClick={() => setDeleteTarget(row)}
          >
            Xóa
          </Button>
        </div>
      ),
    },
  ];

  if (studioOpen) {
    return (
      <div className="space-y-5">
        {/* Studio Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#E5E1EF]">
          <div className="flex items-center gap-3">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={() => setStudioOpen(false)}
            >
              Quay lại danh sách
            </Button>
            <div>
              <h1 className="text-[20px] font-bold text-[#171329]">
                {editing ? `Lesson Studio: ${editing.title}` : 'Tạo bài học mới — Lesson Studio'}
              </h1>
              <p className="text-[12px] text-[#64748B]">
                Biên tập giáo trình Markdown, video bài giảng, tài nguyên, bài tập liên kết và đồng bộ RAG.
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {editing && (
              <Button
                variant="outline"
                size="sm"
                loading={syncingRag}
                leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                onClick={handleSyncRag}
              >
                Đồng bộ RAG ({editing.embeddingStatus})
              </Button>
            )}
            <Button
              size="sm"
              loading={saving}
              leftIcon={<Save className="h-4 w-4" />}
              onClick={() => void handleSave()}
            >
              {isPublished ? 'Lưu & Xuất bản' : 'Lưu bản nháp'}
            </Button>
          </div>
        </div>

        {/* Basic Info + Metadata Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-8 space-y-5">
            <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-5 space-y-4 shadow-xs">
              <h2 className="text-[15px] font-semibold text-[#171329]">1. Thông tin cơ bản (Bảng lessons)</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <FormField label="Thuộc chương học" htmlFor="studio-ch" required>
                  <Select
                    id="studio-ch"
                    value={formChapterId}
                    onChange={(e) => setFormChapterId(e.target.value)}
                    options={chapters.map((ch) => ({
                      value: ch.id,
                      label: `${ch.courseTitle} — ${ch.title}`,
                    }))}
                  />
                </FormField>
                <FormField label="Tên bài học" htmlFor="studio-title" required>
                  <Input
                    id="studio-title"
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="VD: Bài 1: Biến và kiểu dữ liệu"
                  />
                </FormField>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
                <FormField label="Slug (tự động sinh)" htmlFor="studio-slug" className="sm:col-span-2">
                  <Input
                    id="studio-slug"
                    value={slugify(title)}
                    readOnly
                    placeholder="tu-dong-sinh-tu-ten-bai-hoc"
                    className="font-mono text-[13px] bg-[#F8FAFC] text-[#64748B]"
                  />
                </FormField>
                <FormField label="Thời lượng (phút)" htmlFor="studio-dur">
                  <Input
                    id="studio-dur"
                    type="number"
                    min={1}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Number(e.target.value) || 1)}
                  />
                </FormField>
                <FormField label="Thứ tự" htmlFor="studio-order">
                  <Input
                    id="studio-order"
                    type="number"
                    min={1}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Number(e.target.value) || 1)}
                  />
                </FormField>
              </div>
              <Switch checked={isPublished} onChange={setIsPublished} label="Xuất bản bài học cho học viên" />
            </div>

            {/* Studio Tabs: Markdown / Video / Resources / Preview */}
            <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-5 space-y-4 shadow-xs">
              <Tabs
                activeKey={studioTab}
                onChange={(k) => setStudioTab(k as StudioTab)}
                items={[
                  { key: 'content', label: 'Soạn thảo Markdown' },
                  { key: 'video', label: 'Video bài giảng', icon: <Video className="h-3.5 w-3.5" /> },
                  {
                    key: 'resources',
                    label: `Tài nguyên (${lessonResources.length})`,
                    icon: <Paperclip className="h-3.5 w-3.5" />,
                  },
                  { key: 'preview', label: 'Xem thử góc nhìn Client', icon: <Eye className="h-3.5 w-3.5" /> },
                ]}
              />

              {studioTab === 'content' && (
                <div className="space-y-3">
                  {/* Markdown Formatting Toolbar */}
                  <div className="flex flex-wrap items-center gap-1.5 p-2 rounded-[8px] bg-[#F8FAFC] border border-[#E5E1EF]">
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Heading2 className="h-3.5 w-3.5" />}
                      onClick={() => insertSnippet('## Tiêu đề mục mới')}
                    >
                      Heading
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Code className="h-3.5 w-3.5" />}
                      onClick={() => insertSnippet('```csharp\n// Nhập mã nguồn tại đây\n```')}
                    >
                      Code block
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<TableIcon className="h-3.5 w-3.5" />}
                      onClick={() =>
                        insertSnippet(
                          '| Cột 1 | Cột 2 | Ghi chú |\n| :--- | :--- | :--- |\n| Giá trị A | Giá trị B | Mô tả |'
                        )
                      }
                    >
                      Bảng
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Quote className="h-3.5 w-3.5" />}
                      onClick={() => insertSnippet('> **Lưu ý quan trọng:** Giải thích điểm cần chú ý.')}
                    >
                      Callout
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      leftIcon={<Link2 className="h-3.5 w-3.5" />}
                      onClick={() => insertSnippet('[Tài liệu tham khảo](https://learn.microsoft.com)')}
                    >
                      Liên kết
                    </Button>
                  </div>

                  <Textarea
                    rows={18}
                    value={contentMarkdown}
                    onChange={(e) => setContentMarkdown(e.target.value)}
                    className="font-mono text-[13px] leading-relaxed"
                    placeholder="Soạn thảo nội dung bài học Markdown chi tiết..."
                  />
                </div>
              )}

              {studioTab === 'video' && (
                <div className="space-y-4">
                  <FormField
                    label="URL Video bài giảng (lessons.video_url)"
                    htmlFor="studio-video"
                    hint="Hỗ trợ link YouTube (watch?v=... hoặc embed/...) hoặc URL video hợp lệ."
                  >
                    <Input
                      id="studio-video"
                      value={videoUrl}
                      onChange={(e) => setVideoUrl(e.target.value)}
                      placeholder="https://www.youtube.com/embed/..."
                    />
                  </FormField>
                  <VideoPlayer videoUrl={videoUrl} title={title || 'Xem trước video bài giảng'} />
                </div>
              )}

              {studioTab === 'resources' && (
                <div className="space-y-4">
                  {!editing ? (
                    <p className="text-[13px] text-[#64748B]">
                      Hãy lưu bài học mới trước để gắn tài nguyên học tập (File, Link, Slide, SourceCode).
                    </p>
                  ) : (
                    <>
                      <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end p-3.5 rounded-[8px] bg-[#F8FAFC] border border-[#E5E1EF]">
                        <FormField label="Tên tài nguyên" htmlFor="res-t" className="sm:col-span-4">
                          <Input
                            id="res-t"
                            value={resTitle}
                            onChange={(e) => setResTitle(e.target.value)}
                            placeholder="Slide chương 1..."
                          />
                        </FormField>
                        <FormField label="Loại" htmlFor="res-type" className="sm:col-span-3">
                          <Select
                            id="res-type"
                            value={resType}
                            onChange={(e) => setResType(e.target.value as LearningResourceType)}
                            options={[
                              { value: 'Link', label: 'Link' },
                              { value: 'Slide', label: 'Slide' },
                              { value: 'SourceCode', label: 'SourceCode' },
                              { value: 'File', label: 'File' },
                            ]}
                          />
                        </FormField>
                        <FormField label="URL" htmlFor="res-u" className="sm:col-span-3">
                          <Input
                            id="res-u"
                            value={resUrl}
                            onChange={(e) => setResUrl(e.target.value)}
                            placeholder="https://..."
                          />
                        </FormField>
                        <div className="sm:col-span-2">
                          <Button
                            size="sm"
                            className="w-full"
                            loading={savingResource}
                            onClick={handleAddResource}
                          >
                            Thêm
                          </Button>
                        </div>
                      </div>

                      {lessonResources.length === 0 ? (
                        <p className="text-[13px] text-[#64748B]">Chưa có tài nguyên nào gắn với bài học này.</p>
                      ) : (
                        <ul className="space-y-2">
                          {lessonResources.map((r) => (
                            <li
                              key={r.id}
                              className="p-3 rounded-[8px] border border-[#E5E1EF] flex items-center justify-between gap-3"
                            >
                              <div className="min-w-0">
                                <p className="text-[13px] font-medium text-[#171329] truncate">{r.title}</p>
                                <p className="text-[12px] text-[#64748B] truncate">
                                  {r.resourceType} • {r.url}
                                </p>
                              </div>
                              <Button
                                size="sm"
                                variant="ghost"
                                className="text-[#C73535]"
                                onClick={() => void handleDeleteResource(r.id)}
                              >
                                Xóa
                              </Button>
                            </li>
                          ))}
                        </ul>
                      )}
                    </>
                  )}
                </div>
              )}

              {studioTab === 'preview' && (
                <div className="space-y-6 p-4 rounded-[10px] border border-[#E5E1EF] bg-[#F8FAFC]">
                  <div className="space-y-1">
                    <Badge tone="info">{durationMinutes} phút học</Badge>
                    <h2 className="text-[22px] font-bold text-[#171329]">{title || 'Tiêu đề bài học'}</h2>
                    {summaryText && <p className="text-[14px] text-[#64748B]">{summaryText}</p>}
                  </div>
                  <VideoPlayer videoUrl={videoUrl} title={title} />
                  <div className="p-5 rounded-[10px] bg-white border border-[#E5E1EF]">
                    <MarkdownRenderer content={contentMarkdown} />
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Right Studio Column: Objectives ViewModel, ToC, Related Problems, RAG */}
          <aside className="lg:col-span-4 space-y-5">
            <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#171329]">Mục lục tự động</h3>
                <ListOrdered className="h-4 w-4 text-[#6D28D9]" />
              </div>
              {headings.length === 0 ? (
                <p className="text-[12px] text-[#64748B]">Thêm heading `##` trong Markdown để sinh mục lục.</p>
              ) : (
                <ul className="space-y-1 text-[13px] text-[#334155] max-h-48 overflow-y-auto">
                  {headings.map((h, i) => (
                    <li key={`${h.id}-${i}`} className={h.level === 3 ? 'pl-4 text-[12px] text-[#64748B]' : ''}>
                      • {h.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-4 space-y-3 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[#171329]">Mục tiêu & Tiên quyết</h3>
                <Badge tone="neutral">View-model</Badge>
              </div>
              <p className="text-[11px] text-[#64748B]">
                Metadata hỗ trợ biên tập ở frontend (không tạo cột phụ trong DB).
              </p>
              <FormField label="Tóm tắt ngắn" htmlFor="meta-sum">
                <Textarea
                  id="meta-sum"
                  rows={2}
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                />
              </FormField>
              <FormField label="Mục tiêu đầu ra (mỗi dòng 1 ý)" htmlFor="meta-obj">
                <Textarea
                  id="meta-obj"
                  rows={3}
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                />
              </FormField>
              <FormField label="Kiến thức tiên quyết" htmlFor="meta-pre">
                <Textarea
                  id="meta-pre"
                  rows={2}
                  value={prerequisitesText}
                  onChange={(e) => setPrerequisitesText(e.target.value)}
                />
              </FormField>
            </div>

            {editing && (
              <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-4 space-y-3 shadow-xs">
                <h3 className="text-[14px] font-semibold text-[#171329]">Trạng thái RAG & Bài tập</h3>
                <div className="text-[13px] space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Embedding:</span>
                    <Badge
                      tone={
                        editing.embeddingStatus === 'Synced'
                          ? 'success'
                          : editing.embeddingStatus === 'Failed'
                            ? 'error'
                            : 'warning'
                      }
                    >
                      {editing.embeddingStatus}
                    </Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Đồng bộ cuối:</span>
                    <span className="text-[#171329]">
                      {editing.lastEmbeddedAt ? formatDateTime(editing.lastEmbeddedAt) : 'Chưa đồng bộ'}
                    </span>
                  </div>
                </div>
                <div className="pt-2 border-t border-[#E5E1EF] space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#171329]">
                    Bài tập liên kết ({relatedProblems.length})
                  </p>
                  {relatedProblems.length === 0 ? (
                    <p className="text-[12px] text-[#64748B]">Chưa có bài tập gắn `lesson_id` này.</p>
                  ) : (
                    <ul className="space-y-1">
                      {relatedProblems.map((p) => (
                        <li key={p.id} className="text-[12px] flex items-center gap-1.5 text-[#334155]">
                          <FileCode2 className="h-3.5 w-3.5 text-[#087F8C] shrink-0" />
                          <span className="truncate">
                            {p.code} — {p.title} ({p.difficulty})
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            )}
          </aside>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý bài học (Lesson Studio)"
        description="Soạn thảo nội dung bài học Markdown có chiều sâu, nhúng video bài giảng, quản lý tài nguyên và theo dõi đồng bộ RAG."
        actions={
          <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateStudio}>
            Tạo bài học trong Studio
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
          placeholder="Tìm theo tên bài học hoặc khóa học..."
          className="flex-1"
        />
        <Select
          value={chapterFilter}
          onChange={(e) => {
            setChapterFilter(e.target.value);
            setPage(1);
          }}
          placeholder="Tất cả chương học"
          options={chapters.map((ch) => ({ value: ch.id, label: `${ch.courseTitle} — ${ch.title}` }))}
          className="md:w-80"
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa bài học"
        description={`Chỉ cho phép xóa cứng khi bài học "${deleteTarget?.title}" chưa có học viên học. Nếu đã phát sinh tiến độ học, hãy chuyển bài học sang trạng thái Ẩn.`}
        confirmLabel="Xóa bài học"
      />
    </div>
  );
}
