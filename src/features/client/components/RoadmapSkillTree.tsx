import { useEffect } from 'react';
import { createPortal } from 'react-dom';
import {
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Layers,
  Lock,
  PlayCircle,
  X,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { CourseIllustration } from '@/features/client/components/CourseIllustration';
import type { RoadmapCourseItem } from '@/services/roadmap.api-service';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { getCourseLevelMeta } from '@/shared/types/learning.types';
import { cn } from '@/shared/utils/cn';
import { formatCourseDuration } from '@/shared/utils/format';

export type SkillNodeStatus = 'not_started' | 'in_progress' | 'completed' | 'locked';

export interface SelectedSkillNode {
  roadmapTitle: string;
  stepIndex: number;
  course: RoadmapCourseItem;
  status: SkillNodeStatus;
}

interface RoadmapSkillTreeProps {
  roadmapTitle: string;
  courses: RoadmapCourseItem[];
  nextCourseId?: string | null;
  getStatus: (course: RoadmapCourseItem) => SkillNodeStatus;
  onSelectNode: (node: SelectedSkillNode) => void;
}

function ProgressRing({
  percent,
  status,
  stepNumber,
}: {
  percent: number;
  status: SkillNodeStatus;
  stepNumber: number;
}) {
  const radius = 19;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, percent));
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div className="relative h-12 w-12 shrink-0 flex items-center justify-center">
      <svg className="h-12 w-12 -rotate-90" viewBox="0 0 44 44" aria-hidden="true">
        <circle
          cx="22"
          cy="22"
          r={radius}
          fill="none"
          strokeWidth="3"
          className="stroke-[var(--color-hairline)]"
        />
        {(status === 'completed' || status === 'in_progress') && (
          <circle
            cx="22"
            cy="22"
            r={radius}
            fill="none"
            strokeWidth="3"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={status === 'completed' ? 0 : offset}
            className={cn(
              'transition-all duration-500',
              status === 'completed' ? 'stroke-[#16A34A]' : 'stroke-[var(--color-primary)]'
            )}
          />
        )}
      </svg>
      <div
        className={cn(
          'absolute inset-1.5 rounded-full flex items-center justify-center text-[13px] font-bold transition-colors',
          status === 'completed'
            ? 'bg-[#16A34A] text-white'
            : status === 'in_progress'
              ? 'bg-[var(--color-primary)] text-white'
              : status === 'locked'
                ? 'bg-[var(--color-surface-soft)] text-[var(--color-muted)]'
                : 'bg-[var(--color-surface)] text-[var(--color-ink)]'
        )}
      >
        {status === 'completed' ? (
          <Check className="h-4 w-4" strokeWidth={2.75} />
        ) : status === 'locked' ? (
          <Lock className="h-3.5 w-3.5" />
        ) : (
          <span>{stepNumber}</span>
        )}
      </div>
    </div>
  );
}

