import { useCallback, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { CheckCircle2, RefreshCw } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { LoginSubmitButton } from '@/features/auth/components/LoginSubmitButton';
import type { LoginSubmitPhase } from '@/features/auth/hooks/useLoginTransition';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { authService } from '@/services';
import { HttpError } from '@/shared/api/http-client';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { OtpInput, type OtpInputStatus } from '@/shared/components/ui/OtpInput';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';
import { PasswordRulesChecklist } from '@/shared/components/ui/PasswordRulesChecklist';
import {
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validateOtp,
  validatePassword,
} from '@/shared/utils/validation';

export function RegisterPage() {
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as { redirectTo?: string } | null) ?? null;
  const { showToast } = useToast();

  const [step, setStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const [pendingEmail, setPendingEmail] = useState('');
  const [demoOtp, setDemoOtp] = useState('');
  const [otp, setOtp] = useState('');
  const [otpExpiresIn, setOtpExpiresIn] = useState(120);
  const [resendCooldown, setResendCooldown] = useState(0);

  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [touched, setTouched] = useState<Record<string, boolean>>({});
  const [otpStatus, setOtpStatus] = useState<OtpInputStatus>('idle');
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [otpButtonPhase, setOtpButtonPhase] = useState<LoginSubmitPhase>('idle');
  const otpTimersRef = useRef<number[]>([]);
  const verifyingCodeRef = useRef<string | null>(null);

  const clearOtpTimers = useCallback(() => {
    for (const id of otpTimersRef.current) {
      window.clearTimeout(id);
    }
    otpTimersRef.current = [];
  }, []);

  useEffect(() => clearOtpTimers, [clearOtpTimers]);

  useEffect(() => {
    if (step !== 'otp') return;
    if (resendCooldown <= 0 && otpExpiresIn <= 0) return;
    const timer = window.setInterval(() => {
      setResendCooldown((prev) => (prev <= 1 ? 0 : prev - 1));
      setOtpExpiresIn((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [step, resendCooldown, otpExpiresIn]);

  const markTouched = (field: string) => {
    setTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const handleEnterAdvance = (
    e: KeyboardEvent<HTMLInputElement>,
    field: 'fullName' | 'email' | 'password',
    isValid: boolean,
    nextInputId: string
  ) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    markTouched(field);
    if (isValid) {
      document.getElementById(nextInputId)?.focus();
    }
  };

  const liveFullNameError =
    touched.fullName || fieldErrors.fullName ? validateFullName(fullName) : undefined;
  const liveFullNameValid = fullName.trim().length > 0 && !validateFullName(fullName);

  const liveEmailError = touched.email || fieldErrors.email ? validateEmail(email) : undefined;
  const liveEmailValid = email.trim().length > 0 && !validateEmail(email);

  const livePasswordError =
    touched.password || fieldErrors.password ? validatePassword(password) : undefined;

  const liveConfirmError =
    touched.confirmPassword || confirmPassword.length > 0 || fieldErrors.confirmPassword
      ? validateConfirmPassword(password, confirmPassword)
      : undefined;
  const liveConfirmValid =
    confirmPassword.length > 0 && !validateConfirmPassword(password, confirmPassword);

  const validate = () => {
    setTouched({ fullName: true, email: true, password: true, confirmPassword: true });
    const errors: Record<string, string> = {};
    const nameErr = validateFullName(fullName);
    const emailErr = validateEmail(email);
    const passErr = validatePassword(password);
    const confirmErr = validateConfirmPassword(password, confirmPassword);
    if (nameErr) errors.fullName = nameErr;
    if (emailErr) errors.email = emailErr;
    if (passErr) errors.password = passErr;
    if (confirmErr) errors.confirmPassword = confirmErr;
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
      setOtpExpiresIn(120);
      setResendCooldown(60);
      setStep('otp');
      showToast(`Đã gửi mã OTP xác thực đến ${res.pendingEmail}.`, 'info');
    } catch (err) {
      if (err instanceof HttpError && err.errorCode === 'REGISTRATION_PENDING') {
        const normalized = email.trim().toLowerCase();
        setPendingEmail(normalized);
        setDemoOtp('');
        setStep('otp');
        showToast('Email này đang chờ xác thực OTP. Bạn có thể nhập mã hoặc bấm Gửi lại mã.', 'info');
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const verifyOtpCode = useCallback(
    async (code: string) => {
      if (otpButtonPhase !== 'idle' || verifyingCodeRef.current === code) return;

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
      setOtpButtonPhase('loading');
      const startedAt = performance.now();

      try {
        await authService.verifyEmail(pendingEmail, code);
        setOtpStatus('success');

        const spinRemaining = Math.max(0, 260 - (performance.now() - startedAt));
        clearOtpTimers();

        const checkTimer = window.setTimeout(() => {
          setOtpButtonPhase('checkmark');
        }, spinRemaining);

        const msgTimer = window.setTimeout(() => {
          setOtpButtonPhase('message');
        }, spinRemaining + 380);

        const navTimer = window.setTimeout(() => {
          navigate(ROUTES.LOGIN, {
            replace: true,
            state: {
              message: 'Đăng ký tài khoản thành công. Vui lòng đăng nhập để tiếp tục.',
              ...(navState?.redirectTo ? { redirectTo: navState.redirectTo } : {}),
            },
          });
        }, spinRemaining + 380 + 900);

        otpTimersRef.current = [checkTimer, msgTimer, navTimer];
      } catch (err) {
        setOtpStatus('error');
        setOtpShakeKey((prev) => prev + 1);
        setOtpButtonPhase('idle');
        setErrorMsg(err instanceof Error ? err.message : 'Mã OTP không chính xác.');
      }
    },
    [clearOtpTimers, navState?.redirectTo, navigate, otpButtonPhase, pendingEmail]
  );

  const handleOtpChange = (nextVal: string) => {
    setOtp(nextVal);
    if (verifyingCodeRef.current && verifyingCodeRef.current !== nextVal) {
      verifyingCodeRef.current = null;
    }
    if (otpStatus === 'error') {
      setOtpStatus('idle');
      setErrorMsg('');
      setFieldErrors((prev) => {
        if (!prev.otp) return prev;
        const copy = { ...prev };
        delete copy.otp;
        return copy;
      });
    }
  };

  const handleOtpSubmit = (e: FormEvent) => {
    e.preventDefault();
  };

  const handleResendOtp = async () => {
    if (resendCooldown > 0 || resending) return;
    setErrorMsg('');
    setResending(true);
    try {
      const res = await authService.resendOtp(pendingEmail);
      if (res.demoOtp) {
        setDemoOtp(res.demoOtp);
      }
      setOtp('');
      verifyingCodeRef.current = null;
      setOtpStatus('idle');
      setOtpButtonPhase('idle');
      setOtpExpiresIn(120);
      setResendCooldown(60);
      showToast('Đã gửi lại mã OTP mới tới email của bạn.', 'info');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi lại mã OTP.');
    } finally {
      setResending(false);
    }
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
        <form
          key="register-form"
          onSubmit={handleRegisterSubmit}
          className="space-y-4 animate-page-in"
          autoComplete="off"
          noValidate
        >
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]"
            >
              {errorMsg}
            </div>
          )}

          <FormField
            label="Họ và tên"
            htmlFor="reg-name"
            required
            error={liveFullNameError}
            success={liveFullNameValid ? 'Họ và tên hợp lệ' : undefined}
            hint="Từ 2–100 ký tự, chỉ gồm chữ cái và khoảng trắng."
          >
            <Input
              id="reg-name"
              name="fullName"
              autoComplete="off"
              placeholder="Nguyễn Văn A"
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              onBlur={() => markTouched('fullName')}
              onKeyDown={(e) => handleEnterAdvance(e, 'fullName', liveFullNameValid, 'reg-email')}
              error={Boolean(liveFullNameError)}
              rightAddon={
                liveFullNameValid ? (
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                ) : undefined
              }
            />
          </FormField>

          <FormField
            label="Email"
            htmlFor="reg-email"
            required
            error={liveEmailError}
            success={liveEmailValid ? 'Email hợp lệ' : undefined}
          >
            <Input
              id="reg-email"
              name="registerEmail"
              type="email"
              autoComplete="off"
              placeholder="ten.ban@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              onBlur={() => markTouched('email')}
              onKeyDown={(e) => handleEnterAdvance(e, 'email', liveEmailValid, 'reg-pass')}
              error={Boolean(liveEmailError)}
              rightAddon={
                liveEmailValid ? (
                  <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                ) : undefined
              }
            />
          </FormField>

          <FormField label="Mật khẩu" htmlFor="reg-pass" required error={livePasswordError}>
            <PasswordInput
              id="reg-pass"
              name="newPassword"
              autoComplete="new-password"
              placeholder="Tối thiểu 8 ký tự (chữ hoa, chữ thường, số)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              onBlur={() => markTouched('password')}
              onKeyDown={(e) =>
                handleEnterAdvance(
                  e,
                  'password',
                  password.length > 0 && !validatePassword(password),
                  'reg-confirm'
                )
              }
              error={Boolean(livePasswordError)}
            />
            <PasswordRulesChecklist password={password} />
          </FormField>

          <FormField
            label="Xác nhận mật khẩu"
            htmlFor="reg-confirm"
            required
            error={liveConfirmError}
            success={liveConfirmValid ? 'Mật khẩu xác nhận khớp' : undefined}
          >
            <PasswordInput
              id="reg-confirm"
              name="confirmPassword"
              autoComplete="new-password"
              placeholder="Nhập lại mật khẩu"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              onBlur={() => markTouched('confirmPassword')}
              error={Boolean(liveConfirmError)}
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
        <form key="register-otp" onSubmit={handleOtpSubmit} className="space-y-4 animate-page-in" noValidate>
          {errorMsg && (
            <div
              role="alert"
              className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]"
            >
              {errorMsg}
            </div>
          )}

          {demoOtp && (
            <div className="p-3.5 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1065]/50 dark:border-[#5B21B6] flex items-center justify-between gap-2 text-[13px]">
              <span className="text-[#4C1D95] dark:text-[#D8B4FE]">
                Mã OTP demo cục bộ: <strong className="text-[14px]">{demoOtp}</strong>
              </span>
              <Badge tone="info">Demo OTP</Badge>
            </div>
          )}

          <FormField
            label="Mã xác thực OTP"
            htmlFor="reg-otp"
            required
            error={fieldErrors.otp}
            hint={
              otpExpiresIn > 0
                ? `Mã OTP có hiệu lực trong ${String(Math.floor(otpExpiresIn / 60)).padStart(2, '0')}:${String(otpExpiresIn % 60).padStart(2, '0')} · Tự động xác nhận khi nhập đủ 6 số`
                : 'Mã OTP đã hết hạn. Vui lòng bấm gửi lại mã mới.'
            }
          >
            <OtpInput
              id="reg-otp"
              value={otp}
              onChange={handleOtpChange}
              onComplete={(code) => void verifyOtpCode(code)}
              status={otpStatus}
              shakeKey={otpShakeKey}
              autoFocusFirst
              error={Boolean(fieldErrors.otp)}
            />
          </FormField>

          <LoginSubmitButton
            phase={otpButtonPhase}
            disabled
            idleLabel="Tự động xác nhận khi nhập đủ 6 số"
            loadingLabel="Đang xác thực mã OTP..."
            successLabel="Đăng ký thành công!"
            className="pointer-events-none"
          />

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
      )}

      <p className="text-[13px] text-[#64748B] text-center mt-5">
        Đã có tài khoản?{' '}
        <Link
          to={ROUTES.LOGIN}
          state={navState?.redirectTo ? { redirectTo: navState.redirectTo } : undefined}
          className="font-medium text-[#6D28D9] dark:text-[#A855F7] hover:underline"
        >
          Đăng nhập
        </Link>
      </p>
    </AuthLayout>
  );
}
