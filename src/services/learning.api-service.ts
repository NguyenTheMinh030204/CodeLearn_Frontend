import { apiRequest } from '@/shared/api/http-client';
import { cachedQuery } from '@/shared/utils/query-cache';
import type { PaginatedResult } from '@/shared/types/common.types';
import type {
  Category,
  CourseLevel,
  EmbeddingStatus,
  LearningResource,
  LearningResourceType,
  LessonType,
} from '@/shared/types/learning.types';
import type {
  ChapterWithLessons,
  CourseDetailView,
  CourseListItem,
  CourseReviewItem,
  CourseReviewsSummary,
  FaqItem,
  FeaturedVideoItem,
  LessonDetailView,
  UpsertCourseReviewPayload,
} from '@/mocks/services/learning.mock-service';

interface BackendCourseListItemDto {
  id: string;
  categoryId: string;
  categoryName: string;
  categoryCode: string;
  code: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnailUrl: string | null;
  level: CourseLevel;
  isPublished: boolean;
  chapterCount: number;
  lessonCount: number;
  completedLessonsCount: number;
  progressPercent: number;
  isEnrolled: boolean;
  createdAt: string;
  updatedAt: string;
  totalDurationMinutes?: number;
  enrolledCount?: number;
  averageRating?: number | null;
  ratingCount?: number;
}

interface BackendLessonOutlineDto {
  id: string;
  title: string;
  slug: string;
  durationMinutes: number | null;
  orderIndex: number;
  isCompleted: boolean;
  isLocked?: boolean;
  lessonType?: LessonType;
  problemId?: string | null;
  passScorePercent?: number;
  quizQuestionCount?: number | null;
}

interface BackendChapterOutlineDto {
  id: string;
  courseId: string;
  title: string;
  description: string | null;
  orderIndex: number;
  lessons: BackendLessonOutlineDto[];
}

interface BackendCourseDetailDto extends BackendCourseListItemDto {
  chapters: BackendChapterOutlineDto[];
}

interface BackendLessonContentDto {
  id: string;
  chapterId: string;
  title: string;
  slug: string;
  contentMarkdown: string;
  videoUrl: string | null;
  durationMinutes: number | null;
  orderIndex: number;
  isPublished: boolean;
  embeddingStatus: EmbeddingStatus;
  lastEmbeddedAt: string | null;
  lessonType?: LessonType;
  problemId?: string | null;
  passScorePercent?: number;
  quizQuestionCount?: number | null;
}

interface BackendLessonChapterSummaryDto {
  id: string;
  title: string;
  orderIndex: number;
}

interface BackendLessonCourseSummaryDto {
  id: string;
  categoryId: string;
  title: string;
  slug: string;
}

interface BackendLearningResourceDto {
  id: string;
  lessonId: string;
  title: string;
  resourceType: LearningResourceType;
  url: string;
  fileSizeBytes: number | null;
  createdAt: string;
}

interface BackendRelatedProblemDto {
  id: string;
  code: string;
  title: string;
  difficulty: string;
}

interface BackendLessonDetailDto {
  lesson: BackendLessonContentDto;
  chapter: BackendLessonChapterSummaryDto;
  course: BackendLessonCourseSummaryDto;
  isEnrolled: boolean;
  isCompleted: boolean;
  resources: BackendLearningResourceDto[];
  relatedProblems: BackendRelatedProblemDto[];
  prevLessonId: string | null;
  nextLessonId: string | null;
  chapters: BackendChapterOutlineDto[];
  minStudySeconds?: number;
  remainingStudySeconds?: number;
}

export interface CourseProgressDto {
  courseId: string;
  totalLessons: number;
  completedLessons: number;
  progressPercent: number;
  completedAt: string | null;
}

