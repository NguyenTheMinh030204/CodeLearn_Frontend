import { apiRequest } from '@/shared/api/http-client';

export interface LessonNoteItem {
  id: string;
  lessonId: string;
  timestampSeconds: number | null;
  content: string;
  createdAt: string;
  updatedAt: string;
}

export interface LessonNoteSummaryItem {
  id: string;
  lessonId: string;
  lessonTitle: string;
  chapterTitle: string;
  courseId: string;
  courseTitle: string;
  timestampSeconds: number | null;
  content: string;
  url: string;
  createdAt: string;
  updatedAt: string;
  isLocked: boolean;
  lockReason?: string | null;
}

export interface PagedLessonNotesResponse {
  items: LessonNoteSummaryItem[];
  totalCount: number;
  page: number;
  pageSize: number;
}

export interface CreateLessonNotePayload {
  lessonId: string;
  timestampSeconds: number | null;
  content: string;
}

export interface UpdateLessonNotePayload {
  content: string;
  timestampSeconds?: number | null;
}

export const noteApiService = {
  getLessonNotes(lessonId: string): Promise<LessonNoteItem[]> {
    return apiRequest<LessonNoteItem[]>(`/v1/notes/lessons/${lessonId}`, { auth: true });
  },

  getMyNotes(params?: {
    courseId?: string;
    lessonId?: string;
    search?: string;
    page?: number;
    pageSize?: number;
  }): Promise<PagedLessonNotesResponse> {
    const searchParams = new URLSearchParams();
    if (params?.courseId) searchParams.set('courseId', params.courseId);
    if (params?.lessonId) searchParams.set('lessonId', params.lessonId);
    if (params?.search?.trim()) searchParams.set('search', params.search.trim());
    if (params?.page) searchParams.set('page', String(params.page));
    if (params?.pageSize) searchParams.set('pageSize', String(params.pageSize));
    const qs = searchParams.toString();
    return apiRequest<PagedLessonNotesResponse>(`/v1/notes${qs ? `?${qs}` : ''}`, { auth: true });
  },

  createNote(payload: CreateLessonNotePayload): Promise<LessonNoteItem> {
    return apiRequest<LessonNoteItem>('/v1/notes', {
      method: 'POST',
      auth: true,
      body: payload,
    });
  },

  updateNote(noteId: string, payload: UpdateLessonNotePayload): Promise<LessonNoteItem> {
    return apiRequest<LessonNoteItem>(`/v1/notes/${noteId}`, {
      method: 'PUT',
      auth: true,
      body: payload,
    });
  },

  deleteNote(noteId: string): Promise<void> {
    return apiRequest<void>(`/v1/notes/${noteId}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
