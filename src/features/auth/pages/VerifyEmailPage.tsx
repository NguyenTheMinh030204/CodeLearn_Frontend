import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [otp, setOtp] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!email.trim() || !otp.trim()) {
      setErrorMsg('Vui lòng nhập đầy đủ email và mã OTP.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await authService.verifyEmail(email, otp);
      refreshUser(user);
      showToast('Xác thực email thành công.', 'success');
      navigate(ROUTES.CLIENT.DASHBOARD, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Xác thực email thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Xác thực email"
      subtitle="Nhập mã OTP đã gửi đến email của bạn (mã demo cục bộ: 123456)."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]">
            {errorMsg}
          </div>
        )}
        <FormField label="Email" htmlFor="verify-email" required>
          <Input
            id="verify-email"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="ten.ban@example.com"
          />
        </FormField>
        <FormField label="Mã xác thực (OTP)" htmlFor="verify-otp" required hint="Trong chế độ demo, nhập 123456">
          <Input
            id="verify-otp"
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="123456"
          />
        </FormField>
        <Button type="submit" className="w-full" loading={submitting}>
          Xác nhận
        </Button>
      </form>
    </AuthLayout>
  );
}
