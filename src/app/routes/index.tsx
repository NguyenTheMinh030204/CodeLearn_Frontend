import { lazy, Suspense } from 'react';
import { Route, Routes } from 'react-router-dom';
import { GuestOnly, HomeRedirect } from '@/app/guards/RouteGuards';
import { adminRoutes } from '@/app/routes/admin.routes';
import { clientRoutes } from '@/app/routes/client.routes';
import { ROUTES } from '@/app/routes/route-paths';
import { BrandLoader } from '@/shared/components/feedback/LoadingState';

const LoginPage = lazy(() =>
  import('@/features/auth/pages/LoginPage').then((m) => ({ default: m.LoginPage }))
);
const RegisterPage = lazy(() =>
  import('@/features/auth/pages/RegisterPage').then((m) => ({ default: m.RegisterPage }))
);
const VerifyEmailPage = lazy(() =>
  import('@/features/auth/pages/VerifyEmailPage').then((m) => ({ default: m.VerifyEmailPage }))
);
const ForgotPasswordPage = lazy(() =>
  import('@/features/auth/pages/ForgotPasswordPage').then((m) => ({ default: m.ForgotPasswordPage }))
);
const ResetPasswordPage = lazy(() =>
  import('@/features/auth/pages/ResetPasswordPage').then((m) => ({ default: m.ResetPasswordPage }))
);

const NotFoundPage = lazy(() =>
  import('@/features/public/pages/StatusPages').then((m) => ({ default: m.NotFoundPage }))
);
const ForbiddenPage = lazy(() =>
  import('@/features/public/pages/StatusPages').then((m) => ({ default: m.ForbiddenPage }))
);
const TermsOfServicePage = lazy(() =>
  import('@/features/public/pages/LegalPages').then((m) => ({ default: m.TermsOfServicePage }))
);
const PrivacyPolicyPage = lazy(() =>
  import('@/features/public/pages/LegalPages').then((m) => ({ default: m.PrivacyPolicyPage }))
);
const PublicProfilePage = lazy(() =>
  import('@/features/public/pages/PublicProfilePage').then((m) => ({ default: m.PublicProfilePage }))
);

function PageFallback() {
  return <BrandLoader fullScreen />;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<PageFallback />}>
      <Routes>
        <Route path={ROUTES.HOME} element={<HomeRedirect />} />
        <Route path={ROUTES.TERMS} element={<TermsOfServicePage />} />
        <Route path={ROUTES.PRIVACY} element={<PrivacyPolicyPage />} />
        <Route path={ROUTES.FORBIDDEN} element={<ForbiddenPage />} />
        <Route path={ROUTES.PUBLIC_PROFILE()} element={<PublicProfilePage />} />

        <Route element={<GuestOnly />}>
          <Route path={ROUTES.LOGIN} element={<LoginPage />} />
          <Route path={ROUTES.REGISTER} element={<RegisterPage />} />
          <Route path={ROUTES.VERIFY_EMAIL} element={<VerifyEmailPage />} />
          <Route path={ROUTES.FORGOT_PASSWORD} element={<ForgotPasswordPage />} />
          <Route path={ROUTES.RESET_PASSWORD} element={<ResetPasswordPage />} />
        </Route>

        {clientRoutes}
        {adminRoutes}

        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </Suspense>
  );
}
