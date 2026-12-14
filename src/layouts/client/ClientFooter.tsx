import { Mail } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';

const FOOTER_LINK_CLASS =
  'footer-wave-link hover:text-[#6D28D9] dark:hover:text-[#A855F7] transition-colors';

export function ClientFooter() {
  return (
    <footer className="border-t border-[#E5E1EF] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] mt-16 print:hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          <div className="md:col-span-5 space-y-3">
            <Link
              to={ROUTES.CLIENT.HOME}
              className="inline-flex items-center text-[#171329] dark:text-[#F8FAFC]"
            >
              <BrandLogo size="sm" />
            </Link>
            <p className="text-[13px] text-[#625B75] dark:text-[#94A3B8] leading-relaxed max-w-sm">
              Nền tảng học tập và thực hành lập trình tích hợp trợ lý AI theo ngữ cảnh bài học và
              trình chấm bài tự động.
            </p>
            <a
              href="mailto:support@codelearn.example"
              className="inline-flex items-center gap-2 text-[13px] text-[#625B75] dark:text-[#94A3B8] hover:text-[#6D28D9] dark:hover:text-[#A855F7] transition-colors"
            >
              <Mail className="h-3.5 w-3.5 shrink-0" />
              <span>support@codelearn.example</span>
            </a>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Học tập
            </h3>
            <ul className="space-y-2 text-[13px] text-[#625B75] dark:text-[#94A3B8]">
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
                <Link to={ROUTES.CLIENT.SUBMISSIONS} className={FOOTER_LINK_CLASS}>
                  Lịch sử nộp bài
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.DASHBOARD} className={FOOTER_LINK_CLASS}>
                  Tiến độ cá nhân
                </Link>
              </li>
            </ul>
          </div>

          <div className="md:col-span-2 space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Hỗ trợ
            </h3>
            <ul className="space-y-2 text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              <li>
                <Link to={ROUTES.CLIENT.FAQ} className={FOOTER_LINK_CLASS}>
                  Câu hỏi thường gặp (FAQ)
                </Link>
              </li>
              <li>
                <Link to={ROUTES.CLIENT.ACHIEVEMENTS} className={FOOTER_LINK_CLASS}>
                  Huy hiệu thành tích
                </Link>
              </li>
              <li>
                <a href="mailto:support@codelearn.example" className={FOOTER_LINK_CLASS}>
                  Liên hệ hỗ trợ
                </a>
              </li>
            </ul>
          </div>

          <div className="md:col-span-3 space-y-2.5">
            <h3 className="text-[12px] font-semibold uppercase tracking-wider text-[#94A3B8]">
              Pháp lý &amp; Chính sách
            </h3>
            <ul className="space-y-2 text-[13px] text-[#625B75] dark:text-[#94A3B8]">
              <li>
                <Link to={ROUTES.TERMS} className={FOOTER_LINK_CLASS}>
                  Điều khoản sử dụng
                </Link>
              </li>
              <li>
                <Link to={ROUTES.PRIVACY} className={FOOTER_LINK_CLASS}>
                  Chính sách bảo mật dữ liệu học tập
                </Link>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-10 pt-6 border-t border-[#E5E1EF] dark:border-[#362666] text-center text-[12px] text-[#625B75] dark:text-[#94A3B8]">
          © 2026 CodeLearn. Bản quyền thuộc hệ thống học tập lập trình CodeLearn.
        </div>
      </div>
    </footer>
  );
}