function mapCourseListItem(dto: BackendCourseListItemDto): CourseListItem {
  return {
    id: dto.id,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName,
    categoryCode: dto.categoryCode,
    code: dto.code,
    title: dto.title,
    slug: dto.slug,
    description: dto.description,
    thumbnailUrl: dto.thumbnailUrl,
    level: dto.level,
    isPublished: dto.isPublished,
    createdBy: null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    deletedAt: null,
    chapterCount: dto.chapterCount,
    lessonCount: dto.lessonCount,
    completedLessonsCount: dto.completedLessonsCount,
    progressPercent: dto.progressPercent,
    isEnrolled: dto.isEnrolled,
    totalDurationMinutes: dto.totalDurationMinutes ?? 0,
    enrolledCount: dto.enrolledCount ?? 0,
    averageRating: dto.averageRating ?? null,
    ratingCount: dto.ratingCount ?? 0,
  };
}

function mapChapterOutlines(chapters: BackendChapterOutlineDto[]): ChapterWithLessons[] {
  return chapters.map((ch) => ({
    id: ch.id,
    courseId: ch.courseId,
    title: ch.title,
    description: ch.description,
    orderIndex: ch.orderIndex,
    createdAt: '',
    updatedAt: '',
    lessons: ch.lessons.map((l) => ({
      id: l.id,
      chapterId: ch.id,
      title: l.title,
      slug: l.slug,
      contentMarkdown: '',
      videoUrl: null,
      durationMinutes: l.durationMinutes ?? 0,
      orderIndex: l.orderIndex,
      lessonType: l.lessonType ?? 'Theory',
      problemId: l.problemId ?? null,
      passScorePercent: l.passScorePercent ?? 80,
      quizQuestionCount: l.quizQuestionCount ?? null,
      isPublished: true,
      embeddingStatus: 'Pending',
      lastEmbeddedAt: null,
      createdAt: '',
      updatedAt: '',
      isCompleted: l.isCompleted,
      isLocked: Boolean(l.isLocked),
    })),
  }));
}

export interface LessonHeartbeatDto {
  minStudySeconds: number;
  accumulatedSeconds: number;
  remainingStudySeconds: number;
}

