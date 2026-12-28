import * as signalR from '@microsoft/signalr';
import { env } from '@/config/env';
import { apiRequest, tokenStorage } from '@/shared/api/http-client';
import { cachedQuery } from '@/shared/utils/query-cache';
import type { PaginatedResult } from '@/shared/types/common.types';
import type {
  Problem,
  ProblemDifficulty,
  ProgrammingLanguage,
  PublicTestCase,
  Submission,
  SubmissionStatus,
  SubmissionTestResult,
} from '@/shared/types/judge.types';

export interface ProblemListItem extends Problem {
  categoryName: string;
  isSolved: boolean;
  attemptCount: number;
  allowedLanguageCount: number;
  hasStartedAttempt?: boolean;
}

export interface ProblemWorkspaceData {
  problem: Problem;
  categoryName: string;
  allowedLanguages: Array<ProgrammingLanguage & { starterCode: string }>;
  sampleTestCases: PublicTestCase[];
  isSolved: boolean;
  attemptStartedAt?: string | null;
  attemptDeadlineAt?: string | null;
  isOvertime?: boolean;
}

export interface ProblemAttemptResult {
  problemId: string;
  startedAt: string;
  deadlineAt: string;
  isOvertime: boolean;
}

export interface RunCodeResult {
  isSimulated: boolean;
  status: Exclude<SubmissionStatus, 'Pending' | 'Running'>;
  stdout: string;
  stderr: string | null;
  executionTimeMs: number;
  memoryUsedKb: number;
  sampleResults: Array<{
    testCaseId: string;
    orderIndex: number;
    passed: boolean;
    input: string;
    expectedOutput: string;
    actualOutput: string;
  }>;
}

export interface SubmissionListItem extends Submission {
  problemCode: string;
  problemTitle: string;
  languageName: string;
}

export interface SubmissionDetailView extends SubmissionListItem {
  sampleTestResults: Array<
    SubmissionTestResult & {
      orderIndex: number;
      input: string;
      expectedOutput: string;
    }
  >;
  hiddenTestSummary: {
    totalHidden: number;
    passedHidden: number;
  };
}

interface SubmitCodeAcceptedResponse {
  submissionId: string;
  code: string;
  status: SubmissionStatus;
  submittedAt: string;
}

