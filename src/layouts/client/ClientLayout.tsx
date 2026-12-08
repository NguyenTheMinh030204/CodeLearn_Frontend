import { Outlet, useLocation } from 'react-router-dom';
import { ClientFooter } from './ClientFooter';
import { ClientHeader } from './ClientHeader';
import { cn } from '@/shared/utils/cn';

export function ClientLayout() {
  const location = useLocation();
  const isWorkspace =
    location.pathname.startsWith('/app/problems/') ||
    location.pathname.startsWith('/app/lessons/');

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      <ClientHeader />

      <main
        className={cn(
          'flex-1 w-full mx-auto',
          isWorkspace ? 'max-w-[1440px] px-4 sm:px-6 pb-5 pt-20' : 'max-w-7xl px-4 sm:px-6 pb-8 pt-24'
        )}
      >
        <div key={location.pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>

      <ClientFooter />
    </div>
  );
}
