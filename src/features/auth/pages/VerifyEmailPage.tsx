import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { LoginSubmitButton } from '@/features/auth/components/LoginSubmitButton';
import type { LoginSubmitPhase } from '@/features/auth/hooks/useLoginTransition';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { OtpInput, type OtpInputStatus } from '@/shared/components/ui/OtpInput';
import { validateEmail, validateOtp } from '@/shared/utils/validation';

export function VerifyEmailPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();

  const [email, setEmail] = useState(searchParams.get('email') ?? '');
  const [otp, setOtp] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; otp?: string }>({});
  const [otpStatus, setOtpStatus] = useState<OtpInputStatus>('idle');
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [buttonPhase, setButtonPhase] = useState<LoginSubmitPhase>('idle');
  const timersRef = useRef<number[]>([]);
  const verifyingCodeRef = useRef<string | null>(null);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  useEffect(() => clearTimers, [clearTimers]);

  const verifyCode = useCallback(
    async (code: string) => {
      if (buttonPhase !== 'idle' || verifyingCodeRef.current === code) return;

      setErrorMsg('');
      const errors: { email?: string; otp?: string } = {};
      const emailErr = validateEmail(email);
      const otpErr = validateOtp(code);
      if (emailErr) errors.email = emailErr;
      if (otpErr) errors.otp = otpErr;
      setFieldErrors(errors);
      if (Object.keys(errors).length > 0) {
        setOtpStatus('error');
        setOtpShakeKey((prev) => prev + 1);
        return;
      }

      verifyingCodeRef.current = code;
      setOtpStatus('verifying');
      setButtonPhase('loading');
      const startedAt = performance.now();

      try {
        await authService.verifyEmail(email, code);
        setOtpStatus('success');

        const spinRemaining = Math.max(0, 260 - (performance.now() - startedAt));
        clearTimers();

        const checkTimer = window.setTimeout(() => {
          setButtonPhase('checkmark');
        }, spinRemaining);

        const msgTimer = window.setTimeout(() => {
          setButtonPhase('message');
        }, spinRemaining + 380);

        const navTimer = window.setTimeout(() => {
          navigate(ROUTES.LOGIN, {
            replace: true,
            state: { message: 'Đăng ký thành công. Bạn có thể đăng nhập ngay.' },
          });
        }, spinRemaining + 380 + 900);

        timersRef.current = [checkTimer, msgTimer, navTimer];
      } catch (err) {
        setOtpStatus('error');
        setOtpShakeKey((prev) => prev + 1);
        setButtonPhase('idle');
        setErrorMsg(err instanceof Error ? err.message : 'Xác thực email thất bại.');
      }
    },
    [buttonPhase, clearTimers, email, navigate]
  );

  const handleOtpChange = (nextVal: string) => {
    setOtp(nextVal);
    if (verifyingCodeRef.current && verifyingCodeRef.current !== nextVal) {
      verifyingCodeRef.current = null;
    }
    if (otpStatus === 'error') {
      setOtpStatus('idle');
      setErrorMsg('');
      setFieldErrors((prev) => (prev.otp ? { ...prev, otp: undefined } : prev));
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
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
        <FormField
          label="Mã xác thực (OTP)"
          htmlFor="verify-otp"
          required
          error={fieldErrors.otp}
          hint="Tự động xác nhận ngay khi nhập đủ 6 chữ số."
        >
          <OtpInput
            id="verify-otp"
            value={otp}
            onChange={handleOtpChange}
            onComplete={(code) => void verifyCode(code)}
            status={otpStatus}
            shakeKey={otpShakeKey}
            autoFocusFirst={Boolean(email.trim())}
            error={Boolean(fieldErrors.otp)}
          />
        </FormField>
        <LoginSubmitButton
          phase={buttonPhase}
          disabled
          idleLabel="Tự động xác nhận khi nhập đủ 6 số"
          loadingLabel="Đang xác thực mã OTP..."
          successLabel="Đăng ký thành công!"
          className="pointer-events-none"
        />
      </form>
    </AuthLayout>
  );
}
