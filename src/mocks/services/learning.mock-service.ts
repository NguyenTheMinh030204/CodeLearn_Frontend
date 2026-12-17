import { mockStore, simulateDelay } from '@/mocks/store';
import type {
  Category,
  Chapter,
  Course,
  CourseLevel,
  LearningResource,
  Lesson,
} from '@/shared/types/learning.types';

export interface CourseListItem extends Course {
  categoryName: string;
  categoryCode: string;
  chapterCount: number;
  lessonCount: number;
  completedLessonsCount: number;
  progressPercent: number;
  isEnrolled: boolean;
  totalDurationMinutes: number;
  enrolledCount: number;
  averageRating: number | null;
  ratingCount: number;
}

export interface ChapterWithLessons extends Chapter {
  lessons: Array<
    Lesson & {
      isCompleted: boolean;
      isLocked?: boolean;
    }
  >;
}

export interface CourseDetailView extends CourseListItem {
  chapters: ChapterWithLessons[];
}

export interface CourseReviewItem {
  id: string;
  courseId: string;
  userId: string;
  userFullName: string;
  userAvatarUrl: string | null;
  rating: number;
  comment: string | null;
  createdAt: string;
  updatedAt: string;
  adminReply?: string | null;
  adminRepliedAt?: string | null;
}

export interface FaqItem {
  id: string;
  question: string;
  answer: string;
  category: string;
  displayOrder: number;
}

export interface CourseReviewsSummary {
  averageRating: number | null;
  ratingCount: number;
  myReview: CourseReviewItem | null;
  reviews: CourseReviewItem[];
}

export interface UpsertCourseReviewPayload {
  rating: number;
  comment: string | null;
}

export interface LessonDetailView {
  lesson: Lesson;
  chapter: Chapter;
  course: Course;
  isEnrolled: boolean;
  isCompleted: boolean;
  resources: LearningResource[];
  relatedProblems: Array<{ id: string; code: string; title: string; difficulty: string }>;
  prevLessonId: string | null;
  nextLessonId: string | null;
  chapters: ChapterWithLessons[];
  minStudySeconds?: number;
  remainingStudySeconds?: number;
}

function buildCourseListItem(course: Course, userId: string): CourseListItem {
  const category = mockStore.categories.find((c) => c.id === course.categoryId);
  const chapters = mockStore.chapters.filter((ch) => ch.courseId === course.id);
  const chapterIds = new Set(chapters.map((ch) => ch.id));
  const lessons = mockStore.lessons.filter((l) => chapterIds.has(l.chapterId) && l.isPublished);
  const completedLessonsCount = lessons.filter((l) =>
    mockStore.lessonProgresses.some(
      (lp) => lp.userId === userId && lp.lessonId === l.id && lp.isCompleted
    )
  ).length;
  const isEnrolled = mockStore.enrollments.some(
    (e) => e.userId === userId && e.courseId === course.id
  );
  const progressPercent =
    lessons.length > 0 ? Math.round((completedLessonsCount / lessons.length) * 100) : 0;
  const totalDurationMinutes = lessons.reduce((sum, l) => sum + (l.durationMinutes ?? 0), 0);
  const enrolledCount = mockStore.enrollments.filter((e) => e.courseId === course.id).length;

  return {
    ...course,
    categoryName: category?.name ?? 'Chưa phân loại',
    categoryCode: category?.code ?? 'OTHER',
    chapterCount: chapters.length,
    lessonCount: lessons.length,
    completedLessonsCount,
    progressPercent,
    isEnrolled,
    totalDurationMinutes,
    enrolledCount,
    averageRating: null,
    ratingCount: 0,
  };
}

export interface FeaturedVideoItem {
  lessonId: string;
  courseId: string;
  title: string;
  courseTitle: string;
  videoUrl: string;
  thumbnailUrl: string | null;
  durationText: string;
  viewCount: number | null;
  likeCount: number | null;
  commentCount: number | null;
}

function extractYouTubeId(url: string): string | null {
  const match = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
  return match ? match[1] : null;
}

