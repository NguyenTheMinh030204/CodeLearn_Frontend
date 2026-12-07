import { generateId, mockStore, simulateDelay } from '@/mocks/store';
import type { AiConversation, AiMode, AiUsageLog } from '@/shared/types/ai-badge.types';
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

export const adminMockService = {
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
    code: Category['code'];
    name: string;
    description: string;
    thumbnailUrl?: string | null;
    displayOrder: number;
  }): Promise<Category> {
    await simulateDelay();
    if (payload.id) {
      const cat = mockStore.categories.find((c) => c.id === payload.id);
      if (!cat) throw new Error('Không tìm thấy danh mục.');
      cat.name = payload.name.trim();
      cat.description = payload.description.trim() || null;
      cat.thumbnailUrl = payload.thumbnailUrl?.trim() || null;
      cat.displayOrder = payload.displayOrder;
      return structuredClone(cat);
    }
    const newCat: Category = {
      id: generateId('cat'),
      code: payload.code,
      name: payload.name.trim(),
      description: payload.description.trim() || null,
      thumbnailUrl: payload.thumbnailUrl?.trim() || null,
      displayOrder: payload.displayOrder,
    };
    mockStore.categories.push(newCat);
    return structuredClone(newCat);
  },

  async deleteCategory(id: string): Promise<void> {
    await simulateDelay();
    const hasCourses = mockStore.courses.some((c) => c.categoryId === id && !c.deletedAt);
    if (hasCourses) {
      throw new Error('Không thể xóa danh mục đang có khóa học liên kết.');
    }
    mockStore.categories = mockStore.categories.filter((c) => c.id !== id);
  },

  // Courses
  async getCourses(): Promise<Array<Course & { categoryName: string; chapterCount: number; lessonCount: number }>> {
    await simulateDelay();
    return mockStore.courses
      .filter((c) => !c.deletedAt)
      .map((c) => {
        const chapters = mockStore.chapters.filter((ch) => ch.courseId === c.id);
        const chIds = new Set(chapters.map((ch) => ch.id));
        const lessons = mockStore.lessons.filter((l) => chIds.has(l.chapterId));
        return {
          ...c,
          categoryName: mockStore.categories.find((cat) => cat.id === c.categoryId)?.name ?? 'Khác',
          chapterCount: chapters.length,
          lessonCount: lessons.length,
        };
      });
  },

  async saveCourse(payload: {
    id?: string;
    categoryId: string;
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
      course.description = payload.description.trim() || null;
      course.thumbnailUrl = payload.thumbnailUrl?.trim() || null;
      course.level = payload.level;
      course.isPublished = payload.isPublished;
      course.updatedAt = now;
      return structuredClone(course);
    }
    const newCourse: Course = {
      id: generateId('crs'),
      categoryId: payload.categoryId,
      title: payload.title.trim(),
      slug: payload.title.trim().toLowerCase().replace(/\s+/g, '-'),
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
    }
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
    mockStore.chapters = mockStore.chapters.filter((ch) => ch.id !== id);
    mockStore.lessons = mockStore.lessons.filter((l) => l.chapterId !== id);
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
    contentMarkdown: string;
    videoUrl: string;
    durationMinutes: number;
    orderIndex: number;
    isPublished: boolean;
  }): Promise<Lesson> {
    await simulateDelay();
    const now = new Date().toISOString();
    if (payload.id) {
      const lesson = mockStore.lessons.find((l) => l.id === payload.id);
      if (!lesson) throw new Error('Không tìm thấy bài học.');
      lesson.chapterId = payload.chapterId;
      lesson.title = payload.title.trim();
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
      slug: payload.title.trim().toLowerCase().replace(/\s+/g, '-'),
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
    mockStore.lessons = mockStore.lessons.filter((l) => l.id !== id);
    mockStore.learningResources = mockStore.learningResources.filter((r) => r.lessonId !== id);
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

  async deleteResource(id: string): Promise<void> {
    await simulateDelay();
    mockStore.learningResources = mockStore.learningResources.filter((r) => r.id !== id);
  },

  // Problems
  async getProblems(): Promise<
    Array<Problem & { categoryName: string; languageCount: number; testCaseCount: number; submissionCount: number }>
  > {
    await simulateDelay();
    return mockStore.problems.map((p) => ({
      ...p,
      categoryName: mockStore.categories.find((c) => c.id === p.categoryId)?.name ?? '—',
      languageCount: mockStore.problemLanguages.filter((pl) => pl.problemId === p.id).length,
      testCaseCount: mockStore.testCases.filter((tc) => tc.problemId === p.id).length,
      submissionCount: mockStore.submissions.filter((s) => s.problemId === p.id).length,
    }));
  },

  async saveProblem(payload: {
    id?: string;
    code: string;
    title: string;
    categoryId: string;
    difficulty: ProblemDifficulty;
    problemType: ProblemType;
    timeLimitMs: number;
    memoryLimitKb: number;
    descriptionMarkdown: string;
    sqlInitScript: string;
    isPublished: boolean;
    languageIds: string[];
  }): Promise<Problem> {
    await simulateDelay();
    const now = new Date().toISOString();
    let problem: Problem;
    if (payload.id) {
      const existing = mockStore.problems.find((p) => p.id === payload.id);
      if (!existing) throw new Error('Không tìm thấy bài tập.');
      existing.code = payload.code.trim();
      existing.title = payload.title.trim();
      existing.categoryId = payload.categoryId;
      existing.difficulty = payload.difficulty;
      existing.problemType = payload.problemType;
      existing.timeLimitMs = payload.timeLimitMs;
      existing.memoryLimitKb = payload.memoryLimitKb;
      existing.descriptionMarkdown = payload.descriptionMarkdown;
      existing.sqlInitScript = payload.sqlInitScript.trim() || null;
      existing.isPublished = payload.isPublished;
      existing.updatedAt = now;
      problem = existing;
    } else {
      problem = {
        id: generateId('prb'),
        categoryId: payload.categoryId,
        lessonId: null,
        code: payload.code.trim(),
        title: payload.title.trim(),
        slug: payload.code.trim().toLowerCase(),
        descriptionMarkdown: payload.descriptionMarkdown,
        difficulty: payload.difficulty,
        timeLimitMs: payload.timeLimitMs,
        memoryLimitKb: payload.memoryLimitKb,
        problemType: payload.problemType,
        sqlInitScript: payload.sqlInitScript.trim() || null,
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
    return structuredClone(problem);
  },

  async deleteProblem(id: string): Promise<void> {
    await simulateDelay();
    mockStore.problems = mockStore.problems.filter((p) => p.id !== id);
    mockStore.problemLanguages = mockStore.problemLanguages.filter((pl) => pl.problemId !== id);
    mockStore.testCases = mockStore.testCases.filter((tc) => tc.problemId !== id);
  },

  // Programming Languages
  async getLanguages(): Promise<ProgrammingLanguage[]> {
    await simulateDelay(100);
    return structuredClone(mockStore.programmingLanguages);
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
    mockStore.testCases = mockStore.testCases.filter((tc) => tc.id !== id);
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

  // Submissions & Judge Results (Admin only - includes hidden test results)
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
};
