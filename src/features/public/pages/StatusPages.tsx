import { Link } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { Button } from '@/shared/components/ui/Button';

export function NotFoundPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E5E5E5] rounded-[12px] p-8 text-center">
        <p className="text-[13px] font-mono font-semibold text-[#888888]">404</p>
        <h1 className="text-[20px] font-semibold text-[#0A0A0A] mt-2">Không tìm thấy trang</h1>
        <p className="text-[14px] text-[#5A5A5C] mt-2">
          Đường dẫn bạn truy cập không tồn tại hoặc đã được thay đổi.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={ROUTES.HOME}>
            <Button>Về trang chủ</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}

export function ForbiddenPage() {
  return (
    <div className="min-h-screen bg-[#FAFAFA] flex items-center justify-center p-6">
      <div className="max-w-md w-full bg-white border border-[#E5E5E5] rounded-[12px] p-8 text-center">
        <p className="text-[13px] font-mono font-semibold text-[#D45656]">403</p>
        <h1 className="text-[20px] font-semibold text-[#0A0A0A] mt-2">Không đủ quyền truy cập</h1>
        <p className="text-[14px] text-[#5A5A5C] mt-2">
          Tài khoản hiện tại không có quyền truy cập khu vực này.
        </p>
        <div className="mt-6 flex justify-center">
          <Link to={ROUTES.HOME}>
            <Button>Quay lại</Button>
          </Link>
        </div>
      </div>
    </div>
  );
}
