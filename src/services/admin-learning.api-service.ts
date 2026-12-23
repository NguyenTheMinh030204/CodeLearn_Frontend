import { apiRequest } from '@/shared/api/http-client';
import type {
  Category,
  Chapter,
  Course,
  CourseLevel,
  EmbeddingStatus,
  LearningResource,
  LearningResourceType,
  Lesson,
  LessonType,
} from '@/shared/types/learning.types';
import { slugify } from '@/shared/utils/format';

interface BackendAdminCategoryDto {
  id: string;
  code: string;
  name: string;
  description: string | null;
  displayOrder: number;
  courseCount: number;
}

interface BackendAdminCourseDto {
  id: string;
  categoryId: string;
  categoryName: string;
  code: string;
  title: string;
  slug: string;
  description: string | null;
  thumbnailUrl: string | null;
  level: CourseLevel;
  isPublished: boolean;
  chapterCount: number;
  lessonCount: number;
  enrolledCount: number;
  createdAt: string;
  updatedAt: string;
  deletedAt: string | null;
}

export interface AdminCourseEnrollmentItem {
  userId: string;
  fullName: string;
  email: string;
  avatarUrl: string | null;
  enrolledAt: string;
  completedAt: string | null;
  completedLessonsCount: number;
  totalLessonsCount: number;
  progressPercent: number;
}

interface BackendAdminChapterDto {
  id: string;
  courseId: string;
  courseTitle: string;
  title: string;
  description: string | null;
  orderIndex: number;
  lessonCount: number;
  createdAt: string;
  updatedAt: string;
}

