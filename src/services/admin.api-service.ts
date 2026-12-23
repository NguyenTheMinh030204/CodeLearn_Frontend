import { apiRequest } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/common.types';
import type { User } from '@/shared/types/user.types';

export interface AdminUsersFilterParams {
  search?: string;
  role?: string;
  isLocked?: boolean;
  page?: number;
  pageSize?: number;
}

export interface UserPresenceItem {
  isOnline: boolean;
  lastActiveAt?: string | null;
}

export interface AdminUserPresenceResponse {
  onlineCount: number;
  users: Record<string, UserPresenceItem>;
}

export const adminUsersApiService = {
  async getUsers(params: AdminUsersFilterParams = {}): Promise<User[]> {
    const searchParams = new URLSearchParams();
    if (params.search?.trim()) searchParams.set('search', params.search.trim());
    if (params.role) searchParams.set('role', params.role);
    if (params.isLocked !== undefined) searchParams.set('isLocked', String(params.isLocked));
    searchParams.set('page', String(params.page ?? 1));
    searchParams.set('pageSize', String(params.pageSize ?? 100));

    const res = await apiRequest<PaginatedResult<User>>(`/v1/admin/users?${searchParams.toString()}`);
    return res.items;
  },

  async toggleUserLock(userId: string, lock: boolean, reason?: string): Promise<User> {
    return apiRequest<User>(`/v1/admin/users/${userId}/lock`, {
      method: 'PATCH',
      body: {
        isLocked: lock,
        lockedReason: lock ? reason?.trim() || null : null,
      },
    });
  },

  async getUserPresence(userIds: string[]): Promise<AdminUserPresenceResponse> {
    const query = userIds.length > 0 ? `?userIds=${encodeURIComponent(userIds.join(','))}` : '';
    return apiRequest<AdminUserPresenceResponse>(`/v1/admin/users/presence${query}`);
  },
};
