import { apiRequest } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/common.types';
import type {
  Problem,
  ProblemDifficulty,
  ProblemType,
  ProblemTypeMeta,
  ProgrammingLanguage,
  TestCase,
} from '@/shared/types/judge.types';

export interface AdminProblemItem extends Problem {
  categoryName: string;
  languageIds: string[];
  languageCount: number;
  testCaseCount: number;
  submissionCount: number;
}

export interface AdminTestCaseItem extends TestCase {
  problemCode: string;
  problemTitle: string;
}

export interface AdminSubmissionItem {
  id: string;
  code: string;
  userId: string;
  userName: string;
  userEmail: string;
  problemId: string;
  problemCode: string;
  problemTitle: string;
  languageId: string;
  languageName: string;
  status: string;
  executionTimeMs: number | null;
  memoryUsedKb: number | null;
  submittedAt: string;
}

export interface AdminSubmissionDetail {
  submission: {
    id: string;
    code: string;
    userId: string;
    problemId: string;
    languageId: string;
    sourceCode: string;
    status: string;
    executionTimeMs: number | null;
    memoryUsedKb: number | null;
    compileOutput: string | null;
    errorMessage: string | null;
    submittedAt: string;
    judgedAt: string | null;
  };
  userName: string;
  userEmail: string;
  problemCode: string;
  problemTitle: string;
  languageName: string;
  testResults: Array<{
    id: string;
    submissionId: string;
    testCaseId: string;
    isSample: boolean;
    orderIndex: number;
    status: string;
    executionTimeMs: number | null;
    memoryUsedKb: number | null;
    input: string;
    expectedOutput: string;
    actualOutput: string | null;
    stderr: string | null;
  }>;
}

export interface Judge0CatalogLanguage {
  judge0LanguageId: number;
  name: string;
  suggestedCode: string;
  suggestedMonacoLanguage: string;
  suggestedDefaultTemplate: string;
}

export const adminJudgeApiService = {
  async getProblems(scope?: 'Practice' | 'Lesson' | 'Contest'): Promise<AdminProblemItem[]> {
    const query = scope ? `?scope=${encodeURIComponent(scope)}` : '';
    return apiRequest<AdminProblemItem[]>(`/v1/admin/problems${query}`);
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
  }): Promise<AdminProblemItem> {
    const body = {
      categoryId: payload.categoryId,
      scope: payload.scope ?? null,
      lessonId: payload.lessonId || null,
      code: payload.code?.trim() || null,
      title: payload.title.trim(),
      slug: null,
      descriptionMarkdown: payload.descriptionMarkdown,
      difficulty: payload.difficulty,
      timeLimitMs: payload.timeLimitMs,
      memoryLimitKb: payload.memoryLimitKb ?? 262144,
      attemptDurationMinutes:
        payload.attemptDurationMinutes && payload.attemptDurationMinutes > 0
          ? payload.attemptDurationMinutes
          : null,
      problemType: payload.problemType,
      sqlInitScript:
        payload.problemType === 'DatabaseSQL' ? payload.sqlInitScript.trim() || null : null,
      isPublished: payload.isPublished,
      languageIds: payload.languageIds,
    };

    if (payload.id) {
      return apiRequest<AdminProblemItem>(`/v1/admin/problems/${payload.id}`, {
        method: 'PUT',
        body,
      });
    }

    return apiRequest<AdminProblemItem>('/v1/admin/problems', {
      method: 'POST',
      body,
    });
  },

  async cloneProblem(
    problemId: string,
    payload: {
      targetScope: 'Practice' | 'Lesson' | 'Contest';
      lessonId?: string | null;
      title?: string | null;
    }
  ): Promise<AdminProblemItem> {
    return apiRequest<AdminProblemItem>(`/v1/admin/problems/${problemId}/clone`, {
      method: 'POST',
      body: {
        targetScope: payload.targetScope,
        lessonId: payload.lessonId || null,
        title: payload.title?.trim() || null,
      },
    });
  },

  async deleteProblem(id: string): Promise<void> {
    await apiRequest<void>(`/v1/admin/problems/${id}`, {
      method: 'DELETE',
    });
  },

  async toggleProblemPublish(id: string, isPublished: boolean): Promise<Problem> {
    return apiRequest<AdminProblemItem>(`/v1/admin/problems/${id}/publish`, {
      method: 'PATCH',
      body: { isPublished },
    });
  },

  async getLanguages(): Promise<ProgrammingLanguage[]> {
    return apiRequest<ProgrammingLanguage[]>('/v1/admin/languages');
  },

  async getProblemTypes(): Promise<ProblemTypeMeta[]> {
    return apiRequest<ProblemTypeMeta[]>('/v1/problem-types', { auth: false });
  },

  async getJudge0LanguageCatalog(): Promise<Judge0CatalogLanguage[]> {
    return apiRequest<Judge0CatalogLanguage[]>('/v1/admin/languages/judge0-catalog');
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
    const body = {
      code: payload.code.trim(),
      name: payload.name.trim(),
      judge0LanguageId: payload.judge0LanguageId,
      monacoLanguage: payload.monacoLanguage.trim(),
      defaultTemplate: payload.defaultTemplate,
      isActive: payload.isActive,
    };

    if (payload.id) {
      return apiRequest<ProgrammingLanguage>(`/v1/admin/languages/${payload.id}`, {
        method: 'PUT',
        body,
      });
    }

    return apiRequest<ProgrammingLanguage>('/v1/admin/languages', {
      method: 'POST',
      body,
    });
  },

  async toggleLanguageActive(id: string, isActive: boolean): Promise<void> {
    await apiRequest<ProgrammingLanguage>(`/v1/admin/languages/${id}/active`, {
      method: 'PATCH',
      body: { isActive },
    });
  },

  async getTestCases(problemId?: string): Promise<AdminTestCaseItem[]> {
    const qs = problemId ? `?problemId=${encodeURIComponent(problemId)}` : '';
    return apiRequest<AdminTestCaseItem[]>(`/v1/admin/test-cases${qs}`);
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
    const body = {
      problemId: payload.problemId,
      input: payload.input,
      expectedOutput: payload.expectedOutput,
      isSample: payload.isSample,
      explanation: payload.explanation.trim() || null,
      orderIndex: payload.orderIndex,
    };

    if (payload.id) {
      return apiRequest<AdminTestCaseItem>(`/v1/admin/test-cases/${payload.id}`, {
        method: 'PUT',
        body,
      });
    }

    return apiRequest<AdminTestCaseItem>('/v1/admin/test-cases', {
      method: 'POST',
      body,
    });
  },

  async deleteTestCase(id: string): Promise<void> {
    await apiRequest<void>(`/v1/admin/test-cases/${id}`, {
      method: 'DELETE',
    });
  },

  async getSubmissions(): Promise<AdminSubmissionItem[]> {
    const res = await apiRequest<PaginatedResult<AdminSubmissionItem>>(
      '/v1/admin/submissions?pageSize=100'
    );
    return res.items;
  },

  async getSubmissionDetail(submissionId: string): Promise<AdminSubmissionDetail> {
    return apiRequest<AdminSubmissionDetail>(`/v1/admin/submissions/${submissionId}`);
  },
};
