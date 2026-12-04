import type { Enrollment, LessonProgress } from '@/shared/types/learning.types';

export const MOCK_ENROLLMENTS: Enrollment[] = [
  // Minh (usr-client-01): đang học 4 khóa, hoàn thành 1 khóa
  { userId: 'usr-client-01', courseId: 'crs-01', enrolledAt: '2026-02-12T08:00:00Z', completedAt: '2026-03-20T16:00:00Z' },
  { userId: 'usr-client-01', courseId: 'crs-03', enrolledAt: '2026-03-25T09:00:00Z', completedAt: null },
  { userId: 'usr-client-01', courseId: 'crs-08', enrolledAt: '2026-06-10T10:00:00Z', completedAt: null },
  { userId: 'usr-client-01', courseId: 'crs-10', enrolledAt: '2026-09-01T11:00:00Z', completedAt: null },

  // Lan (usr-client-02): đang học 3 khóa, hoàn thành 1 khóa
  { userId: 'usr-client-02', courseId: 'crs-06', enrolledAt: '2026-03-05T08:00:00Z', completedAt: '2026-04-12T18:00:00Z' },
  { userId: 'usr-client-02', courseId: 'crs-08', enrolledAt: '2026-04-15T09:00:00Z', completedAt: null },
  { userId: 'usr-client-02', courseId: 'crs-04', enrolledAt: '2026-07-02T14:00:00Z', completedAt: null },

  // An (usr-client-03): đang học 2 khóa
  { userId: 'usr-client-03', courseId: 'crs-09', enrolledAt: '2026-04-01T08:00:00Z', completedAt: null },
  { userId: 'usr-client-03', courseId: 'crs-10', enrolledAt: '2026-05-10T08:00:00Z', completedAt: null },

  // Khoa (usr-client-04): người mới, mới đăng ký 1 khóa
  { userId: 'usr-client-04', courseId: 'crs-02', enrolledAt: '2026-09-14T08:00:00Z', completedAt: null },

  // Hà (usr-client-05): học nhiều
  { userId: 'usr-client-05', courseId: 'crs-03', enrolledAt: '2026-04-10T08:00:00Z', completedAt: '2026-05-20T12:00:00Z' },
  { userId: 'usr-client-05', courseId: 'crs-04', enrolledAt: '2026-05-22T08:00:00Z', completedAt: null },
];

export const MOCK_LESSON_PROGRESSES: LessonProgress[] = [
  // Minh hoàn thành toàn bộ 9 bài của crs-01 (01-1-1..01-3-3) + 4 bài của crs-03 + 2 bài của crs-08
  ...[1, 2, 3].flatMap((ch) =>
    [1, 2, 3].map((l) => ({
      userId: 'usr-client-01',
      lessonId: `les-01-${ch}-${l}`,
      isCompleted: true,
      completedAt: '2026-03-18T15:00:00Z',
      lastAccessedAt: '2026-03-20T16:00:00Z',
    }))
  ),
  { userId: 'usr-client-01', lessonId: 'les-03-1-1', isCompleted: true, completedAt: '2026-10-05T10:00:00Z', lastAccessedAt: '2026-10-05T10:00:00Z' },
  { userId: 'usr-client-01', lessonId: 'les-03-1-2', isCompleted: true, completedAt: '2026-10-06T10:00:00Z', lastAccessedAt: '2026-10-06T10:00:00Z' },
  { userId: 'usr-client-01', lessonId: 'les-03-1-3', isCompleted: true, completedAt: '2026-10-08T10:00:00Z', lastAccessedAt: '2026-10-08T10:00:00Z' },
  { userId: 'usr-client-01', lessonId: 'les-03-2-1', isCompleted: true, completedAt: '2026-10-10T10:00:00Z', lastAccessedAt: '2026-10-10T10:00:00Z' },
  { userId: 'usr-client-01', lessonId: 'les-08-1-1', isCompleted: true, completedAt: '2026-11-28T09:00:00Z', lastAccessedAt: '2026-11-28T09:00:00Z' },
  { userId: 'usr-client-01', lessonId: 'les-08-1-2', isCompleted: false, completedAt: null, lastAccessedAt: '2026-12-01T14:00:00Z' },

  // Lan hoàn thành crs-06 (9 bài)
  ...[1, 2, 3].flatMap((ch) =>
    [1, 2, 3].map((l) => ({
      userId: 'usr-client-02',
      lessonId: `les-06-${ch}-${l}`,
      isCompleted: true,
      completedAt: '2026-04-12T18:00:00Z',
      lastAccessedAt: '2026-04-12T18:00:00Z',
    }))
  ),
  { userId: 'usr-client-02', lessonId: 'les-08-1-1', isCompleted: true, completedAt: '2026-11-20T10:00:00Z', lastAccessedAt: '2026-11-20T10:00:00Z' },

  // An hoàn thành 3 bài crs-10
  { userId: 'usr-client-03', lessonId: 'les-10-1-1', isCompleted: true, completedAt: '2026-11-12T10:00:00Z', lastAccessedAt: '2026-11-12T10:00:00Z' },
  { userId: 'usr-client-03', lessonId: 'les-10-1-2', isCompleted: true, completedAt: '2026-11-14T10:00:00Z', lastAccessedAt: '2026-11-14T10:00:00Z' },

  // Khoa hoàn thành 1 bài crs-02
  { userId: 'usr-client-04', lessonId: 'les-02-1-1', isCompleted: true, completedAt: '2026-11-22T09:00:00Z', lastAccessedAt: '2026-11-22T09:00:00Z' },

  // Hà hoàn thành crs-03 (9 bài) + 2 bài crs-04
  ...[1, 2, 3].flatMap((ch) =>
    [1, 2, 3].map((l) => ({
      userId: 'usr-client-05',
      lessonId: `les-03-${ch}-${l}`,
      isCompleted: true,
      completedAt: '2026-05-20T12:00:00Z',
      lastAccessedAt: '2026-05-20T12:00:00Z',
    }))
  ),
  { userId: 'usr-client-05', lessonId: 'les-04-1-1', isCompleted: true, completedAt: '2026-11-25T10:00:00Z', lastAccessedAt: '2026-11-25T10:00:00Z' },
];
