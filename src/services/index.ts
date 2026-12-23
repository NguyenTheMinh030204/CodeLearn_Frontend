import { env } from '@/config/env';
import { authApiService } from '@/services/auth.api-service';
import { aiApiService } from '@/services/ai.api-service';
import { adminUsersApiService } from '@/services/admin.api-service';
import { adminLearningApiService } from '@/services/admin-learning.api-service';
import { adminJudgeApiService } from '@/services/admin-judge.api-service';
import { adminAnalyticsApiService } from '@/services/admin-analytics.api-service';
import { analyticsApiService } from '@/services/analytics.api-service';
import { judgeApiService } from '@/services/judge.api-service';
import { learningApiService } from '@/services/learning.api-service';
import { notificationApiService } from '@/services/notification.api-service';
import { roadmapApiService } from '@/services/roadmap.api-service';
import { contestApiService } from '@/services/contest.api-service';
import { bookmarkApiService } from '@/services/bookmark.api-service';
import { communityChatApiService } from '@/services/community-chat.api-service';
import { noteApiService } from '@/services/note.api-service';
import { authMockService } from '@/mocks/services/auth.mock-service';
import { learningMockService } from '@/mocks/services/learning.mock-service';
import { aiMockService } from '@/mocks/services/ai.mock-service';
import { analyticsMockService } from '@/mocks/services/analytics.mock-service';
import { adminMockService } from '@/mocks/services/admin.mock-service';

export const authService = env.useMock ? authMockService : authApiService;
export const learningService = env.useMock ? learningMockService : learningApiService;
export const judgeService = judgeApiService;
export const notificationService = notificationApiService;
export const roadmapService = roadmapApiService;
export const contestService = contestApiService;
export const bookmarkService = bookmarkApiService;
export const noteService = noteApiService;
export const communityChatService = communityChatApiService;
export const aiService = env.useMock ? aiMockService : aiApiService;
export const analyticsService = env.useMock ? analyticsMockService : analyticsApiService;
export const adminService = env.useMock
  ? adminMockService
  : {
      ...adminMockService,
      getUsers: adminUsersApiService.getUsers,
      toggleUserLock: adminUsersApiService.toggleUserLock,
      getUserPresence: adminUsersApiService.getUserPresence,
      ...adminLearningApiService,
      ...adminJudgeApiService,
      ...adminAnalyticsApiService,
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
} from '@/services/judge.api-service';
export type { SendAiMessagePayload } from '@/mocks/services/ai.mock-service';
export type {
  ActivityChartPoint,
  ActivityHeatmapDay,
  ActivityHeatmapData,
  CategorySkill,
  CompletedCourseSummary,
  RecentContestSummary,
  ClientDashboardData,
  AchievementItem,
  LeaderboardPeriod,
  LeaderboardEntry,
  PublicLearnerProfile,
} from '@/mocks/services/analytics.mock-service';
export type { AdminDashboardStats } from '@/mocks/services/admin.mock-service';
export type {
  BookmarkItem,
  BookmarkTargetType,
  ToggleBookmarkResponse,
} from '@/services/bookmark.api-service';
export type {
  LessonNoteItem,
  LessonNoteSummaryItem,
  PagedLessonNotesResponse,
  CreateLessonNotePayload,
  UpdateLessonNotePayload,
} from '@/services/note.api-service';
export type {
  CommunityChatStatus,
  CommunityChatReplyPreview,
  CommunityChatReactionGroup,
  CommunityChatMessage,
  CommunityChatMemberItem,
  AdminCommunityChatMessage,
  PagedAdminChatMessagesResponse,
} from '@/services/community-chat.api-service';
