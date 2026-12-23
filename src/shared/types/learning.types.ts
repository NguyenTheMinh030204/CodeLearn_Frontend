import type { BadgeTone } from '@/shared/components/ui/Badge';

export type CategoryCode =
  | 'PROGRAMMING'
  | 'DSA'
  | 'LANGUAGES'
  | 'FRONTEND'
  | 'BACKEND'
  | 'DATABASE'
  | 'DEVTOOLS'
  | (string & {});

export type StandardCourseLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type CourseLevel = StandardCourseLevel | (string & {});

export const COURSE_LEVELS: ReadonlyArray<{
  value: StandardCourseLevel;
  label: string;
  tone: BadgeTone;
}> = [
  { value: 'Beginner', label: 'Cơ bản', tone: 'success' },
  { value: 'Intermediate', label: 'Trung bình', tone: 'info' },
  { value: 'Advanced', label: 'Nâng cao', tone: 'purple' },
] as const;

export const COURSE_LEVEL_LABELS: Record<StandardCourseLevel, string> = {
  Beginner: 'Cơ bản',
  Intermediate: 'Trung bình',
  Advanced: 'Nâng cao',
};

export const COURSE_LEVEL_COLORS: Record<StandardCourseLevel, BadgeTone> = {
  Beginner: 'success',
  Intermediate: 'info',
  Advanced: 'purple',
};

export function getCourseLevelMeta(level: string | null | undefined): {
  label: string;
  tone: BadgeTone;
  isStandard: boolean;
} {
  if (!level) {
    return { label: 'Chưa xác định', tone: 'neutral', isStandard: false };
  }
  const normalized = level.trim().toLowerCase();
  const matched = COURSE_LEVELS.find((item) => item.value.toLowerCase() === normalized);
  if (matched) {
    return { label: matched.label, tone: matched.tone, isStandard: true };
  }
  return { label: level, tone: 'neutral', isStandard: false };
}
export type EmbeddingStatus = 'Pending' | 'Processing' | 'Synced' | 'Failed';
export type LearningResourceType = 'File' | 'Link' | 'Slide' | 'SourceCode';
export type LessonType = 'Theory' | 'Practice' | 'Quiz';

export interface Category {
  id: string;
  code: CategoryCode;
  name: string;
  description: string | null;
  displayOrder: number;
}

export interface Course {
  id: string;
  categoryId: string;
  code: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnailUrl: string | null;
  level: CourseLevel;
  isPublished: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface Chapter {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  orderIndex: number;
  createdAt: string;
  updatedAt: string;
}

export interface Lesson {
  id: string;
  chapterId: string;
  title: string;
  slug: string;
  contentMarkdown: string;
  videoUrl: string | null;
  durationMinutes: number;
  orderIndex: number;
  lessonType?: LessonType;
  problemId?: string | null;
  passScorePercent?: number;
  quizQuestionCount?: number | null;
  isPublished: boolean;
  embeddingStatus: EmbeddingStatus;
  lastEmbeddedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface LearningResource {
  id: string;
  lessonId: string;
  title: string;
  resourceType: LearningResourceType;
  url: string;
  fileSizeBytes: number | null;
  createdAt: string;
}

export interface Enrollment {
  userId: string;
  courseId: string;
  enrolledAt: string;
  completedAt: string | null;
}

export interface LessonProgress {
  userId: string;
  lessonId: string;
  isCompleted: boolean;
  completedAt: string | null;
  lastAccessedAt: string;
}
