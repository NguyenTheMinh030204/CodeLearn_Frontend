import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';

const FOOTER_LINK_CLASS =
  'footer-wave-link hover:text-[#6D28D9] dark:hover:text-[#A855F7]';

export function ClientFooter() {
  return (
    <footer className="border-t border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] mt-16 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-4 space-y-3">
            <Link to={ROUTES.CLIENT.HOME} className="inline-flex items-center text-[#171329] dark:text-[#F8FAFC]">
              <BrandLogo size="sm" />
            </Link>
            <p className="text-[13px] text-[#625B75] dark:text-[#94A3B8] leading-relaxed max-w-sm">
              Nền tảng học tập và thực hành lập trình tích hợp trợ lý AI theo ngữ cảnh bài học và
              trình chấm bài tự động.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Điều hướng chính
            </h3>
            <ul className="space-y-2 text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              <li>
                <Link to={ROUTES.CLIENT.HOME} className={FOOTER_LINK_CLASS}>
                  Trang chủ khám phá
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.COURSES} className={FOOTER_LINK_CLASS}>
                  Thư viện khóa học
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.PROBLEMS} className={FOOTER_LINK_CLASS}>
                  Luyện tập lập trình
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.LEADERBOARD} className={FOOTER_LINK_CLASS}>
                  Bảng xếp hạng
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.CV_BUILDER} className={FOOTER_LINK_CLASS}>
                  Công cụ tạo CV
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Danh mục kiến thức
            </h3>
            <ul className="space-y-2 text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              <li>
                <Link to={`${ROUTES.CLIENT.COURSES}?category=cat-programming`} className={FOOTER_LINK_CLASS}>
                  Lập trình cơ bản và nền tảng
                </Link>
              </li>
              <li>
                <Link to={`${ROUTES.CLIENT.COURSES}?category=cat-dsa`} className={FOOTER_LINK_CLASS}>
                  Cấu trúc dữ liệu và giải thuật
                </Link>
              </li>
              <li>
                <Link to={`${ROUTES.CLIENT.COURSES}?category=cat-frontend`} className={FOOTER_LINK_CLASS}>
                  Phát triển Frontend
                </Link>
              </li>
              <li>
                <Link to={`${ROUTES.CLIENT.COURSES}?category=cat-backend`} className={FOOTER_LINK_CLASS}>
                  Phát triển Backend
                </Link>
              </li>
              <li>
                <Link to={`${ROUTES.CLIENT.COURSES}?category=cat-database`} className={FOOTER_LINK_CLASS}>
                  Cơ sở dữ liệu PostgreSQL
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Hỗ trợ & Tài khoản
            </h3>
            <ul className="space-y-2 text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              <li>
                <Link to={ROUTES.CLIENT.DASHBOARD} className={FOOTER_LINK_CLASS}>
                  Tiến độ cá nhân
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.ACHIEVEMENTS} className={FOOTER_LINK_CLASS}>
                  Huy hiệu thành tích
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.PROFILE} className={FOOTER_LINK_CLASS}>
                  Cài đặt hồ sơ
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.CV_BUILDER} className={FOOTER_LINK_CLASS}>
                  Tạo CV theo mẫu
                </Link>
              </li>
              <li>
                <a
                  href="mailto:support@codelearn.example"
                  className={`${FOOTER_LINK_CLASS} break-all`}
                >
                  support@codelearn.example
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E5E1EF] dark:border-[#362666] flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#625B75] dark:text-[#94A3B8]">
          <span>© 2026 CodeLearn. Bản quyền thuộc hệ thống học tập lập trình CodeLearn.</span>
          <div className="flex items-center gap-2">
            <Link to={ROUTES.TERMS} className="hover:text-[#0A0A0A] underline-offset-2 hover:underline">
              Điều khoản sử dụng
            </Link>
            <span>•</span>
            <Link to={ROUTES.PRIVACY} className="hover:text-[#0A0A0A] underline-offset-2 hover:underline">
              Chính sách bảo mật dữ liệu học tập
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
