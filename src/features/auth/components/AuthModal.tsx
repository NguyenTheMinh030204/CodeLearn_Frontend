import { useEffect, useState, type FormEvent } from 'react';
import { Info, KeyRound, RefreshCw } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { authService } from '@/services';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { BrandLogo } from '@/shared/components/ui/BrandLogo';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';
import { Modal } from '@/shared/components/ui/Modal';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';
import { cn } from '@/shared/utils/cn';

export function AuthModal() {
  const {
    authModalMode,
    authModalMessage,
    authModalRedirectTo,
    openAuthModal,
    closeAuthModal,
    login,
    loginDemo,
    refreshUser,
  } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  // Shared modal state
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  // Login state
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginErrors, setLoginErrors] = useState<{ email?: string; password?: string }>({});

  // Register state
  const [regStep, setRegStep] = useState<'form' | 'otp'>('form');
  const [fullName, setFullName] = useState('');
  const [regEmail, setRegEmail] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [regErrors, setRegErrors] = useState<Record<string, string>>({});
  const [pendingEmail, setPendingEmail] = useState('');
  const [demoOtp, setDemoOtp] = useState('123456');
  const [otp, setOtp] = useState('');

  // Forgot / Reset password state
  const [forgotStep, setForgotStep] = useState<'email' | 'reset'>('email');
  const [forgotEmail, setForgotEmail] = useState('');
  const [forgotDemoOtp, setForgotDemoOtp] = useState('654321');
  const [forgotOtp, setForgotOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    setErrorMsg('');
    setLoginErrors({});
    setRegErrors({});
    if (authModalMode === 'register') {
      setRegStep('form');
    }
    if (authModalMode === 'forgot') {
      setForgotStep('email');
      setForgotOtp('');
      setNewPassword('');
    }
  }, [authModalMode]);

  if (!authModalMode) return null;

  const isLogin = authModalMode === 'login';
  const isRegister = authModalMode === 'register';
  const isForgot = authModalMode === 'forgot';

  const handleLoginSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: { email?: string; password?: string } = {};
    if (!loginEmail.trim()) errors.email = 'Vui lòng nhập địa chỉ email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(loginEmail.trim()))
      errors.email = 'Định dạng email không hợp lệ.';
    if (!loginPassword) errors.password = 'Vui lòng nhập mật khẩu.';
    else if (loginPassword.length < 6) errors.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
    setLoginErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setSubmitting(true);
    try {
      const loggedIn = await login({ email: loginEmail, password: loginPassword });
      const nextTarget =
        loggedIn.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : authModalRedirectTo;
      showToast('Đăng nhập thành công.', 'success');
      closeAuthModal();
      if (nextTarget) {
        navigate(nextTarget, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đăng nhập thất bại.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemoLogin = async (role: 'Client' | 'Admin') => {
    setErrorMsg('');
    setSubmitting(true);
    try {
      const loggedIn = await loginDemo(role);
      const nextTarget =
        loggedIn.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : authModalRedirectTo;
      showToast(`Đã đăng nhập với vai trò ${role}.`, 'success');
      closeAuthModal();
      if (nextTarget) {
        navigate(nextTarget, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleRegisterSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    const errors: Record<string, string> = {};
    if (!fullName.trim()) errors.fullName = 'Vui lòng nhập họ và tên.';
    if (!regEmail.trim()) errors.email = 'Vui lòng nhập địa chỉ email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(regEmail.trim()))
      errors.email = 'Email không đúng định dạng.';
    if (!regPassword) errors.password = 'Vui lòng nhập mật khẩu.';
    else if (regPassword.length < 6) errors.password = 'Mật khẩu phải có ít nhất 6 ký tự.';
    if (confirmPassword !== regPassword) errors.confirmPassword = 'Mật khẩu xác nhận không khớp.';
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
      const verifiedUser = await authService.verifyEmail(pendingEmail, otp);
      const nextTarget = authModalRedirectTo;
      refreshUser(verifiedUser);
      showToast('Xác thực email & đăng ký thành công!', 'success');
      closeAuthModal();
      if (nextTarget) {
        navigate(nextTarget, { replace: true });
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Mã OTP không chính xác.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleForgotEmailSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!forgotEmail.trim()) {
      setErrorMsg('Vui lòng nhập email tài khoản.');
      return;
    }
    setSubmitting(true);
    try {
      const res = await authService.requestPasswordReset(forgotEmail.trim());
      setForgotDemoOtp(res.demoOtp);
      setForgotStep('reset');
      showToast(`Mã xác nhận đã gửi: ${res.demoOtp}`, 'info');
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể gửi yêu cầu.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPasswordSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!forgotOtp.trim()) {
      setErrorMsg('Vui lòng nhập mã xác nhận.');
      return;
    }
    if (!newPassword || newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    setSubmitting(true);
    try {
      await authService.resetPassword(forgotEmail.trim(), forgotOtp.trim(), newPassword);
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

            <Button type="submit" className="w-full" loading={submitting}>
              Đăng nhập
            </Button>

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
                    disabled={submitting}
                  >
                    Học viên
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => handleDemoLogin('Admin')}
                    disabled={submitting}
                  >
                    Quản trị
                  </Button>
                </div>
              </div>
            )}
          </form>
        ) : isForgot ? (
          forgotStep === 'email' ? (
            <form onSubmit={handleForgotEmailSubmit} className="space-y-4">
              <FormField label="Email" htmlFor="modal-forgot-email" required>
                <Input
                  id="modal-forgot-email"
                  type="email"
                  value={forgotEmail}
                  onChange={(e) => setForgotEmail(e.target.value)}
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
            <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
              <div className="p-3.5 rounded-[8px] border border-[#DDD6FE] bg-[#F5F3FF] dark:bg-[#2E1F59]/70 dark:border-[#5B21B6] flex items-center justify-between">
                <div className="flex items-center gap-2 text-[12.5px] text-[#1E3A8A] dark:text-[#93C5FD]">
                  <KeyRound className="h-4 w-4 text-[#6D28D9] dark:text-[#A855F7] shrink-0" />
                  <span>Mã xác nhận:</span>
                </div>
                <Badge tone="brand" className="font-mono text-[13px] tracking-widest">
                  {forgotDemoOtp}
                </Badge>
              </div>

              <FormField label="Mã xác nhận" htmlFor="modal-reset-otp" required>
                <Input
                  id="modal-reset-otp"
                  value={forgotOtp}
                  onChange={(e) => setForgotOtp(e.target.value)}
                  placeholder="654321"
                  className="font-mono tracking-widest text-center text-[15px]"
                />
              </FormField>

              <FormField label="Mật khẩu mới" htmlFor="modal-reset-pass" required>
                <PasswordInput
                  id="modal-reset-pass"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="Tối thiểu 6 ký tự"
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
          <form onSubmit={handleRegisterSubmit} className="space-y-3.5" noValidate>
            <FormField label="Họ và tên" htmlFor="modal-reg-name" required error={regErrors.fullName}>
              <Input
                id="modal-reg-name"
                placeholder="Nguyễn Văn A"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                error={Boolean(regErrors.fullName)}
              />
            </FormField>

            <FormField label="Email" htmlFor="modal-reg-email" required error={regErrors.email}>
              <Input
                id="modal-reg-email"
                type="email"
                placeholder="ten.ban@example.com"
                value={regEmail}
                onChange={(e) => setRegEmail(e.target.value)}
                error={Boolean(regErrors.email)}
              />
            </FormField>

            <FormField
              label="Mật khẩu"
              htmlFor="modal-reg-pass"
              required
              error={regErrors.password}
            >
              <PasswordInput
                id="modal-reg-pass"
                placeholder="Tối thiểu 6 ký tự"
                value={regPassword}
                onChange={(e) => setRegPassword(e.target.value)}
                error={Boolean(regErrors.password)}
              />
            </FormField>

            <FormField
              label="Xác nhận mật khẩu"
              htmlFor="modal-reg-confirm"
              required
              error={regErrors.confirmPassword}
            >
              <PasswordInput
                id="modal-reg-confirm"
                placeholder="Nhập lại mật khẩu"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                error={Boolean(regErrors.confirmPassword)}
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

            <FormField label="Mã OTP (6 chữ số)" htmlFor="modal-reg-otp" required>
              <Input
                id="modal-reg-otp"
                value={otp}
                onChange={(e) => setOtp(e.target.value)}
                placeholder="123456"
                maxLength={6}
                className="font-mono tracking-widest text-center text-[16px]"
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
