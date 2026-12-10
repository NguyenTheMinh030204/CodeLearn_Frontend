import { useEffect, useState, type FormEvent } from 'react';
import { CheckCircle2, Info, KeyRound, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { LoginSubmitButton } from '@/features/auth/components/LoginSubmitButton';
import { useLoginTransition } from '@/features/auth/hooks/useLoginTransition';
import {
  clearLoginLockout,
  formatLockoutCountdown,
  getLoginLockoutRemainingSeconds,
  parseLockoutSecondsFromMessage,
  setLoginLockout,
} from '@/features/auth/utils/login-lockout';
import { authService } from '@/services';
import { HttpError } from '@/shared/api/http-client';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { OtpInput } from '@/shared/components/ui/OtpInput';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';
import { PasswordRulesChecklist } from '@/shared/components/ui/PasswordRulesChecklist';
import { cn } from '@/shared/utils/cn';
import {
  validateConfirmPassword,
  validateEmail,
  validateFullName,
  validateLoginPassword,
  validateOtp,
  validatePassword,
} from '@/shared/utils/validation';

export function AuthModal() {
  const {
    authModalMode,
    authModalMessage,
    authModalRedirectTo,
    openAuthModal,
    closeAuthModal,
    login,
    loginDemo,
    commitUser,
  } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Shared modal state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const {
    phase: loginPhase,
    isBusy: isLoginBusy,
    startSubmitting: startLoginSubmitting,
    completeSuccess: completeLoginSuccess,
    resetToIdle: resetLoginTransition,
  } = useLoginTransition(commitUser);

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginErrors, setLoginErrors] = useState<{ email?: string; password?: string }>({});
  const [loginLockoutSeconds, setLoginLockoutSeconds] = useState(0);

  // Register state
  const [regStep, setRegStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [regTouched, setRegTouched] = useState<Record<string, boolean>>({});
  const [pendingEmail, setPendingEmail] = useState('');
  const [demoOtp, setDemoOtp] = useState('123456');
  const [otp, setOtp] = useState('');
  const [regOtpError, setRegOtpError] = useState<string | undefined>();

  // Forgot / Reset password state
  const [forgotStep, setForgotStep] = useState<'email' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotDemoOtp, setForgotDemoOtp] = useState('654321');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [forgotErrors, setForgotErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    setErrorMsg('');
    setLoginErrors({});
    setRegErrors({});
    setRegTouched({});
    setRegOtpError(undefined);
    setForgotErrors({});
    if (authModalMode !== 'login') {
      resetLoginTransition();
    }
    if (authModalMode === 'register') {
      setRegStep('form');
    }
    if (authModalMode === 'forgot') {
      setForgotStep('email');
      setForgotOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
    }
  }, [authModalMode, resetLoginTransition]);

  useEffect(() => {
    setLoginLockoutSeconds(getLoginLockoutRemainingSeconds(loginEmail));
  }, [loginEmail, authModalMode]);

  useEffect(() => {
    if (loginLockoutSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setLoginLockoutSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [loginLockoutSeconds]);

  if (!authModalMode) return null;

  const isLogin = authModalMode === 'login';
  const isRegister = authModalMode === 'register';
  const isForgot = authModalMode === 'forgot';

  const markRegTouched = (field: string) => {
    setRegTouched((prev) => (prev[field] ? prev : { ...prev, [field]: true }));
  };

  const liveRegNameError =
    regTouched.fullName || regErrors.fullName ? validateFullName(fullName) : undefined;
  const liveRegNameValid = fullName.trim().length > 0 && !validateFullName(fullName);
  const liveRegEmailError =
    regTouched.email || regErrors.email ? validateEmail(regEmail) : undefined;
  const liveRegEmailValid = regEmail.trim().length > 0 && !validateEmail(regEmail);
  const liveRegPassError =
    regTouched.password || regErrors.password ? validatePassword(regPassword) : undefined;
  const liveRegConfirmError =
    regTouched.confirmPassword || confirmPassword.length > 0 || regErrors.confirmPassword
      ? validateConfirmPassword(regPassword, confirmPassword)
      : undefined;
  const liveRegConfirmValid =
    confirmPassword.length > 0 && !validateConfirmPassword(regPassword, confirmPassword);

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (isLoginBusy) return;
    setErrorMsg('');
    const errors: { email?: string; password?: string } = {};
    const emailErr = validateEmail(loginEmail);
    const passErr = validateLoginPassword(loginPassword);
    if (emailErr) errors.email = emailErr;
    if (passErr) errors.password = passErr;
    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    const remaining = getLoginLockoutRemainingSeconds(loginEmail);
    if (remaining > 0) {
      setLoginLockoutSeconds(remaining);
      setErrorMsg(
        `Bạn đã nhập sai mật khẩu quá nhiều lần. Vui lòng thử lại sau ${formatLockoutCountdown(remaining)}.`
      );
      return;
    }

    startLoginSubmitting();
    try {
      const loggedIn = await login(
        { email: loginEmail, password: loginPassword },
        { deferCommit: true }
      );
      clearLoginLockout(loginEmail);
      setLoginLockoutSeconds(0);
      const nextTarget =
        loggedIn.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : authModalRedirectTo;
      completeLoginSuccess(loggedIn, () => {
        closeAuthModal();
        if (nextTarget) {
          navigate(nextTarget, { replace: true });
        }
      });
    } catch (err) {
      resetLoginTransition();
      if (err instanceof HttpError && err.errorCode === 'TOO_MANY_LOGIN_ATTEMPTS') {
        const seconds = parseLockoutSecondsFromMessage(err.message);
        setLoginLockout(loginEmail, seconds);
        setLoginLockoutSeconds(seconds);
      } else if (err instanceof HttpError && err.errorCode === 'RATE_LIMIT_EXCEEDED') {
        setLoginLockout(loginEmail, 60);
        setLoginLockoutSeconds(60);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    }
  };

  const handleDemoLogin = async (role: 'Client' | 'Admin') => {
    if (isLoginBusy) return;
    setErrorMsg('');
    startLoginSubmitting();
    try {
      const loggedIn = await loginDemo(role, { deferCommit: true });
      const nextTarget =
        loggedIn.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : authModalRedirectTo;
      completeLoginSuccess(loggedIn, () => {
        closeAuthModal();
        if (nextTarget) {
          navigate(nextTarget, { replace: true });
        }
      });
    } catch (err) {
      resetLoginTransition();
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập.');
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: Record<string, string> = {};
    const nameErr = validateFullName(fullName);
    const emailErr = validateEmail(regEmail);
    const passErr = validatePassword(regPassword);
    const confirmErr = validateConfirmPassword(regPassword, confirmPassword);
    if (nameErr) errors.fullName = nameErr;
    if (emailErr) errors.email = emailErr;
    if (passErr) errors.password = passErr;
    if (confirmErr) errors.confirmPassword = confirmErr;
    setRegErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const res = await authService.register({
        fullName,
        email: regEmail,
        password: regPassword,
      });
      setPendingEmail(res.pendingEmail);
      setDemoOtp(res.demoOtp);
      setRegStep('otp');
      showToast(`Đã gửi mã OTP xác thực đến ${res.pendingEmail}.`, 'info');
    } catch (err) {
      if (err instanceof HttpError && err.errorCode === 'REGISTRATION_PENDING') {
        setPendingEmail(regEmail.trim().toLowerCase());
        setDemoOtp('');
        setRegStep('otp');
        showToast('Email này đang chờ xác thực OTP. Bạn có thể nhập mã hoặc bấm Gửi lại mã.', 'info');
        return;
      }
      setErrorMsg(err instanceof Error ? err.message : 'Đăng ký thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleOtpSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const otpErr = validateOtp(otp);
    setRegOtpError(otpErr);
    if (otpErr) return;

    setSubmitting(true);
    try {
      await authService.verifyEmail(pendingEmail, otp);
      showToast('Xác thực email & đăng ký thành công! Vui lòng đăng nhập.', 'success');
      setLoginEmail(pendingEmail);
      setLoginPassword('');
      setRegPassword('');
      setConfirmPassword('');
      setOtp('');
      setRegStep('form');
      openAuthModal('login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mã OTP không chính xác.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const emailErr = validateEmail(forgotEmail);
    if (emailErr) {
      setForgotErrors({ email: emailErr });
      return;
    }
    setForgotErrors({});
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(forgotEmail.trim());
      setForgotDemoOtp(res.demoOtp);
      setForgotStep('reset');
      showToast(
        res.demoOtp
          ? `Mã xác nhận đã gửi: ${res.demoOtp}`
          : 'Nếu email tồn tại, mã OTP đặt lại mật khẩu đã được gửi.',
        'info'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: Record<string, string> = {};
    const otpErr = validateOtp(forgotOtp);
    const passErr = validatePassword(newPassword, 'Mật khẩu mới');
    const confirmErr = validateConfirmPassword(newPassword, confirmNewPassword);
    if (otpErr) errors.otp = otpErr;
    if (passErr) errors.newPassword = passErr;
    if (confirmErr) errors.confirmPassword = confirmErr;
    setForgotErrors(errors);
    if (Object.keys(errors).length > 0) return;
    setSubmitting(true);
    try {
      await authService.resetPassword(forgotEmail.trim(), forgotOtp.trim(), newPassword);
      clearLoginLockout(forgotEmail);
      showToast('Đặt lại mật khẩu thành công. Vui lòng đăng nhập lại.', 'success');
      setLoginEmail(forgotEmail.trim());
      setLoginPassword('');
      openAuthModal('login');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đặt lại mật khẩu thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const modalTitle = isLogin
    ? 'Đăng nhập CodeLearn'
    : isRegister
      ? regStep === 'form'
        ? 'Đăng ký tài khoản'
        : 'Xác thực mã OTP'
      : forgotStep === 'email'
        ? 'Quên mật khẩu'
        : 'Đặt lại mật khẩu';

  return (
    <Modal open={Boolean(authModalMode)} onClose={closeAuthModal} title={modalTitle} size="md">
      <div className="space-y-5">
        {/* Header + Brand */}
        <div className="flex flex-col items-center text-center space-y-2">
          <BrandLogo size="md" />
          <p className="text-[13px] text-[#64748B] dark:text-[#94A3B8]">
            {isLogin
              ? 'Đăng nhập để đăng ký khóa học, lưu tiến độ và nộp bài.'
              : isRegister
                ? regStep === 'form'
                  ? 'Tạo tài khoản học viên để bắt đầu học và thực hành.'
                  : `Nhập mã OTP 6 chữ số đã gửi tới ${pendingEmail}.`
                : forgotStep === 'email'
                  ? 'Nhập email đã đăng ký để nhận mã xác nhận đặt lại mật khẩu.'
                  : `Nhập mã xác nhận đã gửi tới ${forgotEmail} và mật khẩu mới.`}
          </p>
        </div>

        {/* Reason Notice when triggered from protected action */}
        {authModalMessage && (
          <div
            role="status"
            className="p-3 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1F59]/70 dark:border-[#5B21B6] flex items-start gap-2.5 text-[13px] text-[#4C1D95] dark:text-[#D8B4FE]"
          >
            <Info className="h-4 w-4 text-[#6D28D9] dark:text-[#A855F7] shrink-0 mt-0.5" />
            <span>{authModalMessage}</span>
          </div>
        )}

        {/* Mode Tabs (Login / Register) */}
        {!isForgot && (
          <div className="grid grid-cols-2 p-1 rounded-[8px] bg-[#F1F5F9] dark:bg-[#1E293B]">
            <button
              type="button"
              disabled={isLoginBusy}
              onClick={() => openAuthModal('login')}
              className={cn(
                'py-2 text-[13.5px] font-semibold rounded-[6px] transition-colors',
                isLogin
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8]'
              )}
            >
              Đăng nhập
            </button>
            <button
              type="button"
              disabled={isLoginBusy}
              onClick={() => openAuthModal('register')}
              className={cn(
                'py-2 text-[13.5px] font-semibold rounded-[6px] transition-colors',
                isRegister
                  ? 'bg-white dark:bg-[#0F172A] text-[#0F172A] dark:text-white shadow-xs'
                  : 'text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8]'
              )}
            >
              Đăng ký
            </button>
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

        {isLogin ? (
          <form onSubmit={handleLoginSubmit} className="space-y-4" noValidate>
            <FormField label="Email" htmlFor="modal-login-email" required error={loginErrors.email}>
              <Input
                id="modal-login-email"
                type="email"
                autoComplete="email"
                placeholder="minh.nguyen@example.com"
                value={loginEmail}
                onChange={(e) => setLoginEmail(e.target.value)}
                error={Boolean(loginErrors.email)}
              />
            </FormField>

            <FormField
              label="Mật khẩu"
              htmlFor="modal-login-password"
              required
              error={loginErrors.password}
            >
              <PasswordInput
                id="modal-login-password"
                autoComplete="current-password"
                placeholder="••••••••"
                value={loginPassword}
                onChange={(e) => setLoginPassword(e.target.value)}
                error={Boolean(loginErrors.password)}
              />
            </FormField>

            <div className="flex items-center justify-end text-[13px]">
              <button
                type="button"
                onClick={() => {
                  setForgotEmail(loginEmail);
                  openAuthModal('forgot');
                }}
                className="text-[#6D28D9] dark:text-[#A855F7] hover:underline font-medium"
              >
                Quên mật khẩu?
              </button>
            </div>

            <LoginSubmitButton
              phase={loginPhase}
              disabled={loginLockoutSeconds > 0}
              idleLabel={
                loginLockoutSeconds > 0
                  ? `Thử lại sau ${formatLockoutCountdown(loginLockoutSeconds)}`
                  : 'Đăng nhập'
              }
            />

            {env.useMock && (
              <div className="pt-3 border-t border-[#E2E8F0] dark:border-[#1E293B] space-y-2.5">
                <p className="text-[12px] text-[#64748B] text-center">
                  Hoặc truy cập nhanh
                </p>
                <div className="grid grid-cols-2 gap-2.5">
                  <Button
                    type="button"
                    variant="secondary"
                    size="sm"
                    onClick={() => handleDemoLogin('Client')}
                    disabled={isLoginBusy}
                  >
                    Học viên
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDemoLogin('Admin')}
                    disabled={isLoginBusy}
                  >
                    Quản trị
                  </Button>
                </div>
              </div>
            )}
          </form>
        ) : isForgot ? (
          forgotStep === 'email' ? (
            <form onSubmit={handleForgotEmailSubmit} className="space-y-4" noValidate>
              <FormField label="Email" htmlFor="modal-forgot-email" required error={forgotErrors.email}>
                <Input
                  id="modal-forgot-email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
                  error={Boolean(forgotErrors.email)}
                  placeholder="minh.nguyen@example.com"
                />
              </FormField>
              <Button type="submit" className="w-full" loading={submitting}>
                Gửi mã xác nhận
              </Button>
              <div className="text-center">
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="text-[13px] text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                >
                  ← Quay lại đăng nhập
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4" noValidate>
              <div className="p-3.5 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1F59]/70 dark:border-[#5B21B6] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12.5px] text-[#1E3A8A] dark:text-[#93C5FD]">
                  <KeyRound className="h-4 w-4 text-[#6D28D9] dark:text-[#A855F7] shrink-0" />
                  <span>Mã xác nhận:</span>
                </div>
                <Badge tone="brand" className="font-mono text-[13px] tracking-widest">
                  {forgotDemoOtp}
                </Badge>
              </div>

              <FormField label="Mã xác nhận" htmlFor="modal-reset-otp" required error={forgotErrors.otp}>
                <OtpInput
                  id="modal-reset-otp"
                  value={forgotOtp}
                  onChange={setForgotOtp}
                  error={Boolean(forgotErrors.otp)}
                />
              </FormField>

              <FormField label="Mật khẩu mới" htmlFor="modal-reset-pass" required error={forgotErrors.newPassword}>
                <PasswordInput
                  id="modal-reset-pass"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  error={Boolean(forgotErrors.newPassword)}
                  placeholder="Tối thiểu 8 ký tự (chữ hoa, chữ thường, số)"
                />
                <PasswordRulesChecklist password={newPassword} />
              </FormField>

              <FormField
                label="Xác nhận mật khẩu mới"
                htmlFor="modal-reset-confirm"
                required
                error={
                  confirmNewPassword.length > 0 || forgotErrors.confirmPassword
                    ? validateConfirmPassword(newPassword, confirmNewPassword)
                    : undefined
                }
                success={
                  confirmNewPassword.length > 0 &&
                  !validateConfirmPassword(newPassword, confirmNewPassword)
                    ? 'Mật khẩu xác nhận khớp'
                    : undefined
                }
              >
                <PasswordInput
                  id="modal-reset-confirm"
                  value={confirmNewPassword}
                  onChange={(e) => setConfirmNewPassword(e.target.value)}
                  error={Boolean(forgotErrors.confirmPassword)}
                  placeholder="Nhập lại mật khẩu mới"
                />
              </FormField>

              <Button type="submit" className="w-full" loading={submitting}>
                Cập nhật mật khẩu
              </Button>

              <div className="flex items-center justify-between text-[13px]">
                <button
                  type="button"
                  onClick={() => setForgotStep('email')}
                  className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
                >
                  ← Đổi email
                </button>
                <button
                  type="button"
                  onClick={() => openAuthModal('login')}
                  className="text-[#6D28D9] dark:text-[#A855F7] hover:underline font-medium"
                >
                  Quay lại đăng nhập
                </button>
              </div>
            </form>
          )
        ) : regStep === 'form' ? (
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5" autoComplete="off" noValidate>
            <FormField
              label="Họ và tên"
              htmlFor="modal-reg-name"
              required
              error={liveRegNameError}
              success={liveRegNameValid ? 'Họ và tên hợp lệ' : undefined}
              hint="Từ 2–100 ký tự, chỉ gồm chữ cái và khoảng trắng."
            >
              <Input
                id="modal-reg-name"
                name="fullName"
                autoComplete="off"
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                onBlur={() => markRegTouched('fullName')}
                error={Boolean(liveRegNameError)}
                rightAddon={
                  liveRegNameValid ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                  ) : undefined
                }
              />
            </FormField>

            <FormField
              label="Email"
              htmlFor="modal-reg-email"
              required
              error={liveRegEmailError}
              success={liveRegEmailValid ? 'Email hợp lệ' : undefined}
            >
              <Input
                id="modal-reg-email"
                name="registerEmail"
                type="email"
                autoComplete="off"
                placeholder="ten.ban@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                onBlur={() => markRegTouched('email')}
                error={Boolean(liveRegEmailError)}
                rightAddon={
                  liveRegEmailValid ? (
                    <CheckCircle2 className="h-4 w-4 text-[#16A34A] dark:text-[#4ADE80]" />
                  ) : undefined
                }
              />
            </FormField>

            <FormField
              label="Mật khẩu"
              htmlFor="modal-reg-pass"
              required
              error={liveRegPassError}
            >
              <PasswordInput
                id="modal-reg-pass"
                name="newPassword"
                autoComplete="new-password"
                placeholder="Tối thiểu 8 ký tự (chữ hoa, chữ thường, số)"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                onBlur={() => markRegTouched('password')}
                error={Boolean(liveRegPassError)}
              />
              <PasswordRulesChecklist password={regPassword} />
            </FormField>

            <FormField
              label="Xác nhận mật khẩu"
              htmlFor="modal-reg-confirm"
              required
              error={liveRegConfirmError}
              success={liveRegConfirmValid ? 'Mật khẩu xác nhận khớp' : undefined}
            >
              <PasswordInput
                id="modal-reg-confirm"
                name="confirmPassword"
                autoComplete="new-password"
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                onBlur={() => markRegTouched('confirmPassword')}
                error={Boolean(liveRegConfirmError)}
              />
            </FormField>

            <Button type="submit" className="w-full" loading={submitting}>
              Đăng ký & nhận mã OTP
            </Button>
          </form>
        ) : (
          <form onSubmit={handleOtpSubmit} className="space-y-4">
            <div className="p-3.5 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1F59]/70 dark:border-[#5B21B6] flex items-center justify-between">
              <div className="flex items-center gap-2 text-[12.5px] text-[#1E3A8A] dark:text-[#93C5FD]">
                <KeyRound className="h-4 w-4 text-[#6D28D9] dark:text-[#A855F7] shrink-0" />
                <span>Mã OTP:</span>
              </div>
              <Badge tone="brand" className="font-mono text-[13px] tracking-widest">
                {demoOtp}
              </Badge>
            </div>

            <FormField label="Mã OTP (6 chữ số)" htmlFor="modal-reg-otp" required error={regOtpError}>
              <OtpInput
                id="modal-reg-otp"
                value={otp}
                onChange={setOtp}
                error={Boolean(regOtpError)}
              />
            </FormField>

            <Button type="submit" className="w-full" loading={submitting}>
              Xác nhận OTP & hoàn tất
            </Button>

            <div className="flex items-center justify-between text-[13px]">
              <button
                type="button"
                onClick={() => setRegStep('form')}
                className="text-[#64748B] hover:text-[#0F172A] dark:hover:text-white"
              >
                ← Sửa thông tin
              </button>
              <button
                type="button"
                onClick={() => showToast(`Đã gửi lại mã OTP: ${demoOtp}`, 'info')}
                className="inline-flex items-center gap-1 text-[#6D28D9] dark:text-[#A855F7] hover:underline font-medium"
              >
                <RefreshCw className="h-3.5 w-3.5" />
                Gửi lại OTP
              </button>
            </div>
          </form>
        )}
      </div>
    </Modal>
  );
}
