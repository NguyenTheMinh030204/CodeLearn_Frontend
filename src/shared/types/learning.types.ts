export type CategoryCode =
  | 'PROGRAMMING'
  | 'DSA'
  | 'LANGUAGES'
  | 'FRONTEND'
  | 'BACKEND'
  | 'DATABASE'
  | 'DEVTOOLS'
  | (string & {});

export type CourseLevel = 'Beginner' | 'Intermediate' | 'Advanced' | (string & {});
export type EmbeddingStatus = 'Pending' | 'Processing' | 'Synced' | 'Failed';
export type LearningResourceType = 'File' | 'Link' | 'Slide' | 'SourceCode';

export interface Category {
  id: string;
  code: CategoryCode;
  name: string;
  description: string | null;
  thumbnailUrl: string | null;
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
