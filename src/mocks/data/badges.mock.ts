import type { BadgeEntity, UserBadge } from '@/shared/types/ai-badge.types';
import { MOCK_COURSES } from './courses.mock';
import { MOCK_CHAPTERS } from './chapters.mock';
import { MOCK_LESSONS } from './lessons.mock';
import { MOCK_ENROLLMENTS, MOCK_LESSON_PROGRESSES } from './enrollments.mock';
import { MOCK_PROBLEMS } from './problems.mock';
import { MOCK_USER_SOLVED_PROBLEMS } from './submissions.mock';
import { MOCK_USERS } from './users.mock';
import { APP_CONFIG } from '@/config/app-config';

export const MOCK_BADGES: BadgeEntity[] = [
  {
    id: 'bdg-first-solve',
    code: 'FIRST_SOLVE',
    name: 'Bước đầu tiên',
    description: 'Giải thành công (Accepted) bài tập lập trình đầu tiên.',
    criteriaType: 'SolvedCount',
    criteriaThreshold: 1,
  },
  {
    id: 'bdg-solver-10',
    code: 'SOLVER_10',
    name: 'Kiên trì luyện tập',
    description: 'Giải thành công 10 bài tập lập trình khác nhau.',
    criteriaType: 'SolvedCount',
    criteriaThreshold: 10,
  },
  {
    id: 'bdg-solver-50',
    code: 'SOLVER_50',
    name: 'Chinh phục thuật toán',
    description: 'Giải thành công 50 bài tập lập trình khác nhau.',
    criteriaType: 'SolvedCount',
    criteriaThreshold: 50,
  },
  {
    id: 'bdg-solver-100',
    code: 'SOLVER_100',
    name: 'Bậc thầy giải đề',
    description: 'Giải thành công 100 bài tập lập trình khác nhau.',
    criteriaType: 'SolvedCount',
    criteriaThreshold: 100,
  },
  {
    id: 'bdg-point-100',
    code: 'POINT_100',
    name: 'Cột mốc 100 điểm',
    description: 'Đạt tối thiểu 100 điểm tích lũy từ các bài tập Accepted.',
    criteriaType: 'TotalPoints',
    criteriaThreshold: 100,
  },
  {
    id: 'bdg-lesson-10',
    code: 'LESSON_10',
    name: 'Học viên chăm chỉ',
    description: 'Hoàn thành tối thiểu 10 bài học trên hệ thống.',
    criteriaType: 'LessonsCompleted',
    criteriaThreshold: 10,
  },
  {
    id: 'bdg-course-1',
    code: 'COURSE_1',
    name: 'Hoàn thành khóa học đầu tiên',
    description: 'Hoàn thành toàn bộ bài học của 1 khóa học.',
    criteriaType: 'CoursesCompleted',
    criteriaThreshold: 1,
  },
  {
    id: 'bdg-course-5',
    code: 'COURSE_5',
    name: 'Chuyên gia học tập',
    description: 'Hoàn thành toàn bộ bài học của 5 khóa học.',
    criteriaType: 'CoursesCompleted',
    criteriaThreshold: 5,
  },
];

// Tính user_badges nhất quán từ dữ liệu học tập và bài giải
export const MOCK_USER_BADGES: UserBadge[] = MOCK_USERS.filter((u) => u.role === 'Client').flatMap((user) => {
  const solved = MOCK_USER_SOLVED_PROBLEMS.filter((sp) => sp.userId === user.id);
  const totalPoints = solved.reduce((sum, sp) => {
    const p = MOCK_PROBLEMS.find((pr) => pr.id === sp.problemId);
    return sum + (p ? APP_CONFIG.pointsByDifficulty[p.difficulty] : 0);
  }, 0);
  const lessonsCompleted = MOCK_LESSON_PROGRESSES.filter((lp) => lp.userId === user.id && lp.isCompleted).length;

  const coursesCompleted = MOCK_ENROLLMENTS.filter((enr) => {
    if (enr.userId !== user.id) return false;
    const course = MOCK_COURSES.find((c) => c.id === enr.courseId);
    if (!course) return false;
    const chapterIds = MOCK_CHAPTERS.filter((ch) => ch.courseId === course.id).map((ch) => ch.id);
    const lessonIds = MOCK_LESSONS.filter((l) => chapterIds.includes(l.chapterId)).map((l) => l.id);
    if (lessonIds.length === 0) return false;
    return lessonIds.every((lid) =>
      MOCK_LESSON_PROGRESSES.some((lp) => lp.userId === user.id && lp.lessonId === lid && lp.isCompleted)
    );
  }).length;

  return MOCK_BADGES.filter((badge) => {
    if (badge.criteriaType === 'SolvedCount') return solved.length >= badge.criteriaThreshold;
    if (badge.criteriaType === 'TotalPoints') return totalPoints >= badge.criteriaThreshold;
    if (badge.criteriaType === 'LessonsCompleted') return lessonsCompleted >= badge.criteriaThreshold;
    if (badge.criteriaType === 'CoursesCompleted') return coursesCompleted >= badge.criteriaThreshold;
    return false;
  }).map((badge) => ({
    userId: user.id,
    badgeId: badge.id,
    earnedAt: '2026-11-28T10:00:00Z',
  }));
});
