import { useEffect, useMemo, useState } from 'react';
import { ArrowRight, Check, GitBranch, List, Lock } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import {
  RoadmapNodeDrawer,
  RoadmapSkillTree,
  type SelectedSkillNode,
} from '@/features/client/components/RoadmapSkillTree';
import {
  roadmapApiService,
  type RoadmapCourseItem,
  type RoadmapItem,
} from '@/services/roadmap.api-service';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { getCourseLevelMeta } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';
import { formatCourseDuration } from '@/shared/utils/format';

type CourseStepStatus = 'not_started' | 'in_progress' | 'completed' | 'locked';
type RoadmapStatus = 'not_started' | 'in_progress' | 'completed';

const LEVEL_ORDER: Record<string, number> = {
  Beginner: 0,
  Intermediate: 1,
  Advanced: 2,
};

function getCourseStepStatus(course: RoadmapCourseItem): CourseStepStatus {
  if (!course.isPublished) return 'locked';
  if (course.lessonCount > 0 && course.completedLessonsCount >= course.lessonCount) {
    return 'completed';
  }
  if (course.isEnrolled || course.completedLessonsCount > 0) {
    return 'in_progress';
  }
  return 'not_started';
}

function getRoadmapStatus(roadmap: RoadmapItem): RoadmapStatus {
  if (roadmap.courseCount > 0 && roadmap.completedCoursesCount >= roadmap.courseCount) {
    return 'completed';
  }
  const hasProgress = roadmap.courses.some(
    (c) => c.isEnrolled || c.completedLessonsCount > 0
  );
  return hasProgress ? 'in_progress' : 'not_started';
}

function getRoadmapLevelRange(courses: RoadmapCourseItem[]): string {
  const uniqueLevels = Array.from(new Set(courses.map((c) => c.level).filter(Boolean)));
  if (uniqueLevels.length === 0) return 'Mọi cấp độ';

  const sorted = [...uniqueLevels].sort(
    (a, b) => (LEVEL_ORDER[a] ?? 99) - (LEVEL_ORDER[b] ?? 99)
  );
  const firstLabel = getCourseLevelMeta(sorted[0]).label;
  if (sorted.length === 1) return firstLabel;

  const lastLabel = getCourseLevelMeta(sorted[sorted.length - 1]).label;
  return `${firstLabel} → ${lastLabel}`;
}

function getNextActionableCourse(courses: RoadmapCourseItem[]): RoadmapCourseItem | null {
  const inProgress = courses.find((c) => getCourseStepStatus(c) === 'in_progress');
  if (inProgress) return inProgress;
  const notStarted = courses.find((c) => getCourseStepStatus(c) === 'not_started');
  if (notStarted) return notStarted;
  return courses.find((c) => c.isPublished) ?? null;
}

