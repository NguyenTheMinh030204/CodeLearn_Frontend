export type UserRole = 'Admin' | 'Client';
export type UserGender = 'Male' | 'Female' | 'Other';

export interface User {
  id: string;
  role: UserRole;
  email: string;
  fullName: string;
  phoneNumber: string | null;
  gender: UserGender | null;
  dateOfBirth: string | null;
  avatarUrl: string | null;
  bio: string | null;
  isEmailVerified: boolean;
  isLocked: boolean;
  lockedReason: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AuthSession {
  user: User;
  isDemoMode: boolean;
}
