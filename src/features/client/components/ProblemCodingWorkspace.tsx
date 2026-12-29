import { lazy, Suspense, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Clock,
  Code2,
  Copy,
  Cpu,
  ExternalLink,
  Eye,
  FileText,
  GripHorizontal,
  GripVertical,
  Lock,
  Maximize2,
  Minimize2,
  Minus,
  Play,
  Plus,
  RotateCcw,
  Send,
  Terminal,
  Timer,
  Trash2,
  XCircle,
} from 'lucide-react';
import { Link } from 'react-router-dom';
import { useAiContext } from '@/app/providers/AiContextProvider';
import { useAuth } from '@/app/providers/AuthProvider';
import { useTheme } from '@/app/providers/ThemeProvider';
import { getProblemDifficultyLabel } from '@/shared/types/judge.types';
import { ROUTES } from '@/app/routes/route-paths';
import {
  judgeService,
  type LessonDetailView,
  type ProblemWorkspaceData,
  type RunCodeResult,
  type SubmissionDetailView,
} from '@/services';
import { CodeBlock } from '@/shared/components/data-display/CodeBlock';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { CelebrationBurst } from '@/shared/components/feedback/CelebrationBurst';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { InlineLoadingSkeleton, PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Tabs } from '@/shared/components/ui/Tabs';
import { Textarea } from '@/shared/components/ui/Textarea';
import { cn } from '@/shared/utils/cn';
import { formatFileSize, formatMemoryKb } from '@/shared/utils/format';

// Chỉ lazy-load Monaco Editor khi vào màn hình làm bài lập trình.
const MonacoEditor = lazy(() => import('@monaco-editor/react'));

type ConsoleTab = 'preview' | 'input' | 'run' | 'submit';

export interface ProblemCodingWorkspaceProps {
  problemId: string;
  contestId?: string;
  onAccepted?: () => void | Promise<void>;
  onSubmitted?: () => void | Promise<void>;
  onWorkspaceLoaded?: (workspace: ProblemWorkspaceData) => void;
  lessonContext?: {
    chapterTitle: string;
    lessonTitle: string;
    lessonContentMarkdown?: string;
    resources?: LessonDetailView['resources'];
  };
}

