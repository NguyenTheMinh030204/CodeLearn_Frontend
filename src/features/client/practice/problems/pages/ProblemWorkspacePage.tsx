import { lazy, Suspense, useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  GripVertical,
  MessageSquareText,
  Play,
  RotateCcw,
  Send,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import {
  aiService,
  judgeService,
  type ProblemWorkspaceData,
  type RunCodeResult,
  type SubmissionDetailView,
} from '@/services';
import { CodeBlock } from '@/shared/components/data-display/CodeBlock';
import { MarkdownRenderer } from '@/shared/components/data-display/MarkdownRenderer';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton, Skeleton } from '@/shared/components/feedback/LoadingState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { Select } from '@/shared/components/ui/Select';
import { Tabs } from '@/shared/components/ui/Tabs';
import { Textarea } from '@/shared/components/ui/Textarea';
import type { AiMode } from '@/shared/types/ai-badge.types';
import { cn } from '@/shared/utils/cn';
import { formatMemoryKb } from '@/shared/utils/format';

// Lazy-load Monaco Editor chỉ tại Coding Workspace (Mục 13)
const MonacoEditor = lazy(() => import('@monaco-editor/react'));

export function ProblemWorkspacePage() {
  const { problemId = '' } = useParams();
  const { user } = useAuth();
  const { showToast } = useToast();

  const [workspace, setWorkspace] = useState<ProblemWorkspaceData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [selectedLangId, setSelectedLangId] = useState('');
  const [code, setCode] = useState('');
  const [customInput, setCustomInput] = useState('');

  const [running, setRunning] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [runResult, setRunResult] = useState<RunCodeResult | null>(null);
  const [submitResult, setSubmitResult] = useState<SubmissionDetailView | null>(null);

  // Mobile/Tablet tabs & Left/Right panel tabs
  const [mobileTab, setMobileTab] = useState<'description' | 'editor' | 'result'>('description');
  const [leftTab, setLeftTab] = useState<'statement' | 'ai'>('statement');

  // Contextual AI helper inside workspace
  const [aiMode, setAiMode] = useState<AiMode>('Hint');
  const [aiQuestion, setAiQuestion] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiHistory, setAiHistory] = useState<Array<{ role: 'User' | 'Assistant'; content: string }>>([]);

  // Resizable desktop split pane (%)
  const [leftWidthPercent, setLeftWidthPercent] = useState(42);
  const containerRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      if (!draggingRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const rawPercent = ((e.clientX - rect.left) / rect.width) * 100;
      const clamped = Math.min(62, Math.max(28, rawPercent));
      setLeftWidthPercent(clamped);
    };
    const handleMouseUp = () => {
      draggingRef.current = false;
    };
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, []);

  const loadWorkspace = async () => {
    if (!user || !problemId) return;
    setLoading(true);
    setError('');
    try {
      const res = await judgeService.getProblemWorkspace(problemId, user.id);
      setWorkspace(res);
      if (res.allowedLanguages.length > 0) {
        const first = res.allowedLanguages[0];
        setSelectedLangId(first.id);
        setCode(first.starterCode);
      }
      if (res.sampleTestCases[0]) {
        setCustomInput(res.sampleTestCases[0].input);
      }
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
      setCode(langObj.starterCode);
    }
  };

  const handleResetCode = () => {
    if (activeLang) {
      setCode(activeLang.starterCode);
      showToast('Đã khôi phục mã nguồn mẫu.', 'info');
    }
  };

  const handleRunCode = async () => {
    if (!workspace || !selectedLangId || running || submitting) return;
    setRunning(true);
    setSubmitResult(null);
    try {
      const res = await judgeService.runCode(workspace.problem.id, selectedLangId, code, customInput);
      setRunResult(res);
      setMobileTab('result');
      showToast('Chạy thử hoàn tất (mô phỏng).', 'info');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi khi chạy thử.', 'error');
    } finally {
      setRunning(false);
    }
  };

  const handleSubmitCode = async () => {
    if (!user || !workspace || !selectedLangId || running || submitting) return;
    setSubmitting(true);
    setRunResult(null);
    try {
      const res = await judgeService.submitCode(user.id, workspace.problem.id, selectedLangId, code);
      setSubmitResult(res);
      setMobileTab('result');
      if (res.status === 'Accepted') {
        showToast('Chúc mừng! Bài nộp đạt Accepted (mô phỏng).', 'success');
        setWorkspace((prev) => (prev ? { ...prev, isSolved: true } : prev));
      } else {
        showToast(`Kết quả chấm: ${res.status}`, 'warning');
      }
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Nộp bài thất bại.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAskAi = async () => {
    if (!user || !workspace || !aiQuestion.trim()) return;
    const text = aiQuestion.trim();
    setAiQuestion('');
    setAiLoading(true);
    setAiHistory((prev) => [...prev, { role: 'User', content: text }]);
    try {
      const res = await aiService.sendMessage({
        userId: user.id,
        mode: aiMode,
        content: text,
        codeSnapshot: code,
        problemId: workspace.problem.id,
        languageId: selectedLangId || null,
      });
      setAiHistory((prev) => [...prev, { role: 'Assistant', content: res.assistantMessage.content }]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gọi Trợ lý AI.', 'error');
    } finally {
      setAiLoading(false);
    }
  };

  if (loading) return <PageSkeleton />;
  if (error || !workspace) {
    return <ErrorState message={error || 'Không tìm thấy bài tập.'} onRetry={loadWorkspace} />;
  }

  const { problem, categoryName, allowedLanguages, sampleTestCases, isSolved } = workspace;

  const statementPanel = (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-[13px] font-semibold text-[#5A5A5C]">{problem.code}</span>
        <Badge
          tone={
            problem.difficulty === 'Easy'
              ? 'success'
              : problem.difficulty === 'Medium'
                ? 'warning'
                : 'error'
          }
        >
          {problem.difficulty}
        </Badge>
        <Badge tone="neutral">{categoryName}</Badge>
        {isSolved && (
          <Badge tone="brand" icon={<CheckCircle2 className="h-3 w-3" />}>
            Đã giải
          </Badge>
        )}
      </div>

      <h1 className="text-[20px] font-semibold text-[#0A0A0A]">{problem.title}</h1>

      <div className="flex flex-wrap gap-4 text-[12px] text-[#5A5A5C] pb-3 border-b border-[#EDEDED]">
        <span>Giới hạn thời gian: {problem.timeLimitMs} ms</span>
        <span>Giới hạn bộ nhớ: {formatMemoryKb(problem.memoryLimitKb)}</span>
      </div>

      <MarkdownRenderer content={problem.descriptionMarkdown} />

      {problem.sqlInitScript && (
        <div className="space-y-2 pt-2">
          <h3 className="text-[14px] font-semibold text-[#0A0A0A]">Kịch bản bảng dữ liệu mẫu (SQL)</h3>
          <CodeBlock code={problem.sqlInitScript} language="sql" />
        </div>
      )}

      {sampleTestCases.length > 0 && (
        <div className="space-y-3 pt-2">
          <h3 className="text-[14px] font-semibold text-[#0A0A0A]">Ví dụ kiểm thử công khai</h3>
          {sampleTestCases.map((tc, idx) => (
            <div key={tc.id} className="rounded-[8px] border border-[#E5E5E5] bg-[#FAFAFA] p-3.5 space-y-2 text-[13px]">
              <p className="font-semibold text-[#0A0A0A]">Ví dụ {idx + 1}</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                <div>
                  <span className="text-[11px] font-medium uppercase text-[#888888]">Đầu vào</span>
                  <pre className="mt-1 p-2 rounded bg-white border border-[#E5E5E5] font-mono text-[12px] overflow-x-auto">
                    {tc.input || '(trống)'}
                  </pre>
                </div>
                <div>
                  <span className="text-[11px] font-medium uppercase text-[#888888]">Đầu ra mong đợi</span>
                  <pre className="mt-1 p-2 rounded bg-white border border-[#E5E5E5] font-mono text-[12px] overflow-x-auto">
                    {tc.expectedOutput}
                  </pre>
                </div>
              </div>
              {tc.explanation && <p className="text-[12px] text-[#5A5A5C]">{tc.explanation}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const aiPanel = (
    <div className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <Select
          value={aiMode}
          onChange={(e) => setAiMode(e.target.value as AiMode)}
          options={[
            { value: 'Hint', label: 'Gợi ý hướng giải' },
            { value: 'ExplainCode', label: 'Giải thích mã nguồn' },
            { value: 'DebugAssistant', label: 'Hỗ trợ gỡ lỗi' },
            { value: 'CodeReview', label: 'Đánh giá mã nguồn' },
            { value: 'Tutor', label: 'Gia sư AI' },
          ]}
          aria-label="Chế độ trợ lý AI"
        />
        <Badge tone="neutral">Demo</Badge>
      </div>
      <div className="max-h-72 overflow-y-auto space-y-2.5 text-[13px] border border-[#EDEDED] rounded-[6px] p-3 bg-[#FAFAFA]">
        {aiHistory.length === 0 ? (
          <p className="text-[#888888]">
            Chọn chế độ và đặt câu hỏi. AI chỉ hỗ trợ gợi ý và phân tích, không tự chấm bài.
          </p>
        ) : (
          aiHistory.map((m, i) => (
            <div
              key={i}
              className={cn(
                'p-2.5 rounded-[6px]',
                m.role === 'User'
                  ? 'bg-[#0A0A0A] text-white ml-6'
                  : 'bg-white border border-[#E5E5E5] text-[#1C1C1E] mr-3'
              )}
            >
              <MarkdownRenderer content={m.content} className="text-[13px]" />
            </div>
          ))
        )}
      </div>
      <Textarea
        rows={2}
        value={aiQuestion}
        onChange={(e) => setAiQuestion(e.target.value)}
        placeholder="Nhập câu hỏi về bài tập hoặc đoạn mã đang viết..."
      />
      <Button
        size="sm"
        className="w-full"
        loading={aiLoading}
        disabled={!aiQuestion.trim()}
        onClick={handleAskAi}
      >
        Gửi cho Trợ lý AI
      </Button>
    </div>
  );

  const editorPanel = (
    <div className="flex flex-col border border-[#E5E5E5] rounded-[8px] bg-white overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 border-b border-[#E5E5E5] bg-[#FAFAFA]">
        <div className="flex items-center gap-2">
          <Select
            value={selectedLangId}
            onChange={(e) => handleLanguageChange(e.target.value)}
            options={allowedLanguages.map((l) => ({ value: l.id, label: l.name }))}
            className="w-48"
            aria-label="Chọn ngôn ngữ lập trình"
          />
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
            onClick={handleResetCode}
          >
            Khôi phục mẫu
          </Button>
        </div>

        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            leftIcon={<Play className="h-3.5 w-3.5" />}
            loading={running}
            disabled={submitting}
            onClick={handleRunCode}
          >
            Chạy thử
          </Button>
          <Button
            variant="primary"
            size="sm"
            leftIcon={<Send className="h-3.5 w-3.5" />}
            loading={submitting}
            disabled={running}
            onClick={handleSubmitCode}
          >
            Nộp bài
          </Button>
        </div>
      </div>

      <div className="h-[400px] bg-[#1C1C1E]">
        <Suspense fallback={<Skeleton className="h-full w-full rounded-none bg-[#2C2C2E]" />}>
          <MonacoEditor
            height="400px"
            theme="vs-dark"
            language={activeLang?.monacoLanguage ?? 'cpp'}
            value={code}
            onChange={(val) => setCode(val ?? '')}
            options={{
              minimap: { enabled: false },
              fontSize: 13,
              fontFamily: 'Geist Mono, JetBrains Mono, monospace',
              scrollBeyondLastLine: false,
              automaticLayout: true,
              padding: { top: 12 },
            }}
          />
        </Suspense>
      </div>

      <div className="p-3 border-t border-[#E5E5E5] bg-[#FAFAFA] space-y-1.5">
        <label htmlFor="custom-stdin" className="text-[12px] font-medium text-[#5A5A5C]">
          Đầu vào chạy thử (stdin tùy chỉnh)
        </label>
        <Textarea
          id="custom-stdin"
          rows={2}
          value={customInput}
          onChange={(e) => setCustomInput(e.target.value)}
          placeholder="Nhập dữ liệu đầu vào để chạy thử..."
          className="font-mono text-[12px]"
        />
      </div>
    </div>
  );

  const resultPanel = (
    <Card padding="md" className="space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h3 className="text-[14px] font-semibold text-[#0A0A0A]">Kết quả thực thi & chấm bài</h3>
        <Badge tone="neutral">Mô phỏng cục bộ</Badge>
      </div>

      {!runResult && !submitResult ? (
        <p className="text-[13px] text-[#888888]">
          Nhấn <strong>Chạy thử</strong> để kiểm tra nhanh với test mẫu (không lưu lịch sử) hoặc{' '}
          <strong>Nộp bài</strong> để hệ thống chấm toàn bộ bộ kiểm thử.
        </p>
      ) : runResult ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center gap-3 text-[13px]">
            <SubmissionStatusBadge status={runResult.status} />
            <span className="text-[#5A5A5C]">Thời gian: {runResult.executionTimeMs} ms</span>
            <span className="text-[#5A5A5C]">Bộ nhớ: {formatMemoryKb(runResult.memoryUsedKb)}</span>
          </div>
          {runResult.stderr && (
            <pre className="p-3 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-[#D45656] font-mono text-[12px] overflow-x-auto">
              {runResult.stderr}
            </pre>
          )}
          {runResult.sampleResults.map((sr) => (
            <div key={sr.testCaseId} className="p-3 rounded-[6px] border border-[#E5E5E5] bg-[#FAFAFA] text-[12px] space-y-1.5">
              <div className="flex items-center gap-1.5 font-medium">
                {sr.passed ? (
                  <CheckCircle2 className="h-4 w-4 text-[#1BA673]" />
                ) : (
                  <XCircle className="h-4 w-4 text-[#D45656]" />
                )}
                <span>Test mẫu #{sr.orderIndex}</span>
              </div>
              <p className="font-mono text-[#3A3A3C]">Đầu ra thực tế: {sr.actualOutput}</p>
            </div>
          ))}
        </div>
      ) : submitResult ? (
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-[13px]">
              <SubmissionStatusBadge status={submitResult.status} />
              {submitResult.executionTimeMs != null && (
                <span className="text-[#5A5A5C]">{submitResult.executionTimeMs} ms</span>
              )}
              {submitResult.memoryUsedKb != null && (
                <span className="text-[#5A5A5C]">{formatMemoryKb(submitResult.memoryUsedKb)}</span>
              )}
            </div>
            <Link
              to={ROUTES.CLIENT.SUBMISSION_DETAIL(submitResult.id)}
              className="text-[13px] text-[#3772CF] hover:underline"
            >
              Xem chi tiết bài nộp
            </Link>
          </div>
          {submitResult.compileOutput && (
            <pre className="p-3 rounded-[6px] bg-[#FFFBEB] border border-[#FDE68A] text-[#C37D0D] font-mono text-[12px] overflow-x-auto">
              {submitResult.compileOutput}
            </pre>
          )}
          <p className="text-[13px] text-[#5A5A5C]">
            Test ẩn: đã vượt qua {submitResult.hiddenTestSummary.passedHidden}/
            {submitResult.hiddenTestSummary.totalHidden} bộ kiểm thử (dữ liệu test ẩn được bảo mật).
          </p>
        </div>
      ) : null}
    </Card>
  );

  return (
    <div className="space-y-4">
      <Breadcrumb
        items={[
          { label: 'Bài tập lập trình', to: ROUTES.CLIENT.PROBLEMS },
          { label: `${problem.code} — ${problem.title}` },
        ]}
      />

      {/* Mobile & Tablet Tabs */}
      <div className="lg:hidden">
        <Tabs
          activeKey={mobileTab}
          onChange={(k) => setMobileTab(k as typeof mobileTab)}
          items={[
            { key: 'description', label: 'Mô tả' },
            { key: 'editor', label: 'Viết mã' },
            { key: 'result', label: 'Kết quả' },
          ]}
        />
        <div className="mt-4">
          {mobileTab === 'description' && <Card padding="md">{statementPanel}</Card>}
          {mobileTab === 'editor' && editorPanel}
          {mobileTab === 'result' && resultPanel}
        </div>
      </div>

      {/* Desktop Resizable Split Workspace */}
      <div ref={containerRef} className="hidden lg:flex items-start gap-0 w-full">
        <Card
          padding="md"
          style={{ width: `${leftWidthPercent}%` }}
          className="shrink-0 max-h-[calc(100vh-140px)] overflow-y-auto sticky top-20"
        >
          <Tabs
            activeKey={leftTab}
            onChange={(k) => setLeftTab(k as typeof leftTab)}
            className="mb-4"
            items={[
              { key: 'statement', label: 'Đề bài' },
              {
                key: 'ai',
                label: 'Trợ lý AI',
                icon: <MessageSquareText className="h-3.5 w-3.5" />,
              },
            ]}
          />
          {leftTab === 'statement' ? statementPanel : aiPanel}
        </Card>

        <div
          role="separator"
          aria-orientation="vertical"
          aria-label="Kéo để thay đổi kích thước khung đề bài và trình soạn thảo"
          onMouseDown={() => {
            draggingRef.current = true;
          }}
          className="w-3 self-stretch flex items-center justify-center cursor-col-resize group select-none shrink-0"
        >
          <div className="h-12 w-1 rounded-full bg-[#E5E5E5] group-hover:bg-[#0A0A0A] transition-colors flex items-center justify-center">
            <GripVertical className="h-3.5 w-3.5 text-[#888888] opacity-0 group-hover:opacity-100" />
          </div>
        </div>

        <div className="flex-1 min-w-0 space-y-4">
          {editorPanel}
          {resultPanel}
        </div>
      </div>
    </div>
  );
}
