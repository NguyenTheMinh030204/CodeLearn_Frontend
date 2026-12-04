import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSubmitting(true);
    try {
      await authService.resetPassword(email, otp, newPassword);
      showToast('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.', 'success');
      navigate(ROUTES.LOGIN, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đặt lại mật khẩu thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout
      title="Đặt lại mật khẩu"
      subtitle="Nhập mã xác nhận (mã demo: 654321) và mật khẩu mới."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {errorMsg && (
          <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#D45656]">
            {errorMsg}
          </div>
        )}
        <FormField label="Email" htmlFor="reset-email" required>
          <Input id="reset-email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </FormField>
        <FormField label="Mã xác nhận" htmlFor="reset-otp" required hint="Mã demo cục bộ: 654321">
          <Input id="reset-otp" value={otp} onChange={(e) => setOtp(e.target.value)} placeholder="654321" />
        </FormField>
        <FormField label="Mật khẩu mới" htmlFor="reset-pass" required>
          <PasswordInput
            id="reset-pass"
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Tối thiểu 6 ký tự"
          />
        </FormField>
        <Button type="submit" className="w-full" loading={submitting}>
          Cập nhật mật khẩu
        </Button>
      </form>
    </AuthLayout>
  );
}
