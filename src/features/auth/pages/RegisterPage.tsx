import { useState, type FormEvent } from 'react';
import { KeyRound, RefreshCw } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const { refreshUser } = useAuth();
  const { showToast } = useToast();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [pendingEmail, setPendingEmail] = useState('');
  const [demoOtp, setDemoOtp] = useState('123456');
  const [otp, setOtp] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});

  const validate = () => {
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = 'Vui lòng nhập họ và tên.';
    if (!email.trim()) errors.email = 'Vui lòng nhập địa chỉ email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Email không đúng định dạng.';
    if (!password) errors.password = 'Vui lòng nhập mật khẩu.';
    else if (password.length < 6) errors.password = 'Mật khẩu phải có ít nhất 6 ký tự.';
    if (confirmPassword !== password) errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const res = await authService.register({ fullName, email, password });
      setPendingEmail(res.pendingEmail);
      setDemoOtp(res.demoOtp);
      setStep('otp');
      showToast(`Đã gửi mã OTP xác thực đến ${res.pendingEmail}.`, 'info');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!otp.trim()) {
      setErrorMsg('Vui lòng nhập mã OTP xác thực.');
      return;
    }

    setSubmitting(true);
    try {
      const user = await authService.verifyEmail(pendingEmail, otp);
      refreshUser(user);
      showToast('Xác thực email & đăng ký thành công!', 'success');
      navigate(ROUTES.CLIENT.HOME, { replace: true });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mã OTP không chính xác.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = () => {
    showToast(`Đã gửi lại mã OTP (Demo: ${demoOtp}).`, 'info');
  };

  return (
    <AuthLayout
      title={step === 'form' ? 'Đăng ký tài khoản' : 'Xác thực mã OTP'}
      subtitle={
        step === 'form'
          ? 'Tạo tài khoản học viên để bắt đầu học và giải bài tập.'
          : `Nhập mã OTP 6 chữ số đã gửi tới ${pendingEmail}.`
      }
    >
      {step === 'form' ? (
        <form onSubmit={handleRegisterSubmit} className="space-y-4" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]"
            >
              {errorMsg}
            </div>
          )}

          <FormField label="Họ và tên" htmlFor="reg-name" required error={fieldErrors.fullName}>
            <Input
              id="reg-name"
              placeholder="Nguyễn Văn A"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              error={Boolean(fieldErrors.fullName)}
            />
          </FormField>

          <FormField label="Email" htmlFor="reg-email" required error={fieldErrors.email}>
            <Input
              id="reg-email"
              type="email"
              placeholder="ten.ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              error={Boolean(fieldErrors.email)}
            />
          </FormField>

          <FormField label="Mật khẩu" htmlFor="reg-pass" required error={fieldErrors.password}>
            <PasswordInput
              id="reg-pass"
              placeholder="Tối thiểu 6 ký tự"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              error={Boolean(fieldErrors.password)}
            />
          </FormField>

          <FormField
            label="Xác nhận mật khẩu"
            htmlFor="reg-confirm"
            required
            error={fieldErrors.confirmPassword}
          >
            <PasswordInput
              id="reg-confirm"
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={Boolean(fieldErrors.confirmPassword)}
            />
          </FormField>

          <Button type="submit" className="w-full" loading={submitting}>
            Đăng ký & nhận mã OTP
          </Button>

          <p className="text-[12px] text-[#64748B] text-center leading-relaxed">
            Bằng việc đăng ký, bạn đồng ý với{' '}
            <Link to={ROUTES.TERMS} className="text-[#6D28D9] dark:text-[#A855F7] hover:underline">
              Điều khoản sử dụng
            </Link>{' '}
            và{' '}
            <Link to={ROUTES.PRIVACY} className="text-[#6D28D9] dark:text-[#A855F7] hover:underline">
              Chính sách bảo mật dữ liệu học tập
            </Link>
            .
          </p>
        </form>
      ) : (
        <form onSubmit={handleOtpSubmit} className="space-y-4">
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]"
            >
              {errorMsg}
            </div>
          )}

          <div className="p-3.5 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1065]/50 dark:border-[#5B21B6] flex items-center justify-between gap-2 text-[13px]">
            <span className="text-[#4C1D95] dark:text-[#D8B4FE]">
              Mã OTP demo cục bộ: <strong className="font-mono text-[14px]">{demoOtp}</strong>
            </span>
            <Badge tone="info">Demo OTP</Badge>
          </div>

          <FormField label="Mã xác thực OTP" htmlFor="reg-otp" required>
            <Input
              id="reg-otp"
              value={otp}
              onChange={(e) => setOtp(e.target.value)}
              placeholder="Nhập 6 chữ số (VD: 123456)"
              leftAddon={<KeyRound className="h-4 w-4" />}
            />
          </FormField>

          <Button type="submit" className="w-full" loading={submitting}>
            Xác nhận OTP & hoàn tất đăng ký
          </Button>

          <div className="flex items-center justify-between text-[13px]">
            <button
              type="button"
              onClick={() => setStep('form')}
              className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
            >
              ← Sửa thông tin
            </button>
            <button
              type="button"
              onClick={handleResendOtp}
              className="inline-flex items-center gap-1 text-[#6D28D9] dark:text-[#A855F7] hover:underline"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>Gửi lại mã OTP</span>
            </button>
          </div>
        </form>
      )}

      <p className="text-[13px] text-[#64748B] text-center mt-5">
        Đã có tài khoản?{' '}
        <Link
          to={ROUTES.LOGIN}
          state={location.state}
          className="font-medium text-[#6D28D9] dark:text-[#A855F7] hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
}