interface BackendAdminLessonDto {
  id: string;
  chapterId: string;
  chapterTitle: string;
  courseId: string;
  courseTitle: string;
  title: string;
  slug: string;
  contentMarkdown: string;
  videoUrl: string | null;
  durationMinutes: number | null;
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

interface BackendLessonEmbedResponse {
  lessonId: string;
  embeddingStatus: EmbeddingStatus;
  chunkCount: number;
  lastEmbeddedAt: string;
}

interface BackendUploadThumbnailResponse {
  thumbnailUrl: string;
}

function mapAdminCourse(
  dto: BackendAdminCourseDto
): Course & {
  categoryName: string;
  chapterCount: number;
  lessonCount: number;
  enrolledCount: number;
} {
  return {
    id: dto.id,
    categoryId: dto.categoryId,
    categoryName: dto.categoryName,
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
    deletedAt: dto.deletedAt,
    chapterCount: dto.chapterCount,
    lessonCount: dto.lessonCount,
    enrolledCount: dto.enrolledCount ?? 0,
  };
}

function mapAdminLesson(
  dto: BackendAdminLessonDto
): Lesson & { chapterTitle: string; courseTitle: string } {
  return {
    id: dto.id,
    chapterId: dto.chapterId,
    chapterTitle: dto.chapterTitle,
    title: dto.title,
    slug: dto.slug,
    contentMarkdown: dto.contentMarkdown,
    videoUrl: dto.videoUrl,
    durationMinutes: dto.durationMinutes ?? 0,
    orderIndex: dto.orderIndex,
    lessonType: dto.lessonType ?? 'Theory',
    problemId: dto.problemId ?? null,
    passScorePercent: dto.passScorePercent ?? 80,
    quizQuestionCount: dto.quizQuestionCount ?? null,
    isPublished: dto.isPublished,
    embeddingStatus: dto.embeddingStatus,
    lastEmbeddedAt: dto.lastEmbeddedAt,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
    courseTitle: dto.courseTitle,
  };
}

export const adminLearningApiService = {
  // 2.14 Upload Thumbnail
  async uploadThumbnail(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiRequest<BackendUploadThumbnailResponse>('/v1/admin/uploads/thumbnail', {
      method: 'POST',
      body: formData,
    });
    return res.thumbnailUrl;
  },

  // 2.8 Categories
  async getCategories(): Promise<Array<Category & { courseCount: number }>> {
    return apiRequest<BackendAdminCategoryDto[]>('/v1/admin/categories');
  },

  async saveCategory(payload: {
    id?: string;
    code?: string;
    name: string;
    description: string;
    displayOrder: number;
  }): Promise<Category> {
    if (payload.id) {
      return apiRequest<BackendAdminCategoryDto>(
        `/v1/admin/categories/${encodeURIComponent(payload.id)}`,
        {
          method: 'PUT',
          body: {
            name: payload.name.trim(),
            description: payload.description.trim() || null,
            displayOrder: payload.displayOrder,
          },
        }
      );
    }

    return apiRequest<BackendAdminCategoryDto>('/v1/admin/categories', {
      method: 'POST',
      body: {
        code: (payload.code ?? '').trim().toUpperCase(),
        name: payload.name.trim(),
        description: payload.description.trim() || null,
        displayOrder: payload.displayOrder,
      },
    });
  },

  async deleteCategory(id: string): Promise<void> {
    await apiRequest(`/v1/admin/categories/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // 2.9 Courses
  async getCourses(options?: {
    search?: string;
    categoryId?: string;
    includeDeleted?: boolean;
  }): Promise<
    Array<
      Course & {
        categoryName: string;
        chapterCount: number;
        lessonCount: number;
        enrolledCount: number;
      }
    >
  > {
    const params = new URLSearchParams();
    if (options?.search?.trim()) params.set('search', options.search.trim());
    if (options?.categoryId) params.set('categoryId', options.categoryId);
    if (options?.includeDeleted !== undefined) {
      params.set('includeDeleted', String(options.includeDeleted));
    }
    const qs = params.toString();
    const list = await apiRequest<BackendAdminCourseDto[]>(
      qs ? `/v1/admin/courses?${qs}` : '/v1/admin/courses'
    );
    return list.map(mapAdminCourse);
  },

  async saveCourse(payload: {
    id?: string;
    categoryId: string;
    code?: string;
    title: string;
    slug?: string;
    description: string;
    thumbnailUrl?: string | null;
    level: CourseLevel;
    isPublished: boolean;
  }): Promise<Course> {
    const normalizedCode = (payload.code ?? '').trim().toUpperCase();
    const resolvedSlug =
      payload.slug?.trim() || slugify(payload.title) || normalizedCode.toLowerCase();

    const body = {
      categoryId: payload.categoryId,
      code: normalizedCode,
      title: payload.title.trim(),
      slug: resolvedSlug,
      description: payload.description.trim() || null,
      thumbnailUrl: payload.thumbnailUrl?.trim() || null,
      level: payload.level,
      isPublished: payload.isPublished,
    };

    const dto = payload.id
      ? await apiRequest<BackendAdminCourseDto>(
          `/v1/admin/courses/${encodeURIComponent(payload.id)}`,
          { method: 'PUT', body }
        )
      : await apiRequest<BackendAdminCourseDto>('/v1/admin/courses', {
          method: 'POST',
          body,
        });

    return mapAdminCourse(dto);
  },

  async deleteCourse(id: string): Promise<void> {
    await apiRequest(`/v1/admin/courses/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async restoreCourse(id: string): Promise<Course> {
    const dto = await apiRequest<BackendAdminCourseDto>(
      `/v1/admin/courses/${encodeURIComponent(id)}/restore`,
      { method: 'PATCH' }
    );
    return mapAdminCourse(dto);
  },

  async toggleCoursePublish(id: string, isPublished: boolean): Promise<Course> {
    const dto = await apiRequest<BackendAdminCourseDto>(
      `/v1/admin/courses/${encodeURIComponent(id)}/publish`,
      {
        method: 'PATCH',
        body: { isPublished },
      }
    );
    return mapAdminCourse(dto);
  },

  async getCourseEnrollments(
    courseId: string,
    filters?: { search?: string; status?: 'in_progress' | 'completed' }
  ): Promise<AdminCourseEnrollmentItem[]> {
    const params = new URLSearchParams();
    if (filters?.search?.trim()) params.set('search', filters.search.trim());
    if (filters?.status) params.set('status', filters.status);
    const qs = params.toString();
    return apiRequest<AdminCourseEnrollmentItem[]>(
      `/v1/admin/courses/${encodeURIComponent(courseId)}/enrollments${qs ? `?${qs}` : ''}`
    );
  },

  // 2.10 Chapters
  async getChapters(
    courseId?: string
  ): Promise<Array<Chapter & { courseTitle: string; lessonCount: number }>> {
    const qs = courseId ? `?courseId=${encodeURIComponent(courseId)}` : '';
    return apiRequest<BackendAdminChapterDto[]>(`/v1/admin/chapters${qs}`);
  },

  async saveChapter(payload: {
    id?: string;
    courseId: string;
    title: string;
    description: string;
    orderIndex: number;
  }): Promise<Chapter> {
    const body = {
      courseId: payload.courseId,
      title: payload.title.trim(),
      description: payload.description.trim() || null,
      orderIndex: payload.orderIndex,
    };

    return payload.id
      ? apiRequest<BackendAdminChapterDto>(
          `/v1/admin/chapters/${encodeURIComponent(payload.id)}`,
          { method: 'PUT', body }
        )
      : apiRequest<BackendAdminChapterDto>('/v1/admin/chapters', {
          method: 'POST',
          body,
        });
  },

  async deleteChapter(id: string): Promise<void> {
    await apiRequest(`/v1/admin/chapters/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  // 2.11 & 2.12 Lessons & RAG Embedding
  async getLessons(
    chapterId?: string
  ): Promise<Array<Lesson & { chapterTitle: string; courseTitle: string }>> {
    const qs = chapterId ? `?chapterId=${encodeURIComponent(chapterId)}` : '';
    const list = await apiRequest<BackendAdminLessonDto[]>(`/v1/admin/lessons${qs}`);
    return list.map(mapAdminLesson);
  },

  async saveLesson(payload: {
    id?: string;
    chapterId: string;
    title: string;
    slug?: string;
    contentMarkdown: string;
    videoUrl: string;
    durationMinutes: number;
    orderIndex: number;
    isPublished: boolean;
    lessonType?: LessonType;
    problemId?: string | null;
    insertAfterLessonId?: string | null;
    passScorePercent?: number;
    quizQuestionCount?: number | null;
  }): Promise<Lesson> {
    const resolvedSlug = payload.slug?.trim() || slugify(payload.title);
    const body = {
      chapterId: payload.chapterId,
      title: payload.title.trim(),
      slug: resolvedSlug,
      contentMarkdown: payload.contentMarkdown,
      videoUrl: payload.videoUrl.trim() || null,
      durationMinutes: payload.durationMinutes > 0 ? payload.durationMinutes : null,
      orderIndex: payload.orderIndex,
      isPublished: payload.isPublished,
      lessonType: payload.lessonType ?? 'Theory',
      problemId: payload.lessonType === 'Practice' ? payload.problemId ?? null : null,
      insertAfterLessonId: payload.insertAfterLessonId ?? null,
      passScorePercent: payload.lessonType === 'Quiz' ? (payload.passScorePercent ?? 80) : 80,
      quizQuestionCount: payload.lessonType === 'Quiz' ? (payload.quizQuestionCount ?? null) : null,
    };

    const dto = payload.id
      ? await apiRequest<BackendAdminLessonDto>(
          `/v1/admin/lessons/${encodeURIComponent(payload.id)}`,
          { method: 'PUT', body }
        )
      : await apiRequest<BackendAdminLessonDto>('/v1/admin/lessons', {
          method: 'POST',
          body,
        });

    return mapAdminLesson(dto);
  },

  async deleteLesson(id: string): Promise<void> {
    await apiRequest(`/v1/admin/lessons/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async toggleLessonPublish(id: string, isPublished: boolean): Promise<Lesson> {
    const dto = await apiRequest<BackendAdminLessonDto>(
      `/v1/admin/lessons/${encodeURIComponent(id)}/publish`,
      {
        method: 'PATCH',
        body: { isPublished },
      }
    );
    return mapAdminLesson(dto);
  },

  async triggerLessonEmbedding(lessonId: string): Promise<Lesson> {
    const embedResult = await apiRequest<BackendLessonEmbedResponse>(
      `/v1/admin/lessons/${encodeURIComponent(lessonId)}/embed`,
      { method: 'POST' }
    );
    const lessons = await adminLearningApiService.getLessons();
    const current = lessons.find((l) => l.id === lessonId);
    if (current) {
      return {
        ...current,
        embeddingStatus: embedResult.embeddingStatus,
        lastEmbeddedAt: embedResult.lastEmbeddedAt,
      };
    }

    return {
      id: embedResult.lessonId,
      chapterId: '',
      title: '',
      slug: '',
      contentMarkdown: '',
      videoUrl: null,
      durationMinutes: 0,
      orderIndex: 1,
      isPublished: true,
      embeddingStatus: embedResult.embeddingStatus,
      lastEmbeddedAt: embedResult.lastEmbeddedAt,
      createdAt: '',
      updatedAt: '',
    };
  },

  // 2.13 Learning Resources (thuộc Bài học)
  async getResources(
    lessonId?: string
  ): Promise<Array<LearningResource & { lessonTitle: string }>> {
    const endpoint = lessonId
      ? `/v1/admin/lessons/${encodeURIComponent(lessonId)}/resources`
      : '/v1/admin/lessons/resources';
    return apiRequest<Array<LearningResource & { lessonTitle: string }>>(endpoint);
  },

  async saveResource(payload: {
    id?: string;
    lessonId: string;
    title: string;
    resourceType: LearningResourceType;
    url: string;
    fileSizeBytes: number | null;
  }): Promise<LearningResource> {
    const body = {
      lessonId: payload.lessonId,
      title: payload.title.trim(),
      resourceType: payload.resourceType,
      url: payload.url.trim(),
      fileSizeBytes: payload.fileSizeBytes,
    };
    const base = `/v1/admin/lessons/${encodeURIComponent(payload.lessonId)}/resources`;

    return payload.id
      ? apiRequest<LearningResource>(
          `${base}/${encodeURIComponent(payload.id)}`,
          { method: 'PUT', body }
        )
      : apiRequest<LearningResource>(base, {
          method: 'POST',
          body,
        });
  },

  async deleteResource(id: string, lessonId?: string): Promise<void> {
    const endpoint = lessonId
      ? `/v1/admin/lessons/${encodeURIComponent(lessonId)}/resources/${encodeURIComponent(id)}`
      : `/v1/admin/lessons/resources/${encodeURIComponent(id)}`;
    await apiRequest(endpoint, {
      method: 'DELETE',
    });
  },

  async getCourseReviews(filters?: {
    courseId?: string;
    rating?: number;
    replyStatus?: 'replied' | 'unreplied';
    search?: string;
  }): Promise<AdminCourseReviewItem[]> {
    const params = new URLSearchParams();
    if (filters?.courseId) params.set('courseId', filters.courseId);
    if (filters?.rating) params.set('rating', String(filters.rating));
    if (filters?.replyStatus) params.set('replyStatus', filters.replyStatus);
    if (filters?.search?.trim()) params.set('search', filters.search.trim());
    const qs = params.toString();
    return apiRequest<AdminCourseReviewItem[]>(`/v1/admin/reviews${qs ? `?${qs}` : ''}`);
  },

  async replyCourseReview(
    reviewId: string,
    reply: string | null
  ): Promise<AdminCourseReviewItem> {
    return apiRequest<AdminCourseReviewItem>(
      `/v1/admin/reviews/${encodeURIComponent(reviewId)}/reply`,
      {
        method: 'PUT',
        body: { reply },
      }
    );
  },

  async deleteCourseReview(reviewId: string): Promise<void> {
    await apiRequest(`/v1/admin/reviews/${encodeURIComponent(reviewId)}`, {
      method: 'DELETE',
    });
  },

  async getFaqs(): Promise<AdminFaqItem[]> {
    return apiRequest<AdminFaqItem[]>('/v1/admin/faqs');
  },

  async saveFaq(
    payload: UpsertAdminFaqPayload,
    faqId?: string
  ): Promise<AdminFaqItem> {
    return faqId
      ? apiRequest<AdminFaqItem>(`/v1/admin/faqs/${encodeURIComponent(faqId)}`, {
          method: 'PUT',
          body: payload,
        })
      : apiRequest<AdminFaqItem>('/v1/admin/faqs', {
          method: 'POST',
          body: payload,
        });
  },

  async deleteFaq(faqId: string): Promise<void> {
    await apiRequest(`/v1/admin/faqs/${encodeURIComponent(faqId)}`, {
      method: 'DELETE',
    });
  },
};

export interface AdminCourseReviewItem {
  id: string;
  courseId: string;
  courseTitle: string;
  userId: string;
  userFullName: string;
  userEmail: string;
  userAvatarUrl: string | null;
  rating: number;
  comment: string | null;
  adminReply: string | null;
  adminRepliedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminFaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface UpsertAdminFaqPayload {
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
  isPublished: boolean;
}
