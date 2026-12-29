import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminRefreshButton } from '@/features/admin/components/AdminRefreshButton';
import { AdminQuizQuestionsTab } from '@/features/admin/components/AdminQuizQuestionsTab';
import {
  ArrowLeft,
  Bold,
  BookOpen,
  CheckCircle2,
  Code,
  Columns2,
  Eye,
  EyeOff,
  FileCode2,
  FileText,
  Heading2,
  Italic,
  Link2,
  List,
  ListOrdered,
  Minus,
  Paperclip,
  Pencil,
  Plus,
  Quote,
  RefreshCw,
  RotateCcw,
  Save,
  Sparkles,
  Table as TableIcon,
  Trash2,
  Video,
} from 'lucide-react';
import { useSearchParams } from 'react-router-dom';
import { LESSON_EDITOR_METADATA } from '@/mocks/data/lesson-metadata.mock';
import { adminService } from '@/services';
import {
  extractMarkdownHeadings,
  MarkdownRenderer,
} from '@/shared/components/data-display/MarkdownRenderer';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { Table, type ColumnDef } from '@/shared/components/data-display/Table';
import { VideoPlayer } from '@/shared/components/data-display/VideoPlayer';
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
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { Switch } from '@/shared/components/ui/Switch';
import { Tabs } from '@/shared/components/ui/Tabs';
import { Textarea } from '@/shared/components/ui/Textarea';
import type {
  Chapter,
  Course,
  EmbeddingStatus,
  LearningResource,
  LearningResourceType,
  Lesson,
} from '@/shared/types/learning.types';
import type { Problem } from '@/shared/types/judge.types';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, slugify } from '@/shared/utils/format';

type LessonRow = Lesson & { chapterTitle: string; courseTitle: string };
type StudioTab = 'content' | 'video' | 'resources' | 'quiz' | 'preview';
type MarkdownViewMode = 'source' |'split' |'preview';
type PublishFilter = '' |'published' |'hidden';
type VideoFilter = '' |'has_video' |'no_video';
type RagFilter = '' | EmbeddingStatus;
type LessonSortOption =
  |'order'
  |'title_asc'
  |'title_desc'
  |'duration_asc'
  |'duration_desc'
  |'newest'
  |'oldest';
type SaveIndicator = 'idle' |'unsaved' |'saving' |'saved' |'error';

interface StudioFieldErrors {
  chapterId?: string;
  title?: string;
  slug?: string;
  contentMarkdown?: string;
  videoUrl?: string;
  durationMinutes?: string;
  orderIndex?: string;
}

const PAGE_SIZE = 12;

const RAG_META: Record<EmbeddingStatus, { label: string; tone: BadgeTone }> = {
  Pending: { label: 'Chờ xử lý', tone: 'warning' },
  Processing: { label: 'Đang xử lý', tone: 'info' },
  Synced: { label: 'Hoàn thành', tone: 'success' },
  Failed: { label: 'Thất bại', tone: 'error' },
};

