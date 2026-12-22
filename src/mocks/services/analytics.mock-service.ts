import { APP_CONFIG } from '@/config/app-config';
import { mockStore, simulateDelay } from '@/mocks/store';
import type { BadgeEntity } from '@/shared/types/ai-badge.types';
import type { CourseListItem } from './learning.mock-service';
import type { ProblemListItem } from '@/services/judge.api-service';

export interface ActivityChartPoint {
  dateLabel: string;
  lessonsCompleted: number;
  submissionsCount: number;
}

export interface ClientDashboardData {
  enrolledCoursesCount: number;
  completedLessonsCount: number;
  solvedProblemsCount: number;
  totalSubmissionsCount: number;
  acceptedRatePercent: number;
  totalPoints: number;
  activityChart: ActivityChartPoint[];
  recentCourses: CourseListItem[];
  recommendedProblems: ProblemListItem[];
}

export interface AchievementItem extends BadgeEntity {
  isEarned: boolean;
  earnedAt: string | null;
  currentProgress: number;
}

export type LeaderboardPeriod = 'week' | 'month' | 'all';

export interface LeaderboardEntry {
  rank: number;
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  solvedCount: number;
  totalPoints: number;
  acceptedCount: number;
  isCurrentUser: boolean;
  totalSolveDurationSeconds?: number | null;
}

export interface ActivityHeatmapDay {
  date: string;
  lessonsCompleted: number;
  submissionsCount: number;
  total: number;
  level: 0 | 1 | 2 | 3 | 4;
}

export interface ActivityHeatmapData {
  currentStreak: number;
  longestStreak: number;
  isActiveToday: boolean;
  totalActiveDays: number;
  totalActivities: number;
  days: ActivityHeatmapDay[];
}

export interface CategorySkill {
  categoryCode: string;
  categoryName: string;
  lessonsCompleted: number;
  problemsSolved: number;
}

export interface CompletedCourseSummary {
  courseId: string;
  code: string;
  title: string;
  categoryName: string;
  level: string;
  completedAt: string;
}

export interface RecentContestSummary {
  contestId: string;
  code: string;
  title: string;
  startAt: string;
  solvedCount: number;
  totalProblems: number;
  totalPoints: number;
}

export interface PublicLearnerProfile {
  userId: string;
  fullName: string;
  avatarUrl: string | null;
  bio: string | null;
  joinedAt: string;
  rank: number;
  totalPoints: number;
  solvedCount: number;
  acceptedCount: number;
  totalSubmissionsCount: number;
  acceptedRatePercent: number;
  solvedByDifficulty: {
    easy: number;
    medium: number;
    hard: number;
  };
  lessonsCompleted: number;
  coursesCompleted: number;
  enrolledCoursesCount: number;
  totalBadgesCount: number;
  earnedBadges: Array<{
    id: string;
    code: string;
    name: string;
    iconUrl: string | null;
  }>;
  categorySkills?: CategorySkill[];
  completedCourses?: CompletedCourseSummary[];
  recentContests?: RecentContestSummary[];
}

