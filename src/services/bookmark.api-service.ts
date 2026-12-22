import { apiRequest } from '@/shared/api/http-client';

export type BookmarkTargetType = 'Lesson' | 'Problem';

export interface BookmarkItem {
  id: string;
  targetType: BookmarkTargetType;
  targetId: string;
  title: string;
  subtitle?: string | null;
  code?: string | null;
  url: string;
  badge?: string | null;
  isLocked?: boolean;
  lockReason?: string | null;
  createdAt: string;
}

export interface ToggleBookmarkResponse {
  isBookmarked: boolean;
}

export const bookmarkApiService = {
  getBookmarks(targetType?: BookmarkTargetType): Promise<BookmarkItem[]> {
    const query = targetType ? `?targetType=${encodeURIComponent(targetType)}` : '';
    return apiRequest<BookmarkItem[]>(`/v1/bookmarks${query}`, { auth: true });
  },

  checkBookmark(targetType: BookmarkTargetType, targetId: string): Promise<ToggleBookmarkResponse> {
    const params = new URLSearchParams({ targetType, targetId });
    return apiRequest<ToggleBookmarkResponse>(`/v1/bookmarks/check?${params.toString()}`, {
      auth: true,
    });
  },

  toggleBookmark(
    targetType: BookmarkTargetType,
    targetId: string
  ): Promise<ToggleBookmarkResponse> {
    return apiRequest<ToggleBookmarkResponse>('/v1/bookmarks/toggle', {
      method: 'POST',
      auth: true,
      body: { targetType, targetId },
    });
  },
};
