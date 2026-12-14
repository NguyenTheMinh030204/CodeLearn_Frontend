import { generateId, mockStore, simulateDelay } from '@/mocks/store';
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
}

export interface ProblemWorkspaceData {
  problem: Problem;
  categoryName: string;
  allowedLanguages: Array<ProgrammingLanguage & { starterCode: string }>;
  sampleTestCases: PublicTestCase[];
  isSolved: boolean;
}

export interface RunCodeResult {
  isSimulated: true;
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

export const judgeMockService = {
  async getProblems(
    userId: string,
    filters?: { search?: string; difficulty?: ProblemDifficulty | ''; categoryId?: string; status?: 'solved' | 'unsolved' | '' }
  ): Promise<ProblemListItem[]> {
    await simulateDelay();
    const search = filters?.search?.trim().toLowerCase() ?? '';
    let list = mockStore.problems
      .filter((p) => p.isPublished && !p.lessonId)
      .map((p) => {
        const cat = mockStore.categories.find((c) => c.id === p.categoryId);
        const isSolved = mockStore.userSolvedProblems.some(
          (sp) => sp.userId === userId && sp.problemId === p.id
        );
        const attemptCount = mockStore.submissions.filter(
          (s) => s.userId === userId && s.problemId === p.id
        ).length;
        const allowedLanguageCount = mockStore.problemLanguages.filter(
          (pl) => pl.problemId === p.id
        ).length;
        return {
          ...p,
          categoryName: cat?.name ?? 'Khác',
          isSolved,
          attemptCount,
          allowedLanguageCount,
        };
      });

    if (search) {
      list = list.filter(
        (p) => p.title.toLowerCase().includes(search) || p.code.toLowerCase().includes(search)
      );
    }
    if (filters?.difficulty) {
      list = list.filter((p) => p.difficulty === filters.difficulty);
    }
    if (filters?.categoryId) {
      list = list.filter((p) => p.categoryId === filters.categoryId);
    }
    if (filters?.status === 'solved') {
      list = list.filter((p) => p.isSolved);
    } else if (filters?.status === 'unsolved') {
      list = list.filter((p) => !p.isSolved);
    }

    return list;
  },

  async getProblemWorkspace(problemId: string, userId: string): Promise<ProblemWorkspaceData> {
    await simulateDelay();
    const problem = mockStore.problems.find((p) => p.id === problemId && p.isPublished);
    if (!problem) throw new Error('Không tìm thấy bài tập lập trình.');

    const category = mockStore.categories.find((c) => c.id === problem.categoryId);
    const problemLangs = mockStore.problemLanguages.filter((pl) => pl.problemId === problem.id);
    const allowedLanguages = problemLangs
      .map((pl) => {
        const lang = mockStore.programmingLanguages.find((l) => l.id === pl.languageId && l.isActive);
        if (!lang) return null;
        return {
          ...lang,
          starterCode: pl.starterCode ?? lang.defaultTemplate,
        };
      })
      .filter((x): x is ProgrammingLanguage & { starterCode: string } => x !== null);

    // BR-18: Tuyệt đối chỉ trả về Sample Test Case cho Client
    const sampleTestCases: PublicTestCase[] = mockStore.testCases
      .filter((tc) => tc.problemId === problem.id && tc.isSample)
      .sort((a, b) => a.orderIndex - b.orderIndex)
      .map((tc) => ({
        id: tc.id,
        problemId: tc.problemId,
        input: tc.input,
        expectedOutput: tc.expectedOutput,
        isSample: true,
        explanation: tc.explanation,
        orderIndex: tc.orderIndex,
      }));

    const isSolved = mockStore.userSolvedProblems.some(
      (sp) => sp.userId === userId && sp.problemId === problem.id
    );

    return {
      problem: structuredClone(problem),
      categoryName: category?.name ?? 'Khác',
      allowedLanguages,
      sampleTestCases,
      isSolved,
    };
  },

  async runCode(
    problemId: string,
    languageId: string,
    sourceCode: string,
    customInput?: string
  ): Promise<RunCodeResult> {
    await simulateDelay(450);
    const isAllowed = mockStore.problemLanguages.some(
      (pl) => pl.problemId === problemId && pl.languageId === languageId
    );
    if (!isAllowed) {
      throw new Error('Ngôn ngữ lập trình không được phép cho bài tập này (BR-16).');
    }
    if (!sourceCode.trim()) {
      throw new Error('Mã nguồn không được để trống.');
    }

    // Mô phỏng kết quả chạy thử minh bạch (BR-07: không lưu vào lịch sử nộp bài)
    const hasSyntaxHint =
      sourceCode.includes('SYNTAX_ERR') ||
      (sourceCode.includes('def solve()') && !sourceCode.includes('def solve():'));
    if (hasSyntaxHint) {
      return {
        isSimulated: true,
        status: 'Compilation Error',
        stdout: '',
        stderr: 'Lỗi biên dịch mô phỏng: kiểm tra lại cú pháp khai báo hàm hoặc dấu kết thúc câu.',
        executionTimeMs: 0,
        memoryUsedKb: 0,
        sampleResults: [],
      };
    }

    const samples = mockStore.testCases.filter((tc) => tc.problemId === problemId && tc.isSample);
    const looksComplete = sourceCode.trim().length > 35 && !sourceCode.includes('TODO_FAIL');
    const sampleResults = samples.map((tc) => ({
      testCaseId: tc.id,
      orderIndex: tc.orderIndex,
      passed: looksComplete,
      input: customInput !== undefined && customInput.trim() ? customInput : tc.input,
      expectedOutput: tc.expectedOutput,
      actualOutput: looksComplete ? tc.expectedOutput : 'Kết quả mô phỏng chưa khớp (mã mẫu)',
    }));

    return {
      isSimulated: true,
      status: looksComplete ? 'Accepted' : 'Wrong Answer',
      stdout: sampleResults[0]?.actualOutput ?? '',
      stderr: null,
      executionTimeMs: 24,
      memoryUsedKb: 4096,
      sampleResults,
    };
  },

  async submitCode(
    userId: string,
    problemId: string,
    languageId: string,
    sourceCode: string
  ): Promise<SubmissionDetailView> {
    await simulateDelay(600);
    const isAllowed = mockStore.problemLanguages.some(
      (pl) => pl.problemId === problemId && pl.languageId === languageId
    );
    if (!isAllowed) {
      throw new Error('Ngôn ngữ lập trình không hợp lệ cho danh mục/bài tập này (BR-16).');
    }
    if (!sourceCode.trim()) {
      throw new Error('Vui lòng nhập mã nguồn trước khi nộp bài.');
    }

    const now = new Date().toISOString();
    const isAccepted =
      sourceCode.trim().length > 40 &&
      !sourceCode.includes('TODO_FAIL') &&
      !sourceCode.includes('SYNTAX_ERR');

    const status: SubmissionStatus = sourceCode.includes('SYNTAX_ERR')
      ? 'Compilation Error'
      : isAccepted
        ? 'Accepted'
        : 'Wrong Answer';

    const subId = generateId('sub');
    const newSub: Submission = {
      id: subId,
      userId,
      problemId,
      languageId,
      sourceCode,
      status,
      executionTimeMs: status === 'Compilation Error' ? null : 28,
      memoryUsedKb: status === 'Compilation Error' ? null : 4352,
      compileOutput:
        status === 'Compilation Error' ? 'Compilation error (mô phỏng): cú pháp không hợp lệ.' : null,
      errorMessage:
        status === 'Wrong Answer'
          ? 'Kết quả không khớp trên một hoặc nhiều test case (mô phỏng).'
          : null,
      submittedAt: now,
      judgedAt: now,
    };
    mockStore.submissions.unshift(newSub);

    const allTestCases = mockStore.testCases.filter((tc) => tc.problemId === problemId);
    for (const tc of allTestCases) {
      const tcPassed = status === 'Accepted' || (status === 'Wrong Answer' && tc.isSample);
      mockStore.submissionTestResults.push({
        id: generateId('str'),
        submissionId: subId,
        testCaseId: tc.id,
        isSample: tc.isSample,
        status: status === 'Compilation Error' ? 'Compilation Error' : tcPassed ? 'Accepted' : 'Wrong Answer',
        executionTimeMs: newSub.executionTimeMs,
        memoryUsedKb: newSub.memoryUsedKb,
        actualOutput: tc.isSample ? (tcPassed ? tc.expectedOutput : '0') : null,
        stderr: null,
      });
    }

    // BR-13 & BR-17: Ghi nhận lần đầu Accepted
    if (status === 'Accepted') {
      const alreadySolved = mockStore.userSolvedProblems.some(
        (sp) => sp.userId === userId && sp.problemId === problemId
      );
      if (!alreadySolved) {
        mockStore.userSolvedProblems.push({
          userId,
          problemId,
          firstAcceptedSubmissionId: subId,
          solvedAt: now,
        });
      }
    }

    return this.getSubmissionDetail(subId, userId);
  },

  async getSubmissions(
    userId: string,
    filters?: { problemId?: string; languageId?: string; status?: SubmissionStatus | '' }
  ): Promise<SubmissionListItem[]> {
    await simulateDelay();
    let list = mockStore.submissions
      .filter((s) => s.userId === userId)
      .sort((a, b) => b.submittedAt.localeCompare(a.submittedAt));

    if (filters?.problemId) list = list.filter((s) => s.problemId === filters.problemId);
    if (filters?.languageId) list = list.filter((s) => s.languageId === filters.languageId);
    if (filters?.status) list = list.filter((s) => s.status === filters.status);

    return list.map((s) => {
      const problem = mockStore.problems.find((p) => p.id === s.problemId);
      const lang = mockStore.programmingLanguages.find((l) => l.id === s.languageId);
      return {
        ...s,
        problemCode: problem?.code ?? '—',
        problemTitle: problem?.title ?? 'Bài tập',
        languageName: lang?.name ?? 'Không rõ',
      };
    });
  },

  async getSubmissionDetail(submissionId: string, userId: string): Promise<SubmissionDetailView> {
    await simulateDelay(120);
    const sub = mockStore.submissions.find((s) => s.id === submissionId && s.userId === userId);
    if (!sub) throw new Error('Không tìm thấy bài nộp.');

    const problem = mockStore.problems.find((p) => p.id === sub.problemId);
    const lang = mockStore.programmingLanguages.find((l) => l.id === sub.languageId);
    const results = mockStore.submissionTestResults.filter((r) => r.submissionId === sub.id);

    // BR-18: Chỉ trả chi tiết input/expectedOutput của Sample Test Case
    const sampleTestResults = results
      .filter((r) => r.isSample)
      .map((r) => {
        const tc = mockStore.testCases.find((t) => t.id === r.testCaseId);
        return {
          ...r,
          orderIndex: tc?.orderIndex ?? 1,
          input: tc?.input ?? '',
          expectedOutput: tc?.expectedOutput ?? '',
        };
      })
      .sort((a, b) => a.orderIndex - b.orderIndex);

    const hiddenResults = results.filter((r) => !r.isSample);
    const hiddenTestSummary = {
      totalHidden: hiddenResults.length,
      passedHidden: hiddenResults.filter((r) => r.status === 'Accepted').length,
    };

    return {
      ...sub,
      problemCode: problem?.code ?? '—',
      problemTitle: problem?.title ?? 'Bài tập',
      languageName: lang?.name ?? 'Không rõ',
      sampleTestResults,
      hiddenTestSummary,
    };
  },
};
