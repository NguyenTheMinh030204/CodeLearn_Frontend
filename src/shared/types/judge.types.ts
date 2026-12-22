export type ProblemDifficulty = 'Easy' | 'Medium' | 'Hard';

export const PROBLEM_DIFFICULTY_LABELS: Record<ProblemDifficulty, string> = {
  Easy: 'Dễ',
  Medium: 'Trung bình',
  Hard: 'Khó',
};

export function getProblemDifficultyLabel(difficulty: string): string {
  return PROBLEM_DIFFICULTY_LABELS[difficulty as ProblemDifficulty] ?? difficulty;
}
export type ProblemType =
  | 'Algorithm'
  | 'DatabaseSQL'
  | 'FrontendLogic'
  | 'FrontendUI'
  | 'OOP'
  | 'DebugFix'
  | 'ApiBackend';

export interface ProblemTypeMeta {
  code: ProblemType;
  label: string;
  description: string;
  gradingMode: string;
  requiresSqlInitScript: boolean;
  supportsLivePreview: boolean;
}

export type SubmissionStatus =
  | 'Pending'
  | 'Running'
  | 'Accepted'
  | 'Wrong Answer'
  | 'Compilation Error'
  | 'Runtime Error'
  | 'Time Limit Exceeded'
  | 'Memory Limit Exceeded'
  | 'System Error';

export interface ProgrammingLanguage {
  id: string;
  code: string;
  name: string;
  judge0LanguageId: number;
  monacoLanguage: string;
  defaultTemplate: string;
  isActive: boolean;
}

export interface CategoryLanguage {
  categoryId: string;
  languageId: string;
}

export interface Problem {
  id: string;
  categoryId: string;
  scope?: 'Practice' | 'Lesson' | 'Contest';
  lessonId: string | null;
  code: string;
  title: string;
  slug: string;
  descriptionMarkdown: string;
  difficulty: ProblemDifficulty;
  timeLimitMs: number;
  memoryLimitKb: number;
  problemType: ProblemType;
  sqlInitScript: string | null;
  attemptDurationMinutes?: number | null;
  isPublished: boolean;
  createdBy: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface ProblemLanguage {
  problemId: string;
  languageId: string;
  starterCode: string | null;
}

export interface TestCase {
  id: string;
  problemId: string;
  input: string;
  expectedOutput: string;
  isSample: boolean;
  explanation: string | null;
  orderIndex: number;
}

export interface PublicTestCase {
  id: string;
  problemId: string;
  input: string;
  expectedOutput: string;
  isSample: true;
  explanation: string | null;
  orderIndex: number;
}

export interface Submission {
  id: string;
  userId: string;
  problemId: string;
  languageId: string;
  sourceCode: string;
  status: SubmissionStatus;
  executionTimeMs: number | null;
  memoryUsedKb: number | null;
  compileOutput: string | null;
  errorMessage: string | null;
  isOvertime?: boolean;
  submittedAt: string;
  judgedAt: string | null;
}

export interface SubmissionTestResult {
  id: string;
  submissionId: string;
  testCaseId: string;
  isSample: boolean;
  status: Exclude<SubmissionStatus, 'Pending' | 'Running'>;
  executionTimeMs: number | null;
  memoryUsedKb: number | null;
  actualOutput: string | null;
  stderr: string | null;
}

export interface UserSolvedProblem {
  userId: string;
  problemId: string;
  firstAcceptedSubmissionId: string;
  solvedAt: string;
}
