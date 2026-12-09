import { apiRequest, HttpError, tokenStorage } from '@/shared/api/http-client';
import { normalizePhoneNumber } from '@/shared/utils/validation';
import type { User } from '@/shared/types/user.types';
import type {
  LoginPayload,
  RegisterPayload,
  UpdateProfilePayload,
} from '@/mocks/services/auth.mock-service';

interface LoginApiResponse {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
  user: User;
}

interface RegisterApiResponse {
  pendingEmail: string;
  message: string;
  otpExpiresInSeconds: number;
}

interface UploadAvatarApiResponse {
  avatarUrl: string;
}

export const authApiService = {
  async login(payload: LoginPayload): Promise<User> {
    const res = await apiRequest<LoginApiResponse>('/v1/auth/login', {
      method: 'POST',
      auth: false,
      body: {
        email: payload.email.trim(),
        password: payload.password,
      },
    });
    tokenStorage.setTokens(res.accessToken, res.refreshToken);
    return res.user;
  },

  async loginAsDemoRole(_role: 'Client' | 'Admin'): Promise<User> {
    throw new Error('Đăng nhập nhanh chỉ khả dụng ở chế độ Mock.');
  },

  async register(payload: RegisterPayload): Promise<{ pendingEmail: string; demoOtp: string }> {
    const res = await apiRequest<RegisterApiResponse>('/v1/auth/register', {
      method: 'POST',
      auth: false,
      body: {
        fullName: payload.fullName.trim(),
        email: payload.email.trim(),
        password: payload.password,
      },
    });
    return { pendingEmail: res.pendingEmail, demoOtp: '' };
  },

  async verifyEmail(email: string, otp: string): Promise<User | null> {
    await apiRequest<{ message: string }>('/v1/auth/verify-email', {
      method: 'POST',
      auth: false,
      body: {
        email: email.trim(),
        otp: otp.trim(),
      },
    });
    return null;
  },

  async resendOtp(email: string): Promise<{ demoOtp: string }> {
    await apiRequest<{ message: string; otpExpiresInSeconds: number }>('/v1/auth/resend-otp', {
      method: 'POST',
      auth: false,
      body: { email: email.trim() },
    });
    return { demoOtp: '' };
  },

  async requestPasswordReset(email: string): Promise<{ demoOtp: string }> {
    await apiRequest<{ message: string; otpExpiresInSeconds: number }>('/v1/auth/forgot-password', {
      method: 'POST',
      auth: false,
      body: { email: email.trim() },
    });
    return { demoOtp: '' };
  },

  async verifyResetOtp(email: string, otp: string): Promise<void> {
    await apiRequest<{ message: string }>('/v1/auth/verify-reset-otp', {
      method: 'POST',
      auth: false,
      body: {
        email: email.trim(),
        otp: otp.trim(),
      },
    });
  },

  async resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
    await apiRequest<{ message: string }>('/v1/auth/reset-password', {
      method: 'POST',
      auth: false,
      body: {
        email: email.trim(),
        otp: otp.trim(),
        newPassword,
      },
    });
  },

  async getCurrentUser(): Promise<User | null> {
    if (!tokenStorage.getAccessToken()) {
      return null;
    }

    try {
      return await apiRequest<User>('/v1/users/me');
    } catch {
      tokenStorage.clear();
      return null;
    }
  },

  async logout(): Promise<void> {
    const refreshToken = tokenStorage.getRefreshToken() ?? '';
    try {
      if (tokenStorage.getAccessToken()) {
        await apiRequest<void>('/v1/auth/logout', {
          method: 'POST',
          skipRefresh: true,
          body: { refreshToken },
        });
      }
    } catch {
      // Luôn xóa token cục bộ kể cả khi phiên trên server đã hết hạn.
    } finally {
      tokenStorage.clear();
    }
  },

  async updateProfile(_userId: string, payload: UpdateProfilePayload): Promise<User> {
    return apiRequest<User>('/v1/users/me', {
      method: 'PUT',
      body: {
        fullName: payload.fullName.trim(),
        phoneNumber: payload.phoneNumber ? normalizePhoneNumber(payload.phoneNumber) : null,
        gender: payload.gender,
        dateOfBirth: payload.dateOfBirth || null,
        bio: payload.bio?.trim() || null,
        avatarUrl: payload.avatarUrl,
      },
    });
  },

  async uploadAvatar(file: File): Promise<string> {
    const formData = new FormData();
    formData.append('file', file);
    const res = await apiRequest<UploadAvatarApiResponse>('/v1/users/me/avatar', {
      method: 'POST',
      body: formData,
    });
    return res.avatarUrl;
  },

  async changePassword(_userId: string, currentPassword: string, newPassword: string): Promise<void> {
    try {
      await apiRequest<void>('/v1/users/me/password', {
        method: 'PUT',
        body: {
          currentPassword,
          newPassword,
        },
      });
      tokenStorage.clear();
    } catch (err) {
      if (err instanceof HttpError && err.errorCode === 'TOO_MANY_PASSWORD_ATTEMPTS') {
        tokenStorage.clear();
      }
      throw err;
    }
  },
};
