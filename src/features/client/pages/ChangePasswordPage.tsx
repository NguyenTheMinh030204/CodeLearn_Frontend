import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { env } from '@/config/env';
import { formatLockoutCountdown } from '@/features/auth/utils/login-lockout';
import { authService } from '@/services';
import { HttpError } from '@/shared/api/http-client';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { FormField } from '@/shared/components/ui/FormField';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';
import { PasswordRulesChecklist } from '@/shared/components/ui/PasswordRulesChecklist';
import { validateConfirmPassword, validatePassword } from '@/shared/utils/validation';

export function ChangePasswordPage({ embedded = false }: { embedded?: boolean } = {}) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [cooldownSeconds, setCooldownSeconds] = useState(0);

  useEffect(() => {
    if (cooldownSeconds <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownSeconds((prev) => (prev <= 1 ? 0 : prev - 1));
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownSeconds]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg('');

    const errors: Record<string, string> = {};
    if (!currentPassword) errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
    const newPassErr = validatePassword(newPassword, 'Mật khẩu mới');
    if (newPassErr) errors.newPassword = newPassErr;
    else if (newPassword === currentPassword) {
      errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
    }
    const confirmErr = validateConfirmPassword(newPassword, confirmPassword);
    if (confirmErr) errors.confirmPassword = confirmErr;
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    if (cooldownSeconds > 0) {
      setErrorMsg(`Bạn đã gửi quá nhiều yêu cầu. Vui lòng thử lại sau ${formatLockoutCountdown(cooldownSeconds)}.`);
      return;
    }

    setSaving(true);
    try {
      await authService.changePassword(user.id, currentPassword, newPassword);
      if (!env.useMock) {
        await logout();
        showToast('Đổi mật khẩu thành công. Vui lòng đăng nhập lại.', 'success');
        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { message: 'Mật khẩu đã được cập nhật. Vui lòng đăng nhập lại.' },
        });
      } else {
        showToast('Đổi mật khẩu thành công.', 'success');
        navigate(ROUTES.CLIENT.PROFILE);
      }
    } catch (err) {
      if (err instanceof HttpError && err.errorCode === 'TOO_MANY_PASSWORD_ATTEMPTS') {
        await logout();
        showToast(err.message, 'error');
        navigate(ROUTES.LOGIN, {
          replace: true,
          state: { message: err.message },
        });
        return;
      }
      if (err instanceof HttpError && err.errorCode === 'RATE_LIMIT_EXCEEDED') {
        setCooldownSeconds(60);
      }
      setErrorMsg(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {!embedded && (
        <Breadcrumb
          items={[
            { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
            { label: 'Hồ sơ cá nhân', to: ROUTES.CLIENT.PROFILE },
            { label: 'Đổi mật khẩu' },
          ]}
        />
      )}
      <PageHeader title="Đổi mật khẩu" description="Cập nhật mật khẩu đăng nhập tài khoản của bạn." />

      <Card padding="lg" className="max-w-xl mx-auto">
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {errorMsg && (
            <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#D45656]">
              {errorMsg}
            </div>
          )}
          <FormField label="Mật khẩu hiện tại" htmlFor="cp-current" required error={fieldErrors.currentPassword}>
            <PasswordInput
              id="cp-current"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
              error={Boolean(fieldErrors.currentPassword)}
            />
          </FormField>
          <FormField label="Mật khẩu mới" htmlFor="cp-new" required error={fieldErrors.newPassword}>
            <PasswordInput
              id="cp-new"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              error={Boolean(fieldErrors.newPassword)}
            />
            <PasswordRulesChecklist password={newPassword} />
          </FormField>
          <FormField
            label="Xác nhận mật khẩu mới"
            htmlFor="cp-confirm"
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
              id="cp-confirm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              error={Boolean(fieldErrors.confirmPassword)}
            />
          </FormField>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => navigate(ROUTES.CLIENT.PROFILE)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving} disabled={cooldownSeconds > 0}>
              {cooldownSeconds > 0
                ? `Thử lại sau ${formatLockoutCountdown(cooldownSeconds)}`
                : 'Cập nhật mật khẩu'}
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
