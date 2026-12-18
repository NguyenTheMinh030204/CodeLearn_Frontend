import { useEffect, useState, type FormEvent, type KeyboardEvent } from 'react';
import { Eye, EyeOff, Info, Lock, Mail } from 'lucide-react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import {
  clearLoginLockout,
  formatLockoutCountdown,
  getLoginLockoutRemainingSeconds,
  parseLockoutSecondsFromMessage,
  setLoginLockout,
} from '@/features/auth/utils/login-lockout';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { LoginSubmitButton } from '@/features/auth/components/LoginSubmitButton';
import { useLoginTransition } from '@/features/auth/hooks/useLoginTransition';
import { HttpError } from '@/shared/api/http-client';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { validateEmail, validateLoginPassword } from '@/shared/utils/validation';

export function LoginPage() {
  const { login, loginDemo, commitUser } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const navState = (location.state as { message?: string; redirectTo?: string } | null) ?? null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [lockoutSeconds, setLockoutSeconds] = useState(0);
  const { phase, isBusy, startSubmitting, completeSuccess, resetToIdle } =
    useLoginTransition(commitUser);

  useEffect(() => {
    setLockoutSeconds(getLoginLockoutRemainingSeconds(email));
  }, [email]);

  useEffect(() => {
    if (lockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockoutSeconds]);

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    const emailErr = validateEmail(email);
    const passErr = validateLoginPassword(password);
    if (emailErr) errors.email = emailErr;
    if (passErr) errors.password = passErr;
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const navigateAfterLogin = (userRole: string) => {
    const fallback = userRole === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME;
    navigate(navState?.redirectTo || fallback, {
      replace: true,
    });
  };

  const handleEmailKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    const emailErr = validateEmail(email);
    if (emailErr) {
      setFieldErrors((prev) => ({ ...prev, email: emailErr }));
      return;
    }
    setFieldErrors((prev) => (prev.email ? { ...prev, email: undefined } : prev));
    document.getElementById('login-password')?.focus();
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isBusy) return;
    setErrorMsg('');
    if (!validate()) return;

    const remaining = getLoginLockoutRemainingSeconds(email);
    if (remaining > 0) {
      setLockoutSeconds(remaining);
      setErrorMsg(
        `Bạn đã nhập sai mật khẩu quá nhiều lần. Vui lòng thử lại sau ${formatLockoutCountdown(remaining)}.`
      );
      return;
    }

    startSubmitting();
    try {
      const user = await login({ email, password }, { deferCommit: true });
      clearLoginLockout(email);
      setLockoutSeconds(0);
      completeSuccess(user, (authenticatedUser) => {
        navigateAfterLogin(authenticatedUser.role);
      });
    } catch (err) {
      resetToIdle();
      if (err instanceof HttpError && err.errorCode === 'TOO_MANY_LOGIN_ATTEMPTS') {
        const seconds = parseLockoutSecondsFromMessage(err.message);
        setLoginLockout(email, seconds);
        setLockoutSeconds(seconds);
      } else if (err instanceof HttpError && err.errorCode === 'RATE_LIMIT_EXCEEDED') {
        setLoginLockout(email, 60);
        setLockoutSeconds(60);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    }
  };

  const handleDemoLogin = async (role: 'Client' | 'Admin') => {
    if (isBusy) return;
    setErrorMsg('');
    startSubmitting();
    try {
      const user = await loginDemo(role, { deferCommit: true });
      completeSuccess(user, (authenticatedUser) => {
        navigateAfterLogin(authenticatedUser.role);
      });
    } catch (err) {
      resetToIdle();
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập.');
    }
  };

  return (
    <AuthLayout
      title="Đăng nhập CodeLearn"
      subtitle="Truy cập không gian học tập hoặc bảng điều khiển quản trị."
    >
      <form onSubmit={handleSubmit} className="space-y-4" noValidate>
        {navState?.message && !errorMsg && (
          <div className="p-3 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1F59] dark:border-[#4C1D95] flex items-start gap-2 text-[13px] text-[#4C1D95] dark:text-[#E9D5FF]">
            <Info className="h-4 w-4 text-[#6D28D9] dark:text-[#A855F7] shrink-0 mt-0.5" />
            <span>{navState.message}</span>
          </div>
        )}
        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#DC2626]"
          >
            {errorMsg}
          </div>
        )}

        <FormField label="Email" htmlFor="login-email" required error={fieldErrors.email}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="Email của bạn"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            onKeyDown={handleEmailKeyDown}
            error={Boolean(fieldErrors.email)}
            leftAddon={<Mail className="h-4 w-4 text-[#625B75]" />}
          />
        </FormField>

        <FormField label="Mật khẩu" htmlFor="login-password" required error={fieldErrors.password}>
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Nhập mật khẩu"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={Boolean(fieldErrors.password)}
            leftAddon={<Lock className="h-4 w-4 text-[#625B75]" />}
            rightAddon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="text-[#625B75] hover:text-[#171329] dark:text-[#B4ACC9] dark:hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="text-[13px] font-medium text-[#6D28D9] dark:text-[#A855F7] hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <LoginSubmitButton
          phase={phase}
          disabled={lockoutSeconds > 0}
          idleLabel={
            lockoutSeconds > 0 ? `Thử lại sau ${formatLockoutCountdown(lockoutSeconds)}` : 'Đăng nhập'
          }
        />
      </form>

      {env.useMock && (
        <div className="mt-5 pt-5 border-t border-[#E5E1EF] dark:border-[#362666] space-y-2.5">
          <p className="text-[12px] text-[#625B75] dark:text-[#B4ACC9] font-medium">
            Truy cập nhanh:
          </p>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleDemoLogin('Client')}
              disabled={isBusy}
            >
              Học viên (Client)
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDemoLogin('Admin')}
              disabled={isBusy}
            >
              Quản trị (Admin)
            </Button>
          </div>
        </div>
      )}

      <p className="text-[13px] text-[#625B75] dark:text-[#B4ACC9] text-center mt-5">
        Chưa có tài khoản?{' '}
        <Link
          to={ROUTES.REGISTER}
          state={navState?.redirectTo ? { redirectTo: navState.redirectTo } : undefined}
          className="font-semibold text-[#6D28D9] dark:text-[#A855F7] hover:underline"
        >
          Đăng ký ngay
        </Link>
      </p>
    </AuthLayout>
  );
}
