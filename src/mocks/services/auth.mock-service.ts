import { SESSION_STORAGE_KEY, generateId, mockStore, simulateDelay } from '@/mocks/store';
import type { User, UserGender } from '@/shared/types/user.types';
import { normalizePhoneNumber, validatePassword } from '@/shared/utils/validation';

export interface LoginPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
}

export interface UpdateProfilePayload {
  fullName: string;
  phoneNumber: string | null;
  gender: UserGender | null;
  dateOfBirth: string | null;
  bio: string | null;
  avatarUrl?: string | null;
}

const pendingRegistrations = new Map<string, { fullName: string; email: string }>();

export const authMockService = {
  async login(payload: LoginPayload): Promise<User> {
    await simulateDelay();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const user = mockStore.users.find((u) => u.email.toLowerCase() === normalizedEmail);
    if (!user || payload.password.trim().length < 6) {
      throw new Error('Email hoặc mật khẩu không chính xác.');
    }
    if (user.isLocked) {
      throw new Error(
        user.lockedReason
          ? `Tài khoản đã bị khóa: ${user.lockedReason}`
          : 'Tài khoản của bạn hiện đang bị khóa. Vui lòng liên hệ quản trị viên.'
      );
    }
    localStorage.setItem(SESSION_STORAGE_KEY, user.id);
    return structuredClone(user);
  },

  async loginAsDemoRole(role: 'Client' | 'Admin'): Promise<User> {
    await simulateDelay(100);
    const targetEmail = role === 'Admin' ? 'admin@codelearn.example' : 'minh.nguyen@example.com';
    const user = mockStore.users.find((u) => u.email === targetEmail);
    if (!user) throw new Error('Không tìm thấy tài khoản demo.');
    localStorage.setItem(SESSION_STORAGE_KEY, user.id);
    return structuredClone(user);
  },

  async register(payload: RegisterPayload): Promise<{ pendingEmail: string; demoOtp: string }> {
    await simulateDelay();
    const normalizedEmail = payload.email.trim().toLowerCase();
    const exists = mockStore.users.some((u) => u.email.toLowerCase() === normalizedEmail);
    if (exists) {
      throw new Error('Email này đã được đăng ký trên hệ thống (BR-01).');
    }

    pendingRegistrations.set(normalizedEmail, {
      fullName: payload.fullName.trim(),
      email: normalizedEmail,
    });
    return { pendingEmail: normalizedEmail, demoOtp: '123456' };
  },

  async verifyEmail(email: string, otp: string): Promise<User | null> {
    await simulateDelay();
    if (otp.trim() !== '123456') {
      throw new Error('Mã OTP không hợp lệ. Trong chế độ demo, mã xác thực là 123456.');
    }
    const normalizedEmail = email.trim().toLowerCase();
    const pending = pendingRegistrations.get(normalizedEmail);
    if (!pending) throw new Error('Không tìm thấy phiên đăng ký cần xác thực.');
    pendingRegistrations.delete(normalizedEmail);

    const now = new Date().toISOString();
    const user: User = {
      id: generateId('usr'),
      role: 'Client',
      email: pending.email,
      fullName: pending.fullName,
      phoneNumber: null,
      gender: null,
      dateOfBirth: null,
      avatarUrl: null,
      bio: null,
      isLocked: false,
      lockedReason: null,
      createdAt: now,
      updatedAt: now,
    };
    mockStore.users.push(user);
    return null;
  },

  async resendOtp(_email: string): Promise<{ demoOtp: string }> {
    await simulateDelay(120);
    return { demoOtp: '123456' };
  },

  async requestPasswordReset(email: string): Promise<{ demoOtp: string }> {
    await simulateDelay();
    const user = mockStore.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) {
      throw new Error('Không tìm thấy tài khoản sử dụng email này.');
    }
    return { demoOtp: '654321' };
  },

  async verifyResetOtp(_email: string, otp: string): Promise<void> {
    await simulateDelay();
    if (otp.trim() !== '654321') {
      throw new Error('Mã đặt lại mật khẩu không đúng (mã demo: 654321).');
    }
  },

  async resetPassword(email: string, otp: string, newPassword: string): Promise<void> {
    await simulateDelay();
    if (otp.trim() !== '654321') {
      throw new Error('Mã đặt lại mật khẩu không đúng (mã demo: 654321).');
    }
    const passErr = validatePassword(newPassword, 'Mật khẩu mới');
    if (passErr) {
      throw new Error(passErr);
    }
    const user = mockStore.users.find((u) => u.email.toLowerCase() === email.trim().toLowerCase());
    if (!user) throw new Error('Tài khoản không tồn tại.');
    user.updatedAt = new Date().toISOString();
  },

  async getCurrentUser(): Promise<User | null> {
    const userId = localStorage.getItem(SESSION_STORAGE_KEY);
    if (!userId) return null;
    const user = mockStore.users.find((u) => u.id === userId);
    if (!user || user.isLocked) {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      return null;
    }
    return structuredClone(user);
  },

  async logout(): Promise<void> {
    await simulateDelay(80);
    localStorage.removeItem(SESSION_STORAGE_KEY);
  },

  async updateProfile(userId: string, payload: UpdateProfilePayload): Promise<User> {
    await simulateDelay();
    const user = mockStore.users.find((u) => u.id === userId);
    if (!user) throw new Error('Không tìm thấy người dùng.');
    user.fullName = payload.fullName.trim();
    user.phoneNumber = payload.phoneNumber ? normalizePhoneNumber(payload.phoneNumber) : null;
    user.gender = payload.gender;
    user.dateOfBirth = payload.dateOfBirth || null;
    user.bio = payload.bio?.trim() || null;
    if (payload.avatarUrl !== undefined) {
      user.avatarUrl = payload.avatarUrl;
    }
    user.updatedAt = new Date().toISOString();
    return structuredClone(user);
  },

  async uploadAvatar(file: File): Promise<string> {
    await simulateDelay(120);
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(typeof reader.result === 'string' ? reader.result : '');
      reader.onerror = () => reject(new Error('Không thể đọc tệp ảnh.'));
      reader.readAsDataURL(file);
    });
  },

  async changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
    await simulateDelay();
    const user = mockStore.users.find((u) => u.id === userId);
    if (!user) throw new Error('Không tìm thấy người dùng.');
    if (currentPassword.trim().length < 6) {
      throw new Error('Mật khẩu hiện tại không chính xác.');
    }
    const passErr = validatePassword(newPassword, 'Mật khẩu mới');
    if (passErr) {
      throw new Error(passErr);
    }
    user.updatedAt = new Date().toISOString();
  },
};
