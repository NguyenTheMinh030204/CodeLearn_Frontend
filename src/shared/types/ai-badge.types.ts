export type AiMode =
  | 'Tutor'
  | 'ExplainCode'
  | 'DebugAssistant'
  | 'Hint'
  | 'CodeReview'
  | 'LessonQA';

export type AiMessageRole = 'User' | 'Assistant' | 'System';

export interface AiConversation {
  id: string;
  userId: string;
  mode: AiMode;
  title: string;
  lessonId: string | null;
  problemId: string | null;
  languageId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AiMessage {
  id: string;
  conversationId: string;
  role: AiMessageRole;
  content: string;
  codeSnapshot: string | null;
  submissionId: string | null;
  referencedLessonTitle?: string | null;
  createdAt: string;
}

export interface AiUsageLog {
  id: string;
  userId: string;
  mode: AiMode;
  totalTokens: number;
  status: 'Success' | 'Failed';
  createdAt: string;
}

export type BadgeCriteriaType =
  | 'SolvedCount'
  | 'TotalPoints'
  | 'LessonsCompleted'
  | 'CoursesCompleted';

export interface BadgeEntity {
  id: string;
  code: string;
  name: string;
  description: string;
  iconUrl?: string | null;
  criteriaType: BadgeCriteriaType;
  criteriaThreshold: number;
}

export interface UserBadge {
  userId: string;
  badgeId: string;
  earnedAt: string;
}
