import { useEffect, useMemo, useRef, useState } from 'react';
import {
  BookOpen,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  ExternalLink,
  FileText,
  ListOrdered,
  Lock,
  PanelLeftClose,
  PanelLeftOpen,
} from 'lucide-react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { useAiContext } from '@/app/providers/AiContextProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { LESSON_EDITOR_METADATA, LESSON_VIDEO_METADATA } from '@/mocks/data/lesson-metadata.mock';
import { learningService, type LessonDetailView } from '@/services';
import {
  extractMarkdownHeadings,
  MarkdownRenderer,
} from '@/shared/components/data-display/MarkdownRenderer';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { VideoPlayer, type VideoPlayerHandle } from '@/shared/components/data-display/VideoPlayer';
import { LessonNotesPanel } from '@/features/client/components/LessonNotesPanel';
import { LessonQuizWorkspace } from '@/features/client/components/LessonQuizWorkspace';
import { CelebrationBurst } from '@/shared/components/feedback/CelebrationBurst';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { ProblemCodingWorkspace } from '@/features/client/components/ProblemCodingWorkspace';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { BookmarkButton } from '@/shared/components/ui/BookmarkButton';
import { Button } from '@/shared/components/ui/Button';
import { IconButton } from '@/shared/components/ui/IconButton';
import { Tabs } from '@/shared/components/ui/Tabs';
import { getCategoryTheme } from '@/shared/utils/category-theme';
import { cn } from '@/shared/utils/cn';
import { formatFileSize } from '@/shared/utils/format';

function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const minutes = Math.floor(clamped / 60);
  const seconds = clamped % 60;
  if (minutes > 0) {
    return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
  }
  return `${seconds}s`;
}

