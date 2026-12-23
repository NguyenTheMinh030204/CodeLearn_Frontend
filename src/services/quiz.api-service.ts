import { apiRequest } from '@/shared/api/http-client';

export interface QuizOptionClient {
  id: string;
  content: string;
}

export interface QuizQuestionClient {
  id: string;
  contentMarkdown: string;
  options: QuizOptionClient[];
}

export interface QuizReviewHint {
  lessonId: string;
  lessonTitle: string;
  wrongCount: number;
}

export interface QuizReviewItem {
  questionId: string;
  contentMarkdown: string;
  selectedOptionId: string | null;
  correctOptionId: string;
  isCorrect: boolean;
  explanation: string | null;
  relatedLessonId: string | null;
  relatedLessonTitle: string | null;
}

export interface QuizState {
  lessonId: string;
  passScorePercent: number;
  totalPoolQuestions: number;
  questionCountPerAttempt: number;
  isCompleted: boolean;
  bestScorePercent: number;
  attemptCount: number;
  consecutiveFailCount: number;
  nextAttemptAt: string | null;
  activeAttemptId: string | null;
  questions: QuizQuestionClient[];
  lastPassedReview: QuizReviewItem[] | null;
}

export interface SubmitQuizResult {
  attemptId: string;
  correctCount: number;
  totalQuestions: number;
  scorePercent: number;
  passScorePercent: number;
  passed: boolean;
  nextAttemptAt: string | null;
  reviewHints: QuizReviewHint[];
  reviewItems: QuizReviewItem[] | null;
}

export interface AdminQuizOption {
  id: string;
  content: string;
  isCorrect: boolean;
  orderIndex: number;
}

export interface AdminQuizQuestion {
  id: string;
  lessonId: string;
  relatedLessonId: string | null;
  relatedLessonTitle: string | null;
  contentMarkdown: string;
  explanation: string | null;
  orderIndex: number;
  isActive: boolean;
  options: AdminQuizOption[];
  createdAt: string;
  updatedAt: string;
}

export interface UpsertQuizQuestionPayload {
  contentMarkdown: string;
  explanation: string | null;
  relatedLessonId: string | null;
  orderIndex: number;
  isActive: boolean;
  options: Array<{
    content: string;
    isCorrect: boolean;
    orderIndex: number;
  }>;
}

export const quizApiService = {
  getQuizState(lessonId: string): Promise<QuizState> {
    return apiRequest<QuizState>(`/v1/lessons/${encodeURIComponent(lessonId)}/quiz`);
  },

  submitQuiz(
    lessonId: string,
    payload: { attemptId: string; answers: Array<{ questionId: string; selectedOptionId: string }> }
  ): Promise<SubmitQuizResult> {
    return apiRequest<SubmitQuizResult>(`/v1/lessons/${encodeURIComponent(lessonId)}/quiz/submit`, {
      method: 'POST',
      body: payload,
    });
  },

  adminGetQuestions(lessonId: string): Promise<AdminQuizQuestion[]> {
    return apiRequest<AdminQuizQuestion[]>(
      `/v1/admin/lessons/${encodeURIComponent(lessonId)}/quiz/questions`
    );
  },

  adminCreateQuestion(
    lessonId: string,
    payload: UpsertQuizQuestionPayload
  ): Promise<AdminQuizQuestion> {
    return apiRequest<AdminQuizQuestion>(
      `/v1/admin/lessons/${encodeURIComponent(lessonId)}/quiz/questions`,
      { method: 'POST', body: payload }
    );
  },

  adminUpdateQuestion(
    questionId: string,
    payload: UpsertQuizQuestionPayload
  ): Promise<AdminQuizQuestion> {
    return apiRequest<AdminQuizQuestion>(
      `/v1/admin/quiz-questions/${encodeURIComponent(questionId)}`,
      { method: 'PUT', body: payload }
    );
  },

  adminDeleteQuestion(questionId: string): Promise<void> {
    return apiRequest<void>(`/v1/admin/quiz-questions/${encodeURIComponent(questionId)}`, {
      method: 'DELETE',
    });
  },
};
