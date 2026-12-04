import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { RequireAuth } from '@/app/guards/RouteGuards';
import { ROUTES } from '@/app/routes/route-paths';
import { ClientLayout } from '@/layouts/client/ClientLayout';

// 1. Tổng quan (overview)
const ClientHomePage = lazy(() =>
  import('@/features/client/overview/home/pages/ClientHomePage').then((m) => ({
    default: m.ClientHomePage,
  }))
);
const ClientDashboardPage = lazy(() =>
  import('@/features/client/overview/dashboard/pages/ClientDashboardPage').then((m) => ({
    default: m.ClientDashboardPage,
  }))
);

// 2. Học tập (learning)
const CourseListPage = lazy(() =>
  import('@/features/client/learning/courses/pages/CourseListPage').then((m) => ({
    default: m.CourseListPage,
  }))
);
const CourseDetailPage = lazy(() =>
  import('@/features/client/learning/courses/pages/CourseDetailPage').then((m) => ({
    default: m.CourseDetailPage,
  }))
);
const LessonLearningPage = lazy(() =>
  import('@/features/client/learning/lessons/pages/LessonLearningPage').then((m) => ({
    default: m.LessonLearningPage,
  }))
);

// 3. Thực hành & Chấm bài (practice)
const ProblemListPage = lazy(() =>
  import('@/features/client/practice/problems/pages/ProblemListPage').then((m) => ({
    default: m.ProblemListPage,
  }))
);
const ProblemWorkspacePage = lazy(() =>
  import('@/features/client/practice/problems/pages/ProblemWorkspacePage').then((m) => ({
    default: m.ProblemWorkspacePage,
  }))
);
const SubmissionHistoryPage = lazy(() =>
  import('@/features/client/practice/submissions/pages/SubmissionHistoryPage').then((m) => ({
    default: m.SubmissionHistoryPage,
  }))
);
const SubmissionDetailPage = lazy(() =>
  import('@/features/client/practice/submissions/pages/SubmissionDetailPage').then((m) => ({
    default: m.SubmissionDetailPage,
  }))
);

// 4. Thành tích & Xếp hạng (community)
const AchievementsPage = lazy(() =>
  import('@/features/client/community/achievements/pages/AchievementsPage').then((m) => ({
    default: m.AchievementsPage,
  }))
);
const LeaderboardPage = lazy(() =>
  import('@/features/client/community/leaderboard/pages/LeaderboardPage').then((m) => ({
    default: m.LeaderboardPage,
  }))
);

// 5. Công cụ hỗ trợ (tools)
const AiAssistantPage = lazy(() =>
  import('@/features/client/tools/ai-assistant/pages/AiAssistantPage').then((m) => ({
    default: m.AiAssistantPage,
  }))
);
const CvBuilderPage = lazy(() =>
  import('@/features/client/tools/career/pages/CvBuilderPage').then((m) => ({
    default: m.CvBuilderPage,
  }))
);

// 6. Tài khoản (account)
const ProfilePage = lazy(() =>
  import('@/features/client/account/profile/pages/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
);
const ChangePasswordPage = lazy(() =>
  import('@/features/client/account/profile/pages/ChangePasswordPage').then((m) => ({
    default: m.ChangePasswordPage,
  }))
);

export const clientRoutes = (
  <Route element={<RequireAuth />}>
    <Route path={ROUTES.CLIENT.ROOT} element={<ClientLayout />}>
      <Route index element={<Navigate to={ROUTES.CLIENT.HOME} replace />} />
      <Route path="home" element={<ClientHomePage />} />
      <Route path="dashboard" element={<ClientDashboardPage />} />
      <Route path="courses" element={<CourseListPage enrolledOnly={false} />} />
      <Route path="my-courses" element={<CourseListPage enrolledOnly={true} />} />
      <Route path="courses/:courseId" element={<CourseDetailPage />} />
      <Route path="lessons/:lessonId" element={<LessonLearningPage />} />
      <Route path="problems" element={<ProblemListPage />} />
      <Route path="problems/:problemId" element={<ProblemWorkspacePage />} />
      <Route path="submissions" element={<SubmissionHistoryPage />} />
      <Route path="submissions/:submissionId" element={<SubmissionDetailPage />} />
      <Route path="ai-assistant" element={<AiAssistantPage />} />
      <Route path="achievements" element={<AchievementsPage />} />
      <Route path="leaderboard" element={<LeaderboardPage />} />
      <Route path="profile" element={<ProfilePage />} />
      <Route path="change-password" element={<ChangePasswordPage />} />
      <Route path="cv-builder" element={<CvBuilderPage />} />
    </Route>
  </Route>
);
