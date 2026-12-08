import { useEffect } from 'react';
import { BrowserRouter, useLocation } from 'react-router-dom';
import { AiContextProvider } from '@/app/providers/AiContextProvider';
import { AuthProvider } from '@/app/providers/AuthProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/routes';
import { FloatingAiWidget } from '@/features/client/components/FloatingAiWidget';
import { ToastProvider } from '@/shared/components/feedback/Toast';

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
            <AiContextProvider>
              <AppRoutes />
              <FloatingAiWidget />
            </AiContextProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
