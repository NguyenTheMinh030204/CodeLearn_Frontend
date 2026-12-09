import { useEffect, useState, type FormEvent } from 'react';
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
import { HttpError } from '@/shared/api/http-client';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { validateEmail, validateLoginPassword } from '@/shared/utils/validation';

export function LoginPage() {
  const { login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { showToast } = useToast();
  const navState = (location.state as { message?: string; redirectTo?: string } | null) ?? null;

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});
  const [lockoutSeconds, setLockoutSeconds] = useState(0);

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

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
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

    setSubmitting(true);
    try {
      const user = await login({ email, password });
      clearLoginLockout(email);
      setLockoutSeconds(0);
      showToast('Đăng nhập thành công.', 'success');
      const fallback = user.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME;
      navigate(navState?.redirectTo || fallback, {
        replace: true,
      });
    } catch (err) {
      if (err instanceof HttpError && err.errorCode === 'TOO_MANY_LOGIN_ATTEMPTS') {
        const seconds = parseLockoutSecondsFromMessage(err.message);
        setLoginLockout(email, seconds);
        setLockoutSeconds(seconds);
      } else if (err instanceof HttpError && err.errorCode === 'RATE_LIMIT_EXCEEDED') {
        setLoginLockout(email, 60);
        setLockoutSeconds(60);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: 'Client' | 'Admin') => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const user = await loginDemo(role);
      showToast(`Đã đăng nhập với vai trò ${role}.`, 'success');
      const fallback = user.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME;
      navigate(navState?.redirectTo || fallback, {
        replace: true,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập.');
    } finally {
      setSubmitting(false);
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

        <Button type="submit" className="w-full" loading={submitting} disabled={lockoutSeconds > 0}>
          {lockoutSeconds > 0 ? `Thử lại sau ${formatLockoutCountdown(lockoutSeconds)}` : 'Đăng nhập'}
        </Button>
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
              disabled={submitting}
            >
              Học viên (Client)
            </Button>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => handleDemoLogin('Admin')}
              disabled={submitting}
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
