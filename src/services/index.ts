import { authMockService } from '@/mocks/services/auth.mock-service';
import { learningMockService } from '@/mocks/services/learning.mock-service';
import { judgeMockService } from '@/mocks/services/judge.mock-service';
import { aiMockService } from '@/mocks/services/ai.mock-service';
import { analyticsMockService } from '@/mocks/services/analytics.mock-service';
import { adminMockService } from '@/mocks/services/admin.mock-service';

// Khi kết nối backend .NET 10 thật, thay từng service bằng API client tương ứng dựa trên env.useMock
export const authService = authMockService;
export const learningService = learningMockService;
export const judgeService = judgeMockService;
export const aiService = aiMockService;
export const analyticsService = analyticsMockService;
export const adminService = adminMockService;

export type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '@/mocks/services/auth.mock-service';
export type {
  CourseListItem,
  ChapterWithLessons,
  CourseDetailView,
  LessonDetailView,
} from '@/mocks/services/learning.mock-service';
export type {
  ProblemListItem,
  ProblemWorkspaceData,
  RunCodeResult,
  SubmissionListItem,
  SubmissionDetailView,
} from '@/mocks/services/judge.mock-service';
export type { SendAiMessagePayload } from '@/mocks/services/ai.mock-service';
export type {
  ActivityChartPoint,
  ClientDashboardData,
  AchievementItem,
  LeaderboardPeriod,
  LeaderboardEntry,
} from '@/mocks/services/analytics.mock-service';
export type { AdminDashboardStats } from '@/mocks/services/admin.mock-service';
