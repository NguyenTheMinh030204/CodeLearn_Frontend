import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthHeroShowcase } from '@/layouts/auth/AuthHeroShowcase';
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

      <main className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 pt-24 pb-10 flex items-center justify-center">
        <div className="w-full grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
          {/* Left Column (~58%): Taller Editorial Developer Visual */}
          <div className="hidden lg:flex lg:col-span-7 items-center justify-center">
            <AuthHeroShowcase />
          </div>

          {/* Right Column (~42%): Vertically Centered Auth Card */}
          <div className="lg:col-span-5 flex items-center justify-center">
            <div className="w-full max-w-[420px] bg-white/95 dark:bg-[#241747]/95 backdrop-blur-[2px] border border-[#E5E1EF] dark:border-[#362666] rounded-[14px] p-6 sm:p-8 shadow-md">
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
        </div>
      </main>

      <footer className="relative z-10 py-3.5 px-4 sm:px-6 border-t border-[#E5E1EF] dark:border-[#362666] bg-white/85 dark:bg-[#241747]/85 backdrop-blur-[2px]">
        <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#625B75] dark:text-[#B4ACC9]">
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
  );
}
