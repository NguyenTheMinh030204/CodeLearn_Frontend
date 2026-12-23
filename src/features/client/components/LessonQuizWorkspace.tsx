import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import {
  quizApiService,
  type QuizReviewItem,
  type QuizState,
  type SubmitQuizResult,
} from '@/services/quiz.api-service';
import { ROUTES } from '@/app/routes/route-paths';
import { Button } from '@/shared/components/ui/Button';
import { Badge } from '@/shared/components/ui/Badge';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { useToast } from '@/shared/components/feedback/Toast';
import { cn } from '@/shared/utils/cn';

interface LessonQuizWorkspaceProps {
  lessonId: string;
  lessonTitle: string;
  chapterTitle: string;
  onPassed?: () => Promise<void> | void;
}

function formatSeconds(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function LessonQuizWorkspace({
  lessonId,
  lessonTitle,
  chapterTitle,
  onPassed,
}: LessonQuizWorkspaceProps) {
  const { showToast } = useToast();
  const [state, setState] = useState<QuizState | null>(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [lastResult, setLastResult] = useState<SubmitQuizResult | null>(null);
  const [cooldownLeft, setCooldownLeft] = useState(0);

  const loadQuiz = useCallback(async () => {
    setLoading(true);
    try {
      const res = await quizApiService.getQuizState(lessonId);
      setState(res);
      setAnswers({});
      if (res.nextAttemptAt) {
        const diff = Math.max(0, Math.ceil((new Date(res.nextAttemptAt).getTime() - Date.now()) / 1000));
        setCooldownLeft(diff);
      } else {
        setCooldownLeft(0);
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải bài kiểm tra.', 'error');
    } finally {
      setLoading(false);
    }
  }, [lessonId, showToast]);

  useEffect(() => {
    setLastResult(null);
    loadQuiz();
  }, [loadQuiz]);

  useEffect(() => {
    if (cooldownLeft <= 0) return;
    const timer = window.setInterval(() => {
      setCooldownLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          loadQuiz();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [cooldownLeft > 0, loadQuiz]);

  const handleSubmit = async () => {
    if (!state?.activeAttemptId || submitting) return;

    const unanswered = state.questions.filter((q) => !answers[q.id]);
    if (unanswered.length > 0) {
      showToast(`Vui lòng trả lời đầy đủ tất cả ${state.questions.length} câu hỏi.`, 'warning');
      return;
    }

    setSubmitting(true);
    try {
      const result = await quizApiService.submitQuiz(lessonId, {
        attemptId: state.activeAttemptId,
        answers: state.questions.map((q) => ({
          questionId: q.id,
          selectedOptionId: answers[q.id],
        })),
      });
      setLastResult(result);

      if (result.passed) {
        showToast('Chúc mừng! Bạn đã vượt qua bài kiểm tra.', 'success');
        await onPassed?.();
        await loadQuiz();
      } else {
        showToast(`Bạn đạt ${result.scorePercent}% (cần ${result.passScorePercent}%).`, 'warning');
        if (result.nextAttemptAt) {
          const diff = Math.max(
            0,
            Math.ceil((new Date(result.nextAttemptAt).getTime() - Date.now()) / 1000)
          );
          setCooldownLeft(diff);
        }
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Nộp bài kiểm tra thất bại.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return (
      <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-8 text-center text-[14px] text-[#637189]">
        Đang tải bài kiểm tra...
      </div>
    );
  }

  if (!state) {
    return null;
  }

  const reviewItems: QuizReviewItem[] | null =
    lastResult?.passed && lastResult.reviewItems
      ? lastResult.reviewItems
      : state.isCompleted && state.lastPassedReview
        ? state.lastPassedReview
        : null;

  const answeredCount = Object.keys(answers).length;

  return (
    <div className="rounded-[12px] border border-[#E5E1EF] bg-white p-5 sm:p-8 space-y-6 shadow-xs">
      <header className="pb-4 border-b border-[#E5E1EF] space-y-3">
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone="purple" icon={<ClipboardCheck className="h-3 w-3" />}>
            Kiểm tra cuối chương • {chapterTitle}
          </Badge>
          <Badge tone="info">Đạt tối thiểu {state.passScorePercent}%</Badge>
          {state.isCompleted && <Badge tone="success">Đã vượt qua</Badge>}
        </div>

        <h1 className="text-[22px] sm:text-[26px] font-bold text-[#17243A] tracking-tight">
          {lessonTitle}
        </h1>

        <div className="flex flex-wrap items-center gap-4 text-[13px] text-[#637189]">
          <span>
            Số câu mỗi lượt: <strong className="text-[#17243A]">{state.questionCountPerAttempt}</strong>
            {state.totalPoolQuestions > state.questionCountPerAttempt && (
              <> (bốc ngẫu nhiên từ {state.totalPoolQuestions} câu)</>
            )}
          </span>
          <span>
            Số lượt đã nộp: <strong className="text-[#17243A]">{state.attemptCount}</strong>
          </span>
          {state.attemptCount > 0 && (
            <span>
              Điểm cao nhất: <strong className="text-[#17243A]">{state.bestScorePercent}%</strong>
            </span>
          )}
        </div>
      </header>

      {/* Kết quả lượt vừa nộp khi CHƯA ĐẠT (không lộ câu sai và đáp án) */}
      {lastResult && !lastResult.passed && (
        <div className="rounded-[10px] border border-[#FDE68A] bg-[#FFFBEB] p-4 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="h-5 w-5 text-[#D97706] shrink-0 mt-0.5" />
              <div>
                <p className="text-[14px] font-semibold text-[#92400E]">
                  Chưa đạt yêu cầu: {lastResult.correctCount}/{lastResult.totalQuestions} câu đúng (
                  {lastResult.scorePercent}% / cần {lastResult.passScorePercent}%)
                </p>
                <p className="text-[13px] text-[#B45309] mt-0.5">
                  Để đảm bảo nắm vững kiến thức, hệ thống không hiển thị đáp án khi chưa đạt.
                </p>
              </div>
            </div>
            {cooldownLeft <= 0 && (
              <Button
                size="sm"
                variant="outline"
                leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                onClick={() => {
                  setLastResult(null);
                  loadQuiz();
                }}
              >
                Làm lại ngay
              </Button>
            )}
          </div>

          {lastResult.reviewHints.length > 0 && (
            <div className="pt-2 border-t border-[#FDE68A] space-y-1.5">
              <p className="text-[12.5px] font-medium text-[#92400E]">
                Kiến thức bạn nên xem lại trước khi thử lại:
              </p>
              <div className="flex flex-wrap gap-2">
                {lastResult.reviewHints.map((hint) => (
                  <Link
                    key={hint.lessonId}
                    to={ROUTES.CLIENT.LESSON_LEARNING(hint.lessonId)}
                    className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#F59E0B]/40 bg-white px-2.5 py-1 text-[12.5px] font-medium text-[#92400E] hover:bg-[#FEF3C7] transition-colors"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    <span>{hint.lessonTitle}</span>
                    <span className="text-[#B45309]">({hint.wrongCount} câu chưa đúng)</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* Cooldown khi sai liên tiếp 3 lần */}
      {cooldownLeft > 0 && (
        <div className="rounded-[10px] border border-[#FECACA] bg-[#FEF2F2] p-4 flex items-center gap-3">
          <Clock className="h-5 w-5 text-[#DC2626] shrink-0" />
          <div className="text-[13.5px] text-[#991B1B]">
            Bạn đã trả lời chưa đạt nhiều lần liên tiếp. Vui lòng ôn lại bài học và thử lại sau{' '}
            <strong className="font-mono">{formatSeconds(cooldownLeft)}</strong>.
          </div>
        </div>
      )}

      {/* Chế độ xem lại đáp án & giải thích sau khi ĐÃ ĐẠT */}
      {state.isCompleted && reviewItems && reviewItems.length > 0 ? (
        <div className="space-y-4">
          <div className="rounded-[10px] border border-[#BBF7D0] bg-[#F0FDF4] p-4 flex items-center gap-3">
            <CheckCircle2 className="h-5 w-5 text-[#16A34A] shrink-0" />
            <div className="text-[13.5px] text-[#166534]">
              Bạn đã vượt qua bài kiểm tra này với điểm cao nhất{' '}
              <strong>{state.bestScorePercent}%</strong>. Dưới đây là chi tiết đáp án và giải thích
              để củng cố kiến thức.
            </div>
          </div>

          <div className="space-y-4">
            {reviewItems.map((item, idx) => (
              <div
                key={item.questionId}
                className={cn(
                  'rounded-[10px] border p-4 space-y-2.5',
                  item.isCorrect
                    ? 'border-[#BBF7D0] bg-[#F0FDF4]/40'
                    : 'border-[#FECACA] bg-[#FEF2F2]/40'
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-[12px] font-semibold uppercase tracking-wide text-[#637189]">
                    Câu {idx + 1}
                  </span>
                  {item.isCorrect ? (
                    <Badge tone="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                      Chính xác
                    </Badge>
                  ) : (
                    <Badge tone="error" icon={<XCircle className="h-3 w-3" />}>
                      Chưa đúng
                    </Badge>
                  )}
                </div>
                <MarkdownRenderer content={item.contentMarkdown} />
                {item.explanation && (
                  <div className="rounded-[8px] bg-white border border-[#E5E1EF] p-3 text-[13px] text-[#334155]">
                    <span className="font-semibold text-[#17243A]">Giải thích: </span>
                    {item.explanation}
                  </div>
                )}
                {!item.isCorrect && item.relatedLessonId && item.relatedLessonTitle && (
                  <Link
                    to={ROUTES.CLIENT.LESSON_LEARNING(item.relatedLessonId)}
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-medium text-[#6D28D9] hover:underline"
                  >
                    <BookOpen className="h-3.5 w-3.5" />
                    Ôn lại bài: {item.relatedLessonTitle}
                  </Link>
                )}
              </div>
            ))}
          </div>
        </div>
      ) : state.totalPoolQuestions === 0 ? (
        <div className="rounded-[10px] border border-[#E5E1EF] bg-[#F8FAFC] p-6 text-center text-[14px] text-[#637189]">
          Bài kiểm tra này chưa có câu hỏi nào.
        </div>
      ) : cooldownLeft <= 0 && !lastResult ? (
        <div className="space-y-5">
          {state.questions.map((q, idx) => (
            <div
              key={q.id}
              className="rounded-[10px] border border-[#E5E1EF] bg-[#FAF9FC] p-4 sm:p-5 space-y-3"
            >
              <div className="text-[12px] font-semibold uppercase tracking-wide text-[#6D28D9]">
                Câu {idx + 1} / {state.questions.length}
              </div>
              <MarkdownRenderer content={q.contentMarkdown} />
              <div className="space-y-2 pt-1">
                {q.options.map((opt, optIdx) => {
                  const selected = answers[q.id] === opt.id;
                  const letter = String.fromCharCode(65 + optIdx);
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      onClick={() => setAnswers((prev) => ({ ...prev, [q.id]: opt.id }))}
                      className={cn(
                        'w-full text-left flex items-start gap-3 rounded-[8px] border px-3.5 py-2.5 text-[14px] transition-colors cursor-pointer',
                        selected
                          ? 'border-[#6D28D9] bg-[#F3E8FF]/60 text-[#17243A] font-medium'
                          : 'border-[#E5E1EF] bg-white text-[#334155] hover:border-[#C4B5FD] hover:bg-[#FAF8FF]'
                      )}
                    >
                      <span
                        className={cn(
                          'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[12px] font-semibold border',
                          selected
                            ? 'bg-[#6D28D9] border-[#6D28D9] text-white'
                            : 'bg-[#F8FAFC] border-[#CBD5E1] text-[#475569]'
                        )}
                      >
                        {letter}
                      </span>
                      <span className="pt-0.5 leading-relaxed">{opt.content}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          ))}

          <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
            <span className="text-[13px] text-[#637189]">
              Đã chọn <strong>{answeredCount}</strong> / {state.questions.length} câu hỏi
            </span>
            <Button
              variant="primary"
              size="md"
              loading={submitting}
              disabled={!state.activeAttemptId || answeredCount < state.questions.length}
              leftIcon={<Send className="h-4 w-4" />}
              onClick={handleSubmit}
            >
              Nộp bài kiểm tra
            </Button>
          </div>
        </div>
      ) : null}
    </div>
  );
}
