import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { ROUTES } from '@/app/routes/route-paths';
import { authService, type LoginPayload } from '@/services';
import type { User } from '@/shared/types/user.types';

export type AuthModalMode = 'login' | 'register' | 'forgot' | null;

export interface AuthModalOptions {
  mode?: Exclude<AuthModalMode, null>;
  message?: string;
  redirectTo?: string;
}

export interface LoginOptions {
  /** Defers React auth state commit so GuestOnly routes can finish exit animations before redirecting. */
  deferCommit?: boolean;
}

interface AuthContextValue {
  user: User | null;
  loading: boolean;
  authModalMode: AuthModalMode;
  authModalMessage: string;
  authModalRedirectTo: string | null;
  openAuthModal: (modeOrOptions?: Exclude<AuthModalMode, null> | AuthModalOptions) => void;
  closeAuthModal: () => void;
  login: (payload: LoginPayload, options?: LoginOptions) => Promise<User>;
  loginDemo: (role: 'Client' | 'Admin', options?: LoginOptions) => Promise<User>;
  commitUser: (authenticatedUser: User) => void;
  logout: () => Promise<void>;
  refreshUser: (updated: User) => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);
  const [authModalMode, setAuthModalMode] = useState<AuthModalMode>(null);
  const [authModalMessage, setAuthModalMessage] = useState('');
  const [authModalRedirectTo, setAuthModalRedirectTo] = useState<string | null>(null);

  const openAuthModal = useCallback(
    (modeOrOptions: Exclude<AuthModalMode, null> | AuthModalOptions = 'login') => {
      const mode = typeof modeOrOptions === 'string' ? modeOrOptions : (modeOrOptions.mode ?? 'login');
      const message = typeof modeOrOptions === 'string' ? '' : (modeOrOptions.message ?? '');
      const redirectTo = typeof modeOrOptions === 'string' ? undefined : modeOrOptions.redirectTo;
      const target =
        mode === 'register'
          ? ROUTES.REGISTER
          : mode === 'forgot'
            ? ROUTES.FORGOT_PASSWORD
            : ROUTES.LOGIN;

      navigate(target, {
        state: message || redirectTo ? { message, redirectTo } : undefined,
      });
    },
    [navigate]
  );

  const closeAuthModal = useCallback(() => {
    setAuthModalMode(null);
    setAuthModalMessage('');
    setAuthModalRedirectTo(null);
  }, []);

  useEffect(() => {
    let active = true;
    authService
      .getCurrentUser()
      .then((u) => {
        if (active) setUser(u);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const commitUser = useCallback((authenticatedUser: User) => {
    setUser(authenticatedUser);
  }, []);

  const login = useCallback(async (payload: LoginPayload, options?: LoginOptions) => {
    const loggedIn = await authService.login(payload);
    if (!options?.deferCommit) {
      setUser(loggedIn);
    }
    return loggedIn;
  }, []);

  const loginDemo = useCallback(async (role: 'Client' | 'Admin', options?: LoginOptions) => {
    const loggedIn = await authService.loginAsDemoRole(role);
    if (!options?.deferCommit) {
      setUser(loggedIn);
    }
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    await authService.logout();
    setUser(null);
  }, []);

  const refreshUser = useCallback((updated: User) => {
    setUser(updated);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        authModalMode,
        authModalMessage,
        authModalRedirectTo,
        openAuthModal,
        closeAuthModal,
        login,
        loginDemo,
        commitUser,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth phải được sử dụng bên trong AuthProvider');
  return ctx;
}
