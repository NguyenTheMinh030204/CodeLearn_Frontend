import type { MockDatabaseState } from './store';

export function validateMockIntegrity(db: MockDatabaseState): string[] {
  const errors: string[] = [];
  const userIds = new Set(db.users.map((u) => u.id));
  const categoryIds = new Set(db.categories.map((c) => c.id));
  const courseIds = new Set(db.courses.map((c) => c.id));
  const chapterIds = new Set(db.chapters.map((ch) => ch.id));
  const lessonIds = new Set(db.lessons.map((l) => l.id));
  const langIds = new Set(db.programmingLanguages.map((pl) => pl.id));
  const problemIds = new Set(db.problems.map((p) => p.id));
  const testCaseIds = new Set(db.testCases.map((tc) => tc.id));
  const submissionIds = new Set(db.submissions.map((s) => s.id));
  const conversationIds = new Set(db.aiConversations.map((c) => c.id));
  const badgeIds = new Set(db.badges.map((b) => b.id));

  for (const c of db.courses) {
    if (!categoryIds.has(c.categoryId)) errors.push(`Course ${c.id} has invalid categoryId ${c.categoryId}`);
  }
  for (const ch of db.chapters) {
    if (!courseIds.has(ch.courseId)) errors.push(`Chapter ${ch.id} has invalid courseId ${ch.courseId}`);
  }
  for (const l of db.lessons) {
    if (!chapterIds.has(l.chapterId)) errors.push(`Lesson ${l.id} has invalid chapterId ${l.chapterId}`);
  }
  for (const r of db.learningResources) {
    if (!lessonIds.has(r.lessonId)) errors.push(`Resource ${r.id} has invalid lessonId ${r.lessonId}`);
  }
  for (const e of db.enrollments) {
    if (!userIds.has(e.userId) || !courseIds.has(e.courseId)) {
      errors.push(`Enrollment ${e.userId}/${e.courseId} invalid`);
    }
  }
  for (const lp of db.lessonProgresses) {
    if (!userIds.has(lp.userId) || !lessonIds.has(lp.lessonId)) {
      errors.push(`LessonProgress ${lp.userId}/${lp.lessonId} invalid`);
    }
  }
  for (const pl of db.problemLanguages) {
    if (!problemIds.has(pl.problemId) || !langIds.has(pl.languageId)) {
      errors.push(`ProblemLanguage ${pl.problemId}/${pl.languageId} invalid`);
    }
  }
  for (const tc of db.testCases) {
    if (!problemIds.has(tc.problemId)) errors.push(`TestCase ${tc.id} has invalid problemId ${tc.problemId}`);
  }
  for (const s of db.submissions) {
    if (!userIds.has(s.userId) || !problemIds.has(s.problemId) || !langIds.has(s.languageId)) {
      errors.push(`Submission ${s.id} has invalid foreign key`);
    }
  }
  for (const str of db.submissionTestResults) {
    if (!submissionIds.has(str.submissionId) || !testCaseIds.has(str.testCaseId)) {
      errors.push(`SubmissionTestResult ${str.id} invalid`);
    }
  }
  const solvedKeys = new Set<string>();
  for (const usp of db.userSolvedProblems) {
    const key = `${usp.userId}::${usp.problemId}`;
    if (solvedKeys.has(key)) errors.push(`Duplicate UserSolvedProblem ${key}`);
    solvedKeys.add(key);
  }
  for (const conv of db.aiConversations) {
    if (!userIds.has(conv.userId)) errors.push(`Conversation ${conv.id} invalid userId`);
  }
  for (const msg of db.aiMessages) {
    if (!conversationIds.has(msg.conversationId)) errors.push(`Message ${msg.id} invalid conversationId`);
  }
  for (const ub of db.userBadges) {
    if (!userIds.has(ub.userId) || !badgeIds.has(ub.badgeId)) errors.push(`UserBadge ${ub.userId}/${ub.badgeId} invalid`);
  }

  return errors;
}
