import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { OtpInput } from '@/shared/components/ui/OtpInput';
import { validateEmail, validateOtp } from '@/shared/utils/validation';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; otp?: string }>({});

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: { email?: string; otp?: string } = {};
    const emailErr = validateEmail(email);
    const otpErr = validateOtp(otp);
    if (emailErr) errors.email = emailErr;
    if (otpErr) errors.otp = otpErr;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await authService.verifyEmail(email, otp);
      showToast('Xác thực email thành công. Vui lòng đăng nhập.', 'success');
      navigate(ROUTES.LOGIN, {
        replace: true,
        state: { message: 'Tài khoản đã được kích hoạt. Bạn có thể đăng nhập ngay.' },
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xác thực email thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Xác thực email"
      subtitle="Nhập email và mã OTP 6 chữ số đã gửi đến hộp thư của bạn."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {errorMsg && (
          <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]">
            {errorMsg}
          </div>
        )}
        <FormField label="Email" htmlFor="verify-email" required error={fieldErrors.email}>
          <Input
            id="verify-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={Boolean(fieldErrors.email)}
            placeholder="ten.ban@example.com"
          />
        </FormField>
        <FormField label="Mã xác thực (OTP)" htmlFor="verify-otp" required error={fieldErrors.otp}>
          <OtpInput
            id="verify-otp"
            value={otp}
            onChange={setOtp}
            error={Boolean(fieldErrors.otp)}
          />
        </FormField>
        <Button type="submit" className="w-full" loading={submitting}>
          Xác nhận
        </Button>
      </form>
    </AuthLayout>
  );
}
