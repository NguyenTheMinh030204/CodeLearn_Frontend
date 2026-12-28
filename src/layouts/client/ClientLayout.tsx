import { Outlet, useLocation } from 'react-router-dom';
import { ClientFooter } from './ClientFooter';
import { ClientHeader } from './ClientHeader';
import { BackToTopButton } from '@/shared/components/ui/BackToTopButton';
import { cn } from '@/shared/utils/cn';

export function ClientLayout() {
  const location = useLocation();
  const isWorkspace =
    location.pathname.startsWith('/app/problems/') ||
    location.pathname.startsWith('/app/lessons/');

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[80] focus:px-3.5 focus:py-2 focus:rounded-[8px] focus:bg-[#6D28D9] focus:text-white focus:text-[13px] focus:font-medium focus:shadow-lg"
      >
        Chuyển đến nội dung chính
      </a>
      <ClientHeader />

      <main
        id="main-content"
        tabIndex={-1}
        className={cn(
          'flex-1 w-full mx-auto focus:outline-none',
          isWorkspace ? 'max-w-[1440px] px-4 sm:px-6 pb-5 pt-20' : 'max-w-7xl px-4 sm:px-6 pb-8 pt-24'
        )}
      >
        <div key={location.pathname} className="animate-page-in">
          <Outlet />
        </div>
      </main>

      <ClientFooter />
      <BackToTopButton />
    </div>
  );
}