function getJudgeHubUrl(): string {
  const origin = env.apiBaseUrl.replace(/\/api\/?$/, '');
  return `${origin}/hubs/judge`;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

async function waitForSubmissionGraded(
  submissionId: string,
  userId: string
): Promise<SubmissionDetailView> {
  let connection: signalR.HubConnection | null = null;
  let gradedViaSignalR = false;

  try {
    connection = new signalR.HubConnectionBuilder()
      .withUrl(getJudgeHubUrl(), {
        accessTokenFactory: () => tokenStorage.getAccessToken() ?? '',
      })
      .withAutomaticReconnect()
      .configureLogging(signalR.LogLevel.Warning)
      .build();

    const gradedPromise = new Promise<void>((resolve) => {
      connection?.on('SubmissionGraded', (payload: { submissionId?: string }) => {
        if (!payload?.submissionId || payload.submissionId === submissionId) {
          gradedViaSignalR = true;
          resolve();
        }
      });
    });

    await connection.start();
    await connection.invoke('JoinSubmissionGroup', submissionId);

    // Chờ sự kiện SignalR song song kiểm tra định kỳ phòng trường hợp hệ thống chấm xong trước khi tham gia nhóm.
    const deadline = Date.now() + 30000;
    while (!gradedViaSignalR && Date.now() < deadline) {
      const current = await judgeApiService.getSubmissionDetail(submissionId, userId);
      if (current.status !== 'Pending' && current.status !== 'Running') {
        return current;
      }
      await Promise.race([gradedPromise, sleep(700)]);
    }
  } catch {
    // Chuyển sang cơ chế thăm dò (polling) nếu không kết nối được SignalR.
  } finally {
    if (connection) {
      await connection.stop().catch(() => {});
    }
  }

  for (let i = 0; i < 30; i++) {
    const detail = await judgeApiService.getSubmissionDetail(submissionId, userId);
    if (detail.status !== 'Pending' && detail.status !== 'Running') {
      return detail;
    }
    await sleep(800);
  }

  return judgeApiService.getSubmissionDetail(submissionId, userId);
}

export const judgeApiService = {
  async getLanguages(): Promise<ProgrammingLanguage[]> {
    return cachedQuery('judge:languages', 60_000, () =>
      apiRequest<ProgrammingLanguage[]>('/v1/languages')
    );
  },

  async getProblems(
    _userId: string,
    filters?: {
      search?: string;
      difficulty?: ProblemDifficulty | '';
      categoryId?: string;
      status?: 'solved' | 'unsolved' | '';
    }
  ): Promise<ProblemListItem[]> {
    const params = new URLSearchParams();
    if (filters?.search?.trim()) params.set('search', filters.search.trim());
    if (filters?.difficulty) params.set('difficulty', filters.difficulty);
    if (filters?.categoryId) params.set('categoryId', filters.categoryId);
    if (filters?.status) params.set('status', filters.status);
    params.set('pageSize', '100');

    const qs = params.toString();
    const res = await apiRequest<PaginatedResult<ProblemListItem>>(
      `/v1/problems${qs ? `?${qs}` : ''}`
    );
    return res.items;
  },

  async getProblemWorkspace(
    problemId: string,
    _userId: string
  ): Promise<ProblemWorkspaceData> {
    return apiRequest<ProblemWorkspaceData>(`/v1/problems/${encodeURIComponent(problemId)}`);
  },

  async startProblemAttempt(problemId: string): Promise<ProblemAttemptResult> {
    return apiRequest<ProblemAttemptResult>(`/v1/problems/${problemId}/start`, {
      method: 'POST',
    });
  },

  async runCode(
    problemId: string,
    languageId: string,
    sourceCode: string,
    customInput?: string
  ): Promise<RunCodeResult> {
    const res = await apiRequest<Omit<RunCodeResult, 'isSimulated'> & { isSimulated?: boolean }>(
      '/v1/judge/run',
      {
        method: 'POST',
        body: {
          problemId,
          languageId,
          sourceCode,
          customInput: customInput ?? null,
        },
      }
    );

    return {
      ...res,
      isSimulated: Boolean(res.isSimulated) as RunCodeResult['isSimulated'],
    };
  },

  async submitCode(
    userId: string,
    problemId: string,
    languageId: string,
    sourceCode: string,
    contestId?: string
  ): Promise<SubmissionDetailView> {
    const idempotencyKey =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`;

    const accepted = await apiRequest<SubmitCodeAcceptedResponse>('/v1/judge/submit', {
      method: 'POST',
      headers: { 'Idempotency-Key': idempotencyKey },
      body: {
        problemId,
        languageId,
        sourceCode,
        contestId: contestId ?? null,
      },
    });

    return waitForSubmissionGraded(accepted.submissionId, userId);
  },

  async getSubmissions(
    _userId: string,
    filters?: { problemId?: string; languageId?: string; status?: SubmissionStatus | '' }
  ): Promise<SubmissionListItem[]> {
    const params = new URLSearchParams();
    if (filters?.problemId) params.set('problemId', filters.problemId);
    if (filters?.languageId) params.set('languageId', filters.languageId);
    if (filters?.status) params.set('status', filters.status);
    params.set('pageSize', '100');

    const qs = params.toString();
    const res = await apiRequest<PaginatedResult<SubmissionListItem>>(
      `/v1/submissions${qs ? `?${qs}` : ''}`
    );
    return res.items;
  },

  async getSubmissionDetail(
    submissionId: string,
    _userId: string
  ): Promise<SubmissionDetailView> {
    return apiRequest<SubmissionDetailView>(`/v1/submissions/${submissionId}`);
  },
};
