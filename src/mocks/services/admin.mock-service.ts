import { generateId, mockStore, simulateDelay } from '@/mocks/store';
import { slugify } from '@/shared/utils/format';
import type {
  AiConversation,
  AiMode,
  AiUsageLog,
  BadgeCriteriaType,
  BadgeEntity,
} from '@/shared/types/ai-badge.types';
import type {
  Problem,
  ProblemDifficulty,
  ProblemType,
  ProgrammingLanguage,
  TestCase,
} from '@/shared/types/judge.types';
import type {
  Category,
  Chapter,
  Course,
  CourseLevel,
  LearningResource,
  LearningResourceType,
  Lesson,
} from '@/shared/types/learning.types';
import type { User } from '@/shared/types/user.types';

export interface AdminDashboardStats {
  totalUsers: number;
  totalCourses: number;
  totalLessons: number;
  totalProblems: number;
  totalSubmissions: number;
  totalAiCalls: number;
  submissionsByDay: Array<{ dateLabel: string; submissions: number; accepted: number }>;
  recentSubmissions: Array<{
    id: string;
    userName: string;
    problemTitle: string;
    status: string;
    submittedAt: string;
  }>;
}

function nextSequentialCode(existingCodes: string[], prefix: string, pad = 3): string {
  const escaped = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`^${escaped}(\\d+)$`, 'i');
  let maxNum = 0;
  for (const raw of existingCodes) {
    const match = raw.trim().match(pattern);
    if (match) {
      const n = Number.parseInt(match[1], 10);
      if (n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(pad, '0')}`;
}

export const adminMockService = {
  async uploadThumbnail(file: File): Promise<string> {
    await simulateDelay(150);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
      reader.readAsDataURL(file);
    });
  },

  async getDashboardStats(): Promise<AdminDashboardStats> {
    await simulateDelay();
    const base = new Date('2026-12-03T00:00:00Z');
    const submissionsByDay = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(base.getTime() - i * 86400000);
      const iso = day.toISOString().slice(0, 10);
      const label = `${String(day.getUTCDate()).padStart(2, '0')}/${String(day.getUTCMonth() + 1).padStart(2, '0')}`;
      const daySubs = mockStore.submissions.filter((s) => s.submittedAt.slice(0, 10) === iso);
      submissionsByDay.push({
        dateLabel: label,
        submissions: daySubs.length,
        accepted: daySubs.filter((s) => s.status === 'Accepted').length,
      });
    }

    const recentSubmissions = [...mockStore.submissions]
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .slice(0, 6)
      .map((s) => ({
        id: s.id,
        userName: mockStore.users.find((u) => u.id === s.userId)?.fullName ?? 'Người dùng',
        problemTitle: mockStore.problems.find((p) => p.id === s.problemId)?.title ?? 'Bài tập',
        status: s.status,
        submittedAt: s.submittedAt,
      }));

    return {
      totalUsers: mockStore.users.length,
      totalCourses: mockStore.courses.filter((c) => !c.deletedAt).length,
      totalLessons: mockStore.lessons.length,
      totalProblems: mockStore.problems.length,
      totalSubmissions: mockStore.submissions.length,
      totalAiCalls: mockStore.aiUsageLogs.length,
      submissionsByDay,
      recentSubmissions,
    };
  },

  // Users
  async getUsers(): Promise<User[]> {
    await simulateDelay();
    return structuredClone(mockStore.users);
  },

  async toggleUserLock(userId: string, lock: boolean, reason?: string): Promise<User> {
    await simulateDelay();
    const user = mockStore.users.find((u) => u.id === userId);
    if (!user) throw new Error('Không tìm thấy người dùng.');
    if (user.role === 'Admin') throw new Error('Không thể khóa tài khoản quản trị viên.');
    user.isLocked = lock;
    user.lockedReason = lock ? reason?.trim() || 'Bị quản trị viên khóa tài khoản.' : null;
    user.updatedAt = new Date().toISOString();
    return structuredClone(user);
  },

  // Categories
  async getCategories(): Promise<Array<Category & { courseCount: number }>> {
    await simulateDelay(120);
    return [...mockStore.categories]
      .sort((a, b) => a.displayOrder - b.displayOrder)
      .map((cat) => ({
        ...cat,
        courseCount: mockStore.courses.filter((c) => c.categoryId === cat.id && !c.deletedAt).length,
      }));
  },

  async saveCategory(payload: {
    id?: string;
    code?: string;
    name: string;
    description: string;
    displayOrder: number;
  }): Promise<Category> {
    await simulateDelay();
    const trimmedName = payload.name.trim();
    if (!trimmedName) {
      throw new Error('Tên danh mục không được để trống.');
    }

    const duplicateName = mockStore.categories.some(
      (c) => c.id !== payload.id && c.name.toLowerCase() === trimmedName.toLowerCase()
    );
    if (duplicateName) {
      throw new Error('Tên danh mục đã tồn tại.');
    }

    if (payload.id) {
      const cat = mockStore.categories.find((c) => c.id === payload.id);
      if (!cat) throw new Error('Không tìm thấy danh mục.');
      cat.name = trimmedName;
      cat.description = payload.description.trim() || null;
      cat.displayOrder = payload.displayOrder;
      return structuredClone(cat);
    }

    const normalizedCode = (payload.code?.trim() || '').toUpperCase().replace(/\s+/g, '_');
    if (!normalizedCode) {
      throw new Error('Mã danh mục không được để trống.');
    }
    if (mockStore.categories.some((c) => c.code.toUpperCase() === normalizedCode)) {
      throw new Error(`Mã danh mục "${normalizedCode}" đã tồn tại.`);
    }

    const created: Category = {
      id: generateId('cat'),
      code: normalizedCode,
      name: trimmedName,
      description: payload.description.trim() || null,
      displayOrder: payload.displayOrder,
    };
    mockStore.categories.push(created);
    return structuredClone(created);
  },

  async deleteCategory(id: string): Promise<void> {
    await simulateDelay();
    const hasCourses = mockStore.courses.some((c) => c.categoryId === id);
    if (hasCourses) {
      throw new Error('Không thể xóa danh mục đang có khóa học tham chiếu.');
    }
    const hasProblems = mockStore.problems.some((p) => p.categoryId === id);
    if (hasProblems) {
      throw new Error('Không thể xóa danh mục đang có bài tập lập trình tham chiếu.');
    }
    mockStore.categories = mockStore.categories.filter((c) => c.id !== id);
  },

  // Courses
  async getCourses(options?: {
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
    await simulateDelay();
    const includeDeleted = options?.includeDeleted ?? false;
    return mockStore.courses
      .filter((c) => includeDeleted || !c.deletedAt)
      .map((c) => {
        const chapters = mockStore.chapters.filter((ch) => ch.courseId === c.id);
        const chIds = new Set(chapters.map((ch) => ch.id));
        const lessons = mockStore.lessons.filter((l) => chIds.has(l.chapterId));
        const enrolledCount = mockStore.enrollments.filter((e) => e.courseId === c.id).length;
        return {
          ...c,
          categoryName: mockStore.categories.find((cat) => cat.id === c.categoryId)?.name ?? 'Khác',
          chapterCount: chapters.length,
          lessonCount: lessons.length,
          enrolledCount,
        };
      });
  },

  async saveCourse(payload: {
    id?: string;
    categoryId: string;
    code?: string;
    title: string;
    description: string;
    thumbnailUrl?: string | null;
    level: CourseLevel;
    isPublished: boolean;
  }): Promise<Course> {
    await simulateDelay();
    const now = new Date().toISOString();

    if (payload.id) {
      const course = mockStore.courses.find((c) => c.id === payload.id);
      if (!course) throw new Error('Không tìm thấy khóa học.');
      course.categoryId = payload.categoryId;
      course.title = payload.title.trim();
      course.slug = slugify(payload.title) || course.code.toLowerCase();
      course.description = payload.description.trim() || null;
      course.thumbnailUrl = payload.thumbnailUrl?.trim() || null;
      course.level = payload.level;
      course.isPublished = payload.isPublished;
      course.updatedAt = now;
      return structuredClone(course);
    }

    const generatedCode = nextSequentialCode(
      mockStore.courses.map((c) => c.code),
      'CRS-'
    );
    const normalizedCode = (payload.code?.trim() || generatedCode).toUpperCase();
    const newCourse: Course = {
      id: generateId('crs'),
      categoryId: payload.categoryId,
      code: normalizedCode,
      title: payload.title.trim(),
      slug: slugify(payload.title) || normalizedCode.toLowerCase(),
      description: payload.description.trim() || null,
      thumbnailUrl: payload.thumbnailUrl?.trim() || null,
      level: payload.level,
      isPublished: payload.isPublished,
      createdBy: 'usr-admin-01',
      createdAt: now,
      updatedAt: now,
      deletedAt: null,
    };
    mockStore.courses.unshift(newCourse);
    return structuredClone(newCourse);
  },

  async deleteCourse(id: string): Promise<void> {
    await simulateDelay();
    const course = mockStore.courses.find((c) => c.id === id);
    if (course) {
      course.deletedAt = new Date().toISOString();
      course.updatedAt = course.deletedAt;
    }
  },

  async restoreCourse(id: string): Promise<Course> {
    await simulateDelay();
    const course = mockStore.courses.find((c) => c.id === id);
    if (!course) throw new Error('Không tìm thấy khóa học.');
    course.deletedAt = null;
    course.updatedAt = new Date().toISOString();
    return structuredClone(course);
  },

  async toggleCoursePublish(id: string, isPublished: boolean): Promise<Course> {
    await simulateDelay(120);
    const course = mockStore.courses.find((c) => c.id === id);
    if (!course) throw new Error('Không tìm thấy khóa học.');
    course.isPublished = isPublished;
    course.updatedAt = new Date().toISOString();
    return structuredClone(course);
  },

  async getCourseEnrollments(
    courseId: string,
    filters?: { search?: string; status?: 'in_progress' | 'completed' }
  ) {
    await simulateDelay(120);
    const chapters = mockStore.chapters.filter((ch) => ch.courseId === courseId);
    const chIds = new Set(chapters.map((ch) => ch.id));
    const publishedLessons = mockStore.lessons.filter((l) => chIds.has(l.chapterId) && l.isPublished);
    const publishedLessonIds = new Set(publishedLessons.map((l) => l.id));
    const q = filters?.search?.trim().toLowerCase() ?? '';

    return mockStore.enrollments
      .filter((e) => e.courseId === courseId)
      .filter((e) => {
        if (filters?.status === 'completed') return Boolean(e.completedAt);
        if (filters?.status === 'in_progress') return !e.completedAt;
        return true;
      })
      .map((e) => {
        const user = mockStore.users.find((u) => u.id === e.userId);
        const completedLessonsCount = mockStore.lessonProgresses.filter(
          (lp) => lp.userId === e.userId && lp.isCompleted && publishedLessonIds.has(lp.lessonId)
        ).length;
        const totalLessonsCount = publishedLessons.length;
        const progressPercent =
          totalLessonsCount > 0 ? Math.round((completedLessonsCount / totalLessonsCount) * 100) : 0;
        return {
          userId: e.userId,
          fullName: user?.fullName ?? 'Người dùng',
          email: user?.email ?? '',
          avatarUrl: user?.avatarUrl ?? null,
          enrolledAt: e.enrolledAt,
          completedAt: e.completedAt,
          completedLessonsCount,
          totalLessonsCount,
          progressPercent,
        };
      })
      .filter(
        (item) =>
          !q ||
          item.fullName.toLowerCase().includes(q) ||
          item.email.toLowerCase().includes(q)
      );
  },

  async removeCourseEnrollment(courseId: string, userId: string): Promise<void> {
    await simulateDelay(120);
    mockStore.enrollments = mockStore.enrollments.filter(
      (e) => !(e.courseId === courseId && e.userId === userId)
    );
  },

  // Chapters
  async getChapters(courseId?: string): Promise<Array<Chapter & { courseTitle: string; lessonCount: number }>> {
    await simulateDelay(120);
    return mockStore.chapters
      .filter((ch) => !courseId || ch.courseId === courseId)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((ch) => ({
        ...ch,
        courseTitle: mockStore.courses.find((c) => c.id === ch.courseId)?.title ?? '—',
        lessonCount: mockStore.lessons.filter((l) => l.chapterId === ch.id).length,
      }));
  },

  async saveChapter(payload: {
    id?: string;
    courseId: string;
    title: string;
    description: string;
    orderIndex: number;
  }): Promise<Chapter> {
    await simulateDelay();
    const courseExists = mockStore.courses.some((c) => c.id === payload.courseId && !c.deletedAt);
    if (!courseExists) throw new Error('Khóa học không tồn tại.');
    const now = new Date().toISOString();
    if (payload.id) {
      const ch = mockStore.chapters.find((c) => c.id === payload.id);
      if (!ch) throw new Error('Không tìm thấy chương học.');
      ch.courseId = payload.courseId;
      ch.title = payload.title.trim();
      ch.description = payload.description.trim() || null;
      ch.orderIndex = payload.orderIndex;
      ch.updatedAt = now;
      return structuredClone(ch);
    }
    const created: Chapter = {
      id: generateId('ch'),
      courseId: payload.courseId,
      title: payload.title.trim(),
      description: payload.description.trim() || null,
      orderIndex: payload.orderIndex,
      createdAt: now,
      updatedAt: now,
    };
    mockStore.chapters.push(created);
    return structuredClone(created);
  },

  async deleteChapter(id: string): Promise<void> {
    await simulateDelay();
    const lessonIds = new Set(mockStore.lessons.filter((l) => l.chapterId === id).map((l) => l.id));
    const hasProgress = mockStore.lessonProgresses.some((lp) => lessonIds.has(lp.lessonId));
    if (hasProgress) {
      throw new Error(
        'Không thể xóa chương học vì đã có học viên học bài trong chương này. Hãy ẩn bài học hoặc khóa học thay thế.'
      );
    }
    mockStore.chapters = mockStore.chapters.filter((ch) => ch.id !== id);
    mockStore.lessons = mockStore.lessons.filter((l) => l.chapterId !== id);
    mockStore.learningResources = mockStore.learningResources.filter((r) => !lessonIds.has(r.lessonId));
  },

  // Lessons
  async getLessons(chapterId?: string): Promise<Array<Lesson & { chapterTitle: string; courseTitle: string }>> {
    await simulateDelay(120);
    return mockStore.lessons
      .filter((l) => !chapterId || l.chapterId === chapterId)
      .map((l) => {
        const ch = mockStore.chapters.find((c) => c.id === l.chapterId);
        const crs = ch ? mockStore.courses.find((c) => c.id === ch.courseId) : undefined;
        return {
          ...l,
          chapterTitle: ch?.title ?? '—',
          courseTitle: crs?.title ?? '—',
        };
      });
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
  }): Promise<Lesson> {
    await simulateDelay();
    const now = new Date().toISOString();
    const nextSlug = payload.slug?.trim() || slugify(payload.title) || generateId('lesson');
    if (payload.id) {
      const lesson = mockStore.lessons.find((l) => l.id === payload.id);
      if (!lesson) throw new Error('Không tìm thấy bài học.');
      lesson.chapterId = payload.chapterId;
      lesson.title = payload.title.trim();
      lesson.slug = nextSlug;
      lesson.contentMarkdown = payload.contentMarkdown;
      lesson.videoUrl = payload.videoUrl.trim() || null;
      lesson.durationMinutes = payload.durationMinutes;
      lesson.orderIndex = payload.orderIndex;
      lesson.isPublished = payload.isPublished;
      lesson.embeddingStatus = 'Pending';
      lesson.updatedAt = now;
      return structuredClone(lesson);
    }
    const created: Lesson = {
      id: generateId('les'),
      chapterId: payload.chapterId,
      title: payload.title.trim(),
      slug: nextSlug,
      contentMarkdown: payload.contentMarkdown,
      videoUrl: payload.videoUrl.trim() || null,
      durationMinutes: payload.durationMinutes,
      orderIndex: payload.orderIndex,
      isPublished: payload.isPublished,
      embeddingStatus: 'Pending',
      lastEmbeddedAt: null,
      createdAt: now,
      updatedAt: now,
    };
    mockStore.lessons.unshift(created);
    return structuredClone(created);
  },

  async deleteLesson(id: string): Promise<void> {
    await simulateDelay();
    const hasProgress = mockStore.lessonProgresses.some((lp) => lp.lessonId === id);
    if (hasProgress) {
      throw new Error(
        'Bài học đã có học viên học, không thể xóa cứng. Vui lòng chuyển sang trạng thái Ẩn.'
      );
    }
    mockStore.lessons = mockStore.lessons.filter((l) => l.id !== id);
    mockStore.learningResources = mockStore.learningResources.filter((r) => r.lessonId !== id);
  },

  async toggleLessonPublish(id: string, isPublished: boolean): Promise<Lesson> {
    await simulateDelay(120);
    const lesson = mockStore.lessons.find((l) => l.id === id);
    if (!lesson) throw new Error('Không tìm thấy bài học.');
    lesson.isPublished = isPublished;
    lesson.updatedAt = new Date().toISOString();
    return structuredClone(lesson);
  },

  async triggerLessonEmbedding(lessonId: string): Promise<Lesson> {
    await simulateDelay(350);
    const lesson = mockStore.lessons.find((l) => l.id === lessonId);
    if (!lesson) throw new Error('Không tìm thấy bài học.');
    lesson.embeddingStatus = 'Synced';
    lesson.lastEmbeddedAt = new Date().toISOString();
    return structuredClone(lesson);
  },

  // Learning Resources
  async getResources(): Promise<Array<LearningResource & { lessonTitle: string }>> {
    await simulateDelay(120);
    return mockStore.learningResources.map((r) => ({
      ...r,
      lessonTitle: mockStore.lessons.find((l) => l.id === r.lessonId)?.title ?? '—',
    }));
  },

  async saveResource(payload: {
    id?: string;
    lessonId: string;
    title: string;
    resourceType: LearningResourceType;
    url: string;
    fileSizeBytes: number | null;
  }): Promise<LearningResource> {
    await simulateDelay();
    if (payload.id) {
      const res = mockStore.learningResources.find((r) => r.id === payload.id);
      if (!res) throw new Error('Không tìm thấy tài nguyên.');
      res.lessonId = payload.lessonId;
      res.title = payload.title.trim();
      res.resourceType = payload.resourceType;
      res.url = payload.url.trim();
      res.fileSizeBytes = payload.fileSizeBytes;
      return structuredClone(res);
    }
    const created: LearningResource = {
      id: generateId('res'),
      lessonId: payload.lessonId,
      title: payload.title.trim(),
      resourceType: payload.resourceType,
      url: payload.url.trim(),
      fileSizeBytes: payload.fileSizeBytes,
      createdAt: new Date().toISOString(),
    };
    mockStore.learningResources.unshift(created);
    return structuredClone(created);
  },

  async deleteResource(id: string, _lessonId?: string): Promise<void> {
    await simulateDelay();
    mockStore.learningResources = mockStore.learningResources.filter((r) => r.id !== id);
  },

  // Problems
  async getProblems(scope?: 'Practice' | 'Lesson' | 'Contest'): Promise<
    Array<
      Problem & {
        categoryName: string;
        languageIds: string[];
        languageCount: number;
        testCaseCount: number;
        submissionCount: number;
      }
    >
  > {
    await simulateDelay();
    return mockStore.problems
      .filter((p) => {
        if (!scope) return true;
        const itemScope = p.scope ?? (p.lessonId ? 'Lesson' : 'Practice');
        return itemScope === scope;
      })
      .map((p) => {
        const languageIds = mockStore.problemLanguages
          .filter((pl) => pl.problemId === p.id)
          .map((pl) => pl.languageId);
        return {
          ...p,
          scope: p.scope ?? (p.lessonId ? 'Lesson' : 'Practice'),
          categoryName: mockStore.categories.find((c) => c.id === p.categoryId)?.name ?? '—',
          languageIds,
          languageCount: languageIds.length,
          testCaseCount: mockStore.testCases.filter((tc) => tc.problemId === p.id).length,
          submissionCount: mockStore.submissions.filter((s) => s.problemId === p.id).length,
        };
      });
  },

  async saveProblem(payload: {
    id?: string;
    code?: string;
    title: string;
    categoryId: string;
    scope?: 'Practice' | 'Lesson' | 'Contest';
    lessonId?: string | null;
    difficulty: ProblemDifficulty;
    problemType: ProblemType;
    timeLimitMs: number;
    memoryLimitKb?: number;
    attemptDurationMinutes?: number | null;
    descriptionMarkdown: string;
    sqlInitScript: string;
    isPublished: boolean;
    languageIds: string[];
  }): Promise<
    Problem & {
      categoryName: string;
      languageIds: string[];
      languageCount: number;
      testCaseCount: number;
      submissionCount: number;
    }
  > {
    await simulateDelay();
    const now = new Date().toISOString();
    const sqlInitScript =
      payload.problemType === 'DatabaseSQL' ? payload.sqlInitScript.trim() || null : null;

    let problem: Problem;
    if (payload.id) {
      const existing = mockStore.problems.find((p) => p.id === payload.id);
      if (!existing) throw new Error('Không tìm thấy bài tập.');
      existing.title = payload.title.trim();
      existing.slug = slugify(`${existing.code}-${payload.title}`) || existing.code.toLowerCase();
      existing.categoryId = payload.categoryId;
      existing.lessonId = payload.lessonId || null;
      existing.difficulty = payload.difficulty;
      existing.problemType = payload.problemType;
      existing.timeLimitMs = payload.timeLimitMs;
      if (payload.memoryLimitKb && payload.memoryLimitKb > 0) {
        existing.memoryLimitKb = payload.memoryLimitKb;
      }
      existing.descriptionMarkdown = payload.descriptionMarkdown;
      existing.sqlInitScript = sqlInitScript;
      existing.isPublished = payload.isPublished;
      existing.updatedAt = now;
      problem = existing;
    } else {
      const generatedCode = nextSequentialCode(
        mockStore.problems.map((p) => p.code),
        'CL-'
      );
      const normalizedCode = (payload.code?.trim() || generatedCode).toUpperCase();
      problem = {
        id: generateId('prb'),
        categoryId: payload.categoryId,
        lessonId: payload.lessonId || null,
        code: normalizedCode,
        title: payload.title.trim(),
        slug: slugify(`${normalizedCode}-${payload.title}`) || normalizedCode.toLowerCase(),
        descriptionMarkdown: payload.descriptionMarkdown,
        difficulty: payload.difficulty,
        timeLimitMs: payload.timeLimitMs,
        memoryLimitKb: payload.memoryLimitKb && payload.memoryLimitKb > 0 ? payload.memoryLimitKb : 262144,
        problemType: payload.problemType,
        sqlInitScript,
        isPublished: payload.isPublished,
        createdBy: 'usr-admin-01',
        createdAt: now,
        updatedAt: now,
      };
      mockStore.problems.unshift(problem);
    }

    mockStore.problemLanguages = mockStore.problemLanguages.filter((pl) => pl.problemId !== problem.id);
    for (const langId of payload.languageIds) {
      mockStore.problemLanguages.push({
        problemId: problem.id,
        languageId: langId,
        starterCode: null,
      });
    }
    return {
      ...structuredClone(problem),
      scope: payload.scope ?? problem.scope ?? (problem.lessonId ? 'Lesson' : 'Practice'),
      categoryName: mockStore.categories.find((c) => c.id === problem.categoryId)?.name ?? '—',
      languageIds: payload.languageIds,
      languageCount: payload.languageIds.length,
      testCaseCount: mockStore.testCases.filter((tc) => tc.problemId === problem.id).length,
      submissionCount: mockStore.submissions.filter((s) => s.problemId === problem.id).length,
    };
  },

  async cloneProblem(
    problemId: string,
    payload: {
      targetScope: 'Practice' | 'Lesson' | 'Contest';
      lessonId?: string | null;
      title?: string | null;
    }
  ): Promise<
    Problem & {
      categoryName: string;
      languageIds: string[];
      languageCount: number;
      testCaseCount: number;
      submissionCount: number;
    }
  > {
    await simulateDelay();
    const source = mockStore.problems.find((p) => p.id === problemId);
    if (!source) throw new Error('Không tìm thấy bài tập nguồn.');
    const now = new Date().toISOString();
    const newCode = `${source.code}-C${Math.floor(100 + Math.random() * 900)}`;
    const newTitle = payload.title?.trim() || source.title;
    const cloned: Problem = {
      ...structuredClone(source),
      id: generateId('prb'),
      scope: payload.targetScope,
      lessonId: payload.targetScope === 'Lesson' ? (payload.lessonId ?? null) : null,
      code: newCode,
      title: newTitle,
      slug: slugify(`${newCode}-${newTitle}`) || newCode.toLowerCase(),
      createdAt: now,
      updatedAt: now,
    };
    mockStore.problems.unshift(cloned);
    const languageIds = mockStore.problemLanguages
      .filter((pl) => pl.problemId === source.id)
      .map((pl) => pl.languageId);
    return {
      ...cloned,
      categoryName: mockStore.categories.find((c) => c.id === cloned.categoryId)?.name ?? '—',
      languageIds,
      languageCount: languageIds.length,
      testCaseCount: mockStore.testCases.filter((tc) => tc.problemId === source.id).length,
      submissionCount: 0,
    };
  },

  async deleteProblem(id: string): Promise<void> {
    await simulateDelay();
    const hasSubmissions = mockStore.submissions.some((s) => s.problemId === id);
    if (hasSubmissions) {
      throw new Error(
        'Bài tập đã có lượt nộp bài của học viên, không thể xóa cứng. Vui lòng chuyển sang trạng thái Ẩn.'
      );
    }
    mockStore.problems = mockStore.problems.filter((p) => p.id !== id);
    mockStore.problemLanguages = mockStore.problemLanguages.filter((pl) => pl.problemId !== id);
    mockStore.testCases = mockStore.testCases.filter((tc) => tc.problemId !== id);
  },

  async toggleProblemPublish(id: string, isPublished: boolean): Promise<Problem> {
    await simulateDelay(120);
    const problem = mockStore.problems.find((p) => p.id === id);
    if (!problem) throw new Error('Không tìm thấy bài tập.');
    problem.isPublished = isPublished;
    problem.updatedAt = new Date().toISOString();
    return structuredClone(problem);
  },

  // Programming Languages
  async getLanguages(): Promise<ProgrammingLanguage[]> {
    await simulateDelay(100);
    return structuredClone(mockStore.programmingLanguages);
  },

  async getProblemTypes() {
    await simulateDelay(50);
    return [
      {
        code: 'Algorithm' as const,
        label: 'Thuật toán & Cấu trúc dữ liệu (Nhập/Xuất chuẩn)',
        description: 'Chấm tự động qua dữ liệu vào/ra chuẩn trên Judge0.',
        gradingMode: 'Judge0StdinStdout',
        requiresSqlInitScript: false,
        supportsLivePreview: false,
      },
      {
        code: 'DatabaseSQL' as const,
        label: 'Truy vấn SQL (Cơ sở dữ liệu mẫu)',
        description: 'Chạy script khởi tạo CSDL mẫu trên SQLite.',
        gradingMode: 'Judge0Sqlite',
        requiresSqlInitScript: true,
        supportsLivePreview: false,
      },
      {
        code: 'FrontendLogic' as const,
        label: 'Xử lý logic giao diện (JS/TS)',
        description: 'Xử lý logic JS/TS.',
        gradingMode: 'Judge0StdinStdout',
        requiresSqlInitScript: false,
        supportsLivePreview: false,
      },
      {
        code: 'FrontendUI' as const,
        label: 'Thiết kế giao diện Web (HTML/CSS/React)',
        description: 'Xem trước trực tiếp trên trình duyệt.',
        gradingMode: 'BrowserPreview',
        requiresSqlInitScript: false,
        supportsLivePreview: true,
      },
      {
        code: 'OOP' as const,
        label: 'Lập trình hướng đối tượng (OOP)',
        description: 'Thiết kế lớp và kiểm thử.',
        gradingMode: 'Judge0StdinStdout',
        requiresSqlInitScript: false,
        supportsLivePreview: false,
      },
      {
        code: 'DebugFix' as const,
        label: 'Tìm và sửa lỗi mã nguồn',
        description: 'Sửa lỗi mã nguồn có sẵn.',
        gradingMode: 'Judge0StdinStdout',
        requiresSqlInitScript: false,
        supportsLivePreview: false,
      },
      {
        code: 'ApiBackend' as const,
        label: 'Xử lý nghiệp vụ Backend / API',
        description: 'Bài toán nghiệp vụ Backend/API.',
        gradingMode: 'Judge0StdinStdout',
        requiresSqlInitScript: false,
        supportsLivePreview: false,
      },
    ];
  },

  async getJudge0LanguageCatalog() {
    await simulateDelay(100);
    return mockStore.programmingLanguages.map((l) => ({
      judge0LanguageId: l.judge0LanguageId,
      name: l.name,
      suggestedCode: l.code,
      suggestedMonacoLanguage: l.monacoLanguage,
      suggestedDefaultTemplate: l.defaultTemplate,
    }));
  },

  async saveLanguage(payload: {
    id?: string;
    code: string;
    name: string;
    judge0LanguageId: number;
    monacoLanguage: string;
    defaultTemplate: string;
    isActive: boolean;
  }): Promise<ProgrammingLanguage> {
    await simulateDelay();
    if (payload.id) {
      const lang = mockStore.programmingLanguages.find((l) => l.id === payload.id);
      if (!lang) throw new Error('Không tìm thấy ngôn ngữ.');
      lang.code = payload.code.trim();
      lang.name = payload.name.trim();
      lang.judge0LanguageId = payload.judge0LanguageId;
      lang.monacoLanguage = payload.monacoLanguage.trim();
      lang.defaultTemplate = payload.defaultTemplate;
      lang.isActive = payload.isActive;
      return structuredClone(lang);
    }
    const created: ProgrammingLanguage = {
      id: generateId('lang'),
      code: payload.code.trim(),
      name: payload.name.trim(),
      judge0LanguageId: payload.judge0LanguageId,
      monacoLanguage: payload.monacoLanguage.trim(),
      defaultTemplate: payload.defaultTemplate,
      isActive: payload.isActive,
    };
    mockStore.programmingLanguages.push(created);
    return structuredClone(created);
  },

  async toggleLanguageActive(id: string, isActive: boolean): Promise<void> {
    await simulateDelay(120);
    const lang = mockStore.programmingLanguages.find((l) => l.id === id);
    if (lang) lang.isActive = isActive;
  },

  // Test Cases (Admin được phép xem cả Sample và Hidden)
  async getTestCases(problemId?: string): Promise<Array<TestCase & { problemCode: string; problemTitle: string }>> {
    await simulateDelay(120);
    return mockStore.testCases
      .filter((tc) => !problemId || tc.problemId === problemId)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((tc) => {
        const p = mockStore.problems.find((pr) => pr.id === tc.problemId);
        return {
          ...tc,
          problemCode: p?.code ?? '—',
          problemTitle: p?.title ?? '—',
        };
      });
  },

  async saveTestCase(payload: {
    id?: string;
    problemId: string;
    input: string;
    expectedOutput: string;
    isSample: boolean;
    explanation: string;
    orderIndex: number;
  }): Promise<TestCase> {
    await simulateDelay();
    if (payload.id) {
      const tc = mockStore.testCases.find((t) => t.id === payload.id);
      if (!tc) throw new Error('Không tìm thấy test case.');
      tc.problemId = payload.problemId;
      tc.input = payload.input;
      tc.expectedOutput = payload.expectedOutput;
      tc.isSample = payload.isSample;
      tc.explanation = payload.explanation.trim() || null;
      tc.orderIndex = payload.orderIndex;
      return structuredClone(tc);
    }
    const created: TestCase = {
      id: generateId('tc'),
      problemId: payload.problemId,
      input: payload.input,
      expectedOutput: payload.expectedOutput,
      isSample: payload.isSample,
      explanation: payload.explanation.trim() || null,
      orderIndex: payload.orderIndex,
    };
    mockStore.testCases.push(created);
    return structuredClone(created);
  },

  async deleteTestCase(id: string): Promise<void> {
    await simulateDelay();
    const tc = mockStore.testCases.find((item) => item.id === id);
    if (!tc) return;
    const hasSubmissionHistory =
      mockStore.submissionTestResults.some((r) => r.testCaseId === id) ||
      mockStore.submissions.some((s) => s.problemId === tc.problemId);
    if (hasSubmissionHistory) {
      throw new Error(
        'Test case thuộc bài tập đã có lượt nộp bài, không thể xóa để bảo toàn lịch sử chấm.'
      );
    }
    mockStore.testCases = mockStore.testCases.filter((item) => item.id !== id);
  },

  // AI & RAG Monitoring
  async getAiMonitoringData(): Promise<{
    lessons: Array<Lesson & { courseTitle: string; chunkCount: number }>;
    conversations: Array<AiConversation & { userName: string; messageCount: number }>;
    usageLogs: Array<AiUsageLog & { userName: string }>;
    modeDistribution: Array<{ mode: AiMode; count: number; tokens: number }>;
  }> {
    await simulateDelay();
    const lessons = mockStore.lessons.map((l) => {
      const ch = mockStore.chapters.find((c) => c.id === l.chapterId);
      const crs = ch ? mockStore.courses.find((c) => c.id === ch.courseId) : undefined;
      return {
        ...l,
        courseTitle: crs?.title ?? '—',
        chunkCount: l.embeddingStatus === 'Synced' ? 4 : 0,
      };
    });

    const conversations = mockStore.aiConversations.map((conv) => ({
      ...conv,
      userName: mockStore.users.find((u) => u.id === conv.userId)?.fullName ?? 'Người dùng',
      messageCount: mockStore.aiMessages.filter((m) => m.conversationId === conv.id).length,
    }));

    const usageLogs = mockStore.aiUsageLogs
      .slice()
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
      .map((log) => ({
        ...log,
        userName: mockStore.users.find((u) => u.id === log.userId)?.fullName ?? 'Người dùng',
      }));

    const modes: AiMode[] = ['Tutor', 'ExplainCode', 'DebugAssistant', 'Hint', 'CodeReview', 'LessonQA'];
    const modeDistribution = modes.map((mode) => {
      const matching = mockStore.aiUsageLogs.filter((l) => l.mode === mode);
      return {
        mode,
        count: matching.length,
        tokens: matching.reduce((sum, l) => sum + l.totalTokens, 0),
      };
    });

    return { lessons, conversations, usageLogs, modeDistribution };
  },

  // Danh sách bài nộp và kết quả chấm (chỉ dành cho Admin, gồm cả test ẩn)
  async getSubmissions(): Promise<
    Array<{
      id: string;
      userId: string;
      userName: string;
      userEmail: string;
      problemId: string;
      problemCode: string;
      problemTitle: string;
      languageName: string;
      status: string;
      executionTimeMs: number | null;
      memoryUsedKb: number | null;
      submittedAt: string;
    }>
  > {
    await simulateDelay();
    return mockStore.submissions
      .slice()
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt))
      .map((s) => {
        const u = mockStore.users.find((x) => x.id === s.userId);
        const p = mockStore.problems.find((x) => x.id === s.problemId);
        const l = mockStore.programmingLanguages.find((x) => x.id === s.languageId);
        return {
          id: s.id,
          userId: s.userId,
          userName: u?.fullName ?? 'Người dùng',
          userEmail: u?.email ?? '—',
          problemId: s.problemId,
          problemCode: p?.code ?? '—',
          problemTitle: p?.title ?? '—',
          languageName: l?.name ?? '—',
          status: s.status,
          executionTimeMs: s.executionTimeMs,
          memoryUsedKb: s.memoryUsedKb,
          submittedAt: s.submittedAt,
        };
      });
  },

  async getSubmissionDetail(submissionId: string) {
    await simulateDelay();
    const sub = mockStore.submissions.find((s) => s.id === submissionId);
    if (!sub) throw new Error('Không tìm thấy bài nộp.');
    const u = mockStore.users.find((x) => x.id === sub.userId);
    const p = mockStore.problems.find((x) => x.id === sub.problemId);
    const l = mockStore.programmingLanguages.find((x) => x.id === sub.languageId);
    const testResults = mockStore.submissionTestResults
      .filter((r) => r.submissionId === sub.id)
      .map((r) => {
        const tc = mockStore.testCases.find((t) => t.id === r.testCaseId);
        return {
          ...r,
          isSample: tc?.isSample ?? false,
          input: tc?.input ?? '',
          expectedOutput: tc?.expectedOutput ?? '',
        };
      });

    return {
      submission: sub,
      userName: u?.fullName ?? 'Người dùng',
      userEmail: u?.email ?? '—',
      problemCode: p?.code ?? '—',
      problemTitle: p?.title ?? '—',
      languageName: l?.name ?? '—',
      testResults,
    };
  },

  // Badges & Achievements
  async getBadges(): Promise<Array<BadgeEntity & { earnedCount: number }>> {
    await simulateDelay(120);
    return mockStore.badges.map((badge) => ({
      ...badge,
      earnedCount: mockStore.userBadges.filter((ub) => ub.badgeId === badge.id).length,
    }));
  },

  async saveBadge(payload: {
    id?: string;
    code: string;
    name: string;
    description: string;
    iconUrl?: string | null;
    criteriaType: BadgeCriteriaType;
    criteriaThreshold: number;
  }): Promise<BadgeEntity> {
    await simulateDelay();
    const normalizedCode = payload.code.trim().toUpperCase().replace(/\s+/g, '_');
    if (!normalizedCode) {
      throw new Error('Mã huy hiệu không được để trống.');
    }
    if (!payload.name.trim()) {
      throw new Error('Tên huy hiệu không được để trống.');
    }
    if (!Number.isInteger(payload.criteriaThreshold) || payload.criteriaThreshold < 1) {
      throw new Error('Ngưỡng đạt được phải là số nguyên lớn hơn hoặc bằng 1.');
    }

    const duplicate = mockStore.badges.some(
      (b) => b.code.toUpperCase() === normalizedCode && b.id !== payload.id
    );
    if (duplicate) {
      throw new Error(`Mã huy hiệu "${normalizedCode}" đã tồn tại.`);
    }

    if (payload.id) {
      const existing = mockStore.badges.find((b) => b.id === payload.id);
      if (!existing) throw new Error('Không tìm thấy huy hiệu.');
      existing.code = normalizedCode;
      existing.name = payload.name.trim();
      existing.description = payload.description.trim();
      existing.iconUrl = payload.iconUrl?.trim() || null;
      existing.criteriaType = payload.criteriaType;
      existing.criteriaThreshold = payload.criteriaThreshold;
      return structuredClone(existing);
    }

    const created: BadgeEntity = {
      id: generateId('bdg'),
      code: normalizedCode,
      name: payload.name.trim(),
      description: payload.description.trim(),
      iconUrl: payload.iconUrl?.trim() || null,
      criteriaType: payload.criteriaType,
      criteriaThreshold: payload.criteriaThreshold,
    };
    mockStore.badges.push(created);
    return structuredClone(created);
  },

  async deleteBadge(id: string): Promise<void> {
    await simulateDelay();
    mockStore.badges = mockStore.badges.filter((b) => b.id !== id);
    mockStore.userBadges = mockStore.userBadges.filter((ub) => ub.badgeId !== id);
  },

  async getCourseReviews(): Promise<[]> {
    await simulateDelay();
    return [];
  },

  async replyCourseReview(): Promise<never> {
    throw new Error('Không hỗ trợ trong mock mode.');
  },

  async deleteCourseReview(): Promise<void> {
    await simulateDelay();
  },

  async getFaqs(): Promise<[]> {
    await simulateDelay();
    return [];
  },

  async saveFaq(): Promise<never> {
    throw new Error('Không hỗ trợ trong mock mode.');
  },

  async deleteFaq(): Promise<void> {
    await simulateDelay();
  },
};
