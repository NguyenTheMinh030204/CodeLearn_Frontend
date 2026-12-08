import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { BrandLoader } from '@/shared/components/feedback/LoadingState';

export function RedirectToHomeWithAuth({
  mode = 'login',
  message,
  redirectTo,
}: {
  mode?: 'login' | 'register' | 'forgot';
  message?: string;
  redirectTo?: string;
}) {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader fullScreen />;
  }

  if (user?.role === 'Admin') {
    return <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />;
  }

  if (user) {
    return <Navigate to={ROUTES.CLIENT.HOME} replace />;
  }

  const target =
    mode === 'register'
      ? ROUTES.REGISTER
      : mode === 'forgot'
        ? ROUTES.FORGOT_PASSWORD
        : ROUTES.LOGIN;

  return (
    <Navigate
      to={target}
      replace
      state={message || redirectTo ? { message, redirectTo } : undefined}
    />
  );
}

export function GuestOnly() {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader fullScreen />;
  }

  if (user?.role === 'Admin') {
    return <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />;
  }

  if (user) {
    return <Navigate to={ROUTES.CLIENT.HOME} replace />;
  }

  return <Outlet />;
}

export function HomeRedirect() {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader fullScreen />;
  }

  if (user?.role === 'Admin') {
    return <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />;
  }

  return <Navigate to={ROUTES.CLIENT.HOME} replace />;
}

export function AllowClientOrGuest() {
  const { user, loading } = useAuth();

  if (loading) {
    return <BrandLoader fullScreen />;
  }

  if (user?.role === 'Admin') {
    return <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />;
  }

  return <Outlet />;
}

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <BrandLoader fullScreen />;
  }

  if (!user) {
    return (
      <RedirectToHomeWithAuth
        mode="login"
        message="Vui lòng đăng nhập hoặc đăng ký để truy cập tính năng này."
        redirectTo={`${location.pathname}${location.search}`}
      />
    );
  }

  if (user.role === 'Admin') {
    return <Navigate to={ROUTES.ADMIN.DASHBOARD} replace />;
  }

  return <Outlet />;
}

export function RequireAdmin() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <BrandLoader fullScreen />;
  }

  if (!user) {
    return (
      <RedirectToHomeWithAuth
        mode="login"
        message="Vui lòng đăng nhập bằng tài khoản quản trị để tiếp tục."
        redirectTo={`${location.pathname}${location.search}`}
      />
    );
  }

  if (user.role !== 'Admin') {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
}
