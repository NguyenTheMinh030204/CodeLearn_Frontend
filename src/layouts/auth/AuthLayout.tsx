import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';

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
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] flex flex-col">
      <header className="h-14 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 sm:px-6 flex items-center justify-between">
        <Link to={ROUTES.HOME} className="inline-flex items-center text-[#0F172A] dark:text-[#F1F5F9]">
          <BrandLogo size="md" textClassName="text-[17px]" />
        </Link>
        <div className="flex items-center gap-2">
          <ThemeToggle size="sm" />
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-[440px] bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1F2937] rounded-[14px] p-6 sm:p-7 shadow-xs">
          <div className="mb-5 flex flex-col items-center text-center space-y-2.5">
            <BrandLogo size="xl" showText={false} />
            <div>
              <h1 className="text-[22px] font-bold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-[13.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">
                  {subtitle}
                </p>
              )}
            </div>
          </div>
          {children}
        </div>
      </main>

      <footer className="py-3.5 px-4 sm:px-6 border-t border-[#E2E8F0] dark:border-[#1F2937] bg-white/70 dark:bg-[#111827]/70">
        <div className="max-w-[1040px] mx-auto flex flex-wrap items-center justify-between gap-3 text-[12px] text-[#64748B] dark:text-[#94A3B8]">
          <span>© 2026 CodeLearn</span>
          <div className="flex items-center gap-4">
            <Link to={ROUTES.TERMS} className="hover:text-[#0F172A] dark:hover:text-[#F1F5F9]">
              Điều khoản sử dụng
            </Link>
            <Link to={ROUTES.PRIVACY} className="hover:text-[#0F172A] dark:hover:text-[#F1F5F9]">
              Chính sách bảo mật
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
