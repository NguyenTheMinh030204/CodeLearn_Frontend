import { lazy } from 'react';
import { Navigate, Route } from 'react-router-dom';
import { RequireAdmin } from '@/app/guards/RouteGuards';
import { ROUTES } from '@/app/routes/route-paths';
import { AdminLayout } from '@/layouts/admin/AdminLayout';

// 1. Tổng quan quản trị (overview)
const AdminDashboardPage = lazy(() =>
  import('@/features/admin/overview/dashboard/pages/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  }))
);

// 2. Quản lý người học (user-management)
const AdminUsersPage = lazy(() =>
  import('@/features/admin/user-management/users/pages/AdminUsersPage').then((m) => ({
    default: m.AdminUsersPage,
  }))
);

// 3. Quản lý nội dung học tập (content-management)
const AdminCategoriesPage = lazy(() =>
  import('@/features/admin/content-management/categories/pages/AdminCategoriesPage').then((m) => ({
    default: m.AdminCategoriesPage,
  }))
);
const AdminCoursesPage = lazy(() =>
  import('@/features/admin/content-management/courses/pages/AdminCoursesPage').then((m) => ({
    default: m.AdminCoursesPage,
  }))
);
const AdminChaptersPage = lazy(() =>
  import('@/features/admin/content-management/chapters/pages/AdminChaptersPage').then((m) => ({
    default: m.AdminChaptersPage,
  }))
);
const AdminLessonsPage = lazy(() =>
  import('@/features/admin/content-management/lessons/pages/AdminLessonsPage').then((m) => ({
    default: m.AdminLessonsPage,
  }))
);
const AdminResourcesPage = lazy(() =>
  import('@/features/admin/content-management/learning-resources/pages/AdminResourcesPage').then((m) => ({
    default: m.AdminResourcesPage,
  }))
);

// 4. Quản lý thực hành & chấm bài (practice-management)
const AdminProblemsPage = lazy(() =>
  import('@/features/admin/practice-management/problems/pages/AdminProblemsPage').then((m) => ({
    default: m.AdminProblemsPage,
  }))
);
const AdminLanguagesPage = lazy(() =>
  import('@/features/admin/practice-management/programming-languages/pages/AdminLanguagesPage').then((m) => ({
    default: m.AdminLanguagesPage,
  }))
);
const AdminTestCasesPage = lazy(() =>
  import('@/features/admin/practice-management/test-cases/pages/AdminTestCasesPage').then((m) => ({
    default: m.AdminTestCasesPage,
  }))
);
const AdminSubmissionsPage = lazy(() =>
  import('@/features/admin/practice-management/submissions/pages/AdminSubmissionsPage').then((m) => ({
    default: m.AdminSubmissionsPage,
  }))
);

// 5. AI & Hệ thống (ai-system)
const AdminAiMonitoringPage = lazy(() =>
  import('@/features/admin/ai-system/ai-monitoring/pages/AdminAiMonitoringPage').then((m) => ({
    default: m.AdminAiMonitoringPage,
  }))
);
const AdminAiStatsPage = lazy(() =>
  import('@/features/admin/ai-system/ai-monitoring/pages/AdminAiStatsPage').then((m) => ({
    default: m.AdminAiStatsPage,
  }))
);

export const adminRoutes = (
  <Route element={<RequireAdmin />}>
    <Route path={ROUTES.ADMIN.ROOT} element={<AdminLayout />}>
      <Route index element={<Navigate to={ROUTES.ADMIN.DASHBOARD} replace />} />
      <Route path="dashboard" element={<AdminDashboardPage />} />
      <Route path="users" element={<AdminUsersPage />} />
      <Route path="categories" element={<AdminCategoriesPage />} />
      <Route path="courses" element={<AdminCoursesPage />} />
      <Route path="chapters" element={<AdminChaptersPage />} />
      <Route path="lessons" element={<AdminLessonsPage />} />
      <Route path="learning-resources" element={<AdminResourcesPage />} />
      <Route path="problems" element={<AdminProblemsPage />} />
      <Route path="programming-languages" element={<AdminLanguagesPage />} />
      <Route path="test-cases" element={<AdminTestCasesPage />} />
      <Route path="submissions" element={<AdminSubmissionsPage />} />
      <Route path="ai-monitoring" element={<AdminAiMonitoringPage />} />
      <Route path="ai-stats" element={<AdminAiStatsPage />} />
    </Route>
  </Route>
);
