import { env } from '@/config/env';
import { authApiService } from '@/services/auth.api-service';
import { adminUsersApiService } from '@/services/admin.api-service';
import { adminLearningApiService } from '@/services/admin-learning.api-service';
import { learningApiService } from '@/services/learning.api-service';
import { authMockService } from '@/mocks/services/auth.mock-service';
import { learningMockService } from '@/mocks/services/learning.mock-service';
import { judgeMockService } from '@/mocks/services/judge.mock-service';
import { aiMockService } from '@/mocks/services/ai.mock-service';
import { analyticsMockService } from '@/mocks/services/analytics.mock-service';
import { adminMockService } from '@/mocks/services/admin.mock-service';

export const authService = env.useMock ? authMockService : authApiService;
export const learningService = env.useMock ? learningMockService : learningApiService;
export const judgeService = judgeMockService;
export const aiService = aiMockService;
export const analyticsService = analyticsMockService;
export const adminService = env.useMock
  ? adminMockService
  : {
      ...adminMockService,
      getUsers: adminUsersApiService.getUsers,
      toggleUserLock: adminUsersApiService.toggleUserLock,
      ...adminLearningApiService,
    };

export type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '@/mocks/services/auth.mock-service';
export type {
  CourseListItem,
  ChapterWithLessons,
  CourseDetailView,
  CourseReviewItem,
  CourseReviewsSummary,
  FaqItem,
  FeaturedVideoItem,
  LessonDetailView,
  UpsertCourseReviewPayload,
} from '@/mocks/services/learning.mock-service';
export type {
  AdminCourseReviewItem,
  AdminFaqItem,
  UpsertAdminFaqPayload,
} from '@/services/admin-learning.api-service';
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
  PublicLearnerProfile,
} from '@/mocks/services/analytics.mock-service';
export type { AdminDashboardStats } from '@/mocks/services/admin.mock-service';
