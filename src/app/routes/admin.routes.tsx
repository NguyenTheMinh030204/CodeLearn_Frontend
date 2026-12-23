import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { RequireAdmin } from '@/app/guards/RouteGuards';
import { ROUTES } from '@/app/routes/route-paths';
import { AdminLayout } from '@/layouts/admin/AdminLayout';

// 1. Tổng quan quản trị (overview)
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);

// 2. Quản lý người học (user-management)
const AdminUsersPage = lazy(() =>
  import('@/features/admin/pages/AdminUsersPage').then((m) => ({
    default: m.AdminUsersPage,
  }))
);
const AdminBadgesPage = lazy(() =>
  import('@/features/admin/pages/AdminBadgesPage').then((m) => ({
    default: m.AdminBadgesPage,
  }))
);

// 3. Quản lý nội dung học tập (content-management)
const AdminCategoriesPage = lazy(() =>
  import('@/features/admin/pages/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminCoursesPage = lazy(() =>
  import('@/features/admin/pages/AdminCoursesPage').then((m) => ({
    default: m.AdminCoursesPage,
  }))
);
const AdminRoadmapsPage = lazy(() =>
  import('@/features/admin/pages/AdminRoadmapsPage').then((m) => ({
    default: m.AdminRoadmapsPage,
  }))
);
const AdminChaptersPage = lazy(() =>
  import('@/features/admin/pages/AdminChaptersPage').then((m) => ({
    default: m.AdminChaptersPage,
  }))
);
const AdminLessonsPage = lazy(() =>
  import('@/features/admin/pages/AdminLessonsPage').then((m) => ({
    default: m.AdminLessonsPage,
  }))
);
const AdminReviewsPage = lazy(() =>
  import('@/features/admin/pages/AdminReviewsPage').then((m) => ({
    default: m.AdminReviewsPage,
  }))
);
const AdminFaqsPage = lazy(() =>
  import('@/features/admin/pages/AdminFaqsPage').then((m) => ({
    default: m.AdminFaqsPage,
  }))
);

// 4. Quản lý thực hành & chấm bài (practice-management)
const AdminProblemsPage = lazy(() =>
  import('@/features/admin/pages/AdminProblemsPage').then((m) => ({
    default: m.AdminProblemsPage,
  }))
);
const AdminContestsPage = lazy(() =>
  import('@/features/admin/pages/AdminContestsPage').then((m) => ({
    default: m.AdminContestsPage,
  }))
);
const AdminLanguagesPage = lazy(() =>
  import('@/features/admin/pages/AdminLanguagesPage').then((m) => ({
    default: m.AdminLanguagesPage,
  }))
);
const AdminSubmissionsPage = lazy(() =>
  import('@/features/admin/pages/AdminSubmissionsPage').then((m) => ({
    default: m.AdminSubmissionsPage,
  }))
);

// 5. AI & Hệ thống (ai-system)
const AdminAiMonitoringPage = lazy(() =>
  import('@/features/admin/pages/AdminAiMonitoringPage').then((m) => ({
    default: m.AdminAiMonitoringPage,
  }))
);
const AdminAiStatsPage = lazy(() =>
  import('@/features/admin/pages/AdminAiStatsPage').then((m) => ({
    default: m.AdminAiStatsPage,
  }))
);
const AdminAuditLogsPage = lazy(() =>
  import('@/features/admin/pages/AdminAuditLogsPage').then((m) => ({
    default: m.AdminAuditLogsPage,
  }))
);
const AdminNotificationsPage = lazy(() =>
  import('@/features/admin/pages/AdminNotificationsPage').then((m) => ({
    default: m.AdminNotificationsPage,
  }))
);
const AdminCommunityChatPage = lazy(() =>
  import('@/features/admin/pages/AdminCommunityChatPage').then((m) => ({
    default: m.AdminCommunityChatPage,
  }))
);

export const adminRoutes = (
  <Route element={<RequireAdmin />}>
    <Route path={ROUTES.ADMIN.ROOT} element={<AdminLayout />}>
      <Route index element={<Navigate to={ROUTES.ADMIN.DASHBOARD} replace />} />
      <Route path="dashboard" element={<AdminDashboardPage />} />
      <Route path="users" element={<AdminUsersPage />} />
      <Route path="badges" element={<AdminBadgesPage />} />
      <Route path="categories" element={<AdminCategoriesPage />} />
      <Route path="courses" element={<AdminCoursesPage />} />
      <Route path="roadmaps" element={<AdminRoadmapsPage />} />
      <Route path="chapters" element={<AdminChaptersPage />} />
      <Route path="lessons" element={<AdminLessonsPage />} />
      <Route path="reviews" element={<AdminReviewsPage />} />
      <Route path="faqs" element={<AdminFaqsPage />} />
      <Route path="problems" element={<AdminProblemsPage />} />
      <Route path="contests" element={<AdminContestsPage />} />
      <Route path="programming-languages" element={<AdminLanguagesPage />} />
      <Route path="submissions" element={<AdminSubmissionsPage />} />
      <Route path="ai-monitoring" element={<AdminAiMonitoringPage />} />
      <Route path="ai-stats" element={<AdminAiStatsPage />} />
      <Route path="notifications" element={<AdminNotificationsPage />} />
      <Route path="community-chat" element={<AdminCommunityChatPage />} />
      <Route path="audit-logs" element={<AdminAuditLogsPage />} />
    </Route>
  </Route>
);