export const learningApiService = {
  async getCategories(): Promise<Category[]> {
    return cachedQuery('learning:categories', 60_000, () =>
      apiRequest<Category[]>('/v1/categories', { auth: false })
    );
  },

  async getCourses(
    _userId: string,
    filters?: {
      search?: string;
      categoryId?: string;
      level?: CourseLevel | '';
      enrolledOnly?: boolean;
      page?: number;
      pageSize?: number;
      signal?: AbortSignal;
    }
  ): Promise<CourseListItem[]> {
    const params = new URLSearchParams();
    if (filters?.search?.trim()) params.set('search', filters.search.trim());
    if (filters?.categoryId) params.set('categoryId', filters.categoryId);
    if (filters?.level) params.set('level', filters.level);
    if (filters?.enrolledOnly) params.set('enrolledOnly', 'true');
    params.set('page', String(filters?.page ?? 1));
    params.set('pageSize', String(filters?.pageSize ?? 100));

    const res = await apiRequest<PaginatedResult<BackendCourseListItemDto>>(
      `/v1/courses?${params.toString()}`,
      { signal: filters?.signal }
    );
    return res.items.map(mapCourseListItem);
  },

  async getCourseDetail(courseId: string, _userId: string): Promise<CourseDetailView> {
    const dto = await apiRequest<BackendCourseDetailDto>(
      `/v1/courses/${encodeURIComponent(courseId)}`
    );
    return {
      ...mapCourseListItem(dto),
      chapters: mapChapterOutlines(dto.chapters),
    };
  },

  async enrollCourse(courseId: string, _userId: string): Promise<void> {
    await apiRequest(`/v1/courses/${encodeURIComponent(courseId)}/enroll`, {
      method: 'POST',
    });
  },

  async getCourseProgress(courseId: string): Promise<CourseProgressDto> {
    return apiRequest<CourseProgressDto>(`/v1/courses/${encodeURIComponent(courseId)}/progress`);
  },

  async getLessonDetail(lessonId: string, _userId: string): Promise<LessonDetailView> {
    const dto = await apiRequest<BackendLessonDetailDto>(
      `/v1/lessons/${encodeURIComponent(lessonId)}`
    );

    const resources: LearningResource[] = dto.resources.map((r) => ({
      id: r.id,
      lessonId: r.lessonId,
      title: r.title,
      resourceType: r.resourceType,
      url: r.url,
      fileSizeBytes: r.fileSizeBytes,
      createdAt: r.createdAt,
    }));

    return {
      lesson: {
        id: dto.lesson.id,
        chapterId: dto.lesson.chapterId,
        title: dto.lesson.title,
        slug: dto.lesson.slug,
        contentMarkdown: dto.lesson.contentMarkdown,
        videoUrl: dto.lesson.videoUrl,
        durationMinutes: dto.lesson.durationMinutes ?? 0,
        orderIndex: dto.lesson.orderIndex,
        lessonType: dto.lesson.lessonType ?? 'Theory',
        problemId: dto.lesson.problemId ?? null,
        passScorePercent: dto.lesson.passScorePercent ?? 80,
        quizQuestionCount: dto.lesson.quizQuestionCount ?? null,
        isPublished: dto.lesson.isPublished,
        embeddingStatus: dto.lesson.embeddingStatus,
        lastEmbeddedAt: dto.lesson.lastEmbeddedAt,
        createdAt: '',
        updatedAt: '',
      },
      chapter: {
        id: dto.chapter.id,
        courseId: dto.course.id,
        title: dto.chapter.title,
        description: null,
        orderIndex: dto.chapter.orderIndex,
        createdAt: '',
        updatedAt: '',
      },
      course: {
        id: dto.course.id,
        categoryId: dto.course.categoryId,
        code: '',
        title: dto.course.title,
        slug: dto.course.slug,
        description: null,
        thumbnailUrl: null,
        level: 'Beginner',
        isPublished: true,
        createdBy: null,
        createdAt: '',
        updatedAt: '',
        deletedAt: null,
      },
      isEnrolled: dto.isEnrolled,
      isCompleted: dto.isCompleted,
      resources,
      relatedProblems: dto.relatedProblems,
      prevLessonId: dto.prevLessonId,
      nextLessonId: dto.nextLessonId,
      chapters: mapChapterOutlines(dto.chapters),
      minStudySeconds: dto.minStudySeconds ?? 0,
      remainingStudySeconds: dto.remainingStudySeconds ?? 0,
    };
  },

  async recordLessonHeartbeat(
    lessonId: string,
    isResume = false,
    keepalive = false
  ): Promise<LessonHeartbeatDto> {
    return apiRequest<LessonHeartbeatDto>(
      `/v1/lessons/${encodeURIComponent(lessonId)}/heartbeat`,
      {
        method: 'POST',
        body: { isResume },
        keepalive,
      }
    );
  },

  async toggleLessonComplete(lessonId: string, _userId: string, completed: boolean): Promise<void> {
    await apiRequest(`/v1/lessons/${encodeURIComponent(lessonId)}/progress`, {
      method: 'PUT',
      body: { isCompleted: completed },
    });
  },

  async getFeaturedVideos(limit = 8): Promise<FeaturedVideoItem[]> {
    return apiRequest<FeaturedVideoItem[]>(`/v1/featured-videos?limit=${limit}`);
  },

  async getCourseReviews(courseId: string): Promise<CourseReviewsSummary> {
    return apiRequest<CourseReviewsSummary>(
      `/v1/courses/${encodeURIComponent(courseId)}/reviews`
    );
  },

  async upsertCourseReview(
    courseId: string,
    payload: UpsertCourseReviewPayload
  ): Promise<CourseReviewItem> {
    return apiRequest<CourseReviewItem>(
      `/v1/courses/${encodeURIComponent(courseId)}/reviews`,
      {
        method: 'PUT',
        body: payload,
      }
    );
  },

  async getFaqs(): Promise<FaqItem[]> {
    return apiRequest<FaqItem[]>('/v1/faqs');
  },
};
