import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';

export function RequireAuth() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto p-6">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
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
    return (
      <div className="max-w-5xl mx-auto p-6">
        <PageSkeleton />
      </div>
    );
  }

  if (!user) {
    return <Navigate to={ROUTES.LOGIN} state={{ from: location }} replace />;
  }

  if (user.role !== 'Admin') {
    return <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return <Outlet />;
}

export function RequireGuest() {
  const { user, loading } = useAuth();

  if (loading) {
    return (
      <div className="max-w-md mx-auto p-6">
        <PageSkeleton />
      </div>
    );
  }

  if (user) {
    return (
      <Navigate
        to={user.role === 'Admin' ? ROUTES.ADMIN.DASHBOARD : ROUTES.CLIENT.HOME}
        replace
      />
    );
  }

  return <Outlet />;
}