export const analyticsMockService = {
  async getClientDashboard(userId: string): Promise<ClientDashboardData> {
    await simulateDelay();

    const userEnrollments = mockStore.enrollments.filter((e) => e.userId === userId);
    const completedLessonsCount = mockStore.lessonProgresses.filter(
      (lp) => lp.userId === userId && lp.isCompleted
    ).length;

    const solvedList = mockStore.userSolvedProblems.filter((sp) => sp.userId === userId);
    const userSubmissions = mockStore.submissions.filter((s) => s.userId === userId);
    const acceptedSubs = userSubmissions.filter((s) => s.status === 'Accepted').length;
    const acceptedRatePercent =
      userSubmissions.length > 0 ? Math.round((acceptedSubs / userSubmissions.length) * 100) : 0;

    const totalPoints = solvedList.reduce((sum, sp) => {
      const p = mockStore.problems.find((pr) => pr.id === sp.problemId);
      return sum + (p ? APP_CONFIG.pointsByDifficulty[p.difficulty] : 0);
    }, 0);

    // Biểu đồ hoạt động 7 ngày gần nhất từ dữ liệu thực trong store
    const base = new Date('2026-12-03T00:00:00Z');
    const activityChart: ActivityChartPoint[] = [];
    for (let i = 6; i >= 0; i--) {
      const day = new Date(base.getTime() - i * 86400000);
      const dayIso = day.toISOString().slice(0, 10);
      const label = `${String(day.getUTCDate()).padStart(2, '0')}/${String(day.getUTCMonth() + 1).padStart(2, '0')}`;
      const subsOnDay = userSubmissions.filter((s) => s.submittedAt.slice(0, 10) === dayIso).length;
      const lessonsOnDay = mockStore.lessonProgresses.filter(
        (lp) => lp.userId === userId && lp.isCompleted && lp.completedAt?.slice(0, 10) === dayIso
      ).length;
      activityChart.push({
        dateLabel: label,
        lessonsCompleted: lessonsOnDay,
        submissionsCount: subsOnDay,
      });
    }

    const recentCourses: CourseListItem[] = userEnrollments.slice(0, 3).map((enr) => {
      const course = mockStore.courses.find((c) => c.id === enr.courseId)!;
      const cat = mockStore.categories.find((c) => c.id === course.categoryId);
      const chapters = mockStore.chapters.filter((ch) => ch.courseId === course.id);
      const chIds = new Set(chapters.map((ch) => ch.id));
      const lessons = mockStore.lessons.filter((l) => chIds.has(l.chapterId) && l.isPublished);
      const completed = lessons.filter((l) =>
        mockStore.lessonProgresses.some(
          (lp) => lp.userId === userId && lp.lessonId === l.id && lp.isCompleted
        )
      ).length;
      const totalDurationMinutes = lessons.reduce((sum, l) => sum + (l.durationMinutes ?? 0), 0);
      const enrolledCount = mockStore.enrollments.filter((e) => e.courseId === course.id).length;
      return {
        ...course,
        categoryName: cat?.name ?? 'Khác',
        categoryCode: cat?.code ?? 'OTHER',
        chapterCount: chapters.length,
        lessonCount: lessons.length,
        completedLessonsCount: completed,
        progressPercent: lessons.length > 0 ? Math.round((completed / lessons.length) * 100) : 0,
        isEnrolled: true,
        totalDurationMinutes,
        enrolledCount,
        averageRating: null,
        ratingCount: 0,
      };
    });

    const solvedSet = new Set(solvedList.map((sp) => sp.problemId));
    const recommendedProblems: ProblemListItem[] = mockStore.problems
      .filter((p) => p.isPublished && !solvedSet.has(p.id))
      .slice(0, 4)
      .map((p) => {
        const cat = mockStore.categories.find((c) => c.id === p.categoryId);
        return {
          ...p,
          categoryName: cat?.name ?? 'Khác',
          isSolved: false,
          attemptCount: userSubmissions.filter((s) => s.problemId === p.id).length,
          allowedLanguageCount: mockStore.problemLanguages.filter((pl) => pl.problemId === p.id).length,
        };
      });

    return {
      enrolledCoursesCount: userEnrollments.length,
      completedLessonsCount,
      solvedProblemsCount: solvedList.length,
      totalSubmissionsCount: userSubmissions.length,
      acceptedRatePercent,
      totalPoints,
      activityChart,
      recentCourses,
      recommendedProblems,
    };
  },

  async getAchievements(userId: string): Promise<{
    totalPoints: number;
    solvedCount: number;
    lessonsCompleted: number;
    coursesCompleted: number;
    badges: AchievementItem[];
  }> {
    await simulateDelay();
    const solvedList = mockStore.userSolvedProblems.filter((sp) => sp.userId === userId);
    const totalPoints = solvedList.reduce((sum, sp) => {
      const p = mockStore.problems.find((pr) => pr.id === sp.problemId);
      return sum + (p ? APP_CONFIG.pointsByDifficulty[p.difficulty] : 0);
    }, 0);
    const lessonsCompleted = mockStore.lessonProgresses.filter(
      (lp) => lp.userId === userId && lp.isCompleted
    ).length;

    const coursesCompleted = mockStore.enrollments.filter((enr) => {
      if (enr.userId !== userId) return false;
      const chIds = mockStore.chapters.filter((ch) => ch.courseId === enr.courseId).map((ch) => ch.id);
      const lIds = mockStore.lessons.filter((l) => chIds.includes(l.chapterId)).map((l) => l.id);
      return (
        lIds.length > 0 &&
        lIds.every((lid) =>
          mockStore.lessonProgresses.some(
            (lp) => lp.userId === userId && lp.lessonId === lid && lp.isCompleted
          )
        )
      );
    }).length;

    const badges: AchievementItem[] = mockStore.badges.map((badge) => {
      let currentProgress = 0;
      if (badge.criteriaType === 'SolvedCount') currentProgress = solvedList.length;
      if (badge.criteriaType === 'TotalPoints') currentProgress = totalPoints;
      if (badge.criteriaType === 'LessonsCompleted') currentProgress = lessonsCompleted;
      if (badge.criteriaType === 'CoursesCompleted') currentProgress = coursesCompleted;

      const userBadge = mockStore.userBadges.find(
        (ub) => ub.userId === userId && ub.badgeId === badge.id
      );
      const isEarned = Boolean(userBadge) || currentProgress >= badge.criteriaThreshold;

      return {
        ...badge,
        isEarned,
        earnedAt: userBadge?.earnedAt ?? (isEarned ? new Date().toISOString() : null),
        currentProgress,
      };
    });

    return {
      totalPoints,
      solvedCount: solvedList.length,
      lessonsCompleted,
      coursesCompleted,
      badges,
    };
  },

  async getLeaderboard(currentUserId: string, period: LeaderboardPeriod): Promise<LeaderboardEntry[]> {
    await simulateDelay();
    const nowMs = new Date('2026-12-03T23:59:59Z').getTime();
    const cutoffMs =
      period === 'week'
        ? nowMs - 7 * 86400000
        : period === 'month'
          ? nowMs - 30 * 86400000
          : 0;

    const clients = mockStore.users.filter((u) => u.role === 'Client' && !u.isLocked);
    const entries = clients.map((user) => {
      const solvedInPeriod = mockStore.userSolvedProblems.filter((sp) => {
        if (sp.userId !== user.id) return false;
        return cutoffMs === 0 || new Date(sp.solvedAt).getTime() >= cutoffMs;
      });
      const totalPoints = solvedInPeriod.reduce((sum, sp) => {
        const p = mockStore.problems.find((pr) => pr.id === sp.problemId);
        return sum + (p ? APP_CONFIG.pointsByDifficulty[p.difficulty] : 0);
      }, 0);
      const acceptedCount = mockStore.submissions.filter(
        (s) =>
          s.userId === user.id &&
          s.status === 'Accepted' &&
          (cutoffMs === 0 || new Date(s.submittedAt).getTime() >= cutoffMs)
      ).length;

      return {
        rank: 0,
        userId: user.id,
        fullName: user.fullName,
        avatarUrl: user.avatarUrl,
        solvedCount: solvedInPeriod.length,
        totalPoints,
        acceptedCount,
        isCurrentUser: user.id === currentUserId,
      };
    });

    entries.sort((a, b) => {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount;
      return b.acceptedCount - a.acceptedCount;
    });

    return entries.map((e, idx) => ({ ...e, rank: idx + 1 }));
  },

  async getPublicProfile(userId: string): Promise<PublicLearnerProfile> {
    await simulateDelay(120);
    // Chỉ trả hồ sơ công khai cho tài khoản Client đang hoạt động, không lộ thông tin cá nhân (PII).
    const user = mockStore.users.find((u) => u.id === userId && u.role === 'Client' && !u.isLocked);
    if (!user) {
      throw new Error('Không tìm thấy hồ sơ học viên.');
    }

    const allLeaderboard = await this.getLeaderboard(userId, 'all');
    const rank = allLeaderboard.find((e) => e.userId === userId)?.rank ?? 0;

    const solvedList = mockStore.userSolvedProblems.filter((sp) => sp.userId === userId);
    const solvedByDifficulty = { easy: 0, medium: 0, hard: 0 };
    let totalPoints = 0;

    for (const sp of solvedList) {
      const problem = mockStore.problems.find((pr) => pr.id === sp.problemId);
      if (!problem) continue;
      totalPoints += APP_CONFIG.pointsByDifficulty[problem.difficulty];
      if (problem.difficulty === 'Easy') solvedByDifficulty.easy += 1;
      if (problem.difficulty === 'Medium') solvedByDifficulty.medium += 1;
      if (problem.difficulty === 'Hard') solvedByDifficulty.hard += 1;
    }

    const userSubmissions = mockStore.submissions.filter((s) => s.userId === userId);
    const acceptedCount = userSubmissions.filter((s) => s.status === 'Accepted').length;
    const acceptedRatePercent =
      userSubmissions.length > 0 ? Math.round((acceptedCount / userSubmissions.length) * 100) : 0;

    const enrolledCoursesCount = mockStore.enrollments.filter((e) => e.userId === userId).length;
    const lessonsCompleted = mockStore.lessonProgresses.filter(
      (lp) => lp.userId === userId && lp.isCompleted
    ).length;

    const coursesCompleted = mockStore.enrollments.filter((enr) => {
      if (enr.userId !== userId) return false;
      const chIds = mockStore.chapters.filter((ch) => ch.courseId === enr.courseId).map((ch) => ch.id);
      const lIds = mockStore.lessons.filter((l) => chIds.includes(l.chapterId)).map((l) => l.id);
      return (
        lIds.length > 0 &&
        lIds.every((lid) =>
          mockStore.lessonProgresses.some(
            (lp) => lp.userId === userId && lp.lessonId === lid && lp.isCompleted
          )
        )
      );
    }).length;

    const earnedBadges = mockStore.badges
      .map((badge) => {
        let currentProgress = 0;
        if (badge.criteriaType === 'SolvedCount') currentProgress = solvedList.length;
        if (badge.criteriaType === 'TotalPoints') currentProgress = totalPoints;
        if (badge.criteriaType === 'LessonsCompleted') currentProgress = lessonsCompleted;
        if (badge.criteriaType === 'CoursesCompleted') currentProgress = coursesCompleted;

        const userBadge = mockStore.userBadges.find(
          (ub) => ub.userId === userId && ub.badgeId === badge.id
        );
        const isEarned = Boolean(userBadge) || currentProgress >= badge.criteriaThreshold;
        if (!isEarned) return null;

        return {
          id: badge.id,
          code: badge.code,
          name: badge.name,
          iconUrl: badge.iconUrl ?? null,
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null);

    return {
      userId: user.id,
      fullName: user.fullName,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      joinedAt: user.createdAt,
      rank,
      totalPoints,
      solvedCount: solvedList.length,
      acceptedCount,
      totalSubmissionsCount: userSubmissions.length,
      acceptedRatePercent,
      solvedByDifficulty,
      lessonsCompleted,
      coursesCompleted,
      enrolledCoursesCount,
      totalBadgesCount: mockStore.badges.length,
      earnedBadges,
      categorySkills: [],
      completedCourses: [],
      recentContests: [],
    };
  },

  async getMyActivityHeatmap(days = 365): Promise<ActivityHeatmapData> {
    await simulateDelay(80);
    return {
      currentStreak: 0,
      longestStreak: 0,
      isActiveToday: false,
      totalActiveDays: 0,
      totalActivities: 0,
      days: Array.from({ length: Math.min(Math.max(days, 30), 365) }, (_, idx) => {
        const d = new Date(Date.now() - (days - 1 - idx) * 86400000);
        return {
          date: d.toISOString().slice(0, 10),
          lessonsCompleted: 0,
          submissionsCount: 0,
          total: 0,
          level: 0 as const,
        };
      }),
    };
  },

  async getPublicActivityHeatmap(_userId: string, days = 365): Promise<ActivityHeatmapData> {
    return this.getMyActivityHeatmap(days);
  },
};