export function LessonLearningPage() {
  const { lessonId = '' } = useParams();
  const [searchParams] = useSearchParams();
  const videoContainerRef = useRef<HTMLDivElement | null>(null);
  const videoPlayerRef = useRef<VideoPlayerHandle | null>(null);
  const initialVideoTime = useMemo(() => {
    const raw = searchParams.get('t');
    if (raw) {
      const parsed = Number(raw);
      if (Number.isFinite(parsed) && parsed >= 0) return Math.floor(parsed);
    }
    if (!lessonId || typeof window === 'undefined') return null;
    try {
      const saved = window.localStorage.getItem(`codelearn_video_pos_${lessonId}`);
      if (!saved) return null;
      const parsed = Number(saved);
      return Number.isFinite(parsed) && parsed >= 5 ? Math.floor(parsed) : null;
    } catch {
      return null;
    }
  }, [searchParams, lessonId]);
  const [readingProgress, setReadingProgress] = useState(0);
  const [celebrating, setCelebrating] = useState(false);
  const [highlightNextBtn, setHighlightNextBtn] = useState(false);
  const { user } = useAuth();
  const { setAiContext, clearAiContext } = useAiContext();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [data, setData] = useState<LessonDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [toggling, setToggling] = useState(false);
  const [remainingSeconds, setRemainingSeconds] = useState(0);
  const [isTabVisible, setIsTabVisible] = useState(
    () => typeof document === 'undefined' || document.visibilityState === 'visible'
  );
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [mobileSyllabusOpen, setMobileSyllabusOpen] = useState(false);
  const [rightTab, setRightTab] = useState<'toc' | 'resources'>('toc');

  // Ghi nhớ vị trí phát video theo từng bài học
  useEffect(() => {
    if (!lessonId || !data?.lesson.videoUrl) return;
    const storageKey = `codelearn_video_pos_${lessonId}`;

    const savePosition = () => {
      const current = videoPlayerRef.current?.getCurrentTime();
      if (current === null || current === undefined || !Number.isFinite(current)) return;
      try {
        if (current >= 5) {
          window.localStorage.setItem(storageKey, String(Math.floor(current)));
        }
      } catch {
        // Bỏ qua khi trình duyệt chặn localStorage.
      }
    };

    const timer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        savePosition();
      }
    }, 5000);
    window.addEventListener('beforeunload', savePosition);

    return () => {
      savePosition();
      window.clearInterval(timer);
      window.removeEventListener('beforeunload', savePosition);
    };
  }, [lessonId, data?.lesson.videoUrl]);

  // Thanh tiến độ đọc cho bài học lý thuyết
  useEffect(() => {
    const isTheory =
      Boolean(data) &&
      !(data?.lesson.lessonType?.toLowerCase() === 'practice' && Boolean(data.lesson.problemId)) &&
      data?.lesson.lessonType?.toLowerCase() !== 'quiz';

    if (!isTheory) {
      setReadingProgress(0);
      return;
    }

    const updateProgress = () => {
      const doc = document.documentElement;
      const scrollable = doc.scrollHeight - window.innerHeight;
      if (scrollable <= 0) {
        setReadingProgress(0);
        return;
      }
      const pct = Math.min(100, Math.max(0, Math.round((window.scrollY / scrollable) * 100)));
      setReadingProgress(pct);
    };

    updateProgress();
    window.addEventListener('scroll', updateProgress, { passive: true });
    window.addEventListener('resize', updateProgress);
    return () => {
      window.removeEventListener('scroll', updateProgress);
      window.removeEventListener('resize', updateProgress);
    };
  }, [data]);

  const loadLesson = async () => {
    if (!user || !lessonId) return;
    setLoading(true);
    setError('');
    try {
      const res = await learningService.getLessonDetail(lessonId, user.id);
      setData(res);
      const isPractice =
        res.lesson.lessonType?.toLowerCase() === 'practice' && Boolean(res.lesson.problemId);
      const isQuiz = res.lesson.lessonType?.toLowerCase() === 'quiz';
      setSidebarOpen(!isPractice);
      setRemainingSeconds(
        isPractice || isQuiz || res.isCompleted ? 0 : Math.max(0, res.remainingStudySeconds ?? 0)
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bài học.');
    } finally {
      setLoading(false);
    }
  };

  const refreshLessonQuietly = async () => {
    if (!user || !lessonId) return;
    try {
      const res = await learningService.getLessonDetail(lessonId, user.id);
      setData(res);
    } catch {
      // Bỏ qua lỗi refresh ngầm để không làm mất trạng thái đang học.
    }
  };

  useEffect(() => {
    void loadLesson();
  }, [lessonId, user?.id]);

  useEffect(() => {
    const handleVisibilityChange = () => {
      const visible = document.visibilityState === 'visible';
      setIsTabVisible(visible);

      const isPractice =
        data?.lesson.lessonType?.toLowerCase() === 'practice' && Boolean(data.lesson.problemId);
      const isQuiz = data?.lesson.lessonType?.toLowerCase() === 'quiz';
      if (visible && data && !isPractice && !isQuiz && !data.isCompleted && user?.role !== 'Admin') {
        void learningService
          .recordLessonHeartbeat(data.lesson.id, true)
          .then((res) => setRemainingSeconds(Math.max(0, res.remainingStudySeconds)))
          .catch(() => {});
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => document.removeEventListener('visibilitychange', handleVisibilityChange);
  }, [data?.lesson.id, data?.isCompleted, user?.role]);

  useEffect(() => {
    const isPractice =
      data?.lesson.lessonType?.toLowerCase() === 'practice' && Boolean(data.lesson.problemId);
    const isQuiz = data?.lesson.lessonType?.toLowerCase() === 'quiz';
    if (
      !data ||
      isPractice ||
      isQuiz ||
      data.isCompleted ||
      user?.role === 'Admin' ||
      !isTabVisible ||
      remainingSeconds <= 0
    ) {
      return;
    }

    const activeLessonId = data.lesson.id;
    let flushedOnExit = false;

    const flushHeartbeat = () => {
      if (flushedOnExit) return;
      flushedOnExit = true;
      void learningService.recordLessonHeartbeat(activeLessonId, false, true).catch(() => {});
    };

    const countdownTimer = window.setInterval(() => {
      setRemainingSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);

    const heartbeatTimer = window.setInterval(() => {
      void learningService
        .recordLessonHeartbeat(activeLessonId, false)
        .then((res) => setRemainingSeconds(Math.max(0, res.remainingStudySeconds)))
        .catch(() => {});
    }, 10000);

    window.addEventListener('pagehide', flushHeartbeat);

    return () => {
      window.clearInterval(countdownTimer);
      window.clearInterval(heartbeatTimer);
      window.removeEventListener('pagehide', flushHeartbeat);
      flushHeartbeat();
    };
  }, [data?.lesson.id, data?.isCompleted, user?.role, isTabVisible, remainingSeconds > 0]);

  const headings = useMemo(
    () => (data?.lesson.contentMarkdown ? extractMarkdownHeadings(data.lesson.contentMarkdown) : []),
    [data?.lesson.contentMarkdown]
  );

  const handleToggleComplete = async () => {
    if (!user || !data) return;
    setToggling(true);
    const nextState = !data.isCompleted;
    try {
      await learningService.toggleLessonComplete(data.lesson.id, user.id, nextState);
      if (nextState) {
        setCelebrating(true);
        setHighlightNextBtn(true);
        window.setTimeout(() => setHighlightNextBtn(false), 2500);
      }
      showToast(
        nextState ? 'Đã đánh dấu hoàn thành bài học.' : 'Đã bỏ đánh dấu hoàn thành.',
        'success'
      );
      await loadLesson();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Cập nhật tiến độ thất bại.', 'error');
    } finally {
      setToggling(false);
    }
  };

  useEffect(() => {
    if (!data) return;
    setAiContext({
      lessonId: data.lesson.id,
      lessonTitle: data.lesson.title,
    });
  }, [data, setAiContext]);

  useEffect(() => {
    return () => clearAiContext();
  }, [clearAiContext]);

  if (loading) return <PageSkeleton />;
  if (error || !data) {
    return <ErrorState message={error || 'Không tìm thấy bài học.'} onRetry={loadLesson} />;
  }

  const allLessons = data.chapters.flatMap((ch) => ch.lessons);
  const completedCount = allLessons.filter((l) => l.isCompleted).length;
  const isAdmin = user?.role === 'Admin';
  const isPracticeLesson =
    data.lesson.lessonType?.toLowerCase() === 'practice' && Boolean(data.lesson.problemId);
  const isQuizLesson = data.lesson.lessonType?.toLowerCase() === 'quiz';
  const isWaitingMinStudy =
    !isPracticeLesson && !isQuizLesson && !data.isCompleted && !isAdmin && remainingSeconds > 0;
  const nextLessonMeta = data.nextLessonId
    ? allLessons.find((l) => l.id === data.nextLessonId)
    : null;
  const isNextLocked = Boolean(nextLessonMeta?.isLocked && !isAdmin);
  const completeButtonLabel = data.isCompleted
    ? 'Đã hoàn thành'
    : isWaitingMinStudy
      ? `Cần học thêm ${formatCountdown(remainingSeconds)}`
      : 'Hoàn thành bài học';
  const videoMeta = LESSON_VIDEO_METADATA[data.lesson.id];
  const editorMeta = LESSON_EDITOR_METADATA[data.lesson.id];
  const catTheme = getCategoryTheme(data.course.categoryId);

  const syllabusSidebar = (sidebarOpen || mobileSyllabusOpen) && (
    <aside
      className={cn(
        'lg:col-span-3 min-w-0 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 lg:sticky lg:top-20 max-h-[70vh] lg:max-h-[80vh] overflow-y-auto space-y-4 shadow-xs',
        !sidebarOpen && 'lg:hidden',
        !mobileSyllabusOpen && 'hidden lg:block'
      )}
    >
      <ProgressBar
        value={completedCount}
        max={allLessons.length}
        label={`Tiến độ (${completedCount}/${allLessons.length})`}
        showPercent
        size="sm"
      />
      <div className="space-y-3 pt-2 border-t border-[var(--color-hairline)]">
        {data.chapters.map((ch) => (
          <div key={ch.id}>
            <p className="text-[12px] font-semibold text-[var(--color-ink)] mb-1.5">{ch.title}</p>
            <ul className="space-y-0.5">
              {ch.lessons.map((l) => {
                const active = l.id === data.lesson.id;
                const locked = Boolean(l.isLocked) && !isAdmin;
                return (
                  <li key={l.id}>
                    {locked ? (
                      <div
                        title="Hoàn thành bài học trước để mở khóa"
                        className="flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] text-[#94A3B8] cursor-not-allowed select-none"
                      >
                        <Lock className="h-3.5 w-3.5 shrink-0 text-[#94A3B8]" />
                        <span className="truncate">{l.title}</span>
                      </div>
                    ) : (
                      <Link
                        to={ROUTES.CLIENT.LESSON_LEARNING(l.id)}
                        className={cn(
                          'flex items-center gap-2 px-2.5 py-1.5 rounded-[6px] text-[13px] transition-colors',
                          active
                            ? 'bg-[#6D28D9] text-white font-medium'
                            : 'text-[var(--color-ink-secondary)] hover:bg-[var(--color-surface-soft)]'
                        )}
                      >
                        <CheckCircle2
                          className={cn(
                            'h-3.5 w-3.5 shrink-0',
                            l.isCompleted
                              ? active
                                ? 'text-[#7CEBCB]'
                                : 'text-[#16834A]'
                              : active
                                ? 'text-white/70'
                                : 'text-[#94A3B8]'
                          )}
                        />
                        <span className="truncate">{l.title}</span>
                      </Link>
                    )}
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </div>
    </aside>
  );

  return (
    <div className={cn('space-y-4', isPracticeLesson && 'pb-6')}>
      {!isPracticeLesson && !isQuizLesson && (
        <div
          aria-hidden="true"
          className="fixed top-0 left-0 right-0 z-50 h-[2px] bg-transparent pointer-events-none"
        >
          <div
            className="h-full bg-[var(--color-brand)] transition-[width] duration-150 ease-out"
            style={{ width: `${readingProgress}%` }}
          />
        </div>
      )}
      {/* Top context bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-[var(--color-hairline)]">
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Khóa học', to: ROUTES.CLIENT.COURSES },
            { label: data.course.title, to: ROUTES.CLIENT.COURSE_DETAIL(data.course.id) },
            { label: data.lesson.title },
          ]}
        />
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<ListOrdered className="h-4 w-4" />}
            onClick={() => setMobileSyllabusOpen((p) => !p)}
            className="lg:hidden"
          >
            {mobileSyllabusOpen ? 'Ẩn lộ trình' : `Lộ trình (${completedCount}/${allLessons.length})`}
          </Button>
          <IconButton
            label={sidebarOpen ? 'Thu gọn lộ trình chương' : 'Mở lộ trình chương'}
            variant="outline"
            size="sm"
            onClick={() => setSidebarOpen((p) => !p)}
            className="hidden lg:inline-flex"
          >
            {sidebarOpen ? <PanelLeftClose className="h-4 w-4" /> : <PanelLeftOpen className="h-4 w-4" />}
          </IconButton>
          {isPracticeLesson ? (
            <>
              {data.isCompleted ? (
                <Badge tone="success" icon={<CheckCircle2 className="h-3.5 w-3.5" />}>
                  Đã hoàn thành
                </Badge>
              ) : isAdmin ? (
                <Button
                  variant="primary"
                  size="sm"
                  loading={toggling}
                  leftIcon={<CheckCircle2 className="h-4 w-4" />}
                  onClick={handleToggleComplete}
                >
                  Hoàn thành bài học
                </Button>
              ) : (
                <Badge tone="brand">Đạt Accepted để hoàn thành</Badge>
              )}
              <Button
                variant="outline"
                size="sm"
                disabled={!data.prevLessonId}
                leftIcon={<ChevronLeft className="h-4 w-4" />}
                onClick={() =>
                  data.prevLessonId && navigate(ROUTES.CLIENT.LESSON_LEARNING(data.prevLessonId))
                }
              >
                Bài trước
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!data.nextLessonId || isNextLocked}
                title={isNextLocked ? 'Hoàn thành bài học hiện tại để mở khóa bài tiếp theo' : undefined}
                rightIcon={isNextLocked ? <Lock className="h-3.5 w-3.5" /> : <ChevronRight className="h-4 w-4" />}
                onClick={() =>
                  data.nextLessonId && !isNextLocked && navigate(ROUTES.CLIENT.LESSON_LEARNING(data.nextLessonId))
                }
              >
                Bài tiếp theo
              </Button>
            </>
          ) : isQuizLesson ? (
            <Badge tone={data.isCompleted ? 'success' : 'purple'}>
              {data.isCompleted ? 'Đã vượt qua Quiz' : 'Đạt Quiz để hoàn thành'}
            </Badge>
          ) : (
            <Button
              variant={data.isCompleted ? 'secondary' : 'primary'}
              size="sm"
              loading={toggling}
              disabled={isWaitingMinStudy}
              title={
                isWaitingMinStudy
                  ? 'Cần học tối thiểu 60% thời lượng bài học trước khi đánh dấu hoàn thành'
                  : undefined
              }
              leftIcon={isWaitingMinStudy ? <Clock className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
              onClick={handleToggleComplete}
            >
              {completeButtonLabel}
            </Button>
          )}
        </div>
      </div>

      {isPracticeLesson && data.lesson.problemId ? (
        <div className={cn(sidebarOpen || mobileSyllabusOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : '')}>
          {syllabusSidebar}
          <div className={cn('min-w-0', sidebarOpen && 'lg:col-span-9')}>
            <ProblemCodingWorkspace
              problemId={data.lesson.problemId}
              onAccepted={refreshLessonQuietly}
              lessonContext={{
                chapterTitle: data.chapter.title,
                lessonTitle: data.lesson.title,
                lessonContentMarkdown: data.lesson.contentMarkdown,
                resources: data.resources,
              }}
            />
          </div>
        </div>
      ) : isQuizLesson ? (
        <div className={cn(sidebarOpen || mobileSyllabusOpen ? 'grid grid-cols-1 lg:grid-cols-12 gap-6 items-start' : '')}>
          {syllabusSidebar}
          <div className={cn('min-w-0', sidebarOpen && 'lg:col-span-9')}>
            <LessonQuizWorkspace
              lessonId={data.lesson.id}
              lessonTitle={data.lesson.title}
              chapterTitle={data.chapter.title}
              onPassed={refreshLessonQuietly}
            />
          </div>
        </div>
      ) : (
        /* 3-Zone Theory Learning Workspace */
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Zone 1: Course Syllabus Sidebar */}
          {syllabusSidebar}

        {/* Zone 2: Main Lesson Video & Reading Content */}
        <article
          className={cn(
            'min-w-0 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 sm:p-8 space-y-6 shadow-xs',
            sidebarOpen ? 'lg:col-span-6' : 'lg:col-span-9'
          )}
        >
          <header className="pb-4 border-b border-[var(--color-hairline)] space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone={catTheme.badgeTone} icon={<BookOpen className="h-3 w-3" />}>
                  {data.chapter.title}
                </Badge>
                <Badge tone="neutral" icon={<Clock className="h-3 w-3" />}>
                  {data.lesson.durationMinutes} phút học
                </Badge>
                {data.isCompleted && <Badge tone="success">Đã hoàn thành</Badge>}
              </div>
              <BookmarkButton targetType="Lesson" targetId={data.lesson.id} />
            </div>
            <h1 className="text-[24px] sm:text-[28px] font-bold text-[var(--color-ink)] tracking-tight leading-snug">
              {data.lesson.title}
            </h1>
            {editorMeta?.summary && (
              <p className="text-[14px] text-[var(--color-stone)] leading-relaxed">{editorMeta.summary}</p>
            )}
          </header>

          {/* Video Lecture Area */}
          <div ref={videoContainerRef} className="space-y-4">
            <VideoPlayer
              ref={videoPlayerRef}
              videoUrl={data.lesson.videoUrl}
              title={videoMeta?.title ?? data.lesson.title}
              channel={videoMeta?.channel}
              durationLabel={videoMeta?.durationLabel}
              summary={videoMeta?.summary}
              watchUrl={videoMeta?.watchUrl}
              initialTime={initialVideoTime}
            />
            <LessonNotesPanel
              lessonId={data.lesson.id}
              hasVideo={Boolean(data.lesson.videoUrl?.trim())}
              onGetCurrentTime={() => videoPlayerRef.current?.getCurrentTime() ?? null}
              onPauseVideo={() => videoPlayerRef.current?.pause()}
              onSeekTo={(seconds) => {
                videoPlayerRef.current?.seekTo(seconds);
                videoContainerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
              }}
            />
          </div>

          {/* Markdown Lesson Body */}
          {data.lesson.contentMarkdown.trim() ? (
            <MarkdownRenderer content={data.lesson.contentMarkdown} />
          ) : (
            <p className="text-[14px] text-[var(--color-stone)]">Bài học này chưa có nội dung.</p>
          )}

          <footer className="pt-6 border-t border-[var(--color-hairline)] flex flex-wrap items-center justify-between gap-3">
            <Button
              variant="outline"
              size="sm"
              disabled={!data.prevLessonId}
              leftIcon={<ChevronLeft className="h-4 w-4" />}
              onClick={() =>
                data.prevLessonId && navigate(ROUTES.CLIENT.LESSON_LEARNING(data.prevLessonId))
              }
            >
              Bài trước
            </Button>
            <div className="flex items-center gap-2">
              <Button
                variant={data.isCompleted ? 'secondary' : 'primary'}
                size="sm"
                loading={toggling}
                disabled={isWaitingMinStudy}
                title={
                  isWaitingMinStudy
                    ? 'Cần học tối thiểu 60% thời lượng bài học trước khi đánh dấu hoàn thành'
                    : undefined
                }
                leftIcon={isWaitingMinStudy ? <Clock className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                onClick={handleToggleComplete}
              >
                {completeButtonLabel}
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={!data.nextLessonId || isNextLocked}
                title={isNextLocked ? 'Hoàn thành bài học hiện tại để mở khóa bài tiếp theo' : undefined}
                rightIcon={isNextLocked ? <Lock className="h-3.5 w-3.5" /> : <ChevronRight className="h-4 w-4" />}
                className={cn(
                  highlightNextBtn &&
                    data.nextLessonId &&
                    !isNextLocked &&
                    'ring-2 ring-[#6D28D9]/60 border-[#6D28D9] text-[#6D28D9] dark:text-[#C4B5FD] animate-pulse'
                )}
                onClick={() =>
                  data.nextLessonId && !isNextLocked && navigate(ROUTES.CLIENT.LESSON_LEARNING(data.nextLessonId))
                }
              >
                Bài tiếp theo
              </Button>
            </div>
          </footer>
        </article>

        {/* Zone 3: ToC, Resources, Practice & AI Panel */}
        <aside className="lg:col-span-3 min-w-0 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 lg:sticky lg:top-20 space-y-4 shadow-xs">
          <Tabs
            activeKey={rightTab}
            onChange={(k) => setRightTab(k as 'toc' | 'resources')}
            items={[
              { key: 'toc', label: 'Mục lục' },
              { key: 'resources', label: 'Tài nguyên' },
            ]}
          />

          {rightTab === 'toc' && (
            <div className="space-y-3">
              <div className="flex items-center gap-1.5 text-[13px] font-semibold text-[var(--color-ink)]">
                <ListOrdered className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD]" />
                <span>Mục lục bài học</span>
              </div>
              {headings.length === 0 ? (
                <p className="text-[13px] text-[var(--color-stone)]">Bài học không có đề mục con.</p>
              ) : (
                <ul className="space-y-1 max-h-80 overflow-y-auto pr-1">
                  {headings.map((h, idx) => (
                    <li key={`${h.id}-${idx}`}>
                      <a
                        href={`#${h.id}`}
                        className={cn(
                          'block py-1 px-2 rounded-[6px] text-[13px] text-[var(--color-ink-secondary)] hover:bg-[#F3E8FF] dark:hover:bg-[#2E1F59] hover:text-[#6D28D9] dark:text-[#C4B5FD] transition-colors',
                          h.level === 3 && 'pl-5 text-[12px] text-[var(--color-stone)]'
                        )}
                      >
                        {h.text}
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              {editorMeta && (
                <div className="pt-3 border-t border-[var(--color-hairline)] space-y-2">
                  <p className="text-[12px] font-semibold text-[var(--color-ink)]">Kiến thức tiên quyết</p>
                  <ul className="list-disc pl-4 space-y-1 text-[12px] text-[var(--color-stone)]">
                    {editorMeta.prerequisites.map((pre) => (
                      <li key={pre}>{pre}</li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          )}

          {rightTab === 'resources' && (
            <div className="space-y-5">
              <div className="space-y-2">
                <h3 className="text-[13px] font-semibold text-[var(--color-ink)]">Tài liệu đính kèm</h3>
                {data.resources.length === 0 ? (
                  <p className="text-[13px] text-[var(--color-stone)]">Bài học này không có tài liệu đính kèm.</p>
                ) : (
                  <ul className="space-y-2">
                    {data.resources.map((res) => (
                      <li key={res.id}>
                        <a
                          href={res.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="block p-3 rounded-[8px] border border-[var(--color-hairline)] hover:border-[#6D28D9] hover:bg-[var(--color-surface-soft)] transition-colors space-y-1"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[var(--color-ink)]">
                              <FileText className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD] shrink-0" />
                              {res.title}
                            </span>
                            <ExternalLink className="h-3.5 w-3.5 text-[var(--color-stone)] shrink-0" />
                          </div>
                          <div className="flex items-center gap-2 text-[11px] text-[var(--color-stone)]">
                            <span>{res.resourceType}</span>
                            {res.fileSizeBytes != null && <span>• {formatFileSize(res.fileSizeBytes)}</span>}
                          </div>
                        </a>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </aside>
        </div>
      )}
      <CelebrationBurst active={celebrating} onComplete={() => setCelebrating(false)} />
    </div>
  );
}
