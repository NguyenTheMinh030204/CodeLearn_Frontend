import { APP_CONFIG } from '@/config/app-config';
import type { AiConversation, AiMessage, AiUsageLog, BadgeEntity, UserBadge } from '@/shared/types/ai-badge.types';
import type {
  CategoryLanguage,
  Problem,
  ProblemLanguage,
  ProgrammingLanguage,
  Submission,
  SubmissionTestResult,
  TestCase,
  UserSolvedProblem,
} from '@/shared/types/judge.types';
import type {
  Category,
  Chapter,
  Course,
  Enrollment,
  LearningResource,
  Lesson,
  LessonProgress,
} from '@/shared/types/learning.types';
import type { User } from '@/shared/types/user.types';
import { MOCK_AI_CONVERSATIONS, MOCK_AI_MESSAGES, MOCK_AI_USAGE_LOGS } from './data/ai.mock';
import { MOCK_BADGES, MOCK_USER_BADGES } from './data/badges.mock';
import { MOCK_CATEGORIES } from './data/categories.mock';
import { MOCK_CHAPTERS } from './data/chapters.mock';
import { MOCK_COURSES } from './data/courses.mock';
import { MOCK_ENROLLMENTS, MOCK_LESSON_PROGRESSES } from './data/enrollments.mock';
import { MOCK_LEARNING_RESOURCES } from './data/learning-resources.mock';
import { MOCK_LESSONS } from './data/lessons.mock';
import { MOCK_PROBLEMS, MOCK_PROBLEM_LANGUAGES } from './data/problems.mock';
import { MOCK_CATEGORY_LANGUAGES, MOCK_PROGRAMMING_LANGUAGES } from './data/programming-languages.mock';
import {
  MOCK_SUBMISSIONS,
  MOCK_SUBMISSION_TEST_RESULTS,
  MOCK_USER_SOLVED_PROBLEMS,
} from './data/submissions.mock';
import { MOCK_TEST_CASES } from './data/test-cases.mock';
import { MOCK_USERS } from './data/users.mock';

export const SESSION_STORAGE_KEY = 'codelearn_demo_session_user_id';

export interface MockDatabaseState {
  users: User[];
  categories: Category[];
  courses: Course[];
  chapters: Chapter[];
  lessons: Lesson[];
  learningResources: LearningResource[];
  enrollments: Enrollment[];
  lessonProgresses: LessonProgress[];
  programmingLanguages: ProgrammingLanguage[];
  categoryLanguages: CategoryLanguage[];
  problems: Problem[];
  problemLanguages: ProblemLanguage[];
  testCases: TestCase[];
  submissions: Submission[];
  submissionTestResults: SubmissionTestResult[];
  userSolvedProblems: UserSolvedProblem[];
  badges: BadgeEntity[];
  userBadges: UserBadge[];
  aiConversations: AiConversation[];
  aiMessages: AiMessage[];
  aiUsageLogs: AiUsageLog[];
}

function clone<T>(value: T): T {
  return structuredClone(value);
}

export const mockStore: MockDatabaseState = {
  users: clone(MOCK_USERS),
  categories: clone(MOCK_CATEGORIES),
  courses: clone(MOCK_COURSES),
  chapters: clone(MOCK_CHAPTERS),
  lessons: clone(MOCK_LESSONS),
  learningResources: clone(MOCK_LEARNING_RESOURCES),
  enrollments: clone(MOCK_ENROLLMENTS),
  lessonProgresses: clone(MOCK_LESSON_PROGRESSES),
  programmingLanguages: clone(MOCK_PROGRAMMING_LANGUAGES),
  categoryLanguages: clone(MOCK_CATEGORY_LANGUAGES),
  problems: clone(MOCK_PROBLEMS),
  problemLanguages: clone(MOCK_PROBLEM_LANGUAGES),
  testCases: clone(MOCK_TEST_CASES),
  submissions: clone(MOCK_SUBMISSIONS),
  submissionTestResults: clone(MOCK_SUBMISSION_TEST_RESULTS),
  userSolvedProblems: clone(MOCK_USER_SOLVED_PROBLEMS),
  badges: clone(MOCK_BADGES),
  userBadges: clone(MOCK_USER_BADGES),
  aiConversations: clone(MOCK_AI_CONVERSATIONS),
  aiMessages: clone(MOCK_AI_MESSAGES),
  aiUsageLogs: clone(MOCK_AI_USAGE_LOGS),
};

export function simulateDelay(ms: number = APP_CONFIG.mockDelayMs): Promise<void> {
  return new Promise((resolve) => {
    window.setTimeout(resolve, ms);
  });
}

export function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}
