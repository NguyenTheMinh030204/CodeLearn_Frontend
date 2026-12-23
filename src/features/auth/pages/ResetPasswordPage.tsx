import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { RefreshCw } from 'lucide-react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { clearLoginLockout } from '@/features/auth/utils/login-lockout';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { OtpInput, type OtpInputStatus } from '@/shared/components/ui/OtpInput';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';
import { PasswordRulesChecklist } from '@/shared/components/ui/PasswordRulesChecklist';
import {
  validateConfirmPassword,
  validateOtp,
  validatePassword,
} from '@/shared/utils/validation';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const email = (searchParams.get('email') ?? '').trim();
  const [step, setStep] = useState<'otp' | 'password'>('otp');
  const [otp, setOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [otpExpiresIn, setOtpExpiresIn] = useState(120);
  const [resendCooldown, setResendCooldown] = useState(60);
  const [resending, setResending] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [otpStatus, setOtpStatus] = useState<OtpInputStatus>('idle');
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const verifyingCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (!email) {
      navigate(ROUTES.FORGOT_PASSWORD, { replace: true });
    }
  }, [email, navigate]);

  useEffect(() => {
    if (step !== 'otp') return;
    if (otpExpiresIn <= 0 && resendCooldown <= 0) return;

    const timer = window.setInterval(() => {
      setOtpExpiresIn((prev) => (prev <= 1 ? 0 : prev - 1));
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, otpExpiresIn, resendCooldown]);

  const verifyOtpCode = useCallback(
    async (code: string) => {
      if (submitting || otpExpiresIn <= 0 || verifyingCodeRef.current === code) return;

      setErrorMsg('');
      const otpErr = validateOtp(code);
      if (otpErr) {
        setFieldErrors({ otp: otpErr });
        setOtpStatus('error');
        setOtpShakeKey((prev) => prev + 1);
        return;
      }
      setFieldErrors({});

      verifyingCodeRef.current = code;
      setOtpStatus('verifying');
      setSubmitting(true);
      try {
        await authService.verifyResetOtp(email, code);
        setOtpStatus('success');
        setStep('password');
      } catch (err) {
        setOtpStatus('error');
        setOtpShakeKey((prev) => prev + 1);
        setErrorMsg(err instanceof Error ? err.message : 'Mã OTP không chính xác.');
      } finally {
        setSubmitting(false);
      }
    },
    [email, otpExpiresIn, submitting]
  );

  if (!email) return null;

  const formatCountdown = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const handleOtpChange = (nextVal: string) => {
    setOtp(nextVal);
    if (verifyingCodeRef.current && verifyingCodeRef.current !== nextVal) {
      verifyingCodeRef.current = null;
    }
    if (otpStatus === 'error') {
      setOtpStatus('idle');
      setErrorMsg('');
      setFieldErrors((prev) => (prev.otp ? { ...prev, otp: undefined as unknown as string } : prev));
    }
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setErrorMsg('');
    setResending(true);
    try {
      const res = await authService.requestPasswordReset(email);
      setOtp('');
      setOtpStatus('idle');
      verifyingCodeRef.current = null;
      setOtpExpiresIn(120);
      setResendCooldown(60);
      showToast(
        res.demoOtp
          ? `Mã OTP mới (demo): ${res.demoOtp}`
          : 'Đã gửi lại mã OTP mới tới email của bạn.',
        'info'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi lại mã OTP.');
    } finally {
      setResending(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    await verifyOtpCode(otp);
  };

  const handleResetPassword = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');

    const errors: Record<string, string> = {};
    const passErr = validatePassword(newPassword, 'Mật khẩu mới');
    const confirmErr = validateConfirmPassword(newPassword, confirmPassword);
    if (passErr) errors.newPassword = passErr;
    if (confirmErr) errors.confirmPassword = confirmErr;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      await authService.resetPassword(email, otp, newPassword);
      clearLoginLockout(email);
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
      title={step === 'otp' ? 'Xác nhận mã OTP' : 'Đặt lại mật khẩu mới'}
      subtitle={
        step === 'otp'
          ? `Nhập mã OTP 6 chữ số đã gửi tới ${email}.`
          : `Tạo mật khẩu mới cho tài khoản ${email}.`
      }
    >
      {step === 'otp' ? (
        <form key="reset-otp-step" onSubmit={handleVerifyOtp} className="space-y-4 animate-page-in" noValidate>
          {errorMsg && (
            <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]">
              {errorMsg}
            </div>
          )}
          <FormField
            label="Mã xác nhận (OTP)"
            htmlFor="reset-otp"
            required
            error={fieldErrors.otp}
            hint={
              otpExpiresIn > 0
                ? `Mã OTP có hiệu lực trong ${formatCountdown(otpExpiresIn)}`
                : 'Mã OTP đã hết hạn. Vui lòng bấm gửi lại mã mới.'
            }
          >
            <OtpInput
              id="reset-otp"
              value={otp}
              onChange={handleOtpChange}
              onComplete={(code) => void verifyOtpCode(code)}
              status={otpStatus}
              shakeKey={otpShakeKey}
              autoFocusFirst
              disabled={otpExpiresIn <= 0}
              error={Boolean(fieldErrors.otp)}
            />
          </FormField>
          <Button type="submit" className="w-full" loading={submitting} disabled={otpExpiresIn <= 0}>
            {submitting ? 'Đang xác nhận mã OTP...' : 'Xác nhận mã OTP'}
          </Button>
          <div className="flex items-center justify-between text-[13px]">
            <Link
              to={ROUTES.FORGOT_PASSWORD}
              className="text-[#625B75] dark:text-[#B4ACC9] hover:text-[#6D28D9] dark:hover:text-[#A855F7] hover:underline"
            >
              ← Nhập lại email khác
            </Link>
            <button
              type="button"
              onClick={handleResendOtp}
              disabled={resendCooldown > 0 || resending}
              className="inline-flex items-center gap-1 text-[#6D28D9] dark:text-[#A855F7] hover:underline disabled:opacity-50 disabled:no-underline"
            >
              <RefreshCw className="h-3.5 w-3.5" />
              <span>
                {resendCooldown > 0 ? `Gửi lại sau ${resendCooldown}s` : 'Gửi lại mã OTP'}
              </span>
            </button>
          </div>
        </form>
      ) : (
        <form key="reset-pass-step" onSubmit={handleResetPassword} className="space-y-4 animate-page-in" noValidate>
          {errorMsg && (
            <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]">
              {errorMsg}
            </div>
          )}
          <FormField label="Mật khẩu mới" htmlFor="reset-pass" required error={fieldErrors.newPassword}>
            <PasswordInput
              id="reset-pass"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={Boolean(fieldErrors.newPassword)}
              placeholder="Tối thiểu 8 ký tự (chữ hoa, chữ thường, số)"
            />
            <PasswordRulesChecklist password={newPassword} />
          </FormField>
          <FormField
            label="Xác nhận mật khẩu mới"
            htmlFor="reset-confirm"
            required
            error={
              confirmPassword.length > 0 || fieldErrors.confirmPassword
                ? validateConfirmPassword(newPassword, confirmPassword)
                : undefined
            }
            success={
              confirmPassword.length > 0 && !validateConfirmPassword(newPassword, confirmPassword)
                ? 'Mật khẩu xác nhận khớp'
                : undefined
            }
          >
            <PasswordInput
              id="reset-confirm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={Boolean(fieldErrors.confirmPassword)}
              placeholder="Nhập lại mật khẩu mới"
            />
          </FormField>
          <Button type="submit" className="w-full" loading={submitting}>
            Cập nhật mật khẩu
          </Button>
        </form>
      )}
    </AuthLayout>
  );
}
