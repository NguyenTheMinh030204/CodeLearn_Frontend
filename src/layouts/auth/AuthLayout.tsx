import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import authBgUrl from '@/assets/images/auth-bg.webp';
import { AuthBrandingPanel } from '@/layouts/auth/AuthBrandingPanel';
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
    <div className="min-h-screen bg-[#0B1020] text-[#171329] dark:text-[#F8FAFC] flex flex-col relative overflow-x-hidden">
      {/* Layer 1: Single continuous full-screen developer workspace background + subtle blur & dark navy/indigo overlay */}
      <div
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none overflow-hidden bg-[#0B1020]"
      >
        <div
          className="absolute -inset-4 bg-cover bg-center bg-no-repeat scale-[1.03] blur-[3px] brightness-[0.82] saturate-[0.82]"
          style={{ backgroundImage: `url(${authBgUrl})` }}
        />
        <div
          className="absolute inset-0"
          style={{
            backgroundImage:
              'radial-gradient(ellipse 55% 45% at 18% 35%, rgba(118, 85, 232, 0.16), transparent 68%), radial-gradient(ellipse 40% 35% at 82% 78%, rgba(56, 189, 248, 0.08), transparent 70%), linear-gradient(125deg, rgba(11, 16, 32, 0.80) 0%, rgba(23, 21, 47, 0.70) 52%, rgba(11, 16, 32, 0.82) 100%)',
          }}
        />
      </div>

      <ClientHeader />

      <main className="relative z-10 flex-1 w-full pt-16 flex flex-col justify-between">
        <div className="flex-1 w-full max-w-[1440px] mx-auto flex flex-col lg:flex-row items-stretch">
          {/* Layer 2 (Left): CodeLearn Logo, Brand Name & Vietnamese Introduction */}
          <div className="w-full lg:w-[54%] xl:w-[55%] flex items-center justify-center">
            <AuthBrandingPanel />
          </div>

          {/* Layer 3 (Right): Existing Authentication Form (preserved) */}
          <div className="w-full lg:w-[46%] xl:w-[45%] px-4 sm:px-8 py-8 lg:py-12 flex items-center justify-center">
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
        </div>

        <footer className="py-3.5 px-4 sm:px-8 border-t border-white/10 bg-[#0B1020]/55 backdrop-blur-[2px]">
          <div className="max-w-6xl mx-auto flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#CBD5E1]">
            <span>© 2026 CodeLearn</span>
            <div className="flex items-center gap-4">
              <Link to={ROUTES.TERMS} className="hover:text-[#9B6DFF] transition-colors">
                Điều khoản sử dụng
              </Link>
              <Link to={ROUTES.PRIVACY} className="hover:text-[#9B6DFF] transition-colors">
                Chính sách bảo mật
              </Link>
            </div>
          </div>
        </footer>
      </main>
    </div>
  );
}
