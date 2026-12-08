import { useEffect, useState } from 'react';
import { CheckCircle2, ChevronDown, ChevronRight, Circle, Clock, Lock, PlayCircle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import { learningService, type CourseDetailView } from '@/services';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';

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
  if (error || !course) return <ErrorState message={error || 'Không tìm thấy khóa học.'} onRetry={loadCourse} />;

  const firstLesson = course.chapters[0]?.lessons[0];
  const nextIncompleteLesson =
    course.chapters.flatMap((ch) => ch.lessons).find((l) => !l.isCompleted) ?? firstLesson;
  const totalMinutes = course.chapters
    .flatMap((ch) => ch.lessons)
    .reduce((sum, l) => sum + l.durationMinutes, 0);

  return (
    <div className="space-y-8">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Khóa học', to: ROUTES.CLIENT.COURSES },
          { label: course.title },
        ]}
      />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left: Editorial Overview + Outcomes + Syllabus */}
        <div className="lg:col-span-8 space-y-8">
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <Badge tone="neutral">{course.categoryName}</Badge>
              <Badge tone="info">{course.level}</Badge>
              {course.isEnrolled && <Badge tone="brand">Đã đăng ký</Badge>}
            </div>
            <h1 className="text-[28px] sm:text-[32px] font-bold text-[#0A0A0A] tracking-tight leading-tight">
              {course.title}
            </h1>
            <p className="text-[15px] text-[#5A5A5C] leading-relaxed">{course.description}</p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-5 rounded-[10px] border border-[#E5E5E5] bg-[#FAFAFA] space-y-2.5">
              <h2 className="text-[15px] font-semibold text-[#0A0A0A]">Kết quả đạt được</h2>
              <ul className="space-y-1.5 text-[13px] text-[#3A3A3C]">
                <li>• Nắm vững kiến thức trọng tâm qua từng chương bài bản.</li>
                <li>• Thực hành viết mã với các bài tập kiểm thử tự động đi kèm.</li>
                <li>• Tự tin áp dụng vào dự án và bài toán thuật toán tương ứng.</li>
              </ul>
            </div>
            <div className="p-5 rounded-[10px] border border-[#E5E5E5] bg-[#FAFAFA] space-y-2.5">
              <h2 className="text-[15px] font-semibold text-[#0A0A0A]">Yêu cầu đầu vào</h2>
              <ul className="space-y-1.5 text-[13px] text-[#3A3A3C]">
                <li>• Máy tính có kết nối Internet và trình duyệt hiện đại.</li>
                <li>• Tinh thần tự học, đọc tài liệu và thực hành trực tiếp trên hệ thống.</li>
                <li>• {course.level === 'Beginner' ? 'Không yêu cầu kinh nghiệm trước đó.' : 'Nên hoàn thành kiến thức nhập môn cơ bản.'}</li>
              </ul>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-semibold text-[#0A0A0A]">Nội dung chương trình học</h2>
              <span className="text-[13px] text-[#5A5A5C]">
                {course.chapterCount} chương • {course.lessonCount} bài • ~{totalMinutes} phút
              </span>
            </div>

            <div className="space-y-3">
              {course.chapters.map((chapter) => {
                const isOpen = Boolean(expandedChapters[chapter.id]);
                const completedInChapter = chapter.lessons.filter((l) => l.isCompleted).length;
                return (
                  <div
                    key={chapter.id}
                    className="rounded-[10px] border border-[#E5E5E5] bg-white overflow-hidden"
                  >
                    <button
                      type="button"
                      onClick={() => toggleChapter(chapter.id)}
                      className="w-full px-5 py-4 bg-[#FAFAFA] hover:bg-[#F3F4F6] transition-colors flex items-center justify-between gap-3 text-left"
                    >
                      <div className="flex items-center gap-2.5 min-w-0">
                        {isOpen ? (
                          <ChevronDown className="h-4 w-4 text-[#5A5A5C] shrink-0" />
                        ) : (
                          <ChevronRight className="h-4 w-4 text-[#5A5A5C] shrink-0" />
                        )}
                        <div className="min-w-0">
                          <h3 className="text-[15px] font-semibold text-[#0A0A0A] truncate">
                            {chapter.title}
                          </h3>
                          {chapter.description && (
                            <p className="text-[12px] text-[#5A5A5C] truncate mt-0.5">
                              {chapter.description}
                            </p>
                          )}
                        </div>
                      </div>
                      <span className="text-[12px] text-[#5A5A5C] shrink-0">
                        {course.isEnrolled
                          ? `${completedInChapter}/${chapter.lessons.length} bài`
                          : `${chapter.lessons.length} bài học`}
                      </span>
                    </button>

                    {isOpen && (
                      <ul className="divide-y divide-[#EDEDED] border-t border-[#EDEDED]">
                        {chapter.lessons.map((lesson) => (
                          <li
                            key={lesson.id}
                            className="px-5 py-3 flex items-center justify-between gap-3 hover:bg-[#FAFAFA] transition-colors"
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              {!course.isEnrolled ? (
                                <Lock className="h-4 w-4 text-[#A8A8AA] shrink-0" />
                              ) : lesson.isCompleted ? (
                                <CheckCircle2 className="h-4 w-4 text-[#1BA673] shrink-0" />
                              ) : (
                                <Circle className="h-4 w-4 text-[#A8A8AA] shrink-0" />
                              )}
                              {course.isEnrolled ? (
                                <Link
                                  to={ROUTES.CLIENT.LESSON_LEARNING(lesson.id)}
                                  className="text-[14px] font-medium text-[#0A0A0A] hover:underline truncate"
                                >
                                  {lesson.title}
                                </Link>
                              ) : (
                                <span className="text-[14px] text-[#5A5A5C] truncate">
                                  {lesson.title}
                                </span>
                              )}
                            </div>
                            <span className="inline-flex items-center gap-1 text-[12px] text-[#888888] shrink-0">
                              <Clock className="h-3.5 w-3.5" />
                              {lesson.durationMinutes} phút
                            </span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right: Sticky Enrollment / Progress Card */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24">
          <div className="rounded-[12px] border border-[#E5E5E5] bg-white overflow-hidden">
            <CourseIllustration
              categoryCode={course.categoryCode}
              thumbnailUrl={course.thumbnailUrl}
              title={course.title}
            />
            <div className="p-5 space-y-4">
              {course.isEnrolled ? (
                <>
                  <ProgressBar
                    value={course.completedLessonsCount}
                    max={course.lessonCount}
                    label="Tiến độ khóa học"
                    showPercent
                  />
                  <p className="text-[13px] text-[#5A5A5C]">
                    Đã hoàn thành <strong>{course.completedLessonsCount}</strong> /{' '}
                    <strong>{course.lessonCount}</strong> bài học.
                  </p>
                  {nextIncompleteLesson && (
                    <Button
                      className="w-full"
                      leftIcon={<PlayCircle className="h-4 w-4" />}
                      onClick={() => navigate(ROUTES.CLIENT.LESSON_LEARNING(nextIncompleteLesson.id))}
                    >
                      {course.completedLessonsCount > 0 ? 'Tiếp tục học' : 'Bắt đầu học'}
                    </Button>
                  )}
                </>
              ) : (
                <>
                  <div className="space-y-1.5 text-[13px] text-[#3A3A3C]">
                    <p className="font-semibold text-[#0A0A0A]">Thông tin khóa học</p>
                    <p>• Tổng số chương: {course.chapterCount} chương</p>
                    <p>• Tổng số bài học: {course.lessonCount} bài</p>
                    <p>• Thời lượng ước tính: ~{totalMinutes} phút</p>
                  </div>
                  <Button className="w-full" onClick={handleEnroll} loading={enrolling}>
                    Đăng ký khóa học
                  </Button>
                </>
              )}
            </div>
          </div>
        </aside>
      </div>
    </div>
  );
}
