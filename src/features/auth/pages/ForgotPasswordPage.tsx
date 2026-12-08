import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { validateEmail } from '@/shared/utils/validation';

export function ForgotPasswordPage() {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [emailError, setEmailError] = useState<string | undefined>();

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const err = validateEmail(email);
    setEmailError(err);
    if (err) return;

    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(email);
      showToast(
        res.demoOtp
          ? `Mã đặt lại mật khẩu demo: ${res.demoOtp}`
          : 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.',
        'info'
      );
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
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMsg && (
          <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]">
            {errorMsg}
          </div>
        )}
        <FormField label="Email" htmlFor="forgot-email" required error={emailError}>
          <Input
            id="forgot-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={Boolean(emailError)}
            placeholder="ten.ban@example.com"
          />
        </FormField>
        <Button type="submit" className="w-full" loading={submitting}>
          Gửi mã xác nhận
        </Button>
      </form>
      <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9] text-center mt-5">
        <Link to={ROUTES.LOGIN} className="hover:underline text-[#6D28D9] dark:text-[#A855F7] font-medium">
          Quay lại đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
}
