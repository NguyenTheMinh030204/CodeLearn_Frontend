import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim()) {
      setErrorMsg('Vui lòng nhập email tài khoản.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email);
      showToast(`Mã đặt lại mật khẩu demo: ${res.demoOtp}`, 'info');
      navigate(`${ROUTES.RESET_PASSWORD}?email=${encodeURIComponent(email.trim())}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Quên mật khẩu"
      subtitle="Nhập email đã đăng ký để nhận mã xác nhận đặt lại mật khẩu."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#D45656]">
            {errorMsg}
          </div>
        )}
        <FormField label="Email" htmlFor="forgot-email" required>
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="minh.nguyen@example.com"
          />
        </FormField>
        <Button type="submit" className="w-full" loading={submitting}>
          Gửi mã xác nhận
        </Button>
      </form>
      <p className="text-[13px] text-[#5A5A5C] text-center mt-5">
        <Link to={ROUTES.LOGIN} className="hover:underline text-[#0A0A0A]">
          Quay lại đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
}
