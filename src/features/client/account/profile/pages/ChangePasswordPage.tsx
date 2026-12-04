import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { authService } from '@/services';
import { PageHeader } from '@/shared/components/data-display/PageHeader';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { FormField } from '@/shared/components/ui/FormField';
import { PasswordInput } from '@/shared/components/ui/PasswordInput';

export function ChangePasswordPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    setErrorMsg('');

    if (newPassword.length < 6) {
      setErrorMsg('Mật khẩu mới phải có ít nhất 6 ký tự.');
      return;
    }
    if (newPassword !== confirmPassword) {
      setErrorMsg('Mật khẩu xác nhận không khớp.');
      return;
    }

    setSaving(true);
    try {
      await authService.changePassword(user.id, currentPassword, newPassword);
      showToast('Đổi mật khẩu thành công.', 'success');
      navigate(ROUTES.CLIENT.PROFILE);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Đổi mật khẩu thất bại.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-5 max-w-xl">
      <Breadcrumb
        items={[
          { label: 'Hồ sơ cá nhân', to: ROUTES.CLIENT.PROFILE },
          { label: 'Đổi mật khẩu' },
        ]}
      />
      <PageHeader title="Đổi mật khẩu" description="Cập nhật mật khẩu đăng nhập tài khoản của bạn." />

      <Card padding="lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          {errorMsg && (
            <div role="alert" className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#D45656]">
              {errorMsg}
            </div>
          )}
          <FormField label="Mật khẩu hiện tại" htmlFor="cp-current" required>
            <PasswordInput
              id="cp-current"
              value={currentPassword}
              onChange={(e) => setCurrentPassword(e.target.value)}
            />
          </FormField>
          <FormField label="Mật khẩu mới" htmlFor="cp-new" required>
            <PasswordInput
              id="cp-new"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
            />
          </FormField>
          <FormField label="Xác nhận mật khẩu mới" htmlFor="cp-confirm" required>
            <PasswordInput
              id="cp-confirm"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
            />
          </FormField>
          <div className="flex items-center justify-end gap-2 pt-2">
            <Button variant="outline" onClick={() => navigate(ROUTES.CLIENT.PROFILE)}>
              Hủy
            </Button>
            <Button type="submit" loading={saving}>
              Cập nhật mật khẩu
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