export const learningMockService = {
  async getCategories(): Promise<Category[]> {
    await simulateDelay(100);
    return [...mockStore.categories].sort((a, b) => a.displayOrder - b.displayOrder);
  },

  async getCourses(
    userId: string,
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
    await simulateDelay();
    if (filters?.signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    const normalizeText = (value: string) =>
      value
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'D')
        .toLowerCase();

    const tokens = normalizeText(filters?.search?.trim() ?? '')
      .split(/\s+/)
      .filter(Boolean);
    const published = mockStore.courses.filter((c) => c.isPublished && !c.deletedAt);

    let items = published.map((c) => buildCourseListItem(c, userId));

    if (tokens.length > 0) {
      items = items.filter((c) => {
        const haystack = normalizeText(
          `${c.title} ${c.code} ${c.slug} ${c.categoryName} ${c.description ?? ''}`
        );
        return tokens.every((token) => haystack.includes(token));
      });
    }
    if (filters?.categoryId) {
      items = items.filter((c) => c.categoryId === filters.categoryId);
    }
    if (filters?.level) {
      items = items.filter((c) => c.level === filters.level);
    }
    if (filters?.enrolledOnly) {
      items = items.filter((c) => c.isEnrolled);
    }

    if (filters?.pageSize && filters.pageSize > 0) {
      const page = Math.max(1, filters.page ?? 1);
      const start = (page - 1) * filters.pageSize;
      items = items.slice(start, start + filters.pageSize);
    }

    return items;
  },

  async getCourseDetail(courseId: string, userId: string): Promise<CourseDetailView> {
    await simulateDelay();
    const course = mockStore.courses.find(
      (c) => c.id === courseId && c.isPublished && !c.deletedAt
    );
    if (!course) throw new Error('Không tìm thấy khóa học.');

    const base = buildCourseListItem(course, userId);
    const chapters = mockStore.chapters
      .filter((ch) => ch.courseId === course.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((ch) => ({
        ...ch,
        lessons: mockStore.lessons
          .filter((l) => l.chapterId === ch.id && l.isPublished)
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((l) => ({
            ...l,
            isCompleted: mockStore.lessonProgresses.some(
              (lp) => lp.userId === userId && lp.lessonId === l.id && lp.isCompleted
            ),
          })),
      }));

    return { ...base, chapters };
  },

  async enrollCourse(courseId: string, userId: string): Promise<void> {
    await simulateDelay();
    const course = mockStore.courses.find((c) => c.id === courseId && c.isPublished && !c.deletedAt);
    if (!course) throw new Error('Khóa học không tồn tại.');

    const exists = mockStore.enrollments.some(
      (e) => e.userId === userId && e.courseId === courseId
    );
    if (exists) {
      throw new Error('Bạn đã đăng ký khóa học này rồi (BR-05).');
    }

    mockStore.enrollments.push({
      userId,
      courseId,
      enrolledAt: new Date().toISOString(),
      completedAt: null,
    });
  },

  async getLessonDetail(lessonId: string, userId: string): Promise<LessonDetailView> {
    await simulateDelay();
    const lesson = mockStore.lessons.find((l) => l.id === lessonId && l.isPublished);
    if (!lesson) throw new Error('Không tìm thấy bài học.');

    const chapter = mockStore.chapters.find((ch) => ch.id === lesson.chapterId);
    if (!chapter) throw new Error('Không tìm thấy chương học.');

    const course = mockStore.courses.find(
      (c) => c.id === chapter.courseId && c.isPublished && !c.deletedAt
    );
    if (!course) throw new Error('Không tìm thấy khóa học.');

    const isEnrolled = mockStore.enrollments.some(
      (e) => e.userId === userId && e.courseId === course.id
    );
    if (!isEnrolled) {
      throw new Error('Bạn cần đăng ký khóa học trước khi truy cập nội dung bài học.');
    }

    const chapters = mockStore.chapters
      .filter((ch) => ch.courseId === course.id)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((ch) => ({
        ...ch,
        lessons: mockStore.lessons
          .filter((l) => l.chapterId === ch.id && l.isPublished)
          .sort((a, b) => a.orderIndex - b.orderIndex)
          .map((l) => ({
            ...l,
            isCompleted: mockStore.lessonProgresses.some(
              (lp) => lp.userId === userId && lp.lessonId === l.id && lp.isCompleted
            ),
          })),
      }));

    const flatLessons = chapters.flatMap((ch) => ch.lessons);
    const currentIdx = flatLessons.findIndex((l) => l.id === lesson.id);
    const prevLessonId = currentIdx > 0 ? flatLessons[currentIdx - 1].id : null;
    const nextLessonId =
      currentIdx >= 0 && currentIdx < flatLessons.length - 1
        ? flatLessons[currentIdx + 1].id
        : null;

    const isCompleted = mockStore.lessonProgresses.some(
      (lp) => lp.userId === userId && lp.lessonId === lesson.id && lp.isCompleted
    );

    const resources = mockStore.learningResources.filter((r) => r.lessonId === lesson.id);
    const relatedProblems = mockStore.problems
      .filter((p) => p.lessonId === lesson.id && p.isPublished)
      .map((p) => ({
        id: p.id,
        code: p.code,
        title: p.title,
        difficulty: p.difficulty,
      }));

    return {
      lesson: structuredClone(lesson),
      chapter: structuredClone(chapter),
      course: structuredClone(course),
      isEnrolled,
      isCompleted,
      resources: structuredClone(resources),
      relatedProblems,
      prevLessonId,
      nextLessonId,
      chapters,
    };
  },

  async recordLessonHeartbeat(_lessonId: string, _isResume = false, _keepalive = false) {
    return {
      minStudySeconds: 0,
      accumulatedSeconds: 0,
      remainingStudySeconds: 0,
    };
  },

  async toggleLessonComplete(lessonId: string, userId: string, completed: boolean): Promise<void> {
    await simulateDelay();
    const existing = mockStore.lessonProgresses.find(
      (lp) => lp.userId === userId && lp.lessonId === lessonId
    );
    const now = new Date().toISOString();
    if (existing) {
      existing.isCompleted = completed;
      existing.completedAt = completed ? now : null;
      existing.lastAccessedAt = now;
    } else {
      mockStore.lessonProgresses.push({
        userId,
        lessonId,
        isCompleted: completed,
        completedAt: completed ? now : null,
        lastAccessedAt: now,
      });
    }
  },

  async getFeaturedVideos(limit = 8): Promise<FeaturedVideoItem[]> {
    await simulateDelay();
    const publishedCourses = new Map(
      mockStore.courses.filter((c) => c.isPublished).map((c) => [c.id, c])
    );
    const chapterCourseMap = new Map(
      mockStore.chapters.map((ch) => [ch.id, ch.courseId])
    );

    const results: FeaturedVideoItem[] = [];
    for (const lesson of mockStore.lessons) {
      if (!lesson.isPublished || !lesson.videoUrl) continue;
      const courseId = chapterCourseMap.get(lesson.chapterId);
      const course = courseId ? publishedCourses.get(courseId) : undefined;
      if (!course) continue;
      const ytId = extractYouTubeId(lesson.videoUrl);
      results.push({
        lessonId: lesson.id,
        courseId: course.id,
        title: lesson.title,
        courseTitle: course.title,
        videoUrl: lesson.videoUrl,
        thumbnailUrl: ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : null,
        durationText: lesson.durationMinutes > 0 ? `${String(lesson.durationMinutes).padStart(2, '0')}:00` : '00:00',
        viewCount: null,
        likeCount: null,
        commentCount: null,
      });
      if (results.length >= limit) break;
    }
    return results;
  },

  async getCourseReviews(_courseId: string): Promise<CourseReviewsSummary> {
    await simulateDelay();
    return {
      averageRating: null,
      ratingCount: 0,
      myReview: null,
      reviews: [],
    };
  },

  async upsertCourseReview(
    courseId: string,
    payload: UpsertCourseReviewPayload
  ): Promise<CourseReviewItem> {
    await simulateDelay();
    const now = new Date().toISOString();
    return {
      id: `rev-${Date.now()}`,
      courseId,
      userId: 'mock-user',
      userFullName: 'Học viên',
      userAvatarUrl: null,
      rating: payload.rating,
      comment: payload.comment,
      createdAt: now,
      updatedAt: now,
    };
  },

  async getFaqs(): Promise<FaqItem[]> {
    await simulateDelay();
    return [];
  },
};
