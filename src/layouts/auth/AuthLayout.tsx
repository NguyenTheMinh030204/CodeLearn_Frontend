import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthBrandingPanel } from '@/layouts/auth/AuthBrandingPanel';
import { InteractiveGridBackground } from '@/layouts/auth/InteractiveGridBackground';
import { ClientHeader } from '@/layouts/client/ClientHeader';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';

export function AuthLayout({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
}) {
  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#1A1033] text-[#171329] dark:text-[#F8FAFC] flex flex-col relative">
      <InteractiveGridBackground />
      <ClientHeader />

      <main className="relative z-10 flex-1 w-full pt-16 flex flex-col lg:flex-row">
        {/* Left Side (~43%): Deep Purple Branding Panel (stacks on top as a banner on mobile) */}
        <div className="w-full lg:w-[44%] xl:w-[42%] shrink-0 flex">
          <AuthBrandingPanel />
        </div>

        {/* Right Side (~57%): Existing Authentication Form + Footer */}
        <div className="flex-1 flex flex-col min-w-0">
          <div className="flex-1 px-4 sm:px-8 py-10 flex items-center justify-center">
            <div className="w-full max-w-[440px] bg-white/95 dark:bg-[#241747]/95 backdrop-blur-[2px] border border-[#E5E1EF] dark:border-[#362666] rounded-[14px] p-6 sm:p-8 shadow-md animate-page-in">
              <div className="mb-5 flex flex-col items-center text-center space-y-2">
                <BrandLogo size="md" showText={false} />
                <div>
                  <h1 className="text-[22px] font-bold text-[#171329] dark:text-[#F8FAFC] tracking-tight">
                    {title}
                  </h1>
                  {subtitle && (
                    <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9] mt-1">
                      {subtitle}
                    </p>
                  )}
                </div>
              </div>
              {children}
            </div>
          </div>

          <footer className="py-3.5 px-4 sm:px-8 border-t border-[#E5E1EF] dark:border-[#362666] bg-white/85 dark:bg-[#241747]/85 backdrop-blur-[2px]">
            <div className="max-w-5xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#625B75] dark:text-[#B4ACC9]">
              <span>© 2026 CodeLearn</span>
              <div className="flex items-center gap-4">
                <Link to={ROUTES.TERMS} className="hover:text-[#6D28D9] dark:hover:text-[#A855F7]">
                  Điều khoản sử dụng
                </Link>
                <Link to={ROUTES.PRIVACY} className="hover:text-[#6D28D9] dark:hover:text-[#A855F7]">
                  Chính sách bảo mật
                </Link>
              </div>
            </div>
          </footer>
        </div>
      </main>
    </div>
  );
}