export function RoadmapPage() {
  const { user } = useAuth();
  const [roadmaps, setRoadmaps] = useState<RoadmapItem[]>([]);
  const [selectedId, setSelectedId] = useState<string>('all');
  const [viewMode, setViewMode] = useState<'tree' | 'list'>('tree');
  const [selectedNode, setSelectedNode] = useState<SelectedSkillNode | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadRoadmaps = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await roadmapApiService.getRoadmaps();
      setRoadmaps(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách lộ trình học.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadRoadmaps();
  }, [user?.id]);

  const visibleRoadmaps = useMemo(() => {
    if (selectedId === 'all') return roadmaps;
    return roadmaps.filter((r) => r.id === selectedId);
  }, [roadmaps, selectedId]);

  if (loading) return <PageSkeleton />;
  if (error) return <ErrorState message={error} onRetry={loadRoadmaps} />;

  return (
    <div className="max-w-5xl mx-auto space-y-5 pb-12">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Lộ trình học' },
        ]}
      />

      {/* A. Page Header */}
      <header className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-4 border-b border-[#E5E1EF] dark:border-[#362666]">
        <div className="space-y-1.5">
          <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-tight">
            Lộ trình học
          </h1>
          <p className="text-[14px] text-[#475569] dark:text-[#94A3B8] max-w-2xl leading-relaxed">
            Theo dõi trình tự khóa học từ nền tảng đến chuyên sâu, nắm rõ bước đang học và mục tiêu tiếp theo.
          </p>
        </div>

        <div className="inline-flex items-center rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-0.5 text-[12.5px] shrink-0 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setViewMode('tree')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-medium transition-colors cursor-pointer',
              viewMode === 'tree'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-2xs'
                : 'text-[var(--color-stone)] hover:text-[var(--color-ink)]'
            )}
          >
            <GitBranch className="h-3.5 w-3.5" />
            <span>Sơ đồ kỹ năng</span>
          </button>
          <button
            type="button"
            onClick={() => setViewMode('list')}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] font-medium transition-colors cursor-pointer',
              viewMode === 'list'
                ? 'bg-[var(--color-surface)] text-[var(--color-ink)] shadow-2xs'
                : 'text-[var(--color-stone)] hover:text-[var(--color-ink)]'
            )}
          >
            <List className="h-3.5 w-3.5" />
            <span>Danh sách</span>
          </button>
        </div>
      </header>

      {/* Roadmap Tabs */}
      {roadmaps.length > 1 && (
        <div
          role="tablist"
          aria-label="Chọn lộ trình học"
          className="flex items-center gap-2 overflow-x-auto pb-1 sm:flex-wrap sm:overflow-visible"
        >
          <button
            type="button"
            role="tab"
            aria-selected={selectedId === 'all'}
            onClick={() => setSelectedId('all')}
            className={cn(
              'shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
              selectedId === 'all'
                ? 'bg-[#6D28D9] text-white border-[#6D28D9] shadow-xs'
                : 'bg-white dark:bg-[#241747] text-[#334155] dark:text-[#E2E8F0] border-[#E5E1EF] dark:border-[#362666] hover:border-[#A78BFA] hover:text-[#6D28D9] dark:hover:text-[#E9D5FF]'
            )}
          >
            Tất cả ({roadmaps.length})
          </button>
          {roadmaps.map((rm) => {
            const isSelected = selectedId === rm.id;
            return (
              <button
                key={rm.id}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setSelectedId(rm.id)}
                className={cn(
                  'shrink-0 rounded-full px-3.5 py-1.5 text-[13px] font-medium border transition-colors cursor-pointer whitespace-nowrap',
                  isSelected
                    ? 'bg-[#6D28D9] text-white border-[#6D28D9] shadow-xs'
                    : 'bg-white dark:bg-[#241747] text-[#334155] dark:text-[#E2E8F0] border-[#E5E1EF] dark:border-[#362666] hover:border-[#A78BFA] hover:text-[#6D28D9] dark:hover:text-[#E9D5FF]'
                )}
              >
                {rm.title}
              </button>
            );
          })}
        </div>
      )}

      {roadmaps.length === 0 ? (
        <EmptyState
          title="Chưa có lộ trình học nào"
          description="Các lộ trình học sẽ xuất hiện tại đây sau khi quản trị viên xuất bản."
          action={
            <Link to={ROUTES.CLIENT.COURSES}>
              <Button size="sm">Khám phá khóa học</Button>
            </Link>
          }
        />
      ) : (
        <div className="space-y-7">
          {visibleRoadmaps.map((rm) => {
            const roadmapStatus = getRoadmapStatus(rm);
            const levelRange = getRoadmapLevelRange(rm.courses);
            const nextCourse = getNextActionableCourse(rm.courses);

            return (
              <section
                key={rm.id}
                className="rounded-[12px] border border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#241747] shadow-2xs overflow-hidden"
              >
                {/* B. Roadmap Overview */}
                <div className="p-4 sm:p-6 border-b border-[#EFEBF7] dark:border-[#362666] space-y-4">
                  <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                    <div className="space-y-2 min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-mono text-[11.5px] font-semibold text-[#6D28D9] dark:text-[#C4B5FD] bg-[#F5F3FF] dark:bg-[#1A1033] border border-[#E9D5FF] dark:border-[#4C1D95] rounded px-1.5 py-0.5">
                          {rm.code}
                        </span>
                        {roadmapStatus === 'completed' ? (
                          <Badge tone="success">Đã hoàn thành</Badge>
                        ) : roadmapStatus === 'in_progress' ? (
                          <Badge tone="brand">Đang học</Badge>
                        ) : (
                          <Badge tone="neutral">Chưa bắt đầu</Badge>
                        )}
                        <span className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                          Cấp độ: <strong className="font-medium text-[#334155] dark:text-[#E2E8F0]">{levelRange}</strong>
                        </span>
                      </div>

                      <h2 className="text-[19px] sm:text-[22px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
                        {rm.title}
                      </h2>

                      {rm.description && (
                        <p className="text-[13.5px] text-[#475569] dark:text-[#CBD5E1] leading-relaxed max-w-3xl">
                          {rm.description}
                        </p>
                      )}

                      <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                        {rm.courseCount} bước học · {rm.totalLessons} bài học ·{' '}
                        {formatCourseDuration(rm.totalDurationMinutes)}
                      </p>
                    </div>

                    {/* Roadmap-level Action */}
                    {nextCourse && (
                      <div className="shrink-0 flex items-center md:pt-1">
                        {roadmapStatus === 'completed' ? (
                          <Link
                            to={ROUTES.CLIENT.COURSE_DETAIL(nextCourse.courseId)}
                            className="w-full sm:w-auto"
                          >
                            <Button
                              variant="outline"
                              size="sm"
                              className="w-full sm:w-auto"
                            >
                              Xem lại lộ trình
                            </Button>
                          </Link>
                        ) : (
                          <Link
                            to={ROUTES.CLIENT.COURSE_DETAIL(nextCourse.courseId)}
                            className="w-full sm:w-auto"
                          >
                            <Button
                              size="sm"
                              rightIcon={<ArrowRight className="h-4 w-4" />}
                              className="w-full sm:w-auto"
                            >
                              {roadmapStatus === 'in_progress'
                                ? 'Tiếp tục lộ trình'
                                : 'Bắt đầu lộ trình'}
                            </Button>
                          </Link>
                        )}
                      </div>
                    )}
                  </div>

                  {user && (
                    <div className="pt-1 max-w-md">
                      <ProgressBar
                        value={rm.progressPercent}
                        max={100}
                        label={`Tiến độ: ${rm.completedCoursesCount}/${rm.courseCount} khóa học`}
                        showPercent
                        size="sm"
                      />
                    </div>
                  )}
                </div>

                {/* C. Interactive Skill Tree OR Vertical Learning Timeline */}
                {viewMode === 'tree' ? (
                  <RoadmapSkillTree
                    roadmapTitle={rm.title}
                    courses={rm.courses}
                    nextCourseId={nextCourse?.courseId}
                    getStatus={getCourseStepStatus}
                    onSelectNode={setSelectedNode}
                  />
                ) : (
                <div className="p-4 sm:p-6">
                  <ol className="relative space-y-3.5 before:absolute before:left-[13px] sm:before:left-[15px] before:top-4 before:bottom-4 before:w-[2px] before:bg-[#E5E1EF] dark:before:bg-[#362666]">
                    {rm.courses.map((course, idx) => {
                      const status = getCourseStepStatus(course);
                      const isNextStep = nextCourse?.courseId === course.courseId && roadmapStatus !== 'completed';
                      const levelLabel = getCourseLevelMeta(course.level).label;

                      const stepCircleClass =
                        status === 'completed'
                          ? 'bg-[#16A34A] border-[#16A34A] text-white'
                          : status === 'in_progress'
                            ? 'bg-[#6D28D9] border-[#6D28D9] text-white ring-4 ring-[#F3E8FF] dark:ring-[#6D28D9]/25'
                            : status === 'locked'
                              ? 'bg-[#F1F5F9] dark:bg-[#1A1033] border-[#CBD5E1] dark:border-[#475569] text-[#64748B]'
                              : isNextStep
                                ? 'bg-white dark:bg-[#1A1033] border-[#6D28D9] text-[#6D28D9] dark:text-[#C4B5FD]'
                                : 'bg-white dark:bg-[#1A1033] border-[#CBD5E1] dark:border-[#4C3A7A] text-[#475569] dark:text-[#CBD5E1]';

                      const cardClass = cn(
                        'group flex flex-col sm:flex-row gap-3.5 sm:gap-4 rounded-[10px] border p-3.5 sm:p-4 transition-colors',
                        status === 'in_progress'
                          ? 'border-[#DDD6FE] dark:border-[#5B21B6] border-l-[3px] border-l-[#6D28D9] bg-[#FCFBFF] dark:bg-[#1E133D] hover:border-[#A78BFA]'
                          : status === 'completed'
                            ? 'border-[#E5E7EB] dark:border-[#362666] bg-white dark:bg-[#1A1033]/60 hover:border-[#86EFAC] dark:hover:border-[#166534]'
                            : status === 'locked'
                              ? 'border-dashed border-[#CBD5E1] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033]/40 opacity-80 cursor-not-allowed'
                              : 'border-[#E5E1EF] dark:border-[#362666] bg-white dark:bg-[#1A1033]/70 hover:border-[#A78BFA] dark:hover:border-[#7C3AED]'
                      );

                      const cardContent = (
                        <>
                          {/* Compact Thumbnail on Tablet/Desktop */}
                          <div className="hidden sm:block sm:w-36 md:w-40 shrink-0 rounded-[7px] overflow-hidden self-stretch">
                            <CourseIllustration
                              categoryCode={course.categoryCode}
                              thumbnailUrl={course.thumbnailUrl}
                              title={course.courseTitle}
                              compact
                              inset={false}
                              className="h-full min-h-[92px]"
                            />
                          </div>

                          <div className="min-w-0 flex-1 flex flex-col justify-between gap-2.5">
                            {/* Top Row: Step Number + Status */}
                            <div className="space-y-1.5">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex flex-wrap items-center gap-2 text-[12px]">
                                  <span
                                    className={cn(
                                      'font-semibold tracking-wide uppercase text-[11px]',
                                      status === 'in_progress'
                                        ? 'text-[#6D28D9] dark:text-[#C4B5FD]'
                                        : status === 'completed'
                                          ? 'text-[#15803D] dark:text-[#4ADE80]'
                                          : 'text-[#64748B] dark:text-[#94A3B8]'
                                    )}
                                  >
                                    Bước {idx + 1}
                                  </span>
                                  {isNextStep && status !== 'in_progress' && (
                                    <span className="text-[11px] font-medium text-[#6D28D9] dark:text-[#C4B5FD]">
                                      · Tiếp theo
                                    </span>
                                  )}
                                </div>

                                {/* D. Step Status Badge */}
                                {status === 'completed' ? (
                                  <Badge tone="success">Đã hoàn thành</Badge>
                                ) : status === 'in_progress' ? (
                                  <Badge tone="brand">Đang học</Badge>
                                ) : status === 'locked' ? (
                                  <Badge tone="neutral">Chưa mở khóa</Badge>
                                ) : (
                                  <span className="text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                                    Chưa bắt đầu
                                  </span>
                                )}
                              </div>

                              {/* 2. Course Title (Most prominent element) */}
                              <h3
                                className={cn(
                                  'text-[15.5px] sm:text-[16px] font-semibold leading-snug transition-colors',
                                  status === 'locked'
                                    ? 'text-[#475569] dark:text-[#94A3B8]'
                                    : 'text-[#0F172A] dark:text-[#F8FAFC] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD]'
                                )}
                              >
                                {course.courseTitle}
                              </h3>

                              {/* 3 & 4. Level, Category & Compact Tech/Code Meta */}
                              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
                                <span className="font-medium text-[#334155] dark:text-[#CBD5E1]">
                                  {levelLabel}
                                </span>
                                <span>·</span>
                                <span>{course.categoryName}</span>
                                <span>·</span>
                                <span className="font-mono text-[11.5px] text-[#475569] dark:text-[#94A3B8] bg-[#F1F5F9] dark:bg-[#2A1D4D] px-1.5 py-0.5 rounded">
                                  {course.courseCode}
                                </span>
                                <span className="tabular-nums">
                                  · {course.lessonCount} bài · {formatCourseDuration(course.totalDurationMinutes)}
                                </span>
                              </div>
                            </div>

                            {/* 5 & 6. Progress + Status-aware Action */}
                            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5 pt-2 border-t border-[#F1F5F9] dark:border-[#362666]/80">
                              <div className="flex-1 min-w-0">
                                {status === 'in_progress' ? (
                                  <div className="max-w-xs">
                                    <ProgressBar
                                      value={course.completedLessonsCount}
                                      max={Math.max(1, course.lessonCount)}
                                      label={`${course.completedLessonsCount}/${course.lessonCount} bài học`}
                                      showPercent
                                      size="sm"
                                    />
                                  </div>
                                ) : status === 'completed' ? (
                                  <span className="text-[12.5px] font-medium text-[#15803D] dark:text-[#4ADE80] tabular-nums">
                                    Hoàn thành {course.lessonCount}/{course.lessonCount} bài học
                                  </span>
                                ) : status === 'locked' ? (
                                  <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                                    Khóa học sẽ mở khi được xuất bản
                                  </span>
                                ) : (
                                  <span className="text-[12px] text-[#64748B] dark:text-[#94A3B8]">
                                    Sẵn sàng bắt đầu
                                  </span>
                                )}
                              </div>

                              {/* E. Status-based Action */}
                              {status === 'locked' ? (
                                <span className="inline-flex items-center gap-1 text-[12.5px] font-medium text-[#94A3B8] shrink-0">
                                  <Lock className="h-3.5 w-3.5" />
                                  Chưa mở khóa
                                </span>
                              ) : status === 'in_progress' ? (
                                <span className="inline-flex items-center justify-center gap-1.5 rounded-[7px] bg-[#6D28D9] text-white px-3 py-1.5 text-[12.5px] font-medium group-hover:bg-[#5B21B6] transition-colors shrink-0 sm:w-auto w-full">
                                  <span>Tiếp tục học</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                              ) : status === 'completed' ? (
                                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#475569] dark:text-[#CBD5E1] group-hover:text-[#6D28D9] dark:group-hover:text-[#C4B5FD] transition-colors shrink-0">
                                  <span>Xem lại khóa học</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-[13px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] group-hover:translate-x-0.5 transition-transform shrink-0">
                                  <span>Bắt đầu học</span>
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                          </div>
                        </>
                      );

                      return (
                        <li key={course.courseId} className="relative pl-9 sm:pl-11">
                          {/* Step Node */}
                          <span
                            aria-hidden="true"
                            className={cn(
                              'absolute left-0 top-3.5 h-7 w-7 sm:h-8 sm:w-8 rounded-full flex items-center justify-center text-[12px] font-bold border-2 tabular-nums transition-colors',
                              stepCircleClass
                            )}
                          >
                            {status === 'completed' ? (
                              <Check className="h-3.5 w-3.5 stroke-[2.5]" />
                            ) : status === 'locked' ? (
                              <Lock className="h-3.5 w-3.5" />
                            ) : (
                              idx + 1
                            )}
                          </span>

                          {status === 'locked' ? (
                            <div className={cardClass} aria-disabled="true">
                              {cardContent}
                            </div>
                          ) : (
                            <Link
                              to={ROUTES.CLIENT.COURSE_DETAIL(course.courseId)}
                              className={cardClass}
                            >
                              {cardContent}
                            </Link>
                          )}
                        </li>
                      );
                    })}
                  </ol>
                </div>
                )}
              </section>
            );
          })}
        </div>
      )}

      <RoadmapNodeDrawer node={selectedNode} onClose={() => setSelectedNode(null)} />
    </div>
  );
}
