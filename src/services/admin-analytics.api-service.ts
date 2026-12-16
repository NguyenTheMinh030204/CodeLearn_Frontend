import { apiRequest } from '@/shared/api/http-client';
import type { AdminDashboardStats } from '@/mocks/services/admin.mock-service';
import type { BadgeCriteriaType, BadgeEntity } from '@/shared/types/ai-badge.types';

export interface AdminBadgeItem extends BadgeEntity {
  earnedCount: number;
}

export const adminAnalyticsApiService = {
  async getDashboardStats(): Promise<AdminDashboardStats> {
    return apiRequest<AdminDashboardStats>('/v1/admin/dashboard');
  },

  async getBadges(): Promise<AdminBadgeItem[]> {
    return apiRequest<AdminBadgeItem[]>('/v1/admin/badges');
  },

  async saveBadge(payload: {
    id?: string;
    code: string;
    name: string;
    description: string;
    iconUrl?: string | null;
    criteriaType: BadgeCriteriaType;
    criteriaThreshold: number;
  }): Promise<AdminBadgeItem> {
    const body = {
      code: payload.code.trim(),
      name: payload.name.trim(),
      description: payload.description.trim(),
      iconUrl: payload.iconUrl?.trim() || null,
      criteriaType: payload.criteriaType,
      criteriaThreshold: payload.criteriaThreshold,
    };

    if (payload.id) {
      return apiRequest<AdminBadgeItem>(`/v1/admin/badges/${payload.id}`, {
        method: 'PUT',
        body,
      });
    }

    return apiRequest<AdminBadgeItem>('/v1/admin/badges', {
      method: 'POST',
      body,
    });
  },

  async uploadBadgeIcon(badgeId: string, file: File): Promise<AdminBadgeItem> {
    const formData = new FormData();
    formData.append('file', file);
    return apiRequest<AdminBadgeItem>(`/v1/admin/badges/${badgeId}/icon`, {
      method: 'POST',
      body: formData,
    });
  },

  async deleteBadge(id: string): Promise<void> {
    await apiRequest<void>(`/v1/admin/badges/${id}`, {
      method: 'DELETE',
    });
  },
};
