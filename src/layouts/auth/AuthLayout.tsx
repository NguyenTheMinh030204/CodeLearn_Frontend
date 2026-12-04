import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';
import { AuthCodeAnimation } from './AuthCodeAnimation';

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
          {env.useMock && <Badge tone="brand">Chế độ Demo</Badge>}
        </div>
      </header>

      <main className="flex-1 grid grid-cols-1 lg:grid-cols-12">
        {/* Animated Visual Showcase (Stacks on top on mobile/tablet, left column on desktop) */}
        <aside className="flex lg:col-span-6 min-w-0 bg-[#0F172A] text-white p-6 sm:p-10 xl:p-14 flex-col justify-between border-b lg:border-b-0 lg:border-r border-[#1E293B]">
          <div className="space-y-5 max-w-xl mx-auto w-full my-auto">
            <div className="space-y-2">
              <span className="inline-flex items-center gap-2 px-2.5 py-1 rounded-md bg-[#1E293B] border border-[#334155] text-[11px] sm:text-[12px] font-mono text-[#38BDF8]">
                HỌC TẬP • THỰC HÀNH • CHẤM BÀI
              </span>
              <h2 className="text-[22px] sm:text-[26px] xl:text-[30px] font-bold tracking-tight leading-snug text-white">
                Thực hành lập trình trực quan ngay trên trình duyệt.
              </h2>
              <p className="text-[13.5px] sm:text-[14px] text-[#94A3B8] leading-relaxed">
                Theo dõi video bài giảng, viết mã với Monaco Editor và kiểm chứng kết quả từng test
                case theo lộ trình 7 danh mục chuẩn.
              </p>
            </div>

            <AuthCodeAnimation />
          </div>

          <div className="hidden lg:flex pt-6 border-t border-[#1E293B] items-center justify-between text-[12px] text-[#64748B]">
            <span>© 2026 CodeLearn</span>
            <div className="flex items-center gap-3">
              <Link to={ROUTES.TERMS} className="hover:text-[#CBD5E1]">
                Điều khoản sử dụng
              </Link>
              <Link to={ROUTES.PRIVACY} className="hover:text-[#CBD5E1]">
                Chính sách bảo mật
              </Link>
            </div>
          </div>
        </aside>

        {/* Auth Form */}
        <section className="lg:col-span-6 min-w-0 flex items-center justify-center p-4 sm:p-8">
          <div className="w-full max-w-[440px] bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1F2937] rounded-[12px] p-6 sm:p-8 shadow-xs">
            <div className="mb-6 flex flex-col items-center text-center space-y-3">
              <BrandLogo size="xl" showText={false} />
              <div>
                <h1 className="text-[22px] font-bold text-[#0F172A] dark:text-[#F1F5F9] tracking-tight">
                  {title}
                </h1>
                {subtitle && (
                  <p className="text-[13.5px] text-[#64748B] dark:text-[#94A3B8] mt-1">{subtitle}</p>
                )}
              </div>
            </div>
            {children}
          </div>
        </section>
      </main>
    </div>
  );
}
