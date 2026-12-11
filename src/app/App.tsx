import { lazy, Suspense, useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AiContextProvider } from '@/app/providers/AiContextProvider';
import { AuthProvider } from '@/app/providers/AuthProvider';
import { NotificationProvider } from '@/app/providers/NotificationProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/routes';
import { ToastProvider } from '@/shared/components/feedback/Toast';

const FloatingAiWidget = lazy(() =>
  import('@/features/client/components/FloatingAiWidget').then((m) => ({
    default: m.FloatingAiWidget,
  }))
);

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname]);
  return null;
}

export function App() {
  return (
    <BrowserRouter>
      <ScrollToTop />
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
  );
}