function buildPreviewSrcDoc(sourceCode: string, langCode?: string): string {
  if (langCode === 'react') {
    const safeCode = sourceCode.replace(/<\/script>/gi, '<\\/script>');
    return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <style>
    body { margin: 0; font-family: system-ui, -apple-system, sans-serif; background: #ffffff; color: #0f172a; }
    .preview-error { margin: 16px; padding: 12px 14px; border-radius: 8px; background: #fef2f2; border: 1px solid #fecaca; color: #b91c1c; font-size: 13px; white-space: pre-wrap; }
  </style>
  <script crossorigin src="https://unpkg.com/react@18/umd/react.development.js"></script>
  <script crossorigin src="https://unpkg.com/react-dom@18/umd/react-dom.development.js"></script>
  <script src="https://unpkg.com/@babel/standalone/babel.min.js"></script>
</head>
<body>
  <div id="root"></div>
  <script>
    window.addEventListener('error', function (e) {
      var root = document.getElementById('root');
      if (root) {
        root.innerHTML = '<div class="preview-error">Lỗi thực thi: ' + (e.message || 'Không thể render') + '</div>';
      }
    });
  </script>
  <script type="text/babel">
    ${safeCode}
    const rootEl = document.getElementById('root');
    if (typeof App === 'function' && window.ReactDOM && window.React) {
      ReactDOM.createRoot(rootEl).render(<App />);
    } else if (!window.React || !window.Babel) {
      rootEl.innerHTML = '<div class="preview-error">Không tải được React/Babel CDN (kiểm tra kết nối mạng).</div>';
    }
  </script>
</body>
</html>`;
  }

  if (/<html[\s>]/i.test(sourceCode) || /<!doctype\s+html/i.test(sourceCode)) {
    return sourceCode;
  }

  return `<!DOCTYPE html>
<html lang="vi">
<head><meta charset="UTF-8" /></head>
<body>${sourceCode}</body>
</html>`;
}

const DRAFT_CODE_PREFIX = 'codelearn:draft:code';
const DRAFT_LANG_PREFIX = 'codelearn:draft:lang';

function getDraftCodeKey(userId: string, problemUuid: string, languageId: string): string {
  return `${DRAFT_CODE_PREFIX}:${userId}:${problemUuid}:${languageId}`;
}

function getDraftLangKey(userId: string, problemUuid: string): string {
  return `${DRAFT_LANG_PREFIX}:${userId}:${problemUuid}`;
}

function readDraftStorage(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function writeDraftStorage(key: string, value: string | null): void {
  try {
    if (value === null) {
      window.localStorage.removeItem(key);
    } else {
      window.localStorage.setItem(key, value);
    }
  } catch {
    // Bỏ qua nếu trình duyệt chặn hoặc đầy localStorage.
  }
}

export function ProblemCodingWorkspace({
  problemId,
  contestId,
  onAccepted,
  onSubmitted,
  onWorkspaceLoaded,
  lessonContext,
}: ProblemCodingWorkspaceProps) {
  const { user } = useAuth();
  const { theme } = useTheme();
  const { setAiContext, clearAiContext } = useAiContext();
  const { showToast } = useToast();

  const [workspace, setWorkspace] = useState<ProblemWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLangId, setSelectedLangId] = useState('');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');
  const [editorFontSize, setEditorFontSize] = useState(14);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [zenMode, setZenMode] = useState(false);
  const [celebrating, setCelebrating] = useState(false);
  const runActionRef = useRef<() => void>(() => {});
  const submitActionRef = useRef<() => void>(() => {});

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState<RunCodeResult | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmissionDetailView | null>(null);

  const [statementTab, setStatementTab] = useState<'problem' | 'guide'>('problem');
  const [consoleTab, setConsoleTab] = useState<ConsoleTab>('input');
  const [previewKey, setPreviewKey] = useState(0);
  const [consoleCollapsed, setConsoleCollapsed] = useState(false);
  const [mobileTab, setMobileTab] = useState<'description' | 'editor' | 'result'>('description');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Tỷ lệ chia đôi màn hình ngang (%) và chiều cao editor dọc (px) trên desktop
  const [leftWidthPercent, setLeftWidthPercent] = useState(44);
  const [editorHeight, setEditorHeight] = useState(430);
  const [startingAttempt, setStartingAttempt] = useState(false);
  const [nowMs, setNowMs] = useState(() => Date.now());
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingHorizontalRef = useRef(false);
  const draggingVerticalRef = useRef(false);
  const verticalStartYRef = useRef(0);
  const lastClipboardToastRef = useRef(0);

  const notifyBlockedClipboard = () => {
    const now = Date.now();
    if (now - lastClipboardToastRef.current < 2500) return;
    lastClipboardToastRef.current = now;
    showToast('Không cho phép sao chép hoặc dán mã nguồn trong trình soạn thảo.', 'warning');
  };

  const handleBlockedClipboard = (e: React.ClipboardEvent) => {
    e.preventDefault();
    e.stopPropagation();
    notifyBlockedClipboard();
  };

  const handleBlockedClipboardKeyDown = (e: React.KeyboardEvent) => {
    if ((e.ctrlKey || e.metaKey) && ['c', 'v', 'x'].includes(e.key.toLowerCase())) {
      e.preventDefault();
      e.stopPropagation();
      notifyBlockedClipboard();
    }
  };
  const verticalStartHeightRef = useRef(430);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (draggingHorizontalRef.current && containerRef.current) {
        const rect = containerRef.current.getBoundingClientRect();
        const rawPercent = ((e.clientX - rect.left) / rect.width) * 100;
        setLeftWidthPercent(Math.min(60, Math.max(28, rawPercent)));
      }
      if (draggingVerticalRef.current) {
        const delta = e.clientY - verticalStartYRef.current;
        const nextHeight = Math.min(640, Math.max(240, verticalStartHeightRef.current + delta));
        setEditorHeight(nextHeight);
      }
    };
    const handleMouseUp = () => {
      draggingHorizontalRef.current = false;
      draggingVerticalRef.current = false;
      document.body.style.userSelect = '';
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
      document.body.style.userSelect = '';
    };
  }, []);

  const loadWorkspace = async () => {
    if (!user || !problemId) return;
    setLoading(true);
    setError('');
    setRunResult(null);
    setSubmitResult(null);
    setStatementTab('problem');
    setConsoleTab('input');
    setConsoleCollapsed(false);
    setMobileTab('description');

    try {
      const res = await judgeService.getProblemWorkspace(problemId, user.id);
      setWorkspace(res);
      onWorkspaceLoaded?.(res);
      if (res.allowedLanguages.length > 0) {
        const savedLangId = readDraftStorage(getDraftLangKey(user.id, res.problem.id));
        const matchedLang = savedLangId
          ? res.allowedLanguages.find((l) => l.id === savedLangId)
          : undefined;
        const initialLang = matchedLang ?? res.allowedLanguages[0];
        const savedCode = readDraftStorage(
          getDraftCodeKey(user.id, res.problem.id, initialLang.id)
        );
        setSelectedLangId(initialLang.id);
        setCode(savedCode ?? initialLang.starterCode);
      } else {
        setSelectedLangId('');
        setCode('');
      }
      setCustomInput(res.sampleTestCases[0]?.input ?? '');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải bài tập.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadWorkspace();
  }, [problemId, user?.id]);

  const activeLang = workspace?.allowedLanguages.find((l) => l.id === selectedLangId);

  const handleLanguageChange = (newLangId: string) => {
    setSelectedLangId(newLangId);
    const langObj = workspace?.allowedLanguages.find((l) => l.id === newLangId);
    if (langObj) {
      if (user && workspace) {
        writeDraftStorage(getDraftLangKey(user.id, workspace.problem.id), newLangId);
        const savedCode = readDraftStorage(
          getDraftCodeKey(user.id, workspace.problem.id, newLangId)
        );
        setCode(savedCode ?? langObj.starterCode);
      } else {
        setCode(langObj.starterCode);
      }
    }
  };

  const handleCodeChange = (nextCode: string) => {
    setCode(nextCode);
    if (!user || !workspace || !activeLang) return;
    const key = getDraftCodeKey(user.id, workspace.problem.id, activeLang.id);
    // Chỉ lưu nháp khi khác mã mẫu để tránh rác bộ nhớ trình duyệt.
    writeDraftStorage(key, nextCode === activeLang.starterCode ? null : nextCode);
  };

  const handleRequestResetCode = () => {
    if (!activeLang) return;
    if (code.trim() === activeLang.starterCode.trim()) {
      setCode(activeLang.starterCode);
      if (user && workspace) {
        writeDraftStorage(getDraftCodeKey(user.id, workspace.problem.id, activeLang.id), null);
      }
      showToast('Mã nguồn hiện tại đã giống mã mẫu.', 'info');
      return;
    }
    setResetConfirmOpen(true);
  };

  const handleConfirmResetCode = () => {
    if (activeLang) {
      setCode(activeLang.starterCode);
      if (user && workspace) {
        writeDraftStorage(getDraftCodeKey(user.id, workspace.problem.id, activeLang.id), null);
      }
      showToast('Đã khôi phục mã nguồn mẫu.', 'info');
    }
    setResetConfirmOpen(false);
  };

  const isPracticeScope =
    workspace?.problem.scope ? workspace.problem.scope === 'Practice' : !workspace?.problem.lessonId;
  const hasTimedAttempt = Boolean(
    workspace &&
      !lessonContext &&
      isPracticeScope &&
      workspace.problem.attemptDurationMinutes &&
      workspace.problem.attemptDurationMinutes > 0 &&
      !workspace.isSolved
  );
  const isEditorLocked = hasTimedAttempt && !workspace?.attemptStartedAt;
  const deadlineMs = workspace?.attemptDeadlineAt
    ? new Date(workspace.attemptDeadlineAt).getTime()
    : null;
  const remainingSeconds =
    deadlineMs !== null ? Math.max(0, Math.floor((deadlineMs - nowMs) / 1000)) : null;
  const isAttemptOvertime =
    hasTimedAttempt &&
    Boolean(workspace?.attemptStartedAt) &&
    (Boolean(workspace?.isOvertime) || (remainingSeconds !== null && remainingSeconds <= 0));

  useEffect(() => {
    if (!hasTimedAttempt || !deadlineMs || remainingSeconds === 0) return;
    const timer = window.setInterval(() => setNowMs(Date.now()), 1000);
    return () => window.clearInterval(timer);
  }, [hasTimedAttempt, deadlineMs, remainingSeconds]);

  const handleStartAttempt = async () => {
    if (!workspace || startingAttempt) return;
    setStartingAttempt(true);
    try {
      const attempt = await judgeService.startProblemAttempt(workspace.problem.id);
      setNowMs(Date.now());
      setWorkspace((prev) =>
        prev
          ? {
              ...prev,
              attemptStartedAt: attempt.startedAt,
              attemptDeadlineAt: attempt.deadlineAt,
              isOvertime: attempt.isOvertime,
            }
          : prev
      );
      showToast('Đã mở khóa trình soạn thảo và bắt đầu tính giờ.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể bắt đầu làm bài.', 'error');
    } finally {
      setStartingAttempt(false);
    }
  };

  const formatCountdown = (totalSec: number) => {
    const hrs = Math.floor(totalSec / 3600);
    const mins = Math.floor((totalSec % 3600) / 60);
    const secs = totalSec % 60;
    const pad = (n: number) => String(n).padStart(2, '0');
    return hrs > 0 ? `${hrs}:${pad(mins)}:${pad(secs)}` : `${pad(mins)}:${pad(secs)}`;
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedKey(key);
      window.setTimeout(() => setCopiedKey((prev) => (prev === key ? null : prev)), 1500);
    } catch {
      showToast('Không thể sao chép nội dung.', 'error');
    }
  };

  const handleRunCode = async () => {
    if (!workspace || !selectedLangId || running || submitting) return;
    setRunning(true);
    setConsoleCollapsed(false);
    setConsoleTab('run');
    try {
      const res = await judgeService.runCode(workspace.problem.id, selectedLangId, code, customInput);
      setRunResult(res);
      setMobileTab('result');
      showToast('Chạy thử hoàn tất.', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi khi chạy thử.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!user || !workspace || !selectedLangId || running || submitting) return;
    setSubmitting(true);
    setConsoleCollapsed(false);
    setConsoleTab('submit');
    try {
      const res = await judgeService.submitCode(
        user.id,
        workspace.problem.id,
        selectedLangId,
        code,
        contestId
      );
      setSubmitResult(res);
      setMobileTab('result');
      void onSubmitted?.();
      if (res.status === 'Accepted') {
        setCelebrating(true);
        showToast('Chúc mừng! Bài nộp đã đạt.', 'success');
        setWorkspace((prev) => (prev ? { ...prev, isSolved: true } : prev));
        await onAccepted?.();
      } else {
        showToast(`Kết quả chấm: ${res.status}`, 'warning');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Nộp bài thất bại.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  runActionRef.current = () => void handleRunCode();
  submitActionRef.current = () => void handleSubmitCode();

  // Phím tắt IDE: Ctrl+Enter chạy thử, Ctrl+Shift+Enter nộp bài, Esc thoát Zen Mode
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && zenMode && !resetConfirmOpen) {
        setZenMode(false);
        return;
      }
      if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        if (isEditorLocked) return;
        e.preventDefault();
        if (e.shiftKey) {
          submitActionRef.current();
        } else {
          runActionRef.current();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [zenMode, resetConfirmOpen, isEditorLocked]);

  useEffect(() => {
    if (!workspace) return;
    const lang = workspace.allowedLanguages.find((l) => l.id === selectedLangId);
    setAiContext({
      problemId: workspace.problem.id,
      problemCode: workspace.problem.code,
      problemTitle: workspace.problem.title,
      languageId: selectedLangId || undefined,
      languageName: lang?.name,
      codeSnapshot: code,
      submitStatus: submitResult?.status,
      submissionId: submitResult?.id,
    });
  }, [workspace, selectedLangId, code, submitResult?.status, submitResult?.id, setAiContext]);

  useEffect(() => {
    return () => clearAiContext();
  }, [clearAiContext]);

  const selectedLang = workspace?.allowedLanguages.find((l) => l.id === selectedLangId);
  const isFrontendUi =
    workspace?.problem.problemType === 'FrontendUI' ||
    selectedLang?.code === 'html' ||
    selectedLang?.code === 'react';

  useEffect(() => {
    if (isFrontendUi) {
      setConsoleTab('preview');
      setConsoleCollapsed(false);
    }
  }, [isFrontendUi, workspace?.problem.id]);

  const previewSrcDoc = useMemo(
    () => (isFrontendUi ? buildPreviewSrcDoc(code, selectedLang?.code) : ''),
    [isFrontendUi, code, selectedLang?.code]
  );

  if (loading) return <PageSkeleton />;
  if (error || !workspace) {
    return <ErrorState message={error || 'Không tìm thấy bài tập.'} onRetry={loadWorkspace} />;
  }

  const { problem, categoryName, allowedLanguages, sampleTestCases, isSolved } = workspace;
  const hasLessonGuide = Boolean(
    lessonContext &&
      (lessonContext.lessonContentMarkdown?.trim() || (lessonContext.resources?.length ?? 0) > 0)
  );

  const statementPanel = (
    <div className="space-y-5">
      {hasLessonGuide && (
        <Tabs
          activeKey={statementTab}
          onChange={(k) => setStatementTab(k as 'problem' | 'guide')}
          items={[
            { key: 'problem', label: 'Đề bài thực hành' },
            { key: 'guide', label: 'Hướng dẫn & Tài nguyên' },
          ]}
        />
      )}

      {statementTab === 'guide' && lessonContext ? (
        <div className="space-y-5">
          {lessonContext.lessonContentMarkdown?.trim() ? (
            <MarkdownRenderer content={lessonContext.lessonContentMarkdown} />
          ) : (
            <p className="text-[13.5px] text-[var(--color-muted)]">Bài thực hành này không có hướng dẫn bổ sung.</p>
          )}

          {lessonContext.resources && lessonContext.resources.length > 0 && (
            <div className="space-y-2.5 pt-3 border-t border-[var(--color-hairline-soft)]">
              <h3 className="text-[13.5px] font-semibold text-[var(--color-ink)]">Tài liệu đính kèm</h3>
              <ul className="space-y-2">
                {lessonContext.resources.map((res) => (
                  <li key={res.id}>
                    <a
                      href={res.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="block p-3 rounded-[8px] border border-[#E5E1EF] hover:border-[#6D28D9] hover:bg-[var(--color-surface-soft)] transition-colors space-y-1"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[13px] font-medium text-[#17243A]">
                          <FileText className="h-3.5 w-3.5 text-[#6D28D9] shrink-0" />
                          {res.title}
                        </span>
                        <ExternalLink className="h-3.5 w-3.5 text-[#637189] shrink-0" />
                      </div>
                      <div className="flex items-center gap-2 text-[11px] text-[#637189]">
                        <span>{res.resourceType}</span>
                        {res.fileSizeBytes != null && <span>• {formatFileSize(res.fileSizeBytes)}</span>}
                      </div>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      ) : (
        <>
          {/* Compact Problem Header */}
          <div className="space-y-3 pb-4 border-b border-[var(--color-hairline-soft)]">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-[5px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-2 py-0.5 text-[12px] font-semibold text-[var(--color-stone)]">
                {problem.code}
              </span>
              <Badge
                tone={
                  problem.difficulty === 'Easy'
                    ? 'success'
                    : problem.difficulty === 'Medium'
                      ? 'warning'
                      : 'error'
                }
              >
                {getProblemDifficultyLabel(problem.difficulty)}
              </Badge>
              <Badge tone="neutral">{categoryName}</Badge>
              {isSolved && (
                <Badge tone="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                  Đã giải
                </Badge>
              )}
            </div>

            <h1 className="text-[20px] sm:text-[22px] font-bold text-[var(--color-ink)] tracking-tight leading-snug">
              {problem.title}
            </h1>

            <div className="flex flex-wrap items-center gap-4 text-[12px] text-[var(--color-muted)]">
              <span
                className="inline-flex items-center gap-1.5"
                title="Thời gian thực thi tối đa cho mỗi test case khi hệ thống chấm bài (Time Limit)"
              >
                <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
                Giới hạn chạy code: <strong className="font-medium text-[var(--color-ink-secondary)]">{problem.timeLimitMs} ms</strong>
              </span>
              <span className="inline-flex items-center gap-1.5">
                <Cpu className="h-3.5 w-3.5 text-[#94A3B8]" />
                Giới hạn bộ nhớ: <strong className="font-medium text-[var(--color-ink-secondary)]">{formatMemoryKb(problem.memoryLimitKb)}</strong>
              </span>
              {isPracticeScope &&
                problem.attemptDurationMinutes != null &&
                problem.attemptDurationMinutes > 0 && (
                  <span
                    className="inline-flex items-center gap-1.5 text-[#6D28D9]"
                    title="Thời gian làm bài để được tính điểm, bắt đầu đếm khi nhấn Bắt đầu làm bài"
                  >
                    <Timer className="h-3.5 w-3.5 text-[#6D28D9]" />
                    Thời gian làm bài:{' '}
                    <strong className="font-semibold">{problem.attemptDurationMinutes} phút</strong>
                  </span>
                )}
            </div>
          </div>

          {/* Statement Markdown */}
          <div className="text-[14px] leading-relaxed text-[#1E293B]">
            <MarkdownRenderer content={problem.descriptionMarkdown} />
          </div>

          {/* SQL Init Script if applicable */}
          {problem.sqlInitScript && (
            <div className="space-y-2 pt-1">
              <h3 className="text-[13.5px] font-semibold text-[var(--color-ink)]">
                Kịch bản bảng dữ liệu mẫu (SQL)
              </h3>
              <CodeBlock code={problem.sqlInitScript} language="sql" />
            </div>
          )}

          {/* Sample Test Cases */}
          {sampleTestCases.length > 0 && (
            <div className="space-y-3 pt-2 border-t border-[var(--color-hairline-soft)]">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-[14px] font-semibold text-[var(--color-ink)]">
                  Ví dụ kiểm thử công khai
                </h3>
                <button
                  type="button"
                  disabled={running || submitting || isEditorLocked}
                  onClick={handleRunCode}
                  className="inline-flex items-center gap-1.5 h-7 px-2.5 rounded-[6px] border border-[var(--color-hairline)] bg-[var(--color-surface)] hover:bg-[#F5F3FF] hover:border-[#C4B5FD] text-[12px] font-medium text-[#6D28D9] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
                >
                  <Play className="h-3 w-3" />
                  <span>Chạy tất cả mẫu</span>
                </button>
              </div>
              {sampleTestCases.map((tc, idx) => {
                const inputKey = `in-${tc.id}`;
                const outputKey = `out-${tc.id}`;
                return (
                  <div
                    key={tc.id}
                    className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3.5 space-y-2.5 text-[13px]"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[12.5px] font-semibold text-[var(--color-ink)]">
                        Ví dụ {idx + 1}
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCustomInput(tc.input);
                          setConsoleCollapsed(false);
                          setConsoleTab('input');
                          showToast(`Đã nạp đầu vào Ví dụ ${idx + 1} vào ô chạy thử.`, 'info');
                        }}
                        className="inline-flex items-center gap-1 text-[11.5px] font-medium text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
                      >
                        <Terminal className="h-3 w-3" />
                        Dùng làm input
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-muted)]">
                            Đầu vào
                          </span>
                          {tc.input && (
                            <button
                              type="button"
                              onClick={() => void handleCopyText(tc.input, inputKey)}
                              className="inline-flex items-center gap-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors"
                              aria-label={`Sao chép đầu vào ví dụ ${idx + 1}`}
                            >
                              {copiedKey === inputKey ? (
                                <Check className="h-3 w-3 text-[#16A34A]" />
                              ) : (
                                <Copy className="h-3 w-3" />
                              )}
                              <span>{copiedKey === inputKey ? 'Đã chép' : 'Chép'}</span>
                            </button>
                          )}
                        </div>
                        <pre className="p-2.5 rounded-[7px] bg-[var(--color-surface)] border border-[var(--color-hairline)] text-[12px] text-[var(--color-ink)] overflow-x-auto whitespace-pre-wrap">
                          {tc.input || '(trống)'}
                        </pre>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium uppercase tracking-wider text-[var(--color-muted)]">
                            Đầu ra mong đợi
                          </span>
                          <button
                            type="button"
                            onClick={() => void handleCopyText(tc.expectedOutput, outputKey)}
                            className="inline-flex items-center gap-1 text-[11px] text-[var(--color-muted)] hover:text-[var(--color-ink)] transition-colors"
                            aria-label={`Sao chép đầu ra ví dụ ${idx + 1}`}
                          >
                            {copiedKey === outputKey ? (
                              <Check className="h-3 w-3 text-[#16A34A]" />
                            ) : (
                              <Copy className="h-3 w-3" />
                            )}
                            <span>{copiedKey === outputKey ? 'Đã chép' : 'Chép'}</span>
                          </button>
                        </div>
                        <pre className="p-2.5 rounded-[7px] bg-[var(--color-surface)] border border-[var(--color-hairline)] text-[12px] text-[var(--color-ink)] overflow-x-auto whitespace-pre-wrap">
                          {tc.expectedOutput}
                        </pre>
                      </div>
                    </div>

                    {tc.explanation && (
                      <p className="text-[12.5px] text-[var(--color-stone)] leading-relaxed pt-0.5">
                        <strong className="font-medium text-[var(--color-ink-secondary)]">Giải thích:</strong>{' '}
                        {tc.explanation}
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </>
      )}
    </div>
  );

  const isDarkEditor = theme === 'dark';

  const editorPanel = (
    <div
      className={cn(
        'flex flex-col rounded-[12px] border overflow-hidden',
        isDarkEditor
          ? 'border-[#2D2D30] bg-[#1E1E1E]'
          : 'border-[var(--color-hairline)] bg-[var(--color-surface)]'
      )}
    >
      {/* IDE Toolbar */}
      <div
        className={cn(
          'flex flex-wrap xl:flex-nowrap items-center justify-between gap-2 px-3 py-2 border-b',
          isDarkEditor
            ? 'border-[#333336] bg-[#252526]'
            : 'border-[var(--color-hairline)] bg-[var(--color-surface-soft)]'
        )}
      >
        <div className="flex items-center gap-1.5 min-w-0">
          <div className="relative inline-flex items-center">
            <Code2
              className={cn(
                'pointer-events-none absolute left-2.5 h-3.5 w-3.5',
                isDarkEditor ? 'text-[#A1A1AA]' : 'text-[var(--color-stone)]'
              )}
            />
            <select
              value={selectedLangId}
              onChange={(e) => handleLanguageChange(e.target.value)}
              aria-label="Chọn ngôn ngữ lập trình"
              style={{ WebkitAppearance: 'none', MozAppearance: 'none', appearance: 'none' }}
              className={cn(
                'h-8 appearance-none bg-none rounded-[6px] border pl-8 pr-7 text-[12.5px] font-medium focus:border-[var(--color-primary)] focus:outline-none cursor-pointer',
                isDarkEditor
                  ? 'border-[#3F3F46] bg-[#1E1E1E] text-[#F4F4F5]'
                  : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)]'
              )}
            >
              {allowedLanguages.map((l) => (
                <option key={l.id} value={l.id}>
                  {l.name}
                </option>
              ))}
            </select>
            <ChevronDown
              className={cn(
                'pointer-events-none absolute right-2 h-3.5 w-3.5',
                isDarkEditor ? 'text-[#A1A1AA]' : 'text-[var(--color-stone)]'
              )}
            />
          </div>

          <div
            className={cn(
              'hidden sm:inline-flex items-center rounded-[6px] border shrink-0',
              isDarkEditor
                ? 'border-[#3F3F46] bg-[#1E1E1E] text-[#D4D4D8]'
                : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink-secondary)]'
            )}
            aria-label="Kích thước chữ trình soạn thảo"
          >
            <button
              type="button"
              onClick={() => setEditorFontSize((s) => Math.max(12, s - 1))}
              className={cn(
                'px-1.5 py-1 rounded-l-[5px] transition-colors',
                isDarkEditor ? 'hover:bg-[#333336]' : 'hover:bg-[var(--color-surface-soft)]'
              )}
              title="Giảm cỡ chữ"
              aria-label="Giảm cỡ chữ"
            >
              <Minus className="h-3 w-3" />
            </button>
            <span className="px-1 text-[11px] tabular-nums select-none">
              {editorFontSize}px
            </span>
            <button
              type="button"
              onClick={() => setEditorFontSize((s) => Math.min(18, s + 1))}
              className={cn(
                'px-1.5 py-1 rounded-r-[5px] transition-colors',
                isDarkEditor ? 'hover:bg-[#333336]' : 'hover:bg-[var(--color-surface-soft)]'
              )}
              title="Tăng cỡ chữ"
              aria-label="Tăng cỡ chữ"
            >
              <Plus className="h-3 w-3" />
            </button>
          </div>

          <button
            type="button"
            onClick={handleRequestResetCode}
            title="Khôi phục mã nguồn mẫu"
            className={cn(
              'inline-flex items-center gap-1 h-8 px-2 rounded-[6px] text-[12px] font-medium transition-colors shrink-0',
              isDarkEditor
                ? 'text-[#D4D4D8] hover:text-white hover:bg-[#333336]'
                : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
            )}
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span className="hidden 2xl:inline">Khôi phục mẫu</span>
          </button>

          {/* Snap tỷ lệ chia khung đề bài / editor */}
          {!zenMode && (
            <div
              className={cn(
                'hidden lg:inline-flex items-center rounded-[6px] border p-0.5 text-[11px] font-mono shrink-0',
                isDarkEditor
                  ? 'border-[#3F3F46] bg-[#1E1E1E] text-[#A1A1AA]'
                  : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-stone)]'
              )}
              title="Đặt nhanh tỷ lệ khung đề bài / trình soạn thảo"
            >
              <button
                type="button"
                onClick={() => setLeftWidthPercent(44)}
                className={cn(
                  'px-1.5 py-0.5 rounded-[4px] transition-colors cursor-pointer',
                  Math.abs(leftWidthPercent - 44) < 5
                    ? isDarkEditor
                      ? 'bg-[#333336] text-white'
                      : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold'
                    : 'hover:text-[var(--color-ink)]'
                )}
              >
                45/55
              </button>
              <button
                type="button"
                onClick={() => setLeftWidthPercent(30)}
                className={cn(
                  'px-1.5 py-0.5 rounded-[4px] transition-colors cursor-pointer',
                  leftWidthPercent <= 35
                    ? isDarkEditor
                      ? 'bg-[#333336] text-white'
                      : 'bg-[var(--color-brand-soft)] text-[var(--color-brand)] font-semibold'
                    : 'hover:text-[var(--color-ink)]'
                )}
              >
                30/70
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={() => setZenMode((prev) => !prev)}
            title={zenMode ? 'Thoát chế độ tập trung (Esc)' : 'Mở rộng trình soạn thảo (Zen Mode)'}
            className={cn(
              'hidden lg:inline-flex items-center gap-1 h-8 px-2 rounded-[6px] text-[12px] font-medium transition-colors cursor-pointer shrink-0',
              zenMode
                ? 'bg-[var(--color-primary)] text-white'
                : isDarkEditor
                  ? 'text-[#D4D4D8] hover:text-white hover:bg-[#333336]'
                  : 'text-[var(--color-ink-secondary)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface)]'
            )}
          >
            {zenMode ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
            <span>{zenMode ? 'Thu gọn' : 'Zen'}</span>
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {hasTimedAttempt && workspace?.attemptStartedAt && (
            <div
              className={`inline-flex items-center gap-1 h-8 px-2 rounded-[6px] text-[11.5px] font-medium border whitespace-nowrap ${
                isAttemptOvertime
                  ? isDarkEditor
                    ? 'bg-[#7F1D1D]/40 border-[#EF4444]/50 text-[#FCA5A5]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#DC2626]'
                  : isDarkEditor
                    ? 'bg-[#2D2D30] border-[#3F3F46] text-[#E4E4E7]'
                    : 'bg-[var(--color-surface)] border-[var(--color-hairline)] text-[var(--color-ink)]'
              }`}
              title={
                isAttemptOvertime
                  ? 'Đã quá thời gian quy định: vẫn có thể nộp bài nhưng không được cộng điểm'
                  : 'Thời gian còn lại để được tính điểm'
              }
            >
              {isAttemptOvertime ? (
                <>
                  <AlertTriangle className="h-3.5 w-3.5 text-[#EF4444] shrink-0" />
                  <span>Quá giờ (0đ)</span>
                </>
              ) : (
                <>
                  <Clock className="h-3.5 w-3.5 text-[var(--color-brand)]" />
                  <span className="tabular-nums">
                    {remainingSeconds !== null ? formatCountdown(remainingSeconds) : '--:--'}
                  </span>
                </>
              )}
            </div>
          )}
          <button
            type="button"
            disabled={running || submitting || isEditorLocked}
            onClick={handleRunCode}
            title="Chạy thử (Ctrl + Enter)"
            className={cn(
              'inline-flex items-center justify-center gap-1.5 h-8 px-3 rounded-[7px] border text-[13px] font-medium disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer',
              isDarkEditor
                ? 'border-[#3F3F46] bg-[#2D2D30] text-[#F4F4F5] hover:bg-[#3F3F46] hover:text-white'
                : 'border-[var(--color-hairline)] bg-[var(--color-surface)] text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)]'
            )}
          >
            <Play className="h-3.5 w-3.5" />
            <span>{running ? 'Đang chạy...' : 'Chạy thử'}</span>
            <kbd className="hidden xl:inline-flex items-center px-1 rounded text-[10px] font-mono opacity-65 border border-current/25">
              ^↵
            </kbd>
          </button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Send className="h-3.5 w-3.5" />}
            loading={submitting}
            disabled={running || isEditorLocked}
            onClick={handleSubmitCode}
            title="Nộp bài (Ctrl + Shift + Enter)"
          >
            Nộp bài
          </Button>
        </div>
      </div>

      {/* Monaco Editor */}
      <div
        style={{ height: `${editorHeight}px` }}
        className={cn('relative w-full', isDarkEditor ? 'bg-[#1E1E1E]' : 'bg-white')}
        onCopyCapture={handleBlockedClipboard}
        onCutCapture={handleBlockedClipboard}
        onPasteCapture={handleBlockedClipboard}
        onKeyDownCapture={handleBlockedClipboardKeyDown}
        onContextMenu={(e) => e.preventDefault()}
      >
        {isEditorLocked && (
          <div className="absolute inset-0 z-20 flex flex-col items-center justify-center gap-3 bg-[#111827]/85 backdrop-blur-[2px] px-6 text-center">
            <div className="h-11 w-11 rounded-full bg-[#6D28D9]/20 border border-[#8B5CF6]/40 flex items-center justify-center text-[#C4B5FD]">
              <Lock className="h-5 w-5" />
            </div>
            <div className="space-y-1 max-w-md">
              <h3 className="text-[15px] font-semibold text-white">
                Bài tập có tính giờ ({workspace?.problem.attemptDurationMinutes} phút)
              </h3>
              <p className="text-[13px] text-[#CBD5E1]">
                Nhấn bắt đầu để mở khóa trình soạn thảo và khởi động đồng hồ. Nếu nộp quá thời gian,
                hệ thống vẫn chấm bài nhưng không cộng điểm tích lũy.
              </p>
            </div>
            <Button
              variant="primary"
              size="sm"
              loading={startingAttempt}
              onClick={handleStartAttempt}
            >
              Bắt đầu làm bài
            </Button>
          </div>
        )}
        <Suspense
          fallback={
            <InlineLoadingSkeleton
              dark
              label="Đang tải trình soạn thảo mã nguồn..."
              className="h-full rounded-none border-0"
            />
          }
        >
          <MonacoEditor
            height="100%"
            theme={theme === 'dark' ? 'vs-dark' : 'vs'}
            language={activeLang?.monacoLanguage ?? 'cpp'}
            value={code}
            onChange={(val) => handleCodeChange(val ?? '')}
            onMount={(editor, monaco) => {
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyC, () =>
                notifyBlockedClipboard()
              );
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyV, () =>
                notifyBlockedClipboard()
              );
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.KeyX, () =>
                notifyBlockedClipboard()
              );
              editor.addCommand(monaco.KeyMod.CtrlCmd | monaco.KeyCode.Enter, () =>
                runActionRef.current()
              );
              editor.addCommand(
                monaco.KeyMod.CtrlCmd | monaco.KeyMod.Shift | monaco.KeyCode.Enter,
                () => submitActionRef.current()
              );
            }}
            options={{
              minimap: { enabled: false },
              contextmenu: false,
              fontSize: editorFontSize,
              lineHeight: Math.round(editorFontSize * 1.55),
              fontFamily: 'JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              renderLineHighlight: 'all',
              cursorBlinking: 'smooth',
              readOnly: isEditorLocked,
              tabSize: 4,
              padding: { top: 12, bottom: 12 },
              scrollbar: {
                verticalScrollbarSize: 8,
                horizontalScrollbarSize: 8,
              },
            }}
          />
        </Suspense>
      </div>
    </div>
  );

  const consolePanel = (
    <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] overflow-hidden">
      {/* Console Tab Bar */}
      <div className="flex items-center justify-between gap-2 px-3 border-b border-[var(--color-hairline)] bg-[var(--color-surface-soft)]">
        <div className="flex items-center gap-1 overflow-x-auto">
          {isFrontendUi && (
            <button
              type="button"
              onClick={() => {
                setConsoleTab('preview');
                setConsoleCollapsed(false);
              }}
              className={cn(
                'inline-flex items-center gap-1.5 px-3 py-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors',
                consoleTab === 'preview' && !consoleCollapsed
                  ? 'border-[#6D28D9] text-[#6D28D9]'
                  : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
              )}
            >
              <Eye className="h-3.5 w-3.5" />
              Xem trước giao diện
            </button>
          )}
          <button
            type="button"
            onClick={() => {
              setConsoleTab('input');
              setConsoleCollapsed(false);
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors',
              consoleTab === 'input' && !consoleCollapsed
                ? 'border-[#6D28D9] text-[#6D28D9]'
                : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
            )}
          >
            <Terminal className="h-3.5 w-3.5" />
            Đầu vào chạy thử
          </button>

          <button
            type="button"
            onClick={() => {
              setConsoleTab('run');
              setConsoleCollapsed(false);
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors',
              consoleTab === 'run' && !consoleCollapsed
                ? 'border-[#6D28D9] text-[#6D28D9]'
                : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
            )}
          >
            <Play className="h-3.5 w-3.5" />
            Kết quả chạy thử
            {runResult && (
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  runResult.status === 'Accepted' ? 'bg-[#16A34A]' : 'bg-[#D97706]'
                )}
              />
            )}
          </button>

          <button
            type="button"
            onClick={() => {
              setConsoleTab('submit');
              setConsoleCollapsed(false);
            }}
            className={cn(
              'inline-flex items-center gap-1.5 px-3 py-2.5 text-[12.5px] font-medium border-b-2 whitespace-nowrap transition-colors',
              consoleTab === 'submit' && !consoleCollapsed
                ? 'border-[#6D28D9] text-[#6D28D9]'
                : 'border-transparent text-[var(--color-muted)] hover:text-[var(--color-ink)]'
            )}
          >
            <CheckCircle2 className="h-3.5 w-3.5" />
            Kết quả chấm bài
            {submitResult && (
              <span
                className={cn(
                  'h-2 w-2 rounded-full',
                  submitResult.status === 'Accepted' ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                )}
              />
            )}
          </button>
        </div>

        <button
          type="button"
          onClick={() => setConsoleCollapsed((p) => !p)}
          className="inline-flex items-center gap-1 px-2 py-1 rounded-[6px] text-[12px] text-[var(--color-muted)] hover:text-[var(--color-ink)] hover:bg-[var(--color-surface-soft)] transition-colors shrink-0"
          aria-label={consoleCollapsed ? 'Mở rộng bảng kết quả' : 'Thu gọn bảng kết quả'}
        >
          {consoleCollapsed ? (
            <>
              <span className="hidden sm:inline">Mở rộng</span>
              <ChevronUp className="h-4 w-4" />
            </>
          ) : (
            <>
              <span className="hidden sm:inline">Thu gọn</span>
              <ChevronDown className="h-4 w-4" />
            </>
          )}
        </button>
      </div>

      {/* Console Body */}
      {!consoleCollapsed && (
        <div className="p-4 pb-6">
          {consoleTab === 'preview' && isFrontendUi && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-[12.5px] text-[var(--color-stone)]">
                  Khung <strong>Live Preview (iframe sandbox)</strong> — cập nhật trực tiếp khi chỉnh sửa HTML, CSS hoặc React JSX.
                </p>
                <Button
                  variant="outline"
                  size="sm"
                  leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                  onClick={() => setPreviewKey((k) => k + 1)}
                >
                  Tải lại Preview
                </Button>
              </div>
              <iframe
                key={previewKey}
                title="Frontend Live Preview"
                sandbox="allow-scripts"
                srcDoc={previewSrcDoc}
                className="w-full h-[340px] rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface)]"
              />
            </div>
          )}

          {consoleTab === 'input' && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <label htmlFor="custom-stdin" className="text-[12.5px] text-[var(--color-stone)]">
                  Nhập dữ liệu đầu vào (stdin) cho chương trình khi bấm <strong>Chạy thử</strong>:
                </label>
                <div className="flex items-center gap-2">
                  {sampleTestCases[0] && (
                    <button
                      type="button"
                      onClick={() => setCustomInput(sampleTestCases[0].input)}
                      className="text-[12px] font-medium text-[#6D28D9] hover:text-[#5B21B6] transition-colors"
                    >
                      Khôi phục input mẫu
                    </button>
                  )}
                  {customInput && (
                    <button
                      type="button"
                      onClick={() => setCustomInput('')}
                      className="inline-flex items-center gap-1 text-[12px] text-[var(--color-muted)] hover:text-[#DC2626] transition-colors"
                    >
                      <Trash2 className="h-3 w-3" />
                      Xóa
                    </button>
                  )}
                </div>
              </div>
              <Textarea
                id="custom-stdin"
                rows={3}
                value={customInput}
                onChange={(e) => setCustomInput(e.target.value)}
                placeholder="Nhập dữ liệu đầu vào (stdin)..."
                className="text-[12.5px] resize-y"
              />
            </div>
          )}

          {consoleTab === 'run' && (
            <div className="space-y-3">
              {running ? (
                <p className="text-[13px] text-[var(--color-muted)]">Đang biên dịch và chạy thử chương trình...</p>
              ) : !runResult ? (
                <p className="text-[13px] text-[var(--color-muted)]">
                  Chưa có kết quả chạy thử. Nhấn <strong>Chạy thử</strong> trên thanh công cụ để kiểm tra nhanh với test mẫu.
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center gap-3 text-[13px] pb-2.5 border-b border-[var(--color-hairline-soft)]">
                    <SubmissionStatusBadge status={runResult.status} />
                    <span className="inline-flex items-center gap-1 text-[var(--color-stone)]">
                      <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
                      {runResult.executionTimeMs} ms
                    </span>
                    <span className="inline-flex items-center gap-1 text-[var(--color-stone)]">
                      <Cpu className="h-3.5 w-3.5 text-[#94A3B8]" />
                      {formatMemoryKb(runResult.memoryUsedKb)}
                    </span>
                  </div>

                  {runResult.stderr && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
                        Standard Error
                      </span>
                      <pre className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[12px] overflow-x-auto whitespace-pre-wrap">
                        {runResult.stderr}
                      </pre>
                    </div>
                  )}

                  <div className="space-y-2.5">
                    {runResult.sampleResults.length > 0 && (
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--color-muted)]">
                        <span>
                          Đạt{' '}
                          <strong className="text-[var(--color-ink)] tabular-nums">
                            {runResult.sampleResults.filter((s) => s.passed).length}/
                            {runResult.sampleResults.length}
                          </strong>{' '}
                          test mẫu
                        </span>
                        <div className="flex flex-wrap items-center gap-1.5">
                          {runResult.sampleResults.map((sr) => (
                            <span
                              key={`pill-${sr.testCaseId}`}
                              className={cn(
                                'inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] border font-mono text-[11px] font-medium',
                                sr.passed
                                  ? 'border-[#BBF7D0] bg-[#F0FDF4] text-[#15803D] dark:border-[#166534] dark:bg-[#052E16]/50 dark:text-[#4ADE80]'
                                  : 'border-[#FECACA] bg-[#FEF2F2] text-[#DC2626] dark:border-[#991B1B] dark:bg-[#450A0A]/50 dark:text-[#F87171]'
                              )}
                            >
                              {sr.passed ? (
                                <CheckCircle2 className="h-3 w-3" />
                              ) : (
                                <XCircle className="h-3 w-3" />
                              )}
                              <span>#{sr.orderIndex}</span>
                            </span>
                          ))}
                        </div>
                      </div>
                    )}
                    {runResult.sampleResults.map((sr) => {
                      const expectedLines = (sr.expectedOutput || '').split(/\r?\n/);
                      const actualLines = (sr.actualOutput || '').split(/\r?\n/);
                      const maxLines = Math.max(expectedLines.length, actualLines.length);

                      return (
                        <div
                          key={sr.testCaseId}
                          className="p-3 rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] text-[12.5px] space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1.5 font-semibold text-[var(--color-ink)]">
                              {sr.passed ? (
                                <CheckCircle2 className="h-4 w-4 text-[#16A34A]" />
                              ) : (
                                <XCircle className="h-4 w-4 text-[#DC2626]" />
                              )}
                              Test mẫu #{sr.orderIndex}
                            </span>
                            <span
                              className={cn(
                                'text-[11.5px] font-medium',
                                sr.passed ? 'text-[#15803D]' : 'text-[#DC2626]'
                              )}
                            >
                              {sr.passed ? 'Đạt' : 'Chưa khớp'}
                            </span>
                          </div>

                          {sr.passed ? (
                            <div className="text-[12px] font-mono text-[var(--color-ink-secondary)] bg-[var(--color-surface)] border border-[var(--color-hairline)] rounded-[6px] px-2.5 py-1.5 overflow-x-auto whitespace-pre">
                              {sr.actualOutput || '(không có đầu ra)'}
                            </div>
                          ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
                              <div className="rounded-[6px] border border-[#BBF7D0] bg-[var(--color-surface)] overflow-hidden">
                                <div className="px-2.5 py-1 bg-[#F0FDF4] border-b border-[#BBF7D0] text-[11px] font-semibold text-[#15803D]">
                                  Đầu ra mong đợi
                                </div>
                                <div className="p-2 font-mono text-[12px] overflow-x-auto space-y-0.5">
                                  {Array.from({ length: maxLines }).map((_, lineIdx) => {
                                    const exp = expectedLines[lineIdx] ?? '';
                                    const act = actualLines[lineIdx] ?? '';
                                    const diff = exp !== act;
                                    return (
                                      <div
                                        key={lineIdx}
                                        className={cn(
                                          'px-1.5 rounded-[3px] whitespace-pre',
                                          diff && 'bg-[#DCFCE7] text-[#14532D]'
                                        )}
                                      >
                                        <span className="inline-block w-5 text-[10.5px] text-[#94A3B8] select-none">
                                          {lineIdx + 1}
                                        </span>
                                        {exp || ' '}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>

                              <div className="rounded-[6px] border border-[#FECACA] bg-[var(--color-surface)] overflow-hidden">
                                <div className="px-2.5 py-1 bg-[#FEF2F2] border-b border-[#FECACA] text-[11px] font-semibold text-[#DC2626]">
                                  Đầu ra thực tế
                                </div>
                                <div className="p-2 font-mono text-[12px] overflow-x-auto space-y-0.5">
                                  {Array.from({ length: maxLines }).map((_, lineIdx) => {
                                    const exp = expectedLines[lineIdx] ?? '';
                                    const act = actualLines[lineIdx] ?? '';
                                    const diff = exp !== act;
                                    return (
                                      <div
                                        key={lineIdx}
                                        className={cn(
                                          'px-1.5 rounded-[3px] whitespace-pre',
                                          diff && 'bg-[#FEE2E2] text-[#7F1D1D]'
                                        )}
                                      >
                                        <span className="inline-block w-5 text-[10.5px] text-[#94A3B8] select-none">
                                          {lineIdx + 1}
                                        </span>
                                        {act || ' '}
                                      </div>
                                    );
                                  })}
                                </div>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>
          )}

          {consoleTab === 'submit' && (
            <div className="space-y-3">
              {submitting ? (
                <p className="text-[13px] text-[var(--color-muted)]">Đang nộp bài và chấm toàn bộ bộ kiểm thử...</p>
              ) : !submitResult ? (
                <p className="text-[13px] text-[var(--color-muted)]">
                  Chưa có kết quả chấm bài. Nhấn <strong>Nộp bài</strong> để hệ thống chấm toàn bộ bộ kiểm thử (bao gồm test ẩn).
                </p>
              ) : (
                <>
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5 border-b border-[var(--color-hairline-soft)]">
                    <div className="flex flex-wrap items-center gap-3 text-[13px]">
                      <SubmissionStatusBadge status={submitResult.status} />
                      {submitResult.isOvertime && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11.5px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
                          <AlertTriangle className="h-3 w-3" />
                          Quá thời gian (0 điểm)
                        </span>
                      )}
                      {submitResult.executionTimeMs != null && (
                        <span className="inline-flex items-center gap-1 text-[var(--color-stone)]">
                          <Clock className="h-3.5 w-3.5 text-[#94A3B8]" />
                          {submitResult.executionTimeMs} ms
                        </span>
                      )}
                      {submitResult.memoryUsedKb != null && (
                        <span className="inline-flex items-center gap-1 text-[var(--color-stone)]">
                          <Cpu className="h-3.5 w-3.5 text-[#94A3B8]" />
                          {formatMemoryKb(submitResult.memoryUsedKb)}
                        </span>
                      )}
                    </div>
                    <Link
                      to={ROUTES.CLIENT.SUBMISSION_DETAIL(submitResult.id)}
                      className="text-[12.5px] font-medium text-[var(--color-brand)] hover:underline"
                    >
                      Xem chi tiết bài nộp →
                    </Link>
                  </div>

                  {/* Thanh đo tài nguyên thực thi so với giới hạn bài toán */}
                  {(submitResult.executionTimeMs != null || submitResult.memoryUsedKb != null) &&
                    workspace && (
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {submitResult.executionTimeMs != null && (
                          <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-3 py-2 space-y-1.5">
                            <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums">
                              <span className="text-[var(--color-stone)]">Thời gian chạy</span>
                              <span className="font-semibold text-[var(--color-ink)]">
                                {submitResult.executionTimeMs} / {workspace.problem.timeLimitMs} ms
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[var(--color-hairline)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[var(--color-primary)] transition-all"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(
                                      4,
                                      Math.round(
                                        (submitResult.executionTimeMs /
                                          Math.max(1, workspace.problem.timeLimitMs)) *
                                          100
                                      )
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                        {submitResult.memoryUsedKb != null && (
                          <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-3 py-2 space-y-1.5">
                            <div className="flex items-center justify-between text-[11.5px] font-mono tabular-nums">
                              <span className="text-[var(--color-stone)]">Bộ nhớ sử dụng</span>
                              <span className="font-semibold text-[var(--color-ink)]">
                                {formatMemoryKb(submitResult.memoryUsedKb)} /{' '}
                                {Math.max(1, Math.round(workspace.problem.memoryLimitKb / 1024))} MB
                              </span>
                            </div>
                            <div className="h-1.5 w-full rounded-full bg-[var(--color-hairline)] overflow-hidden">
                              <div
                                className="h-full rounded-full bg-[#0D9488] transition-all"
                                style={{
                                  width: `${Math.min(
                                    100,
                                    Math.max(
                                      4,
                                      Math.round(
                                        (submitResult.memoryUsedKb /
                                          Math.max(1, workspace.problem.memoryLimitKb)) *
                                          100
                                      )
                                    )
                                  )}%`,
                                }}
                              />
                            </div>
                          </div>
                        )}
                      </div>
                    )}

                  {submitResult.compileOutput && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#B45309]">
                        Thông báo trình biên dịch
                      </span>
                      <pre className="p-3 rounded-[8px] bg-[#FFFBEB] border border-[#FDE68A] text-[#92400E] text-[12px] overflow-x-auto whitespace-pre-wrap">
                        {submitResult.compileOutput}
                      </pre>
                    </div>
                  )}

                  {submitResult.errorMessage && (
                    <div className="space-y-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#DC2626]">
                        Chi tiết lỗi thực thi
                      </span>
                      <pre className="p-3 rounded-[8px] bg-[#FEF2F2] border border-[#FECACA] text-[#B91C1C] text-[12px] overflow-x-auto whitespace-pre-wrap">
                        {submitResult.errorMessage}
                      </pre>
                    </div>
                  )}

                  <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-3.5 py-2.5 space-y-2 text-[13px] text-[var(--color-stone)]">
                    <div className="flex items-center justify-between gap-2">
                      <span>Bộ kiểm thử ẩn</span>
                      <strong className="font-mono text-[var(--color-ink)] tabular-nums">
                        {submitResult.hiddenTestSummary.passedHidden}/
                        {submitResult.hiddenTestSummary.totalHidden} đạt
                      </strong>
                    </div>
                    {submitResult.hiddenTestSummary.totalHidden > 0 && (
                      <div className="h-1.5 w-full rounded-full bg-[var(--color-hairline)] overflow-hidden">
                        <div
                          className={cn(
                            'h-full rounded-full transition-all',
                            submitResult.hiddenTestSummary.passedHidden ===
                              submitResult.hiddenTestSummary.totalHidden
                              ? 'bg-[#16A34A]'
                              : 'bg-[#F59E0B]'
                          )}
                          style={{
                            width: `${Math.round(
                              (submitResult.hiddenTestSummary.passedHidden /
                                submitResult.hiddenTestSummary.totalHidden) *
                                100
                            )}%`,
                          }}
                        />
                      </div>
                    )}
                  </div>
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );

  return (
    <>
      {/* Mobile & Tablet Tabbed Layout */}
      <div className="lg:hidden space-y-3">
        <Tabs
          activeKey={mobileTab}
          onChange={(k) => setMobileTab(k as typeof mobileTab)}
          items={[
            { key: 'description', label: 'Đề bài' },
            { key: 'editor', label: 'Viết mã' },
            { key: 'result', label: 'Kết quả' },
          ]}
        />
        {mobileTab === 'description' && (
          <div className="rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-4 sm:p-5">
            {statementPanel}
          </div>
        )}
        {mobileTab === 'editor' && (
          <div className="space-y-3">
            {editorPanel}
            {consolePanel}
          </div>
        )}
        {mobileTab === 'result' && consolePanel}
      </div>

      {/* Desktop Resizable Split Workspace */}
      <div ref={containerRef} className="hidden lg:flex items-start gap-0 w-full">
        {!zenMode && (
          <>
            {/* Left: Problem Statement Panel */}
            <section
              aria-label="Đề bài lập trình"
              style={{ width: `${leftWidthPercent}%` }}
              className="shrink-0 rounded-[12px] border border-[var(--color-hairline)] bg-[var(--color-surface)] p-5 max-h-[calc(100vh-124px)] overflow-y-auto sticky top-20 scrollbar-thin"
            >
              {statementPanel}
            </section>

            {/* Horizontal Resize Handle */}
            <div
              role="separator"
              aria-orientation="vertical"
              title="Kéo để chỉnh chiều rộng (nhấp đúp để khôi phục 45/55)"
              aria-label="Kéo để thay đổi chiều rộng khung đề bài và trình soạn thảo"
              onDoubleClick={() => setLeftWidthPercent(44)}
              onMouseDown={() => {
                draggingHorizontalRef.current = true;
                document.body.style.userSelect = 'none';
              }}
              className="w-3 self-stretch flex items-center justify-center cursor-col-resize group select-none shrink-0"
            >
              <div className="h-14 w-1 rounded-full bg-[var(--color-hairline)] group-hover:bg-[var(--color-primary)] transition-colors flex items-center justify-center">
                <GripVertical className="h-3.5 w-3.5 text-[var(--color-brand)] opacity-0 group-hover:opacity-100" />
              </div>
            </div>
          </>
        )}

        {/* Right: Editor + Vertical Resize Handle + Console */}
        <div className="flex-1 min-w-0 flex flex-col">
          {editorPanel}

          <div
            role="separator"
            aria-orientation="horizontal"
            aria-label="Kéo để thay đổi chiều cao trình soạn thảo"
            onMouseDown={(e) => {
              draggingVerticalRef.current = true;
              verticalStartYRef.current = e.clientY;
              verticalStartHeightRef.current = editorHeight;
              document.body.style.userSelect = 'none';
            }}
            className="h-3 w-full flex items-center justify-center cursor-row-resize group select-none"
          >
            <div className="w-14 h-1 rounded-full bg-[var(--color-hairline)] group-hover:bg-[var(--color-primary)] transition-colors flex items-center justify-center">
              <GripHorizontal className="h-3.5 w-3.5 text-[var(--color-brand)] opacity-0 group-hover:opacity-100" />
            </div>
          </div>

          {consolePanel}
        </div>
      </div>

      <ConfirmDialog
        open={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={handleConfirmResetCode}
        title="Khôi phục mã nguồn mẫu"
        description="Mã nguồn hiện tại trong trình soạn thảo sẽ bị ghi đè bằng đoạn mã mẫu ban đầu của ngôn ngữ đang chọn. Bạn có chắc muốn tiếp tục?"
        confirmLabel="Khôi phục mẫu"
      />
      <CelebrationBurst active={celebrating} onComplete={() => setCelebrating(false)} />
    </>
  );
}