export function RoadmapSkillTree({
  roadmapTitle,
  courses,
  nextCourseId,
  getStatus,
  onSelectNode,
}: RoadmapSkillTreeProps) {
  return (
    <div
      className="relative p-5 sm:p-8 overflow-hidden"
      style={{
        backgroundImage: 'radial-gradient(var(--color-hairline) 1px, transparent 1px)',
        backgroundSize: '20px 20px',
      }}
    >
      {/* Trục trung tâm trên desktop */}
      <div
        aria-hidden="true"
        className="hidden md:block absolute left-1/2 top-10 bottom-10 w-[2px] -translate-x-1/2 bg-gradient-to-b from-[var(--color-primary)]/40 via-[var(--color-hairline)] to-[var(--color-hairline)]"
      />
      {/* Trục trái trên mobile */}
      <div
        aria-hidden="true"
        className="md:hidden absolute left-[35px] top-10 bottom-10 w-[2px] bg-[var(--color-hairline)]"
      />

      <div className="relative space-y-6 md:space-y-8">
        {courses.map((course, idx) => {
          const status = getStatus(course);
          const isLeft = idx % 2 === 0;
          const isNext = nextCourseId === course.courseId;
          const percent =
            course.lessonCount > 0
              ? Math.round((course.completedLessonsCount / course.lessonCount) * 100)
              : 0;
          const levelLabel = getCourseLevelMeta(course.level).label;

          const nodeCard = (
            <button
              type="button"
              onClick={() =>
                onSelectNode({
                  roadmapTitle,
                  stepIndex: idx,
                  course,
                  status,
                })
              }
              className={cn(
                'group w-full text-left rounded-[12px] border p-4 transition-all duration-200 cursor-pointer bg-[var(--color-surface)] hover:-translate-y-0.5 hover:shadow-md',
                status === 'in_progress'
                  ? 'border-[var(--color-primary)] ring-2 ring-[var(--color-primary)]/15'
                  : status === 'completed'
                    ? 'border-[#86EFAC] dark:border-[#166534]'
                    : status === 'locked'
                      ? 'border-dashed border-[var(--color-hairline)] opacity-75'
                      : isNext
                        ? 'border-[var(--color-primary)]/60'
                        : 'border-[var(--color-hairline)] hover:border-[var(--color-primary)]/50'
              )}
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="font-mono text-[11px] font-semibold px-1.5 py-0.5 rounded bg-[var(--color-surface-soft)] text-[var(--color-primary)]">
                    BƯỚC {String(idx + 1).padStart(2, '0')}
                  </span>
                  <span className="text-[11.5px] text-[var(--color-muted)]">{levelLabel}</span>
                </div>
                {status === 'completed' ? (
                  <Badge tone="success">Hoàn thành</Badge>
                ) : status === 'in_progress' ? (
                  <Badge tone="brand">{percent}%</Badge>
                ) : status === 'locked' ? (
                  <Badge tone="neutral">Sắp ra mắt</Badge>
                ) : isNext ? (
                  <Badge tone="info">Đề xuất tiếp</Badge>
                ) : null}
              </div>

              <h3 className="text-[15px] font-semibold text-[var(--color-ink)] group-hover:text-[var(--color-primary)] transition-colors line-clamp-2">
                {course.courseTitle}
              </h3>

              <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--color-stone)]">
                <span className="inline-flex items-center gap-3">
                  <span className="inline-flex items-center gap-1">
                    <BookOpen className="h-3.5 w-3.5 text-[var(--color-primary)]" />
                    {course.lessonCount} bài
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5 text-[var(--color-muted)]" />
                    {formatCourseDuration(course.totalDurationMinutes)}
                  </span>
                </span>
                <span className="font-medium text-[var(--color-primary)] group-hover:translate-x-0.5 transition-transform">
                  Chi tiết →
                </span>
              </div>
            </button>
          );

          return (
            <div
              key={course.courseId}
              className="relative grid grid-cols-[48px_1fr] md:grid-cols-[1fr_72px_1fr] items-center gap-3 md:gap-0"
            >
              {/* Mobile node */}
              <div className="md:hidden flex justify-center z-10">
                <ProgressRing percent={percent} status={status} stepNumber={idx + 1} />
              </div>

              {/* Desktop Left Column */}
              <div className="hidden md:flex items-center justify-end pr-4">
                {isLeft ? (
                  <div className="w-full max-w-[380px] relative">
                    {nodeCard}
                    <svg
                      aria-hidden="true"
                      className="absolute top-1/2 -right-5 -translate-y-1/2 w-5 h-4 overflow-visible"
                    >
                      <path
                        d="M 0 8 L 20 8"
                        fill="none"
                        strokeWidth="2"
                        strokeDasharray={status === 'locked' ? '4 3' : undefined}
                        className={
                          status === 'completed'
                            ? 'stroke-[#16A34A]'
                            : status === 'in_progress'
                              ? 'stroke-[var(--color-primary)]'
                              : 'stroke-[var(--color-hairline)]'
                        }
                      />
                    </svg>
                  </div>
                ) : (
                  <span className="text-[12px] font-mono text-[var(--color-muted)] select-none">
                    #{String(idx + 1).padStart(2, '0')} · {course.courseCode}
                  </span>
                )}
              </div>

              {/* Desktop Center Node */}
              <div className="hidden md:flex justify-center z-10">
                <button
                  type="button"
                  onClick={() =>
                    onSelectNode({ roadmapTitle, stepIndex: idx, course, status })
                  }
                  aria-label={`Xem chi tiết bước ${idx + 1}: ${course.courseTitle}`}
                  className="rounded-full hover:scale-105 transition-transform cursor-pointer"
                >
                  <ProgressRing percent={percent} status={status} stepNumber={idx + 1} />
                </button>
              </div>

              {/* Mobile Card / Desktop Right Column */}
              <div className="md:pl-4 flex items-center">
                <div className="md:hidden w-full">{nodeCard}</div>
                <div className="hidden md:block w-full">
                  {!isLeft ? (
                    <div className="w-full max-w-[380px] relative">
                      <svg
                        aria-hidden="true"
                        className="absolute top-1/2 -left-5 -translate-y-1/2 w-5 h-4 overflow-visible"
                      >
                        <path
                          d="M 0 8 L 20 8"
                          fill="none"
                          strokeWidth="2"
                          strokeDasharray={status === 'locked' ? '4 3' : undefined}
                          className={
                            status === 'completed'
                              ? 'stroke-[#16A34A]'
                              : status === 'in_progress'
                                ? 'stroke-[var(--color-primary)]'
                                : 'stroke-[var(--color-hairline)]'
                          }
                        />
                      </svg>
                      {nodeCard}
                    </div>
                  ) : (
                    <span className="text-[12px] font-mono text-[var(--color-muted)] select-none">
                      #{String(idx + 1).padStart(2, '0')} · {course.courseCode}
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export function RoadmapNodeDrawer({
  node,
  onClose,
}: {
  node: SelectedSkillNode | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!node) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [node, onClose]);

  if (!node || typeof document === 'undefined') return null;

  const { course, status, stepIndex, roadmapTitle } = node;
  const levelLabel = getCourseLevelMeta(course.level).label;

  return createPortal(
    <div
      className="fixed inset-0 z-50 flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-label={`Chi tiết bước ${stepIndex + 1}`}
    >
      <div
        className="fixed inset-0 bg-black/45 animate-backdrop-in"
        onClick={onClose}
      />
      <aside className="relative z-10 w-full max-w-md h-dvh bg-[var(--color-surface)] border-l border-[var(--color-hairline)] shadow-2xl flex flex-col animate-drawer-in">
        <div className="px-5 py-4 border-b border-[var(--color-hairline)] flex items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11.5px] font-mono uppercase tracking-wider text-[var(--color-primary)] truncate">
              {roadmapTitle} • Bước {stepIndex + 1}
            </p>
            <h3 className="text-[16px] font-bold text-[var(--color-ink)] truncate">
              {course.courseTitle}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng chi tiết bước học"
            className="p-1.5 rounded-[6px] text-[var(--color-stone)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-5">
          <div className="rounded-[10px] overflow-hidden border border-[var(--color-hairline)]">
            <CourseIllustration
              categoryCode={course.categoryCode}
              thumbnailUrl={course.thumbnailUrl}
              title={course.courseTitle}
              className="h-40"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-[12px] px-2 py-0.5 rounded bg-[var(--color-surface-soft)] text-[var(--color-primary)] font-semibold">
              {course.courseCode}
            </span>
            <Badge tone="neutral">{levelLabel}</Badge>
            {status === 'completed' ? (
              <Badge tone="success">Đã hoàn thành</Badge>
            ) : status === 'in_progress' ? (
              <Badge tone="brand">Đang học</Badge>
            ) : status === 'locked' ? (
              <Badge tone="neutral">Sắp ra mắt</Badge>
            ) : (
              <Badge tone="info">Sẵn sàng học</Badge>
            )}
          </div>

          {course.categoryName && (
            <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3.5 text-[13px] text-[var(--color-ink-secondary)] leading-relaxed">
              <p className="text-[11.5px] font-semibold uppercase tracking-wider text-[var(--color-muted)] mb-1">
                Chủ đề chuyên môn
              </p>
              {course.categoryName}
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 text-[13px]">
            <div className="p-3 rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/50">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--color-muted)]">
                <Layers className="h-3.5 w-3.5" />
                Số bài học
              </span>
              <p className="font-semibold text-[var(--color-ink)] mt-0.5">
                {course.lessonCount} bài học
              </p>
            </div>
            <div className="p-3 rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/50">
              <span className="inline-flex items-center gap-1.5 text-[11.5px] text-[var(--color-muted)]">
                <Clock className="h-3.5 w-3.5" />
                Thời lượng
              </span>
              <p className="font-semibold text-[var(--color-ink)] mt-0.5">
                {formatCourseDuration(course.totalDurationMinutes)}
              </p>
            </div>
          </div>

          {course.lessonCount > 0 && (
            <ProgressBar
              value={course.completedLessonsCount}
              max={course.lessonCount}
              label={`Tiến độ hoàn thành (${course.completedLessonsCount}/${course.lessonCount} bài)`}
              showPercent
              size="sm"
            />
          )}
        </div>

        <div className="p-4 border-t border-[var(--color-hairline)] bg-[var(--color-surface-soft)]/60 flex items-center justify-end gap-2">
          <Button variant="outline" size="sm" onClick={onClose}>
            Đóng
          </Button>
          {status !== 'locked' && (
            <Link to={ROUTES.CLIENT.COURSE_DETAIL(course.courseId)} onClick={onClose}>
              <Button
                size="sm"
                leftIcon={
                  status === 'in_progress' ? (
                    <PlayCircle className="h-4 w-4" />
                  ) : undefined
                }
                rightIcon={
                  status !== 'in_progress' ? <ArrowRight className="h-4 w-4" /> : undefined
                }
              >
                {status === 'completed'
                  ? 'Xem lại khóa học'
                  : status === 'in_progress'
                    ? 'Tiếp tục học'
                    : 'Mở khóa học'}
              </Button>
            </Link>
          )}
        </div>
      </aside>
    </div>,
    document.body
  );
}
