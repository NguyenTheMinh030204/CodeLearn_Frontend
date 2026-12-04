import { useState, type FormEvent } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { AuthLayout } from '@/layouts/auth/AuthLayout';
import { useToast } from '@/shared/components/feedback/Toast';
import { Button } from '@/shared/components/ui/Button';
import { FormField } from '@/shared/components/ui/FormField';
import { Input } from '@/shared/components/ui/Input';

export function LoginPage() {
  const { login, loginDemo } = useAuth();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const [fieldErrors, setFieldErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const errors: { email?: string; password?: string } = {};
    if (!email.trim()) errors.email = 'Vui lòng nhập địa chỉ email.';
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) errors.email = 'Định dạng email không hợp lệ.';
    if (!password) errors.password = 'Vui lòng nhập mật khẩu.';
    else if (password.length < 6) errors.password = 'Mật khẩu cần tối thiểu 6 ký tự.';
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!validate()) return;

    setSubmitting(true);
    try {
      const user = await login({ email, password });
      showToast('Đăng nhập thành công.', 'success');
      navigate(user.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME, {
        replace: true,
      });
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
      const user = await loginDemo(role);
      showToast(`Đã đăng nhập bằng tài khoản demo (${role}).`, 'success');
      navigate(user.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME, {
        replace: true,
      });
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Không thể đăng nhập tài khoản demo.');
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
        {errorMsg && (
          <div
            role="alert"
            className="p-3 rounded-[6px] border border-[#FECACA] bg-[#FEF2F2] text-[13px] text-[#D45656]"
          >
            {errorMsg}
          </div>
        )}

        <FormField label="Email" htmlFor="login-email" required error={fieldErrors.email}>
          <Input
            id="login-email"
            type="email"
            autoComplete="email"
            placeholder="minh.nguyen@example.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            error={Boolean(fieldErrors.email)}
          />
        </FormField>

        <FormField label="Mật khẩu" htmlFor="login-password" required error={fieldErrors.password}>
          <Input
            id="login-password"
            type={showPassword ? 'text' : 'password'}
            autoComplete="current-password"
            placeholder="Nhập mật khẩu (tối thiểu 6 ký tự)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            error={Boolean(fieldErrors.password)}
            rightAddon={
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="text-[#5A5A5C] hover:text-[#0A0A0A]"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            }
          />
        </FormField>

        <div className="flex items-center justify-end">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="text-[13px] text-[#3772CF] hover:underline"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button type="submit" className="w-full" loading={submitting}>
          Đăng nhập
        </Button>
      </form>

      <div className="mt-5 pt-5 border-t border-[#EDEDED] space-y-2.5">
        <p className="text-[12px] text-[#5A5A5C] font-medium">
          Truy cập nhanh bằng tài khoản dữ liệu mẫu:
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={() => handleDemoLogin('Client')}
            disabled={submitting}
          >
            Demo Học viên (Client)
          </Button>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => handleDemoLogin('Admin')}
            disabled={submitting}
          >
            Demo Quản trị (Admin)
          </Button>
        </div>
      </div>

      <p className="text-[13px] text-[#5A5A5C] text-center mt-5">
        Chưa có tài khoản?{' '}
        <Link to={ROUTES.REGISTER} className="font-medium text-[#0A0A0A] hover:underline">
          Đăng ký ngay
        </Link>
      </p>
    </AuthLayout>
  );
}
