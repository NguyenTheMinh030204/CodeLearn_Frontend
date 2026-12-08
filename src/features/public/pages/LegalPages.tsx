import type { ReactNode } from 'react';
import { ArrowLeft, FileText, ShieldCheck } from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { Button } from '@/shared/components/ui/Button';
import { ThemeToggle } from '@/shared/components/ui/ThemeToggle';

function LegalShell({
  title,
  updatedAt,
  icon,
  children,
}: {
  title: string;
  updatedAt: string;
  icon: ReactNode;
  children: ReactNode;
}) {
  const { user } = useAuth();
  const backPath = user
    ? user.role === 'Admin'
      ? ROUTES.ADMIN.DASHBOARD
      : ROUTES.CLIENT.HOME
    : ROUTES.LOGIN;

  return (
    <div className="min-h-screen bg-[#F8FAFC] dark:bg-[#0B0F17] text-[#0F172A] dark:text-[#F1F5F9] flex flex-col">
      <header className="h-14 border-b border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] px-4 sm:px-6 flex items-center justify-between sticky top-0 z-20">
        <Link to={backPath} className="inline-flex items-center gap-2 text-[14px] font-medium text-[#6D28D9] dark:text-[#A855F7] hover:underline">
          <ArrowLeft className="h-4 w-4" />
          <span>Quay lại CodeLearn</span>
        </Link>
        <ThemeToggle size="sm" />
      </header>

      <main className="flex-1 max-w-4xl w-full mx-auto px-4 sm:px-6 py-8 sm:py-12">
        <article className="rounded-[12px] border border-[#E2E8F0] dark:border-[#1F2937] bg-white dark:bg-[#111827] p-6 sm:p-10 space-y-6 shadow-xs">
          <header className="pb-5 border-b border-[#E2E8F0] dark:border-[#1F2937] space-y-2">
            <div className="inline-flex items-center gap-2 text-[12px] font-medium text-[#6D28D9] dark:text-[#A855F7]">
              {icon}
              <span>Tài liệu pháp lý & vận hành CodeLearn</span>
            </div>
            <h1 className="text-[24px] sm:text-[28px] font-bold tracking-tight">{title}</h1>
            <p className="text-[13px] text-[#64748B]">Cập nhật lần cuối: {updatedAt}</p>
          </header>

          <div className="space-y-5 text-[14.5px] leading-relaxed text-[#334155] dark:text-[#CBD5E1]">
            {children}
          </div>

          <footer className="pt-6 border-t border-[#E2E8F0] dark:border-[#1F2937] flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-4 text-[13px]">
              <Link to={ROUTES.TERMS} className="text-[#6D28D9] dark:text-[#A855F7] hover:underline">
                Điều khoản sử dụng
              </Link>
              <Link to={ROUTES.PRIVACY} className="text-[#6D28D9] dark:text-[#A855F7] hover:underline">
                Chính sách bảo mật dữ liệu học tập
              </Link>
            </div>
            <Link to={backPath}>
              <Button variant="outline" size="sm">
                Đóng tài liệu
              </Button>
            </Link>
          </footer>
        </article>
      </main>
    </div>
  );
}

export function TermsOfServicePage() {
  return (
    <LegalShell
      title="Điều khoản sử dụng nền tảng CodeLearn"
      updatedAt="01/12/2026"
      icon={<FileText className="h-4 w-4" />}
    >
      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          1. Phạm vi áp dụng và vai trò tài khoản
        </h2>
        <p>
          CodeLearn là nền tảng hỗ trợ học tập và thực hành lập trình trực tuyến. Hệ thống phân chia
          hai vai trò rõ ràng: <strong>Client (Học viên)</strong> sử dụng các khóa học, bài tập,
          chấm bài và trợ lý AI; <strong>Admin (Quản trị viên)</strong> quản lý nội dung đào tạo,
          bộ kiểm thử và vận hành hệ thống.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          2. Quy tắc sử dụng trình chấm bài và nộp mã nguồn
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>
            Không gửi mã nguồn chứa hành vi khai thác hệ thống, vòng lặp vô hạn có chủ đích nhằm gây
            quá tải sandbox hoặc truy cập trái phép tài nguyên máy chủ.
          </li>
          <li>
            Điểm tích lũy và bảng xếp hạng chỉ được ghi nhận một lần cho lần đạt <strong>Accepted</strong> đầu
            tiên của mỗi bài tập hợp lệ.
          </li>
          <li>
            Các bộ kiểm thử ẩn (Hidden Test Cases) thuộc quyền quản lý nội bộ nhằm đảm bảo tính công
            bằng khi chấm bài.
          </li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          3. Sử dụng Trợ lý AI trong học tập
        </h2>
        <p>
          Trợ lý AI trên CodeLearn đóng vai trò hỗ trợ giải thích kiến thức, gợi ý từng bước và gỡ
          lỗi. Kết quả từ AI mang tính tham khảo học tập, không thay thế kết quả chấm bài chính thức
          của hệ thống.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          4. Tạm khóa tài khoản vi phạm
        </h2>
        <p>
          Quản trị viên có quyền tạm khóa tài khoản nếu phát hiện hành vi gửi bài tự động hàng loạt,
          gian lận điểm số hoặc vi phạm điều khoản vận hành. Người dùng có thể liên hệ bộ phận hỗ
          trợ qua email <span className="font-mono">support@codelearn.example</span>.
        </p>
      </section>
    </LegalShell>
  );
}

export function PrivacyPolicyPage() {
  return (
    <LegalShell
      title="Chính sách bảo mật dữ liệu học tập"
      updatedAt="01/12/2026"
      icon={<ShieldCheck className="h-4 w-4" />}
    >
      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          1. Dữ liệu học tập được lưu trữ
        </h2>
        <p>
          Để phục vụ quá trình học và theo dõi tiến độ, CodeLearn lưu trữ thông tin hồ sơ cơ bản (họ
          tên, email, ảnh đại diện, giới thiệu), tiến độ hoàn thành bài học, lịch sử nộp bài, kết quả
          chấm và lịch sử hội thoại với trợ lý AI.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          2. Mục đích sử dụng dữ liệu
        </h2>
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Hiển thị tiến độ học tập, biểu đồ hoạt động, huy hiệu thành tích và bảng xếp hạng.</li>
          <li>Cung cấp ngữ cảnh bài học hoặc bài tập cho trợ lý AI khi bạn chủ động đặt câu hỏi.</li>
          <li>Kiểm tra tính ổn định và cải thiện chất lượng nội dung giảng dạy của nền tảng.</li>
        </ul>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          3. Bảo mật mã nguồn và thông tin cá nhân
        </h2>
        <p>
          Mã nguồn bạn nộp chỉ được hiển thị cho chính bạn và quản trị viên khi cần kiểm tra kỹ
          thuật. CodeLearn không bán, cho thuê hoặc chia sẻ dữ liệu học tập cá nhân cho bên thứ ba
          ngoài phạm vi vận hành hệ thống.
        </p>
      </section>

      <section className="space-y-2">
        <h2 className="text-[17px] font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
          4. Quyền kiểm soát của người học
        </h2>
        <p>
          Bạn có thể cập nhật thông tin cá nhân, thay đổi ảnh đại diện và đổi mật khẩu bất cứ lúc nào
          tại trang <strong>Hồ sơ cá nhân</strong>. Khi cần hỗ trợ xóa dữ liệu tài khoản, vui lòng
          liên hệ <span className="font-mono">support@codelearn.example</span>.
        </p>
      </section>
    </LegalShell>
  );
}
