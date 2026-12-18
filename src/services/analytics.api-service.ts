import { apiRequest } from '@/shared/api/http-client';
import type {
  AchievementItem,
  ActivityHeatmapData,
  ClientDashboardData,
  LeaderboardEntry,
  LeaderboardPeriod,
  PublicLearnerProfile,
} from '@/mocks/services/analytics.mock-service';

export interface AchievementsData {
  totalPoints: number;
  solvedCount: number;
  lessonsCompleted: number;
  coursesCompleted: number;
  badges: AchievementItem[];
}

export const analyticsApiService = {
  async getClientDashboard(_userId: string): Promise<ClientDashboardData> {
    return apiRequest<ClientDashboardData>('/v1/analytics/dashboard');
  },

  async getAchievements(_userId: string): Promise<AchievementsData> {
    return apiRequest<AchievementsData>('/v1/analytics/achievements');
  },

  async getLeaderboard(
    _currentUserId: string,
    period: LeaderboardPeriod
  ): Promise<LeaderboardEntry[]> {
    return apiRequest<LeaderboardEntry[]>(
      `/v1/analytics/leaderboard?period=${encodeURIComponent(period)}`
    );
  },

  async getPublicProfile(userId: string): Promise<PublicLearnerProfile> {
    return apiRequest<PublicLearnerProfile>(`/v1/analytics/learners/${userId}/profile`);
  },

  async getMyActivityHeatmap(days = 365): Promise<ActivityHeatmapData> {
    return apiRequest<ActivityHeatmapData>(`/v1/analytics/activity-heatmap?days=${days}`);
  },

  async getPublicActivityHeatmap(userId: string, days = 365): Promise<ActivityHeatmapData> {
    return apiRequest<ActivityHeatmapData>(
      `/v1/analytics/learners/${userId}/activity-heatmap?days=${days}`
    );
  },
};
