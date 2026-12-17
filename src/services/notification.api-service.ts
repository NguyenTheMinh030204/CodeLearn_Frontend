import * as signalR from '@microsoft/signalr';
import { env } from '@/config/env';
import { apiRequest, tokenStorage } from '@/shared/api/http-client';
import type { PaginatedResult } from '@/shared/types/common.types';

export type NotificationCategory = 'learning' | 'exercise' | 'achievement' | 'system';

export interface NotificationItem {
  id: string;
  category: NotificationCategory;
  title: string;
  summary: string;
  to?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

export interface NotificationListResponse {
  items: NotificationItem[];
  unreadCount: number;
  totalCount: number;
}

export interface AdminBroadcastNotificationPayload {
  title: string;
  summary: string;
  category?: NotificationCategory;
  to?: string | null;
  userIds?: string[] | null;
}

export interface AdminBroadcastNotificationResponse {
  recipientCount: number;
}

export interface AdminNotificationItem {
  id: string;
  userId: string;
  recipientName: string;
  recipientEmail: string;
  category: NotificationCategory;
  title: string;
  summary: string;
  to?: string | null;
  isRead: boolean;
  readAt?: string | null;
  createdAt: string;
}

function getNotificationHubUrl(): string {
  const origin = env.apiBaseUrl.replace(/\/api\/?$/, '');
  return `${origin}/hubs/notifications`;
}

export function createNotificationHubConnection(): signalR.HubConnection {
  return new signalR.HubConnectionBuilder()
    .withUrl(getNotificationHubUrl(), {
      accessTokenFactory: () => tokenStorage.getAccessToken() ?? '',
    })
    .withAutomaticReconnect([0, 2000, 5000, 10000, 30000])
    .configureLogging(signalR.LogLevel.Warning)
    .build();
}

export const notificationApiService = {
  async getNotifications(params?: {
    category?: NotificationCategory;
    isRead?: boolean;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<NotificationListResponse> {
    const query = new URLSearchParams();
    if (params?.category) query.set('category', params.category);
    if (typeof params?.isRead === 'boolean') query.set('isRead', String(params.isRead));
    if (params?.search?.trim()) query.set('search', params.search.trim());
    query.set('page', String(params?.page ?? 1));
    query.set('pageSize', String(params?.pageSize ?? 100));

    const qs = query.toString();
    return apiRequest<NotificationListResponse>(`/v1/notifications${qs ? `?${qs}` : ''}`);
  },

  async getUnreadCount(): Promise<{ unreadCount: number }> {
    return apiRequest<{ unreadCount: number }>('/v1/notifications/unread-count');
  },

  async markAsRead(id: string): Promise<void> {
    await apiRequest<void>(`/v1/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
    });
  },

  async markAsUnread(id: string): Promise<void> {
    await apiRequest<void>(`/v1/notifications/${encodeURIComponent(id)}/unread`, {
      method: 'PATCH',
    });
  },

  async markAllAsRead(): Promise<void> {
    await apiRequest<void>('/v1/notifications/read-all', {
      method: 'PATCH',
    });
  },

  async deleteNotification(id: string): Promise<void> {
    await apiRequest<void>(`/v1/notifications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },

  async broadcast(
    payload: AdminBroadcastNotificationPayload
  ): Promise<AdminBroadcastNotificationResponse> {
    return apiRequest<AdminBroadcastNotificationResponse>('/v1/admin/notifications/broadcast', {
      method: 'POST',
      body: {
        title: payload.title,
        summary: payload.summary,
        category: payload.category ?? 'system',
        to: payload.to?.trim() || null,
        userIds: payload.userIds && payload.userIds.length > 0 ? payload.userIds : null,
      },
    });
  },

  async getAdminNotifications(params?: {
    search?: string;
    category?: NotificationCategory | '';
    isRead?: boolean;
    page?: number;
    pageSize?: number;
  }): Promise<PaginatedResult<AdminNotificationItem>> {
    const query = new URLSearchParams();
    if (params?.search?.trim()) query.set('search', params.search.trim());
    if (params?.category) query.set('category', params.category);
    if (typeof params?.isRead === 'boolean') query.set('isRead', String(params.isRead));
    query.set('page', String(params?.page ?? 1));
    query.set('pageSize', String(params?.pageSize ?? 20));

    return apiRequest<PaginatedResult<AdminNotificationItem>>(
      `/v1/admin/notifications?${query.toString()}`
    );
  },

  async deleteAdminNotification(id: string): Promise<void> {
    await apiRequest<void>(`/v1/admin/notifications/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
