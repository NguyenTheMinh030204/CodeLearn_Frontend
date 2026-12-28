import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AiContextProvider } from '@/app/providers/AiContextProvider';
import { AuthProvider } from '@/app/providers/AuthProvider';
import { NotificationProvider } from '@/app/providers/NotificationProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/routes';
import { ErrorBoundary } from '@/shared/components/feedback/ErrorBoundary';
import { ToastProvider } from '@/shared/components/feedback/Toast';

const ROUTE_TITLES: Array<{ prefix: string; title: string }> = [
  { prefix: '/app/home', title: 'Trang chủ — CodeLearn' },
  { prefix: '/app/dashboard', title: 'Bảng điều khiển — CodeLearn' },
  { prefix: '/app/courses/', title: 'Chi tiết khóa học — CodeLearn' },
  { prefix: '/app/courses', title: 'Khóa học — CodeLearn' },
  { prefix: '/app/my-courses', title: 'Khóa học của tôi — CodeLearn' },
  { prefix: '/app/lessons/', title: 'Bài học — CodeLearn' },
  { prefix: '/app/problems/', title: 'Không gian làm bài — CodeLearn' },
  { prefix: '/app/problems', title: 'Luyện tập — CodeLearn' },
  { prefix: '/app/contests/', title: 'Chi tiết kỳ thi — CodeLearn' },
  { prefix: '/app/contests', title: 'Kỳ thi lập trình — CodeLearn' },
  { prefix: '/app/roadmap', title: 'Lộ trình học tập — CodeLearn' },
  { prefix: '/app/leaderboard', title: 'Bảng xếp hạng — CodeLearn' },
  { prefix: '/app/bookmarks', title: 'Đã lưu — CodeLearn' },
  { prefix: '/app/notes', title: 'Ghi chú bài học — CodeLearn' },
  { prefix: '/app/submissions', title: 'Lịch sử nộp bài — CodeLearn' },
  { prefix: '/app/achievements', title: 'Thành tích & Huy hiệu — CodeLearn' },
  { prefix: '/app/profile', title: 'Hồ sơ cá nhân — CodeLearn' },
  { prefix: '/app/settings', title: 'Cài đặt — CodeLearn' },
  { prefix: '/app/cv-builder', title: 'Tạo CV lập trình — CodeLearn' },
  { prefix: '/app/faq', title: 'Câu hỏi thường gặp — CodeLearn' },
  { prefix: '/notifications', title: 'Thông báo — CodeLearn' },
  { prefix: '/admin', title: 'Quản trị hệ thống — CodeLearn' },
  { prefix: '/login', title: 'Đăng nhập — CodeLearn' },
  { prefix: '/register', title: 'Đăng ký — CodeLearn' },
];

const FloatingAiWidget = lazy(() =>
  import('@/features/client/components/FloatingAiWidget').then((m) => ({
    default: m.FloatingAiWidget,
  }))
);

function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
    const matched = ROUTE_TITLES.find((item) => pathname.startsWith(item.prefix));
    document.title = matched?.title ?? 'CodeLearn — Học tập và thực hành lập trình';
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <ErrorBoundary>
      <BrowserRouter>
        <RouteEffects />
        <ThemeProvider>
          <ToastProvider>
            <AuthProvider>
              <NotificationProvider>
                <AiContextProvider>
                  <AppRoutes />
                  <Suspense fallback={null}>
                    <FloatingAiWidget />
                </Suspense>
                </AiContextProvider>
              </NotificationProvider>
            </AuthProvider>
          </ToastProvider>
        </ThemeProvider>
      </BrowserRouter>
    </ErrorBoundary>
  );
}
