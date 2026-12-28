import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { AllowClientOrGuest, RequireAuth } from '@/app/guards/RouteGuards';
import { ROUTES } from '@/app/routes/route-paths';
import { ClientLayout } from '@/layouts/client/ClientLayout';

// 1. Tổng quan (overview)
const ClientHomePage = lazy(() =>
  import('@/features/client/pages/ClientHomePage').then((m) => ({
    default: m.ClientHomePage,
  }))
);
const ClientDashboardPage = lazy(() =>
  import('@/features/client/pages/ClientDashboardPage').then((m) => ({
    default: m.ClientDashboardPage,
  }))
);

// 2. Học tập (learning)
const CourseListPage = lazy(() =>
  import('@/features/client/pages/CourseListPage').then((m) => ({
    default: m.CourseListPage,
  }))
);
const BookmarksPage = lazy(() =>
  import('@/features/client/pages/BookmarksPage').then((m) => ({
    default: m.BookmarksPage,
  }))
);
const LessonNotesPage = lazy(() =>
  import('@/features/client/pages/LessonNotesPage').then((m) => ({
    default: m.LessonNotesPage,
  }))
);
const CourseDetailPage = lazy(() =>
  import('@/features/client/pages/CourseDetailPage').then((m) => ({
    default: m.CourseDetailPage,
  }))
);
const LessonLearningPage = lazy(() =>
  import('@/features/client/pages/LessonLearningPage').then((m) => ({
    default: m.LessonLearningPage,
  }))
);

// 3. Thực hành & Chấm bài (practice)
const ProblemListPage = lazy(() =>
  import('@/features/client/pages/ProblemListPage').then((m) => ({
    default: m.ProblemListPage,
  }))
);
const ProblemWorkspacePage = lazy(() =>
  import('@/features/client/pages/ProblemWorkspacePage').then((m) => ({
    default: m.ProblemWorkspacePage,
  }))
);
const SubmissionHistoryPage = lazy(() =>
  import('@/features/client/pages/SubmissionHistoryPage').then((m) => ({
    default: m.SubmissionHistoryPage,
  }))
);
const SubmissionDetailPage = lazy(() =>
  import('@/features/client/pages/SubmissionDetailPage').then((m) => ({
    default: m.SubmissionDetailPage,
  }))
);

// 4. Thành tích & Xếp hạng (community)
const AchievementsPage = lazy(() =>
  import('@/features/client/pages/AchievementsPage').then((m) => ({
    default: m.AchievementsPage,
  }))
);
const LeaderboardPage = lazy(() =>
  import('@/features/client/pages/LeaderboardPage').then((m) => ({
    default: m.LeaderboardPage,
  }))
);

// 5. Công cụ hỗ trợ (tools)
const CvBuilderPage = lazy(() =>
  import('@/features/client/pages/CvBuilderPage').then((m) => ({
    default: m.CvBuilderPage,
  }))
);
const FaqPage = lazy(() =>
  import('@/features/client/pages/FaqPage').then((m) => ({
    default: m.FaqPage,
  }))
);
const RoadmapPage = lazy(() =>
  import('@/features/client/pages/RoadmapPage').then((m) => ({
    default: m.RoadmapPage,
  }))
);
const ContestListPage = lazy(() =>
  import('@/features/client/pages/ContestListPage').then((m) => ({
    default: m.ContestListPage,
  }))
);
const ContestDetailPage = lazy(() =>
  import('@/features/client/pages/ContestDetailPage').then((m) => ({
    default: m.ContestDetailPage,
  }))
);

// 6. Tài khoản (account)
const ProfilePage = lazy(() =>
  import('@/features/client/pages/ProfilePage').then((m) => ({
    default: m.ProfilePage,
  }))
);
const ChangePasswordPage = lazy(() =>
  import('@/features/client/pages/ChangePasswordPage').then((m) => ({
    default: m.ChangePasswordPage,
  }))
);
const SettingsPage = lazy(() =>
  import('@/features/client/pages/SettingsPage').then((m) => ({
    default: m.SettingsPage,
  }))
);
const NotificationsPage = lazy(() =>
  import('@/features/client/pages/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  }))
);

export const clientRoutes = (
  <>
    {/* Public Guest + Client routes */}
    <Route element={<AllowClientOrGuest />}>
      <Route path={ROUTES.CLIENT.ROOT} element={<ClientLayout />}>
        <Route index element={<Navigate to={ROUTES.CLIENT.HOME} replace />} />
        <Route path="home" element={<ClientHomePage />} />
        <Route path="courses" element={<CourseListPage enrolledOnly={false} />} />
        <Route path="courses/:courseId" element={<CourseDetailPage />} />
        <Route path="roadmap" element={<RoadmapPage />} />
        <Route path="contests" element={<ContestListPage />} />
        <Route path="cv-builder" element={<CvBuilderPage />} />
        <Route path="faq" element={<FaqPage />} />
      </Route>
    </Route>

    {/* Authenticated Client routes */}
    <Route element={<RequireAuth />}>
      <Route path={ROUTES.CLIENT.ROOT} element={<ClientLayout />}>
        <Route path="dashboard" element={<ClientDashboardPage />} />
        <Route path="my-courses" element={<CourseListPage enrolledOnly={true} />} />
        <Route path="bookmarks" element={<BookmarksPage />} />
        <Route path="notes" element={<LessonNotesPage />} />
        <Route path="lessons/:lessonId" element={<LessonLearningPage />} />
        <Route path="problems" element={<ProblemListPage />} />
        <Route path="problems/:problemId" element={<ProblemWorkspacePage />} />
        <Route path="submissions" element={<SubmissionHistoryPage />} />
        <Route path="submissions/:submissionId" element={<SubmissionDetailPage />} />
        <Route path="achievements" element={<AchievementsPage />} />
        <Route path="leaderboard" element={<LeaderboardPage />} />
        <Route path="contests/:contestId" element={<ContestDetailPage />} />
        <Route path="profile" element={<ProfilePage />} />
        <Route path="change-password" element={<ChangePasswordPage />} />
        <Route path="settings" element={<SettingsPage />} />
        <Route path="notifications" element={<NotificationsPage />} />
      </Route>
      <Route path={ROUTES.CLIENT.NOTIFICATIONS} element={<ClientLayout />}>
        <Route index element={<NotificationsPage />} />
      </Route>
    </Route>
  </>
);
