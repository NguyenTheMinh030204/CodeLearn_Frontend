import { BrowserRouter } from 'react-router-dom';
import { AiContextProvider } from '@/app/providers/AiContextProvider';
import { AuthProvider } from '@/app/providers/AuthProvider';
import { ThemeProvider } from '@/app/providers/ThemeProvider';
import { AppRoutes } from '@/app/routes';
import { ToastProvider } from '@/shared/components/feedback/Toast';

export function App() {
  return (
    <BrowserRouter>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <AiContextProvider>
              <AppRoutes />
            </AiContextProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
