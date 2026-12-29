import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Code2,
  Compass,
  FileText,
  Layers,
  Lock,
  PlayCircle,
  Target,
} from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { CourseReviewsSection } from '@/features/client/components/CourseReviewsSection';
import { learningService, type CourseDetailView } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { getCourseLevelMeta } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';

function formatDuration(minutes: number): string {
  if (minutes <= 0) return 'Đang cập nhật';
  if (minutes < 60) return `${minutes} phút`;
  const hrs = Math.floor(minutes / 60);
  const mins = minutes % 60;
  return mins > 0 ? `${hrs} giờ ${mins} phút` : `${hrs} giờ`;
}

export function CourseDetailPage() {
  const { courseId = '' } = useParams();
  const { user, openAuthModal } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [course, setCourse] = useState<CourseDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [enrolling, setEnrolling] = useState(false);
  const [error, setError] = useState('');
  const [expandedChapters, setExpandedChapters] = useState<Record<string, boolean>>({});

  const loadCourse = async () => {
    if (!courseId) return;
    setLoading(true);
    setError('');
    try {
      const res = await learningService.getCourseDetail(courseId, user?.id ?? '');
      setCourse(res);
      const initialExpanded: Record<string, boolean> = {};
      res.chapters.forEach((ch, idx) => {
        initialExpanded[ch.id] = idx === 0;
      });
      setExpandedChapters(initialExpanded);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải thông tin khóa học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadCourse();
  }, [courseId, user?.id]);

  const allExpanded = useMemo(() => {
    if (!course || course.chapters.length === 0) return false;
    return course.chapters.every((ch) => Boolean(expandedChapters[ch.id]));
  }, [course, expandedChapters]);

  const handleToggleAllChapters = () => {
    if (!course) return;
    const nextState = !allExpanded;
    const updated: Record<string, boolean> = {};
    course.chapters.forEach((ch) => {
      updated[ch.id] = nextState;
    });
    setExpandedChapters(updated);
  };

  const handleEnroll = async () => {
    if (!user) {
      openAuthModal({
        mode: 'login',
        message: 'Vui lòng đăng nhập hoặc đăng ký để đăng ký khóa học này.',
      });
      return;
    }
    if (!course) return;
    setEnrolling(true);
    try {
      await learningService.enrollCourse(course.id, user.id);
      showToast('Đăng ký khóa học thành công.', 'success');
      await loadCourse();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Đăng ký thất bại.', 'error');
    } finally {
      setEnrolling(false);
    }
  };

  const toggleChapter = (id: string) => {
    setExpandedChapters((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  if (loading) return <PageSkeleton />;
  if (error || !course) {
    return <ErrorState message={error || 'Không tìm thấy khóa học.'} onRetry={loadCourse} />;
  }

  const isAdmin = user?.role === 'Admin';
  const canAccessLessons = course.isEnrolled || isAdmin;
  const levelInfo = getCourseLevelMeta(course.level);
  const firstLesson = course.chapters[0]?.lessons[0];
  const nextIncompleteLesson =
    course.chapters.flatMap((ch) => ch.lessons).find((l) => !l.isCompleted) ?? firstLesson;
  const totalMinutes = course.chapters
    .flatMap((ch) => ch.lessons)
    .reduce((sum, l) => sum + (l.durationMinutes || 0), 0);

  const learningOutcomes = [
'Nắm vững kiến thức nền tảng và tư duy giải quyết vấn đề theo lộ trình từng chương.',
'Thực hành viết mã trực tiếp và củng cố kiến thức qua các bài học có cấu trúc rõ ràng.',
'Tự tin áp dụng kiến thức vào bài tập thuật toán và dự án phần mềm thực tế.',
  ];

  const prerequisites = [
'Máy tính có kết nối Internet và trình duyệt web hiện đại.',
'Tinh thần chủ động tự học, đọc tài liệu và thực hành đều đặn theo từng bài.',
    course.level === 'Beginner'
      ? 'Không yêu cầu kinh nghiệm lập trình trước đó.'
      : 'Nên nắm trước kiến thức lập trình cơ bản (biến, vòng lặp, hàm).',
  ];

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Khóa học', to: ROUTES.CLIENT.COURSES },
          { label: course.title },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
        {/* Main Content Column */}
        <div className="lg:col-span-8 space-y-7 min-w-0">
          {/* Course Hero */}
          <section className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden">
            <div className="p-6 sm:p-7 space-y-5">
              <div className="flex flex-wrap items-center gap-2">
                <Badge tone="brand">{course.categoryName}</Badge>
                <Badge tone={levelInfo.tone}>{levelInfo.label}</Badge>
                <span className="inline-flex items-center rounded-[6px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-2 py-0.5 text-[11px] font-medium text-[var(--color-muted)]">
                  {course.code}
                </span>
                {course.isEnrolled && <Badge tone="success">Đã đăng ký</Badge>}
              </div>

              <div className="space-y-2.5">
                <h1 className="text-[26px] sm:text-[32px] font-bold text-[var(--color-ink)] tracking-tight leading-[1.2]">
                  {course.title}
                </h1>
                {course.description && (
                  <p className="text-[15px] text-[var(--color-stone)] leading-relaxed max-w-2xl">
                    {course.description}
                  </p>
                )}
              </div>

              {/* Quick Stats Strip */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-4 border-t border-[var(--color-hairline-soft)]">
                <div className="flex items-center gap-2.5">
                  <span className="h-9 w-9 rounded-[8px] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Layers className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--color-muted)]">Chương học</p>
                    <p className="text-[13.5px] font-semibold text-[var(--color-ink)] truncate">
                      {course.chapterCount} chương
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="h-9 w-9 rounded-[8px] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <BookOpen className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--color-muted)]">Bài học</p>
                    <p className="text-[13.5px] font-semibold text-[var(--color-ink)] truncate">
                      {course.lessonCount} bài
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="h-9 w-9 rounded-[8px] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <Clock className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--color-muted)]">Thời lượng</p>
                    <p className="text-[13.5px] font-semibold text-[var(--color-ink)] truncate">
                      {formatDuration(totalMinutes)}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="h-9 w-9 rounded-[8px] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                    <BarChart3 className="h-4 w-4" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-[11px] text-[var(--color-muted)]">Cấp độ</p>
                    <p className="text-[13.5px] font-semibold text-[var(--color-ink)] truncate">
                      {levelInfo.label}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Outcomes & Prerequisites */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-[8px] bg-[#F5F3FF] dark:bg-[#2E1F59] text-[#6D28D9] dark:text-[#C4B5FD] flex items-center justify-center shrink-0">
                  <Target className="h-4 w-4" />
                </span>
                <h2 className="text-[15px] font-semibold text-[var(--color-ink)]">Kết quả đạt được</h2>
              </div>
              <ul className="space-y-2.5">
                {learningOutcomes.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[13.5px] text-[var(--color-ink-secondary)] leading-relaxed">
                    <span className="mt-0.5 h-4 w-4 rounded-full bg-[#DCFCE7] text-[#15803D] flex items-center justify-center shrink-0">
                      <Check className="h-3 w-3" strokeWidth={2.5} />
                    </span>
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-5 space-y-3.5">
              <div className="flex items-center gap-2.5">
                <span className="h-8 w-8 rounded-[8px] bg-[var(--color-surface)] border border-[var(--color-hairline)] text-[var(--color-stone)] flex items-center justify-center shrink-0">
                  <Compass className="h-4 w-4" />
                </span>
                <h2 className="text-[15px] font-semibold text-[var(--color-ink)]">Yêu cầu đầu vào</h2>
              </div>
              <ul className="space-y-2.5">
                {prerequisites.map((item, idx) => (
                  <li key={idx} className="flex items-start gap-2.5 text-[13.5px] text-[var(--color-stone)] leading-relaxed">
                    <ChevronRight className="mt-1 h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD] shrink-0" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          </section>

          {/* Curriculum */}
          <section className="space-y-4">
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div className="space-y-1">
                <h2 className="text-[20px] font-bold text-[var(--color-ink)] tracking-tight">
                  Nội dung chương trình học
                </h2>
                <p className="text-[13px] text-[var(--color-muted)]">
                  {course.chapterCount} chương • {course.lessonCount} bài học • Tổng thời lượng{' '}
                  {formatDuration(totalMinutes)}
                </p>
              </div>
              {course.chapters.length > 0 && (
                <button
                  type="button"
                  onClick={handleToggleAllChapters}
                  className="text-[13px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:text-[#5B21B6] transition-colors"
                >
                  {allExpanded ? 'Thu gọn tất cả' : 'Mở rộng tất cả'}
                </button>
              )}
            </div>

            {course.isEnrolled && course.lessonCount > 0 && (
              <div className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-brand-soft)] px-4 py-3">
                <ProgressBar
                  value={course.completedLessonsCount}
                  max={course.lessonCount}
                  label={`Tiến độ hoàn thành (${course.completedLessonsCount}/${course.lessonCount} bài học)`}
                  showPercent
                  size="sm"
                />
              </div>
            )}

            {course.chapters.length === 0 ? (
              <EmptyState
                title="Chương trình học đang được cập nhật"
                description="Khóa học này hiện chưa có chương học nào được xuất bản."
              />
            ) : (
              <div className="space-y-2.5">
                {course.chapters.map((chapter, chIdx) => {
                  const isOpen = Boolean(expandedChapters[chapter.id]);
                  const completedInChapter = chapter.lessons.filter((l) => l.isCompleted).length;
                  const chapterMinutes = chapter.lessons.reduce(
                    (sum, l) => sum + (l.durationMinutes || 0),
                    0
                  );

                  return (
                    <div
                      key={chapter.id}
                      className={cn(
                        'rounded-[10px] border bg-[var(--color-surface)] overflow-hidden transition-colors',
                        isOpen
                          ? 'border-[var(--color-primary)]/40'
                          : 'border-[var(--color-hairline)] hover:border-[var(--color-primary)]/30'
                      )}
                    >
                      <button
                        type="button"
                        onClick={() => toggleChapter(chapter.id)}
                        aria-expanded={isOpen}
                        className={cn(
                          'w-full px-4 sm:px-5 py-3.5 transition-colors flex items-center justify-between gap-3 text-left',
                          isOpen
                            ? 'bg-[var(--color-brand-soft)]'
                            : 'bg-[var(--color-surface)] hover:bg-[var(--color-surface-soft)]'
                        )}
                      >
                        <div className="flex items-start sm:items-center gap-3 min-w-0">
                          <span
                            className={cn(
                              'h-7 w-7 rounded-[7px] text-[12px] font-semibold flex items-center justify-center shrink-0 transition-colors',
                              isOpen
                                ? 'bg-[var(--color-primary)] text-white'
                                : 'bg-[var(--color-surface-soft)] text-[var(--color-stone)]'
                            )}
                          >
                            {String(chIdx + 1).padStart(2, '0')}
                          </span>
                          <div className="min-w-0">
                            <h3 className="text-[15px] font-semibold text-[var(--color-ink)] truncate">
                              {chapter.title}
                            </h3>
                            {chapter.description && (
                              <p className="text-[12.5px] text-[var(--color-muted)] truncate mt-0.5">
                                {chapter.description}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-3 shrink-0">
                          <div className="hidden sm:flex items-center gap-2 text-[12px] text-[var(--color-muted)]">
                            <span>
                              {course.isEnrolled
                                ? `${completedInChapter}/${chapter.lessons.length} bài`
                                : `${chapter.lessons.length} bài`}
                            </span>
                            {chapterMinutes > 0 && (
                              <>
                                <span aria-hidden="true">•</span>
                                <span>{chapterMinutes} phút</span>
                              </>
                            )}
                          </div>
                          <ChevronDown
                            className={cn(
'h-4 w-4 text-[var(--color-muted)] transition-transform duration-150',
                              isOpen && 'rotate-180 text-[#6D28D9] dark:text-[#C4B5FD]'
                            )}
                          />
                        </div>
                      </button>

                      {isOpen && (
                        <ul className="divide-y divide-[var(--color-hairline-soft)] border-t border-[var(--color-hairline)]">
                          {chapter.lessons.length === 0 ? (
                            <li className="px-5 py-3.5 text-[13px] text-[var(--color-muted)]">
                              Chưa có bài học nào trong chương này.
                            </li>
                          ) : (
                            chapter.lessons.map((lesson, lesIdx) => {
                              const isLessonLocked =
                                !isAdmin &&
                                (!course.isEnrolled || Boolean(lesson.isLocked));
                              const isNextLesson =
                                canAccessLessons &&
                                !isLessonLocked &&
                                nextIncompleteLesson?.id === lesson.id;

                              return (
                                <li
                                  key={lesson.id}
                                  className={cn(
                                    'px-4 sm:px-5 py-3 flex items-center justify-between gap-3 transition-colors',
                                    canAccessLessons && !isLessonLocked
                                      ? 'hover:bg-[var(--color-brand-soft)]'
                                      : 'hover:bg-[var(--color-surface-soft)]'
                                  )}
                                >
                                  <div className="flex items-center gap-3 min-w-0">
                                    {isLessonLocked ? (
                                      <Lock className="h-4 w-4 text-[#94A3B8] shrink-0" />
                                    ) : lesson.isCompleted ? (
                                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                                    ) : isNextLesson ? (
                                      <PlayCircle className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD] shrink-0" />
                                    ) : lesson.lessonType === 'Practice' ? (
                                      <Code2 className="h-4 w-4 text-[#087F8C] shrink-0" />
                                    ) : lesson.lessonType === 'Quiz' ? (
                                      <CheckCircle2 className="h-4 w-4 text-[#6D28D9] dark:text-[#C4B5FD] shrink-0" />
                                    ) : (
                                      <FileText className="h-4 w-4 text-[#94A3B8] shrink-0" />
                                    )}

                                    <span className="text-[11.5px] text-[#94A3B8] shrink-0">
                                      {chIdx + 1}.{lesIdx + 1}
                                    </span>

                                    {canAccessLessons && !isLessonLocked ? (
                                      <Link
                                        to={ROUTES.CLIENT.LESSON_LEARNING(lesson.id)}
                                        className={cn(
                                          'text-[14px] hover:text-[#6D28D9] dark:text-[#C4B5FD] hover:underline truncate transition-colors',
                                          isNextLesson
                                            ? 'font-semibold text-[#6D28D9] dark:text-[#C4B5FD]'
                                            : 'font-medium text-[var(--color-ink)]'
                                        )}
                                      >
                                        {lesson.title}
                                      </Link>
                                    ) : (
                                      <span
                                        className="text-[14px] text-[var(--color-muted)] truncate"
                                        title={
                                          course.isEnrolled && isLessonLocked
                                            ? 'Hoàn thành bài học trước để mở khóa'
                                            : undefined
                                        }
                                      >
                                        {lesson.title}
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex items-center gap-2.5 shrink-0">
                                    {lesson.lessonType === 'Practice' && (
                                      <span className="hidden sm:inline-flex items-center rounded-full bg-[#E0F2FE] px-2 py-0.5 text-[11px] font-medium text-[#0369A1]">
                                        Bài tập
                                      </span>
                                    )}
                                    {lesson.lessonType === 'Quiz' && (
                                      <span className="hidden sm:inline-flex items-center rounded-full bg-[#F3E8FF] px-2 py-0.5 text-[11px] font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                                        Kiểm tra
                                      </span>
                                    )}
                                    {course.isEnrolled && lesson.isCompleted && (
                                      <span className="hidden sm:inline-flex items-center rounded-full bg-[#DCFCE7] px-2 py-0.5 text-[11px] font-medium text-[#15803D]">
                                        Đã học
                                      </span>
                                    )}
                                    {course.isEnrolled && isLessonLocked && (
                                      <span className="hidden sm:inline-flex items-center rounded-full bg-[#F1F5F9] px-2 py-0.5 text-[11px] font-medium text-[var(--color-muted)]">
                                        Chưa mở khóa
                                      </span>
                                    )}
                                    <span className="inline-flex items-center gap-1 text-[12px] text-[var(--color-muted)] tabular-nums">
                                      <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
                                      {lesson.durationMinutes > 0
                                        ? `${lesson.durationMinutes} phút`
                                        : '—'}
                                    </span>
                                  </div>
                                </li>
                              );
                            })
                          )}
                        </ul>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>

          <CourseReviewsSection courseId={course.id} isEnrolled={course.isEnrolled} />
        </div>

        {/* Right Column: Sticky Enrollment / Progress Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden shadow-xs">
            <CourseIllustration
              categoryCode={course.categoryCode}
              thumbnailUrl={course.thumbnailUrl}
              title={course.title}
              className="h-40"
            />

            <div className="p-5 space-y-5">
              <div className="space-y-1">
                <p className="text-[11px] font-medium uppercase tracking-wider text-[#6D28D9] dark:text-[#C4B5FD]">
                  {course.categoryName}
                </p>
                <h2 className="text-[16px] font-semibold text-[var(--color-ink)] leading-snug line-clamp-2">
                  {course.title}
                </h2>
              </div>

              {course.isEnrolled ? (
                <div className="space-y-3.5">
                  <ProgressBar
                    value={course.completedLessonsCount}
                    max={Math.max(1, course.lessonCount)}
                    label="Tiến độ khóa học"
                    showPercent
                  />
                  <p className="text-[13px] text-[var(--color-stone)]">
                    Đã hoàn thành{' '}
                    <strong className="text-[var(--color-ink)]">{course.completedLessonsCount}</strong>/
                    <strong className="text-[var(--color-ink)]">{course.lessonCount}</strong> bài học.
                  </p>
                  {nextIncompleteLesson && (
                    <Button
                      size="lg"
                      className="w-full"
                      leftIcon={<PlayCircle className="h-4 w-4" />}
                      onClick={() =>
                        navigate(ROUTES.CLIENT.LESSON_LEARNING(nextIncompleteLesson.id))
                      }
                    >
                      Tiếp tục học
                    </Button>
                  )}
                </div>
              ) : isAdmin ? (
                <div className="space-y-2.5">
                  {firstLesson && (
                    <Button
                      size="lg"
                      className="w-full"
                      leftIcon={<PlayCircle className="h-4 w-4" />}
                      onClick={() => navigate(ROUTES.CLIENT.LESSON_LEARNING(firstLesson.id))}
                    >
                      Xem trước bài học (Admin)
                    </Button>
                  )}
                  <p className="text-[12px] text-center text-[var(--color-muted)]">
                    Tài khoản Quản trị viên có thể mở xem toàn bộ bài học mà không cần đăng ký.
                  </p>
                </div>
              ) : (
                <div className="space-y-2.5">
                  <Button
                    size="lg"
                    className="w-full"
                    onClick={handleEnroll}
                    loading={enrolling}
                  >
                    Đăng ký khóa học
                  </Button>
                  <p className="text-[12px] text-center text-[var(--color-muted)]">
                    Đăng ký miễn phí để mở khóa toàn bộ bài học & theo dõi tiến độ.
                  </p>
                </div>
              )}

              <dl className="divide-y divide-[#F1F5F9] border-t border-[var(--color-hairline-soft)] pt-1 text-[13px]">
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[var(--color-muted)]">Cấp độ</dt>
                  <dd className="font-medium text-[var(--color-ink)]">{levelInfo.label}</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[var(--color-muted)]">Số chương</dt>
                  <dd className="font-medium text-[var(--color-ink)]">{course.chapterCount} chương</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[var(--color-muted)]">Số bài học</dt>
                  <dd className="font-medium text-[var(--color-ink)]">{course.lessonCount} bài học</dd>
                </div>
                <div className="py-2.5 flex items-center justify-between gap-2">
                  <dt className="text-[var(--color-muted)]">Thời lượng ước tính</dt>
                  <dd className="font-medium text-[var(--color-ink)]">{formatDuration(totalMinutes)}</dd>
                </div>
              </dl>
            </div>
          </div>
        </aside>
      </div>

      {/* Mobile Sticky Bottom CTA */}
      <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-[var(--color-hairline)] bg-[var(--color-surface)]/95 backdrop-blur-sm px-4 py-3 shadow-[0_-6px_20px_rgba(15,23,42,0.08)]">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-[var(--color-ink)] truncate">
              {course.title}
            </p>
            <p className="text-[11.5px] text-[var(--color-stone)]">
              {course.isEnrolled
                ? `${course.completedLessonsCount}/${course.lessonCount} bài học`
                : `${course.lessonCount} bài học • Miễn phí`}
            </p>
          </div>
          {course.isEnrolled && nextIncompleteLesson ? (
            <Button
              size="sm"
              className="shrink-0"
              leftIcon={<PlayCircle className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.CLIENT.LESSON_LEARNING(nextIncompleteLesson.id))}
            >
              Tiếp tục học
            </Button>
          ) : isAdmin && firstLesson ? (
            <Button
              size="sm"
              className="shrink-0"
              leftIcon={<PlayCircle className="h-4 w-4" />}
              onClick={() => navigate(ROUTES.CLIENT.LESSON_LEARNING(firstLesson.id))}
            >
              Xem trước
            </Button>
          ) : !course.isEnrolled ? (
            <Button
              size="sm"
              className="shrink-0"
              onClick={handleEnroll}
              loading={enrolling}
            >
              Đăng ký ngay
            </Button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
