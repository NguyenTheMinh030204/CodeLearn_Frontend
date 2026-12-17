import { apiRequest } from '@/shared/api/http-client';

export interface RoadmapCourseItem {
  courseId: string;
  courseCode: string;
  courseTitle: string;
  courseSlug: string;
  thumbnailUrl?: string | null;
  level: string;
  categoryName: string;
  categoryCode: string;
  lessonCount: number;
  totalDurationMinutes: number;
  isPublished: boolean;
  orderIndex: number;
  isEnrolled: boolean;
  completedLessonsCount: number;
  progressPercent: number;
}

export interface RoadmapItem {
  id: string;
  code: string;
  title: string;
  description?: string | null;
  isPublished: boolean;
  courseCount: number;
  totalLessons: number;
  totalDurationMinutes: number;
  completedCoursesCount: number;
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
  courses: RoadmapCourseItem[];
}

export interface UpsertRoadmapPayload {
  title: string;
  description?: string | null;
  isPublished: boolean;
  courseIds: string[];
}

export const roadmapApiService = {
  async getRoadmaps(): Promise<RoadmapItem[]> {
    return apiRequest<RoadmapItem[]>('/v1/roadmaps');
  },

  async getAdminRoadmaps(): Promise<RoadmapItem[]> {
    return apiRequest<RoadmapItem[]>('/v1/admin/roadmaps');
  },

  async createRoadmap(payload: UpsertRoadmapPayload): Promise<RoadmapItem> {
    return apiRequest<RoadmapItem>('/v1/admin/roadmaps', {
      method: 'POST',
      body: payload,
    });
  },

  async updateRoadmap(id: string, payload: UpsertRoadmapPayload): Promise<RoadmapItem> {
    return apiRequest<RoadmapItem>(`/v1/admin/roadmaps/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
  },

  async deleteRoadmap(id: string): Promise<void> {
    await apiRequest<void>(`/v1/admin/roadmaps/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