function isValidHttpUrl(raw: string): boolean {
  try {
    const parsed = new URL(raw);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function AdminLessonsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const { showToast } = useToast();

  const [courseFilter, setCourseFilter] = useState(searchParams.get('courseId') ?? '');
  const [chapterFilter, setChapterFilter] = useState(searchParams.get('chapterId') ?? '');
  const [search, setSearch] = useState('');
  const [publishFilter, setPublishFilter] = useState<PublishFilter>('');
  const [ragFilter, setRagFilter] = useState<RagFilter>('');
  const [videoFilter, setVideoFilter] = useState<VideoFilter>('');
  const [sortBy, setSortBy] = useState<LessonSortOption>('order');

  const [courses, setCourses] = useState<Course[]>([]);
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
  const [mdViewMode, setMdViewMode] = useState<MarkdownViewMode>('source');
  const [editing, setEditing] = useState<LessonRow | null>(null);
  const [formChapterId, setFormChapterId] = useState('');
  const [title, setTitle] = useState('');
  const [slug, setSlug] = useState('');
  const [contentMarkdown, setContentMarkdown] = useState('');
  const [videoUrl, setVideoUrl] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(20);
  const [orderIndex, setOrderIndex] = useState(1);
  const [lessonType, setLessonType] = useState<'Theory' | 'Practice' | 'Quiz'>('Theory');
  const [problemId, setProblemId] = useState('');
  const [passScorePercent, setPassScorePercent] = useState(80);
  const [quizQuestionCount, setQuizQuestionCount] = useState<string>('');
  const [insertAfterLessonId, setInsertAfterLessonId] = useState('');
  const [isPublished, setIsPublished] = useState(true);
  const [fieldErrors, setFieldErrors] = useState<StudioFieldErrors>({});
  const [saveIndicator, setSaveIndicator] = useState<SaveIndicator>('idle');
  const [savedSnapshot, setSavedSnapshot] = useState('');
  const [leaveConfirmOpen, setLeaveConfirmOpen] = useState(false);

  // Metadata chỉ dùng trên editor frontend, không lưu thành cột DB
  const [objectivesText, setObjectivesText] = useState('');
  const [prerequisitesText, setPrerequisitesText] = useState('');
  const [summaryText, setSummaryText] = useState('');

  // Tạo nhanh tài liệu đính kèm ngay trong Studio
  const [resTitle, setResTitle] = useState('');
  const [resType, setResType] = useState<LearningResourceType>('Link');
  const [resUrl, setResUrl] = useState('');
  const [savingResource, setSavingResource] = useState(false);
  const [pendingResources, setPendingResources] = useState<
    Array<{
      tempId: string;
      title: string;
      resourceType: LearningResourceType;
      url: string;
    }>
  >([]);

  const [saving, setSaving] = useState(false);
  const [syncingRag, setSyncingRag] = useState(false);
  const [togglingId, setTogglingId] = useState<string | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<LessonRow | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [crs, chs, les, rsrc, prbs] = await Promise.all([
        adminService.getCourses(),
        adminService.getChapters(),
        adminService.getLessons(chapterFilter || undefined),
        adminService.getResources(),
        adminService.getProblems(),
      ]);
      setCourses(crs);
      setChapters(chs);
      setLessons(les);
      setResources(rsrc);
      setProblems(prbs);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách bài học.');
    } finally {
      setLoading(false);
    }
  }, [chapterFilter]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const currentSnapshot = useMemo(
    () =>
      JSON.stringify({
        formChapterId,
        title,
        slug,
        contentMarkdown,
        videoUrl,
        durationMinutes,
        orderIndex,
        isPublished,
      }),
    [formChapterId, title, slug, contentMarkdown, videoUrl, durationMinutes, orderIndex, isPublished]
  );

  const isDirty = studioOpen && savedSnapshot !== '' && currentSnapshot !== savedSnapshot;

  useEffect(() => {
    if (isDirty && saveIndicator !== 'saving' && saveIndicator !== 'error') {
      setSaveIndicator('unsaved');
    }
  }, [isDirty, saveIndicator]);

  useEffect(() => {
    if (!isDirty) return;
    const handleBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', handleBeforeUnload);
    return () => window.removeEventListener('beforeunload', handleBeforeUnload);
  }, [isDirty]);

  const headings = useMemo(() => extractMarkdownHeadings(contentMarkdown), [contentMarkdown]);

  const lessonResources = useMemo(
    () =>
      editing
        ? resources.filter((r) => r.lessonId === editing.id)
        : pendingResources.map((pr) => ({
            id: pr.tempId,
            lessonId: '',
            title: pr.title,
            resourceType: pr.resourceType,
            url: pr.url,
            fileSizeBytes: null,
            createdAt: '',
          })),
    [editing, resources, pendingResources]
  );

  const relatedProblems = useMemo(
    () => (editing ? problems.filter((p) => p.lessonId === editing.id) : []),
    [editing, problems]
  );

  const formCourse = useMemo(() => {
    const ch = chapters.find((c) => c.id === formChapterId);
    return ch ? courses.find((crs) => crs.id === ch.courseId) : undefined;
  }, [chapters, courses, formChapterId]);

  const chapterProblems = useMemo(() => {
    const lessonScoped = problems.filter((p) => (p.scope ?? (p.lessonId ? 'Lesson' : 'Practice')) === 'Lesson');
    if (!formCourse) return lessonScoped;
    return lessonScoped.filter((p) => p.categoryId === formCourse.categoryId || p.id === problemId);
  }, [problems, formCourse, problemId]);

  const chapterCourseMap = useMemo(
    () => new Map(chapters.map((ch) => [ch.id, ch.courseId])),
    [chapters]
  );

  const visibleChapterOptions = useMemo(
    () => (courseFilter ? chapters.filter((ch) => ch.courseId === courseFilter) : chapters),
    [chapters, courseFilter]
  );

  // Overview stats
  const totalLessonsCount = lessons.length;
  const publishedCount = lessons.filter((l) => l.isPublished).length;
  const withVideoCount = lessons.filter((l) => Boolean(l.videoUrl)).length;
  const ragPendingOrFailedCount = lessons.filter((l) => l.embeddingStatus !== 'Synced').length;

  const filtered = lessons.filter((l) => {
    const q = search.trim().toLowerCase();
    const matchCourse = !courseFilter || chapterCourseMap.get(l.chapterId) === courseFilter;
    const matchSearch =
      !q ||
      l.title.toLowerCase().includes(q) ||
      l.courseTitle.toLowerCase().includes(q) ||
      l.chapterTitle.toLowerCase().includes(q);
    const matchPublish =
      !publishFilter || (publishFilter === 'published' ? l.isPublished : !l.isPublished);
    const matchRag = !ragFilter || l.embeddingStatus === ragFilter;
    const matchVideo =
      !videoFilter || (videoFilter === 'has_video' ? Boolean(l.videoUrl) : !l.videoUrl);
    return matchCourse && matchSearch && matchPublish && matchRag && matchVideo;
  });

  const sorted =
    sortBy === 'order'
      ? filtered
      : [...filtered].sort((a, b) => {
          switch (sortBy) {
            case 'title_asc':
              return a.title.localeCompare(b.title, 'vi');
            case 'title_desc':
              return b.title.localeCompare(a.title, 'vi');
            case 'duration_asc':
              return a.durationMinutes - b.durationMinutes;
            case 'duration_desc':
              return b.durationMinutes - a.durationMinutes;
            case 'newest':
              return b.createdAt.localeCompare(a.createdAt);
            case 'oldest':
              return a.createdAt.localeCompare(b.createdAt);
            default:
              return 0;
          }
        });

  const hasActiveFilter = Boolean(
    search.trim() ||
      courseFilter ||
      chapterFilter ||
      publishFilter ||
      ragFilter ||
      videoFilter ||
      sortBy !== 'order'
  );

  const totalPages = Math.max(1, Math.ceil(sorted.length / PAGE_SIZE));
  const paged = sorted.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const selectedChapter = chapters.find((ch) => ch.id === chapterFilter);

  const handleResetFilters = () => {
    setSearch('');
    setCourseFilter('');
    setChapterFilter('');
    setSearchParams({});
    setPublishFilter('');
    setRagFilter('');
    setVideoFilter('');
    setSortBy('order');
    setPage(1);
  };

  const openCreateStudio = () => {
    const targetChId = chapterFilter || chapters[0]?.id || '';
    const chapterLessons = lessons.filter((l) => l.chapterId === targetChId);
    const nextOrder = chapterLessons.reduce((max, l) => Math.max(max, l.orderIndex), 0) + 1;
    const starterMd = `# Tiêu đề bài học\n\n## 1. Mục tiêu bài học\n\n- Mục tiêu 1\n- Mục tiêu 2\n\n## 2. Nội dung trọng tâm\n\nGiải thích chi tiết khái niệm...\n\n\`\`\`csharp\n// Ví dụ minh họa\nConsole.WriteLine("Xin chào CodeLearn");\n\`\`\`\n`;

    setEditing(null);
    setStudioTab('content');
    setMdViewMode('source');
    setFormChapterId(targetChId);
    setTitle('');
    setSlug('');
    setContentMarkdown(starterMd);
    setVideoUrl('');
    setDurationMinutes(20);
    setOrderIndex(nextOrder);
    setLessonType('Theory');
    setProblemId('');
    setInsertAfterLessonId('');
    setIsPublished(false);
    setObjectivesText('');
    setPrerequisitesText('');
    setSummaryText('');
    setResTitle('');
    setResUrl('');
    setPendingResources([]);
    setFieldErrors({});
    setSaveIndicator('idle');
    setSavedSnapshot(
      JSON.stringify({
        formChapterId: targetChId,
        title: '',
        slug: '',
        contentMarkdown: starterMd,
        videoUrl: '',
        durationMinutes: 20,
        orderIndex: nextOrder,
        isPublished: false,
      })
    );
    setStudioOpen(true);
  };

  const openEditStudio = (row: LessonRow) => {
    const meta = LESSON_EDITOR_METADATA[row.id];
    const rowVideo = row.videoUrl ?? '';
    setEditing(row);
    setStudioTab('content');
    setMdViewMode('source');
    setFormChapterId(row.chapterId);
    setTitle(row.title);
    setSlug(row.slug);
    setContentMarkdown(row.contentMarkdown);
    setVideoUrl(rowVideo);
    setDurationMinutes(row.durationMinutes);
    setOrderIndex(row.orderIndex);
    setLessonType(row.lessonType ?? 'Theory');
    setProblemId(row.problemId ?? '');
    setPassScorePercent(row.passScorePercent ?? 80);
    setQuizQuestionCount(row.quizQuestionCount ? String(row.quizQuestionCount) : '');
    setInsertAfterLessonId('');
    setIsPublished(row.isPublished);
    setObjectivesText(meta?.objectives.join('\n') ?? '');
    setPrerequisitesText(meta?.prerequisites.join('\n') ?? '');
    setSummaryText(meta?.summary ?? '');
    setResTitle('');
    setResUrl('');
    setPendingResources([]);
    setFieldErrors({});
    setSaveIndicator('saved');
    setSavedSnapshot(
      JSON.stringify({
        formChapterId: row.chapterId,
        title: row.title,
        slug: row.slug,
        contentMarkdown: row.contentMarkdown,
        videoUrl: rowVideo,
        durationMinutes: row.durationMinutes,
        orderIndex: row.orderIndex,
        isPublished: row.isPublished,
      })
    );
    setStudioOpen(true);
  };

  const handleRequestLeaveStudio = () => {
    if (isDirty) {
      setLeaveConfirmOpen(true);
      return;
    }
    setStudioOpen(false);
  };

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    if (!editing) {
      setSlug(slugify(nextTitle));
    }
    if (fieldErrors.title) setFieldErrors((prev) => ({ ...prev, title: undefined }));
  };

  const insertSnippet = (snippet: string) => {
    setContentMarkdown((prev) => `${prev.trimEnd()}\n\n${snippet}\n`);
    if (fieldErrors.contentMarkdown) {
      setFieldErrors((prev) => ({ ...prev, contentMarkdown: undefined }));
    }
  };

  const validateStudioFields = (): boolean => {
    const nextErrors: StudioFieldErrors = {};
    const resolvedSlug = (slug.trim() || slugify(title)).trim();

    if (!formChapterId) nextErrors.chapterId = 'Vui lòng chọn chương học.';
    if (!title.trim()) nextErrors.title = 'Tên bài học không được để trống.';
    if (!resolvedSlug) nextErrors.slug = 'Slug không được để trống.';
    if (!contentMarkdown.trim()) nextErrors.contentMarkdown = 'Nội dung Markdown không được để trống.';
    if (videoUrl.trim() && !isValidHttpUrl(videoUrl.trim())) {
      nextErrors.videoUrl = 'URL video phải bắt đầu bằng http:// hoặc https://.';
    }
    if (!Number.isInteger(durationMinutes) || durationMinutes < 0) {
      nextErrors.durationMinutes = 'Thời lượng không hợp lệ.';
    }
    if (!Number.isInteger(orderIndex) || orderIndex < 1) {
      nextErrors.orderIndex = 'Thứ tự bài học phải từ 1 trở lên.';
    }

    setFieldErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) {
      showToast('Vui lòng kiểm tra lại các trường bắt buộc được đánh dấu.', 'error');
      return false;
    }
    return true;
  };

  const handleSave = async (targetPublished?: boolean) => {
    if (saving) return;
    if (!validateStudioFields()) return;

    const nextPublished = targetPublished !== undefined ? targetPublished : isPublished;
    const resolvedSlug = slug.trim() || slugify(title);

    setSaving(true);
    setSaveIndicator('saving');
    try {
      const saved = await adminService.saveLesson({
        id: editing?.id,
        chapterId: formChapterId,
        title: title.trim(),
        slug: resolvedSlug,
        contentMarkdown,
        videoUrl: videoUrl.trim(),
        durationMinutes,
        orderIndex,
        isPublished: nextPublished,
        lessonType,
        problemId: lessonType === 'Practice' ? problemId || null : null,
        passScorePercent: lessonType === 'Quiz' ? passScorePercent : 80,
        quizQuestionCount:
          lessonType === 'Quiz' && quizQuestionCount.trim()
            ? Math.max(1, Number(quizQuestionCount) || 1)
            : null,
        insertAfterLessonId: !editing && insertAfterLessonId ? insertAfterLessonId : null,
      });

      if (!editing && pendingResources.length > 0) {
        await Promise.all(
          pendingResources.map((pr) =>
            adminService.saveResource({
              lessonId: saved.id,
              title: pr.title,
              resourceType: pr.resourceType,
              url: pr.url,
              fileSizeBytes: null,
            })
          )
        );
        setPendingResources([]);
      }

      setIsPublished(saved.isPublished);
      setSlug(saved.slug);

      const ch = chapters.find((c) => c.id === saved.chapterId);
      setEditing({
        ...saved,
        chapterTitle: ch?.title ?? editing?.chapterTitle ?? '',
        courseTitle: ch?.courseTitle ?? editing?.courseTitle ?? '',
      });

      setSavedSnapshot(
        JSON.stringify({
          formChapterId: saved.chapterId,
          title: saved.title,
          slug: saved.slug,
          contentMarkdown: saved.contentMarkdown,
          videoUrl: saved.videoUrl ?? '',
          durationMinutes: saved.durationMinutes,
          orderIndex: saved.orderIndex,
          isPublished: saved.isPublished,
        })
      );
      setSaveIndicator('saved');
      showToast(
        nextPublished
          ? 'Đã lưu và xuất bản bài học.'
          : 'Đã lưu bài học (đang ẩn).',
        'success'
      );
      await loadData();
    } catch (err) {
      setSaveIndicator('error');
      showToast(err instanceof Error ? err.message : 'Lưu bài học thất bại.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleSyncRag = async () => {
    if (!editing || syncingRag) return;
    setSyncingRag(true);
    try {
      const updated = await adminService.triggerLessonEmbedding(editing.id);
      setEditing((prev) => (prev ? { ...prev, ...updated } : null));
      showToast('Đã hoàn tất đồng bộ RAG Embedding.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đồng bộ RAG thất bại.', 'error');
    } finally {
      setSyncingRag(false);
    }
  };

  const handleAddResource = async () => {
    if (savingResource) return;
    if (!resTitle.trim() || !resUrl.trim()) {
      showToast('Vui lòng nhập tiêu đề và URL tài nguyên.', 'error');
      return;
    }
    if (!isValidHttpUrl(resUrl.trim())) {
      showToast('URL tài nguyên phải bắt đầu bằng http:// hoặc https://.', 'error');
      return;
    }
    if (!editing) {
      setPendingResources((prev) => [
        ...prev,
        {
          tempId: `pending-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          title: resTitle.trim(),
          resourceType: resType,
          url: resUrl.trim(),
        },
      ]);
      setResTitle('');
      setResUrl('');
      showToast('Đã thêm tài nguyên (sẽ lưu cùng bài học).', 'success');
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
    if (!editing) {
      setPendingResources((prev) => prev.filter((pr) => pr.tempId !== resId));
      showToast('Đã xóa tài nguyên khỏi danh sách.', 'success');
      return;
    }
    try {
      await adminService.deleteResource(resId, editing.id);
      showToast('Đã xóa tài nguyên.', 'success');
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Xóa tài nguyên thất bại.', 'error');
    }
  };

  const handleTogglePublish = async (row: LessonRow) => {
    if (togglingId) return;
    setTogglingId(row.id);
    try {
      await adminService.toggleLessonPublish(row.id, !row.isPublished);
      showToast(
        !row.isPublished
          ? `Đã hiển thị bài học"${row.title}".`
          : `Đã ẩn bài học"${row.title}".`,
'success'
      );
      await loadData();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái.', 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget || deleting) return;
    setDeleting(true);
    try {
      await adminService.deleteLesson(deleteTarget.id);
      showToast(`Đã xóa bài học"${deleteTarget.title}".`, 'success');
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
        <div className="min-w-[220px]">
          <p className="font-semibold text-[#0F172A] leading-snug" title={row.title}>
            {row.title}
          </p>
          <p
            className="text-[12px] text-[#64748B] truncate max-w-md mt-0.5"
            title={`${row.courseTitle} • ${row.chapterTitle}`}
          >
            {row.courseTitle} · {row.chapterTitle}
          </p>
        </div>
      ),
    },
    {
      key: 'video',
      header: 'Video',
      width: '112px',
      render: (row) => (
        <Badge tone={row.videoUrl ? 'info' : 'neutral'}>
          {row.videoUrl ? 'Có video' : 'Chưa có'}
        </Badge>
      ),
    },
    {
      key: 'duration',
      header: 'Thời lượng',
      width: '104px',
      align: 'center',
      render: (row) => (
        <span className="text-[13px] text-[#475569] tabular-nums whitespace-nowrap">
          {row.durationMinutes > 0 ? `${row.durationMinutes} phút` : '—'}
        </span>
      ),
    },
    {
      key: 'rag',
      header: 'RAG Embedding',
      width: '132px',
      render: (row) => {
        const meta = RAG_META[row.embeddingStatus] ?? {
          label: row.embeddingStatus,
          tone: 'neutral' as BadgeTone,
        };
        return <Badge tone={meta.tone}>{meta.label}</Badge>;
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '124px',
      render: (row) => (
        <Badge tone={row.isPublished ? 'success' : 'neutral'}>
          {row.isPublished ? 'Đang hiển thị' : 'Đang ẩn'}
        </Badge>
      ),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '240px',
      align: 'right',
      render: (row) => (
        <div className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <button
            type="button"
            disabled={togglingId === row.id}
            onClick={() => handleTogglePublish(row)}
            title={row.isPublished ? 'Ẩn bài học' : 'Hiển thị bài học'}
            aria-label={row.isPublished ? 'Ẩn bài học' : 'Hiển thị bài học'}
            className="h-8 w-8 rounded-[7px] border border-[#E5E7EB] bg-white text-[#475569] hover:bg-[#F5F3FF] hover:text-[#6D28D9] hover:border-[#DDD6FE] disabled:opacity-50 inline-flex items-center justify-center transition-colors"
          >
            {row.isPublished ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
          <Button
            variant="secondary"
            size="sm"
            leftIcon={<Pencil className="h-3.5 w-3.5" />}
            onClick={() => openEditStudio(row)}
          >
            Lesson Studio
          </Button>
          <button
            type="button"
            onClick={() => setDeleteTarget(row)}
            title="Xóa bài học"
            aria-label="Xóa bài học"
            className="h-8 w-8 rounded-[7px] text-[#DC2626] hover:bg-[#FEF2F2] hover:text-[#B91C1C] inline-flex items-center justify-center transition-colors"
          >
            <Trash2 className="h-3.5 w-3.5" />
          </button>
        </div>
      ),
    },
  ];

  // ==================== MÀN HÌNH 2: STUDIO SOẠN BÀI HỌC ====================
  if (studioOpen) {
    const ragMeta = editing
      ? RAG_META[editing.embeddingStatus] ?? {
          label: editing.embeddingStatus,
          tone: 'neutral' as BadgeTone,
        }
      : null;

    const previewObjectives = objectivesText
      .split('\n')
      .map((line) => line.trim())
      .filter(Boolean);

    return (
      <div className="space-y-5 pb-6">
        {/* Studio Header & Action Bar */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 pb-4 border-b border-[#E5E1EF]">
          <div className="flex items-start sm:items-center gap-3 min-w-0">
            <Button
              variant="outline"
              size="sm"
              leftIcon={<ArrowLeft className="h-4 w-4" />}
              onClick={handleRequestLeaveStudio}
              className="shrink-0"
            >
              Quay lại
            </Button>
            <div className="min-w-0">
              <h1 className="text-[19px] sm:text-[21px] font-bold text-[#0F172A] truncate uppercase">
                {editing ? `Chỉnh sửa bài học — Lesson Studio` : 'Tạo bài học mới — Lesson Studio'}
              </h1>
              <p className="text-[12.5px] text-[#64748B] truncate">
                {editing ? `${editing.courseTitle} · ${editing.chapterTitle}` : 'Biên soạn nội dung Markdown, video bài giảng, tài nguyên và theo dõi RAG.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            {saveIndicator !== 'idle' && (
              <span
                className={cn(
'inline-flex items-center gap-1.5 text-[12px] font-medium px-2.5 py-1 rounded-full',
                  saveIndicator === 'unsaved' && 'bg-[#FFFBEB] text-[#B45309]',
                  saveIndicator === 'saving' && 'bg-[#F1F5F9] text-[#475569]',
                  saveIndicator === 'saved' && 'bg-[#F0FDF4] text-[#15803D]',
                  saveIndicator === 'error' && 'bg-[#FEF2F2] text-[#DC2626]'
                )}
              >
                <span
                  className={cn(
'h-1.5 w-1.5 rounded-full',
                    saveIndicator === 'unsaved' && 'bg-[#D97706]',
                    saveIndicator === 'saving' && 'bg-[#64748B]',
                    saveIndicator === 'saved' && 'bg-[#16A34A]',
                    saveIndicator === 'error' && 'bg-[#DC2626]'
                  )}
                />
                {saveIndicator === 'unsaved' && 'Chưa lưu thay đổi'}
                {saveIndicator === 'saving' && 'Đang lưu...'}
                {saveIndicator === 'saved' && 'Đã lưu'}
                {saveIndicator === 'error' && 'Lưu thất bại'}
              </span>
            )}

            <Button
              variant="outline"
              size="sm"
              leftIcon={<Eye className="h-3.5 w-3.5" />}
              onClick={() => setStudioTab(studioTab === 'preview' ? 'content' : 'preview')}
            >
              {studioTab === 'preview' ? 'Quay lại soạn thảo' : 'Xem trước'}
            </Button>

            <Button
              size="sm"
              loading={saving}
              leftIcon={<Save className="h-3.5 w-3.5" />}
              onClick={() => void handleSave()}
            >
              Lưu bài học
            </Button>
          </div>
        </div>

        {/* 2-Column Studio Body (Left ~68%, Right ~32%) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left Main Column */}
          <div className="lg:col-span-8 space-y-5 min-w-0">
            {/* Basic Info Card */}
            <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-[15px] font-semibold text-[#0F172A]">1. Thông tin cơ bản</h2>
                <Badge tone={isPublished ? 'success' : 'neutral'}>
                  {isPublished ? 'Đang hiển thị' : 'Đang ẩn'}
                </Badge>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <FormField
                  label="Thuộc chương học"
                  htmlFor="studio-ch"
                  required
                  error={fieldErrors.chapterId}
                >
                  <Select
                    id="studio-ch"
                    value={formChapterId}
                    onChange={(e) => {
                      setFormChapterId(e.target.value);
                      if (fieldErrors.chapterId) {
                        setFieldErrors((p) => ({ ...p, chapterId: undefined }));
                      }
                    }}
                    placeholder="Chọn chương học..."
                    options={chapters.map((ch) => ({
                      value: ch.id,
                      label: `${ch.courseTitle} — ${ch.title}`,
                    }))}
                  />
                </FormField>

                <FormField
                  label="Tên bài học"
                  htmlFor="studio-title"
                  required
                  error={fieldErrors.title}
                >
                  <Input
                    id="studio-title"
                    value={title}
                    onChange={(e) => handleTitleChange(e.target.value)}
                    placeholder="VD: Bài 1: Biến và kiểu dữ liệu"
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3.5 items-start">
                <FormField
                  label="Slug (tự sinh)"
                  htmlFor="studio-slug"
                  error={fieldErrors.slug}
                  className="sm:col-span-2"
                >
                  <Input
                    id="studio-slug"
                    value={slug}
                    disabled
                    placeholder="tu-dong-sinh-tu-ten-bai-hoc"
                    className="text-[13px] bg-[#F8FAFC] text-[#64748B] cursor-not-allowed select-none"
                  />
                </FormField>

                <FormField
                  label="Thời lượng (phút)"
                  htmlFor="studio-dur"
                  error={fieldErrors.durationMinutes}
                >
                  <Input
                    id="studio-dur"
                    type="number"
                    min={0}
                    value={durationMinutes}
                    onChange={(e) => setDurationMinutes(Math.max(0, Number(e.target.value) || 0))}
                  />
                </FormField>

                <FormField
                  label="Thứ tự"
                  htmlFor="studio-order"
                  hint="Tự động hoán đổi/đẩy thứ tự nếu trùng."
                  error={fieldErrors.orderIndex}
                >
                  <Input
                    id="studio-order"
                    type="number"
                    min={1}
                    value={orderIndex}
                    onChange={(e) => setOrderIndex(Math.max(1, Number(e.target.value) || 1))}
                  />
                </FormField>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 items-start">
                <FormField label="Loại mục học" htmlFor="studio-type">
                  <Select
                    id="studio-type"
                    value={lessonType}
                    onChange={(e) => {
                      const next = e.target.value as 'Theory' | 'Practice' | 'Quiz';
                      setLessonType(next);
                      if (next === 'Practice' && !problemId && chapterProblems[0]) {
                        setProblemId(chapterProblems[0].id);
                      }
                    }}
                    options={[
                      { value: 'Theory', label: 'Bài học lý thuyết (Video/Markdown)' },
                      { value: 'Practice', label: 'Bài tập thực hành (Code)' },
                      { value: 'Quiz', label: 'Kiểm tra cuối chương (Quiz)' },
                    ]}
                  />
                </FormField>

                {lessonType === 'Quiz' && (
                  <>
                    <FormField
                      label="Điểm đạt tối thiểu (%)"
                      htmlFor="studio-pass-score"
                      hint="Từ 50% đến 100%"
                    >
                      <Input
                        id="studio-pass-score"
                        type="number"
                        min={50}
                        max={100}
                        value={passScorePercent}
                        onChange={(e) =>
                          setPassScorePercent(
                            Math.min(100, Math.max(50, Number(e.target.value) || 80))
                          )
                        }
                      />
                    </FormField>
                    <FormField
                      label="Số câu mỗi lượt thi"
                      htmlFor="studio-quiz-count"
                      hint="Để trống nếu thi toàn bộ ngân hàng câu hỏi"
                    >
                      <Input
                        id="studio-quiz-count"
                        type="number"
                        min={1}
                        value={quizQuestionCount}
                        onChange={(e) => setQuizQuestionCount(e.target.value)}
                        placeholder="Tất cả"
                      />
                    </FormField>
                  </>
                )}

                {lessonType === 'Practice' && (
                  <FormField
                    label="Bài tập lập trình (Phạm vi Khóa học)"
                    htmlFor="studio-problem"
                    required
                    hint={
                      formCourse
                        ? `Chỉ hiển thị bài tập phạm vi Khóa học thuộc danh mục "${formCourse.title}". Tạo/nhân bản mới tại Quản lý bài tập.`
                        : 'Tạo hoặc nhân bản bài tập phạm vi Khóa học tại Quản lý bài tập.'
                    }
                  >
                    <Select
                      id="studio-problem"
                      value={problemId}
                      onChange={(e) => setProblemId(e.target.value)}
                      options={[
                        {
                          value: '',
                          label:
                            chapterProblems.length > 0
                              ? '-- Chọn bài tập --'
                              : '-- Chưa có bài tập Khóa học phù hợp --',
                        },
                        ...chapterProblems.map((p) => ({
                          value: p.id,
                          label: `${p.code} — ${p.title} (${p.difficulty})`,
                        })),
                      ]}
                    />
                  </FormField>
                )}

                {!editing && (
                  <FormField
                    label="Vị trí đặt trong chương"
                    htmlFor="studio-insert-after"
                    hint="Tự động đẩy thứ tự các bài phía sau."
                  >
                    <Select
                      id="studio-insert-after"
                      value={insertAfterLessonId}
                      onChange={(e) => setInsertAfterLessonId(e.target.value)}
                      options={[
                        { value: '', label: 'Theo số thứ tự (mặc định cuối chương)' },
                        ...lessons
                          .filter((l) => l.chapterId === formChapterId)
                          .sort((a, b) => a.orderIndex - b.orderIndex)
                          .map((l) => ({
                            value: l.id,
                            label: `Ngay sau: ${l.orderIndex}. ${l.title}`,
                          })),
                      ]}
                    />
                  </FormField>
                )}
              </div>

              <div className="pt-1">
                <Switch
                  checked={isPublished}
                  onChange={setIsPublished}
                  label="Xuất bản bài học cho học viên (tắt để giữ ở trạng thái ẩn)"
                />
              </div>
            </div>

            {/* Studio Tabs: Markdown / Video / Resources / Preview */}
            <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-5 space-y-4">
              <Tabs
                activeKey={studioTab}
                onChange={(k) => setStudioTab(k as StudioTab)}
                items={[
                  { key: 'content', label: 'Soạn thảo Markdown', icon: <FileText className="h-3.5 w-3.5" /> },
                  { key: 'video', label: 'Video bài giảng', icon: <Video className="h-3.5 w-3.5" /> },
                  {
                    key: 'resources',
                    label: `Tài nguyên (${lessonResources.length})`,
                    icon: <Paperclip className="h-3.5 w-3.5" />,
                  },
                  ...(lessonType === 'Quiz'
                    ? [
                        {
                          key: 'quiz',
                          label: 'Ngân hàng câu hỏi Quiz',
                          icon: <CheckCircle2 className="h-3.5 w-3.5" />,
                        },
                      ]
                    : []),
                  { key: 'preview', label: 'Xem thử góc nhìn Client', icon: <Eye className="h-3.5 w-3.5" /> },
                ]}
              />

              {studioTab === 'quiz' && lessonType === 'Quiz' && (
                editing ? (
                  <AdminQuizQuestionsTab
                    lessonId={editing.id}
                    chapterLessons={lessons.filter((l) => l.chapterId === formChapterId)}
                  />
                ) : (
                  <div className="rounded-[10px] border border-[#E5E7EB] bg-[#F8FAFC] p-5 text-[13.5px] text-[#4B5563]">
                    Vui lòng bấm <strong>Lưu bài học</strong> trước, sau đó bạn có thể thêm ngân hàng câu hỏi trắc nghiệm ngay tại tab này.
                  </div>
                )
              )}

              {studioTab === 'content' && (
                <div className="space-y-3">
                  {/* Markdown Formatting Toolbar + View Mode Switch */}
                  <div className="flex flex-wrap items-center justify-between gap-2 p-2 rounded-[8px] bg-[#F8FAFC] border border-[#E5E7EB]">
                    <div className="flex flex-wrap items-center gap-1">
                      <button
                        type="button"
                        onClick={() => insertSnippet('## Tiêu đề mục mới')}
                        title="Chèn Heading cấp 2"
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-[6px] text-[12px] font-medium text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Heading2 className="h-3.5 w-3.5" />
                        <span>Heading</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('**Chữ in đậm**')}
                        title="In đậm"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-[6px] text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Bold className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('*Chữ in nghiêng*')}
                        title="In nghiêng"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-[6px] text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Italic className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('- Mục 1\n- Mục 2\n- Mục 3')}
                        title="Danh sách không thứ tự"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-[6px] text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <List className="h-3.5 w-3.5" />
                      </button>
                      <span className="h-4 w-px bg-[#E5E7EB] mx-0.5" aria-hidden="true" />
                      <button
                        type="button"
                        onClick={() => insertSnippet('```csharp\n// Nhập mã nguồn tại đây\n```')}
                        title="Chèn khối mã nguồn"
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-[6px] text-[12px] font-medium text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Code className="h-3.5 w-3.5" />
                        <span>Code</span>
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          insertSnippet(
'| Cột 1 | Cột 2 | Ghi chú |\n| :--- | :--- | :--- |\n| Giá trị A | Giá trị B | Mô tả |'
                          )
                        }
                        title="Chèn bảng"
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-[6px] text-[12px] font-medium text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <TableIcon className="h-3.5 w-3.5" />
                        <span>Bảng</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('> **Lưu ý quan trọng:** Giải thích điểm cần chú ý.')}
                        title="Chèn Callout / Trích dẫn"
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-[6px] text-[12px] font-medium text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Quote className="h-3.5 w-3.5" />
                        <span>Callout</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('[Tài liệu tham khảo](https://learn.microsoft.com)')}
                        title="Chèn liên kết"
                        className="inline-flex items-center gap-1 h-7 px-2 rounded-[6px] text-[12px] font-medium text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Link2 className="h-3.5 w-3.5" />
                        <span>Liên kết</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => insertSnippet('---')}
                        title="Đường phân cách"
                        className="inline-flex items-center justify-center h-7 w-7 rounded-[6px] text-[#334155] hover:bg-white hover:text-[#6D28D9] transition-colors"
                      >
                        <Minus className="h-3.5 w-3.5" />
                      </button>
                    </div>

                    {/* Source / Split / Preview Switch */}
                    <div className="inline-flex items-center rounded-[7px] border border-[#E5E7EB] bg-white p-0.5 text-[11.5px]">
                      {(
                        [
                          { key: 'source', label: 'Source' },
                          { key: 'split', label: 'Split', icon: Columns2 },
                          { key: 'preview', label: 'Preview' },
                        ] as const
                      ).map((mode) => (
                        <button
                          key={mode.key}
                          type="button"
                          onClick={() => setMdViewMode(mode.key)}
                          className={cn(
'inline-flex items-center gap-1 px-2 py-1 rounded-[5px] font-medium transition-colors',
                            mdViewMode === mode.key
                              ? 'bg-[#6D28D9] text-white'
                              : 'text-[#64748B] hover:text-[#0F172A]'
                          )}
                        >
                          {'icon' in mode && <mode.icon className="h-3 w-3" />}
                          <span>{mode.label}</span>
                        </button>
                      ))}
                    </div>
                  </div>

                  {fieldErrors.contentMarkdown && (
                    <p className="text-[12px] text-[#DC2626]">{fieldErrors.contentMarkdown}</p>
                  )}

                  {mdViewMode === 'source' && (
                    <Textarea
                      rows={20}
                      value={contentMarkdown}
                      onChange={(e) => {
                        setContentMarkdown(e.target.value);
                        if (fieldErrors.contentMarkdown) {
                          setFieldErrors((p) => ({ ...p, contentMarkdown: undefined }));
                        }
                      }}
                      className="text-[13px] leading-relaxed p-3.5"
                      placeholder="Soạn thảo nội dung bài học Markdown chi tiết..."
                    />
                  )}

                  {mdViewMode === 'split' && (
                    <div className="grid grid-cols-1 xl:grid-cols-2 gap-3.5">
                      <Textarea
                        rows={20}
                        value={contentMarkdown}
                        onChange={(e) => {
                          setContentMarkdown(e.target.value);
                          if (fieldErrors.contentMarkdown) {
                            setFieldErrors((p) => ({ ...p, contentMarkdown: undefined }));
                          }
                        }}
                        className="text-[13px] leading-relaxed p-3.5"
                        placeholder="Soạn thảo nội dung bài học Markdown chi tiết..."
                      />
                      <div className="rounded-[8px] border border-[#E5E7EB] bg-[#FAFAFC] p-4 max-h-[520px] overflow-y-auto">
                        {contentMarkdown.trim() ? (
                          <MarkdownRenderer content={contentMarkdown} />
                        ) : (
                          <p className="text-[13px] text-[#94A3B8]">
                            Bản xem trước Markdown sẽ hiển thị tại đây...
                          </p>
                        )}
                      </div>
                    </div>
                  )}

                  {mdViewMode === 'preview' && (
                    <div className="rounded-[8px] border border-[#E5E7EB] bg-[#FAFAFC] p-5 min-h-[360px]">
                      {contentMarkdown.trim() ? (
                        <MarkdownRenderer content={contentMarkdown} />
                      ) : (
                        <p className="text-[13px] text-[#94A3B8]">Chưa có nội dung Markdown.</p>
                      )}
                    </div>
                  )}
                </div>
              )}

              {studioTab === 'video' && (
                <div className="space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <Badge tone={videoUrl.trim() ? 'info' : 'neutral'}>
                      {videoUrl.trim() ? 'Đã cấu hình URL video' : 'Chưa cấu hình video'}
                    </Badge>
                    {videoUrl.trim() && (
                      <button
                        type="button"
                        onClick={() => setVideoUrl('')}
                        className="text-[12px] font-medium text-[#DC2626] hover:underline"
                      >
                        Xóa URL video
                      </button>
                    )}
                  </div>
                  <FormField
                    label="URL Video bài giảng"
                    htmlFor="studio-video"
                    error={fieldErrors.videoUrl}
                    hint="Hỗ trợ đường dẫn YouTube (watch?v=... hoặc embed/...) hoặc URL video http/https hợp lệ."
                  >
                    <Input
                      id="studio-video"
                      value={videoUrl}
                      onChange={(e) => {
                        setVideoUrl(e.target.value);
                        if (fieldErrors.videoUrl) {
                          setFieldErrors((p) => ({ ...p, videoUrl: undefined }));
                        }
                      }}
                      placeholder="https://www.youtube.com/watch?v=..."
                    />
                  </FormField>
                  <VideoPlayer videoUrl={videoUrl} title={title || 'Xem trước video bài giảng'} />
                </div>
              )}

              {studioTab === 'resources' && (
                <div className="space-y-4">
                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end p-3.5 rounded-[8px] bg-[#F8FAFC] border border-[#E5E7EB]">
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
                    <p className="text-[13px] text-[#64748B]">
                      Chưa có tài nguyên nào gắn với bài học này.
                    </p>
                  ) : (
                    <ul className="divide-y divide-[#F1F5F9] rounded-[8px] border border-[#E5E7EB] overflow-hidden">
                      {lessonResources.map((r) => (
                        <li
                          key={r.id}
                          className="px-4 py-3 bg-white flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-[13.5px] font-medium text-[#0F172A] truncate">
                              {r.title}
                            </p>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[12px] text-[#6D28D9] hover:underline truncate block"
                            >
                              {r.resourceType} · {r.url}
                            </a>
                          </div>
                          <Button
                            size="sm"
                            variant="ghost"
                            className="text-[#DC2626] hover:bg-[#FEF2F2]"
                            onClick={() => void handleDeleteResource(r.id)}
                          >
                            Xóa
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}

              {studioTab === 'preview' && (
                <div className="space-y-5 p-5 rounded-[10px] border border-[#E5E7EB] bg-[#FAFAFC]">
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone="info">
                        {durationMinutes > 0 ? `${durationMinutes} phút học` : 'Chưa đặt thời lượng'}
                      </Badge>
                    </div>
                    <h2 className="text-[22px] font-bold text-[#0F172A]">
                      {title || 'Tiêu đề bài học'}
                    </h2>
                    {summaryText && <p className="text-[14px] text-[#475569]">{summaryText}</p>}
                  </div>

                  {previewObjectives.length > 0 && (
                    <div className="rounded-[8px] border border-[#E5E1EF] bg-white p-4 space-y-2">
                      <h3 className="text-[13.5px] font-semibold text-[#0F172A]">Mục tiêu bài học</h3>
                      <ul className="space-y-1 text-[13px] text-[#334155]">
                        {previewObjectives.map((obj, idx) => (
                          <li key={idx} className="flex items-start gap-2">
                            <CheckCircle2 className="h-4 w-4 text-[#16A34A] mt-0.5 shrink-0" />
                            <span>{obj}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}

                  {videoUrl.trim() && <VideoPlayer videoUrl={videoUrl} title={title} />}

                  <div className="p-5 rounded-[10px] bg-white border border-[#E5E7EB]">
                    {contentMarkdown.trim() ? (
                      <MarkdownRenderer content={contentMarkdown} />
                    ) : (
                      <p className="text-[13px] text-[#94A3B8]">Chưa có nội dung bài học.</p>
                    )}
                  </div>

                  {lessonResources.length > 0 && (
                    <div className="rounded-[8px] border border-[#E5E7EB] bg-white p-4 space-y-2">
                      <h3 className="text-[13.5px] font-semibold text-[#0F172A]">
                        Tài liệu đính kèm ({lessonResources.length})
                      </h3>
                      <ul className="space-y-1.5 text-[13px]">
                        {lessonResources.map((r) => (
                          <li key={r.id}>
                            <a
                              href={r.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[#6D28D9] hover:underline"
                            >
                              [{r.resourceType}] {r.title}
                            </a>
                          </li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Right Sticky Studio Column */}
          <aside className="lg:col-span-4 space-y-5 lg:sticky lg:top-20">
            {/* Automatic ToC */}
            <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-[14px] font-semibold text-[#0F172A]">Mục lục tự động</h3>
                <ListOrdered className="h-4 w-4 text-[#6D28D9]" />
              </div>
              {headings.length === 0 ? (
                <p className="text-[12.5px] text-[#64748B]">
                  Thêm heading <code className="text-[11.5px]">##</code> hoặc{''}
                  <code className="text-[11.5px]">###</code> trong Markdown để tự động tạo mục lục.
                </p>
              ) : (
                <ul className="space-y-1.5 text-[13px] text-[#334155] max-h-52 overflow-y-auto pr-1">
                  {headings.map((h, i) => (
                    <li
                      key={`${h.id}-${i}`}
                      className={cn(
'truncate',
                        h.level === 2 && 'font-medium text-[#0F172A]',
                        h.level === 3 && 'pl-4 text-[12px] text-[#64748B]'
                      )}
                      title={h.text}
                    >
                      • {h.text}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            {/* Objectives & Prerequisites (Frontend View-Model) */}
            <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-3">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[#0F172A]">Mục tiêu & Tiên quyết</h3>
                <Badge tone="neutral">View-model</Badge>
              </div>
              <p className="text-[11.5px] text-[#64748B]">
                Metadata hỗ trợ biên tập & xem trước tại Frontend (không tạo cột phụ trong CSDL).
              </p>
              <FormField label="Tóm tắt ngắn" htmlFor="meta-sum">
                <Textarea
                  id="meta-sum"
                  rows={2}
                  value={summaryText}
                  onChange={(e) => setSummaryText(e.target.value)}
                  placeholder="Tóm tắt 1–2 câu về nội dung bài học..."
                />
              </FormField>
              <FormField label="Mục tiêu đầu ra (mỗi dòng 1 ý)" htmlFor="meta-obj">
                <Textarea
                  id="meta-obj"
                  rows={3}
                  value={objectivesText}
                  onChange={(e) => setObjectivesText(e.target.value)}
                  placeholder="Hiểu rõ khái niệm...\nÁp dụng được vào bài tập..."
                />
              </FormField>
              <FormField label="Kiến thức tiên quyết (tùy chọn)" htmlFor="meta-pre">
                <Textarea
                  id="meta-pre"
                  rows={2}
                  value={prerequisitesText}
                  onChange={(e) => setPrerequisitesText(e.target.value)}
                  placeholder="Biến, vòng lặp cơ bản..."
                />
              </FormField>
            </div>

            {/* RAG Status & Linked Problems */}
            {editing && ragMeta && (
              <div className="rounded-[12px] border border-[#E5E7EB] bg-white p-4 space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-[14px] font-semibold text-[#0F172A]">Trạng thái RAG & Bài tập</h3>
                  <Sparkles className="h-4 w-4 text-[#6D28D9]" />
                </div>

                <div className="text-[13px] space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">RAG Embedding:</span>
                    <Badge tone={ragMeta.tone}>{ragMeta.label}</Badge>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-[#64748B]">Đồng bộ cuối:</span>
                    <span className="text-[#0F172A] text-[12.5px]">
                      {editing.lastEmbeddedAt
                        ? formatDateTime(editing.lastEmbeddedAt)
                        : 'Chưa đồng bộ'}
                    </span>
                  </div>
                </div>

                <Button
                  variant="outline"
                  size="sm"
                  className="w-full"
                  loading={syncingRag}
                  leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                  onClick={handleSyncRag}
                >
                  Đồng bộ RAG Embedding
                </Button>

                <div className="pt-2.5 border-t border-[#F1F5F9] space-y-1.5">
                  <p className="text-[12px] font-semibold text-[#0F172A]">
                    Bài tập liên kết ({relatedProblems.length})
                  </p>
                  {relatedProblems.length === 0 ? (
                    <p className="text-[12px] text-[#64748B]">
                      Chưa có bài tập nào gắn với bài học này.
                    </p>
                  ) : (
                    <ul className="space-y-1">
                      {relatedProblems.map((p) => (
                        <li
                          key={p.id}
                          className="text-[12px] flex items-center gap-1.5 text-[#334155]"
                        >
                          <FileCode2 className="h-3.5 w-3.5 text-[#6D28D9] shrink-0" />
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

        <ConfirmDialog
          open={leaveConfirmOpen}
          onClose={() => setLeaveConfirmOpen(false)}
          onConfirm={() => {
            setLeaveConfirmOpen(false);
            setStudioOpen(false);
          }}
          title="Rời khỏi Lesson Studio? "
          description="Bạn có thay đổi chưa được lưu. Nếu rời đi ngay bây giờ, các chỉnh sửa chưa lưu sẽ bị mất."
          confirmLabel="Rời đi không lưu"
        />
      </div>
    );
  }

  // ==================== MÀN HÌNH 1: DANH SÁCH BÀI HỌC ====================
  return (
    <div className="space-y-5">
      <PageHeader
        title="Quản lý bài học"
        description="Soạn thảo nội dung bài học Markdown, quản lý video, tài nguyên và theo dõi trạng thái đồng bộ tri thức RAG."
        actions={
          <div className="flex items-center gap-2">
            <AdminRefreshButton onRefresh={loadData} loading={loading} />
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateStudio}>
              Tạo bài học trong Studio
            </Button>
          </div>
        }
      />

      {/* 4 Compact Overview Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <Card
          padding="md"
          hoverable
          onClick={() => {
            setPublishFilter('');
            setVideoFilter('');
            setRagFilter('');
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            !publishFilter && !videoFilter && !ragFilter && '!bg-[#EDE9FE] dark:!bg-[#3B2673] border-[#6D28D9] dark:border-[#A78BFA] ring-2 ring-[#6D28D9]/35 dark:ring-[#A78BFA]/35 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Tổng bài học</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {totalLessonsCount}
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
            const next =
              publishFilter === 'published' && !videoFilter && !ragFilter ? '' : 'published';
            setPublishFilter(next);
            setVideoFilter('');
            setRagFilter('');
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            publishFilter === 'published' && '!bg-[#DCFCE7] dark:!bg-[#14532D]/70 border-[#16A34A] dark:border-[#4ADE80] ring-2 ring-[#16A34A]/35 dark:ring-[#4ADE80]/30 shadow-sm'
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
            const next =
              videoFilter === 'has_video' && !publishFilter && !ragFilter ? '' : 'has_video';
            setPublishFilter('');
            setVideoFilter(next);
            setRagFilter('');
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            videoFilter === 'has_video' && '!bg-[#E0F2FE] dark:!bg-[#0C4A6E]/70 border-[#0284C7] dark:border-[#38BDF8] ring-2 ring-[#0284C7]/35 dark:ring-[#38BDF8]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">Có video</p>
            <p className="text-[22px] font-bold text-[#0F172A] tabular-nums mt-0.5">
              {withVideoCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#F0F9FF] text-[#0284C7] flex items-center justify-center shrink-0">
            <Video className="h-4 w-4" />
          </span>
        </Card>

        <Card
          padding="md"
          hoverable
          onClick={() => {
            const next =
              ragFilter === 'Pending' && !publishFilter && !videoFilter ? '' : 'Pending';
            setPublishFilter('');
            setVideoFilter('');
            setRagFilter(next);
            setPage(1);
          }}
          className={cn(
'cursor-pointer select-none flex items-center justify-between gap-3',
            ragFilter === 'Pending' && '!bg-[#FEF3C7] dark:!bg-[#78350F]/65 border-[#D97706] dark:border-[#FBBF24] ring-2 ring-[#D97706]/35 dark:ring-[#FBBF24]/30 shadow-sm'
          )}
        >
          <div>
            <p className="text-[12px] font-medium text-[#64748B]">RAG cần xử lý</p>
            <p className="text-[22px] font-bold text-[#B45309] tabular-nums mt-0.5">
              {ragPendingOrFailedCount}
            </p>
          </div>
          <span className="h-9 w-9 rounded-[9px] bg-[#FFFBEB] text-[#B45309] flex items-center justify-center shrink-0">
            <Sparkles className="h-4 w-4" />
          </span>
        </Card>
      </div>

      {/* 2-Row Search, Filters & Sort Panel */}
      <div className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-3.5 space-y-2.5">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-2.5">
          <SearchInput
            value={search}
            onChange={(v) => {
              setSearch(v);
              setPage(1);
            }}
            placeholder="Tìm theo tên bài học, chương hoặc khóa học..."
            className="md:col-span-5"
          />
          <Select
            value={courseFilter}
            onChange={(e) => {
              const nextCourseId = e.target.value;
              setCourseFilter(nextCourseId);
              const keepChapter =
                chapterFilter && (!nextCourseId || chapterCourseMap.get(chapterFilter) === nextCourseId)
                  ? chapterFilter
                  : '';
              if (keepChapter !== chapterFilter) setChapterFilter(keepChapter);
              const nextParams: Record<string, string> = {};
              if (nextCourseId) nextParams.courseId = nextCourseId;
              if (keepChapter) nextParams.chapterId = keepChapter;
              setSearchParams(nextParams);
              setPage(1);
            }}
            placeholder="Tất cả khóa học"
            options={courses.map((c) => ({
              value: c.id,
              label: c.title,
            }))}
            className="md:col-span-3"
            aria-label="Lọc theo khóa học"
          />
          <Select
            value={chapterFilter}
            onChange={(e) => {
              const val = e.target.value;
              setChapterFilter(val);
              const nextParams: Record<string, string> = {};
              if (courseFilter) nextParams.courseId = courseFilter;
              if (val) nextParams.chapterId = val;
              setSearchParams(nextParams);
              setPage(1);
            }}
            placeholder="Tất cả chương học"
            options={visibleChapterOptions.map((ch) => ({
              value: ch.id,
              label: courseFilter ? ch.title : `${ch.courseTitle} — ${ch.title}`,
            }))}
            className="md:col-span-4"
            aria-label="Lọc theo chương học"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          <Select
            value={publishFilter}
            onChange={(e) => {
              setPublishFilter(e.target.value as PublishFilter);
              setPage(1);
            }}
            placeholder="Tất cả trạng thái"
            options={[
              { value: 'published', label: 'Đang hiển thị' },
              { value: 'hidden', label: 'Đang ẩn' },
            ]}
            aria-label="Lọc theo trạng thái hiển thị"
          />
          <Select
            value={ragFilter}
            onChange={(e) => {
              setRagFilter(e.target.value as RagFilter);
              setPage(1);
            }}
            placeholder="Tất cả trạng thái RAG"
            options={[
              { value: 'Pending', label: 'RAG: Chờ xử lý' },
              { value: 'Synced', label: 'RAG: Hoàn thành' },
              { value: 'Failed', label: 'RAG: Thất bại' },
            ]}
            aria-label="Lọc theo trạng thái RAG"
          />
          <Select
            value={videoFilter}
            onChange={(e) => {
              setVideoFilter(e.target.value as VideoFilter);
              setPage(1);
            }}
            placeholder="Tất cả video"
            options={[
              { value: 'has_video', label: 'Có video' },
              { value: 'no_video', label: 'Chưa có video' },
            ]}
            aria-label="Lọc theo video"
          />
          <Select
            value={sortBy}
            onChange={(e) => {
              setSortBy(e.target.value as LessonSortOption);
              setPage(1);
            }}
            options={[
              { value: 'order', label: 'Thứ tự bài học' },
              { value: 'title_asc', label: 'Tên bài A → Z' },
              { value: 'title_desc', label: 'Tên bài Z → A' },
              { value: 'duration_asc', label: 'Thời lượng tăng dần' },
              { value: 'duration_desc', label: 'Thời lượng giảm dần' },
              { value: 'newest', label: 'Mới nhất' },
              { value: 'oldest', label: 'Cũ nhất' },
            ]}
            aria-label="Sắp xếp bài học"
          />
        </div>

        {hasActiveFilter && (
          <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#F1F5F9] text-[12.5px]">
            <span className="text-[#64748B]">
              Hiển thị <strong className="font-semibold text-[#0F172A]">{sorted.length}</strong> bài học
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
      ) : !loading && lessons.length === 0 ? (
        <EmptyState
          title={
            selectedChapter
              ? `Chương"${selectedChapter.title}" chưa có bài học nào`
              : 'Chưa có bài học nào trong hệ thống'
          }
          description="Nhấn tạo bài học để mở Lesson Studio và soạn thảo nội dung Markdown đầu tiên."
          action={
            <Button size="sm" leftIcon={<Plus className="h-4 w-4" />} onClick={openCreateStudio}>
              Tạo bài học trong Studio
            </Button>
          }
        />
      ) : !loading && sorted.length === 0 ? (
        <EmptyState
          title="Không tìm thấy bài học phù hợp"
          description="Thử thay đổi từ khóa tìm kiếm hoặc xóa các bộ lọc đang áp dụng."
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

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        onClose={() => {
          if (!deleting) setDeleteTarget(null);
        }}
        onConfirm={handleDelete}
        loading={deleting}
        title="Xác nhận xóa bài học"
        description={
          deleteTarget
            ? `Bạn có chắc muốn xóa bài học"${deleteTarget.title}" (${deleteTarget.courseTitle} · ${deleteTarget.chapterTitle})? Chỉ cho phép xóa cứng khi bài học chưa phát sinh tiến độ học tập và chưa liên kết bài tập. Nếu đã có học viên học, hãy chuyển sang trạng thái Ẩn.`
            : ''
        }
        confirmLabel="Xác nhận xóa"
      />
    </div>
  );
}
