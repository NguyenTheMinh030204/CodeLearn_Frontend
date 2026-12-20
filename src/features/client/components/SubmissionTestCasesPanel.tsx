import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronRight,
  Clock,
  Copy,
  Cpu,
  Lock,
  Terminal,
  XCircle,
} from 'lucide-react';
import type { SubmissionDetailView } from '@/services';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { cn } from '@/shared/utils/cn';
import { formatMemoryKb } from '@/shared/utils/format';

interface SubmissionTestCasesPanelProps {
  detail: SubmissionDetailView;
}

interface DiffLine {
  lineNumber: number;
  expected: string | null;
  actual: string | null;
  isDifferent: boolean;
}

function buildLineDiff(expectedText: string, actualText: string | null): DiffLine[] {
  const expLines = (expectedText ?? '').replace(/\r\n/g, '\n').split('\n');
  const actLines = (actualText ?? '').replace(/\r\n/g, '\n').split('\n');
  const maxLen = Math.max(expLines.length, actLines.length);

  const rows: DiffLine[] = [];
  for (let i = 0; i < maxLen; i += 1) {
    const expected = i < expLines.length ? expLines[i] : null;
    const actual = i < actLines.length ? actLines[i] : null;
    rows.push({
      lineNumber: i + 1,
      expected,
      actual,
      isDifferent: expected !== actual,
    });
  }
  return rows;
}

function CopyMiniButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1400);
    } catch {
      // Trình duyệt không hỗ trợ Clipboard API
    }
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      aria-label={label}
      className="inline-flex items-center gap-1 text-[11px] font-medium text-[#64748B] hover:text-[#0F172A] dark:text-[#94A3B8] dark:hover:text-white transition-colors cursor-pointer"
    >
      {copied ? <Check className="h-3 w-3 text-[#16A34A]" /> : <Copy className="h-3 w-3" />}
      <span>{copied ? 'Đã chép' : 'Chép'}</span>
    </button>
  );
}

export function SubmissionTestCasesPanel({ detail }: SubmissionTestCasesPanelProps) {
  const sampleResults = detail.sampleTestResults;
  const hiddenSummary = detail.hiddenTestSummary;

  const passedSample = useMemo(
    () => sampleResults.filter((t) => t.status === 'Accepted').length,
    [sampleResults]
  );
  const totalSample = sampleResults.length;
  const totalTests = totalSample + hiddenSummary.totalHidden;
  const passedTests = passedSample + hiddenSummary.passedHidden;
  const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : null;

  // Tự mở sẵn sample test case đầu tiên bị sai (hoặc sample đầu tiên nếu pass hết).
  const defaultExpandedId = useMemo(() => {
    const firstFailed = sampleResults.find((t) => t.status !== 'Accepted');
    return firstFailed?.id ?? sampleResults[0]?.id ?? null;
  }, [sampleResults]);

  const [expandedIds, setExpandedIds] = useState<Set<string>>(() =>
    defaultExpandedId ? new Set([defaultExpandedId]) : new Set()
  );

  useEffect(() => {
    setExpandedIds(defaultExpandedId ? new Set([defaultExpandedId]) : new Set());
  }, [detail.id, defaultExpandedId]);

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) {
        next.delete(id);
      } else {
        next.add(id);
      }
      return next;
    });
  };

  const allExpanded = totalSample > 0 && expandedIds.size === totalSample;
  const toggleAll = () => {
    if (allExpanded) {
      setExpandedIds(new Set());
    } else {
      setExpandedIds(new Set(sampleResults.map((t) => t.id)));
    }
  };

  const isPendingOrRunning = detail.status === 'Pending' || detail.status === 'Running';
  const isAllPassed = totalTests > 0 && passedTests === totalTests;

  return (
    <section
      aria-labelledby="submission-tests-heading"
      className="rounded-[12px] border border-[#E2E8F0] dark:border-[#362666] bg-white dark:bg-[#241747] overflow-hidden"
    >
      {/* Section Header + Progress Bar */}
      <div className="px-5 py-4 border-b border-[#E2E8F0] dark:border-[#362666] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="space-y-0.5">
            <h2
              id="submission-tests-heading"
              className="text-[15.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
            >
              Kết quả kiểm thử
            </h2>
            <p className="text-[12.5px] text-[#64748B] dark:text-[#94A3B8]">
              {totalTests > 0
                ? `Vượt qua ${passedTests}/${totalTests} test case (${totalSample} công khai, ${hiddenSummary.totalHidden} ẩn)`
                : isPendingOrRunning
                  ? 'Hệ thống đang thực thi bộ kiểm thử...'
                  : 'Không có test case nào được thực thi cho bài nộp này.'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            {passRate != null && (
              <span
                className={cn(
                  'text-[13px] font-semibold tabular-nums px-2.5 py-1 rounded-[6px] border',
                  isAllPassed
                    ? 'bg-[#F0FDF4] border-[#BBF7D0] text-[#15803D] dark:bg-[#14532D]/30 dark:border-[#166534] dark:text-[#86EFAC]'
                    : 'bg-[#FEF2F2] border-[#FECACA] text-[#B91C1C] dark:bg-[#7F1D1D]/30 dark:border-[#991B1B] dark:text-[#FCA5A5]'
                )}
              >
                {passedTests}/{totalTests} đạt ({passRate}%)
              </span>
            )}

            {totalSample > 1 && (
              <button
                type="button"
                onClick={toggleAll}
                className="text-[12.5px] font-medium text-[#6D28D9] dark:text-[#C4B5FD] hover:underline cursor-pointer"
              >
                {allExpanded ? 'Thu gọn tất cả' : 'Mở tất cả'}
              </button>
            )}
          </div>
        </div>

        {/* Overall Progress Track */}
        {totalTests > 0 && (
          <div
            className="h-2 w-full rounded-full bg-[#F1F5F9] dark:bg-[#1A1033] overflow-hidden flex"
            role="progressbar"
            aria-valuenow={passedTests}
            aria-valuemin={0}
            aria-valuemax={totalTests}
            aria-label="Tỷ lệ test case đạt"
          >
            {passedTests > 0 && (
              <div
                className="h-full bg-[#16A34A] transition-all duration-300"
                style={{ width: `${(passedTests / totalTests) * 100}%` }}
              />
            )}
            {totalTests - passedTests > 0 && (
              <div
                className="h-full bg-[#EF4444]/85 transition-all duration-300"
                style={{ width: `${((totalTests - passedTests) / totalTests) * 100}%` }}
              />
            )}
          </div>
        )}
      </div>

      {/* Hidden Test Summary Strip */}
      {hiddenSummary.totalHidden > 0 && (
        <div className="px-5 py-3 bg-[#F8FAFC] dark:bg-[#1A1033]/70 border-b border-[#E2E8F0] dark:border-[#362666] flex flex-wrap items-center justify-between gap-2 text-[13px]">
          <div className="flex items-center gap-2 text-[#334155] dark:text-[#E2E8F0]">
            <Lock className="h-3.5 w-3.5 text-[#64748B] shrink-0" />
            <span className="font-medium">Bộ kiểm thử ẩn</span>
            <span className="text-[#64748B] dark:text-[#94A3B8] text-[12.5px]">
              (Chi tiết đầu vào được bảo mật)
            </span>
          </div>
          <div className="flex items-center gap-2 tabular-nums">
            <span
              className={cn(
                'font-semibold',
                hiddenSummary.passedHidden === hiddenSummary.totalHidden
                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                  : 'text-[#DC2626] dark:text-[#F87171]'
              )}
            >
              {hiddenSummary.passedHidden}/{hiddenSummary.totalHidden} test đạt
            </span>
          </div>
        </div>
      )}

      {/* Sample Test Cases Accordion */}
      {totalSample === 0 ? (
        <div className="px-5 py-7 text-center text-[13.5px] text-[#64748B] dark:text-[#94A3B8]">
          {detail.status === 'Compilation Error'
            ? 'Mã nguồn gặp lỗi biên dịch nên các test case chưa được thực thi. Hãy kiểm tra thông báo lỗi biên dịch phía trên.'
            : isPendingOrRunning
              ? 'Bài nộp đang trong hàng đợi chấm điểm. Kết quả từng test case sẽ hiển thị sau khi hoàn tất.'
              : 'Bài tập này không có test mẫu công khai để hiển thị chi tiết.'}
        </div>
      ) : (
        <div className="divide-y divide-[#E2E8F0] dark:divide-[#362666]">
          {sampleResults.map((tr) => {
            const isPassed = tr.status === 'Accepted';
            const isWarning =
              tr.status === 'Time Limit Exceeded' ||
              tr.status === 'Memory Limit Exceeded' ||
              tr.status === 'Compilation Error';
            const isOpen = expandedIds.has(tr.id);
            const diffLines = !isPassed ? buildLineDiff(tr.expectedOutput, tr.actualOutput) : [];
            const firstDiffLine = diffLines.find((row) => row.isDifferent);

            return (
              <div key={tr.id}>
                <button
                  type="button"
                  onClick={() => toggleExpand(tr.id)}
                  aria-expanded={isOpen}
                  className={cn(
                    'w-full px-5 py-3.5 flex flex-wrap items-center justify-between gap-3 text-left transition-colors cursor-pointer',
                    isOpen
                      ? 'bg-[#F8FAFC] dark:bg-[#1E143B]'
                      : 'hover:bg-[#F8FAFC]/80 dark:hover:bg-[#1E143B]/60'
                  )}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    {isOpen ? (
                      <ChevronDown className="h-4 w-4 text-[#64748B] shrink-0" />
                    ) : (
                      <ChevronRight className="h-4 w-4 text-[#64748B] shrink-0" />
                    )}

                    {isPassed ? (
                      <CheckCircle2 className="h-4 w-4 text-[#16A34A] shrink-0" />
                    ) : isWarning ? (
                      <AlertTriangle className="h-4 w-4 text-[#D97706] shrink-0" />
                    ) : (
                      <XCircle className="h-4 w-4 text-[#DC2626] shrink-0" />
                    )}

                    <span className="text-[13.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                      Test case #{tr.orderIndex}
                    </span>

                    <SubmissionStatusBadge status={tr.status} />
                  </div>

                  <div className="flex items-center gap-4 text-[12px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
                    {tr.executionTimeMs != null && (
                      <span className="inline-flex items-center gap-1">
                        <Clock className="h-3.5 w-3.5" />
                        {tr.executionTimeMs} ms
                      </span>
                    )}
                    {tr.memoryUsedKb != null && (
                      <span className="inline-flex items-center gap-1">
                        <Cpu className="h-3.5 w-3.5" />
                        {formatMemoryKb(tr.memoryUsedKb)}
                      </span>
                    )}
                  </div>
                </button>

                {isOpen && (
                  <div className="px-5 pb-5 pt-3 bg-[#FCFCFD] dark:bg-[#1A1033]/50 border-t border-[#F1F5F9] dark:border-[#362666] space-y-3.5">
                    {/* Input */}
                    <div className="rounded-[8px] border border-[#E2E8F0] dark:border-[#362666] bg-white dark:bg-[#16102B] overflow-hidden">
                      <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#1E143B] border-b border-[#E2E8F0] dark:border-[#362666] flex items-center justify-between">
                        <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                          Input
                        </span>
                        {tr.input && <CopyMiniButton value={tr.input} label="Sao chép đầu vào" />}
                      </div>
                      <pre className="m-0 px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-[#0F172A] dark:text-[#E2E8F0] overflow-x-auto whitespace-pre">
                        {tr.input ? tr.input : <span className="text-[#94A3B8] italic">(trống)</span>}
                      </pre>
                    </div>

                    {/* Expected vs Actual Output */}
                    {isPassed ? (
                      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                        <div className="rounded-[8px] border border-[#E2E8F0] dark:border-[#362666] bg-white dark:bg-[#16102B] overflow-hidden">
                          <div className="px-3 py-1.5 bg-[#F8FAFC] dark:bg-[#1E143B] border-b border-[#E2E8F0] dark:border-[#362666] flex items-center justify-between">
                            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#94A3B8]">
                              Expected Output
                            </span>
                            {tr.expectedOutput && (
                              <CopyMiniButton value={tr.expectedOutput} label="Sao chép kết quả mong đợi" />
                            )}
                          </div>
                          <pre className="m-0 px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-[#0F172A] dark:text-[#E2E8F0] overflow-x-auto whitespace-pre">
                            {tr.expectedOutput || <span className="text-[#94A3B8] italic">(trống)</span>}
                          </pre>
                        </div>

                        <div className="rounded-[8px] border border-[#BBF7D0] dark:border-[#166534] bg-white dark:bg-[#16102B] overflow-hidden">
                          <div className="px-3 py-1.5 bg-[#F0FDF4] dark:bg-[#14532D]/30 border-b border-[#BBF7D0] dark:border-[#166534] flex items-center justify-between">
                            <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#86EFAC]">
                              Actual Output
                            </span>
                            {tr.actualOutput && (
                              <CopyMiniButton value={tr.actualOutput} label="Sao chép kết quả thực tế" />
                            )}
                          </div>
                          <pre className="m-0 px-3.5 py-2.5 font-mono text-[12.5px] leading-relaxed text-[#0F172A] dark:text-[#E2E8F0] overflow-x-auto whitespace-pre">
                            {tr.actualOutput ?? <span className="text-[#94A3B8] italic">—</span>}
                          </pre>
                        </div>
                      </div>
                    ) : (
                      <div className="space-y-2">
                        {firstDiffLine && (
                          <p className="text-[12px] font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                            Phát hiện sai khác bắt đầu từ dòng {firstDiffLine.lineNumber} giữa kết quả mong đợi và kết quả thực tế.
                          </p>
                        )}
                        <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
                          {/* Expected Output with Diff Highlight */}
                          <div className="rounded-[8px] border border-[#BBF7D0] dark:border-[#166534] bg-white dark:bg-[#16102B] overflow-hidden">
                            <div className="px-3 py-1.5 bg-[#F0FDF4] dark:bg-[#14532D]/30 border-b border-[#BBF7D0] dark:border-[#166534] flex items-center justify-between">
                              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#15803D] dark:text-[#86EFAC]">
                                Expected Output
                              </span>
                              {tr.expectedOutput && (
                                <CopyMiniButton value={tr.expectedOutput} label="Sao chép kết quả mong đợi" />
                              )}
                            </div>
                            <div className="overflow-x-auto py-1.5 font-mono text-[12.5px] leading-relaxed">
                              {diffLines.map((row) => (
                                <div
                                  key={`exp-${row.lineNumber}`}
                                  className={cn(
                                    'flex px-3 py-0.5',
                                    row.isDifferent && 'bg-[#DCFCE7]/80 dark:bg-[#14532D]/45'
                                  )}
                                >
                                  <span className="w-7 pr-2.5 text-right select-none text-[#94A3B8] tabular-nums shrink-0">
                                    {row.lineNumber}
                                  </span>
                                  <span className="whitespace-pre text-[#0F172A] dark:text-[#E2E8F0]">
                                    {row.expected === null ? (
                                      <span className="text-[#94A3B8] italic">(không có dòng)</span>
                                    ) : row.expected === '' ? (
                                      ' '
                                    ) : (
                                      row.expected
                                    )}
                                  </span>
                                </div>
                              ))}
                            </div>
                          </div>

                          {/* Actual Output with Diff Highlight */}
                          <div className="rounded-[8px] border border-[#FECACA] dark:border-[#991B1B] bg-white dark:bg-[#16102B] overflow-hidden">
                            <div className="px-3 py-1.5 bg-[#FEF2F2] dark:bg-[#7F1D1D]/30 border-b border-[#FECACA] dark:border-[#991B1B] flex items-center justify-between">
                              <span className="text-[11.5px] font-semibold uppercase tracking-wider text-[#B91C1C] dark:text-[#FCA5A5]">
                                Actual Output
                              </span>
                              {tr.actualOutput && (
                                <CopyMiniButton value={tr.actualOutput} label="Sao chép kết quả thực tế" />
                              )}
                            </div>
                            <div className="overflow-x-auto py-1.5 font-mono text-[12.5px] leading-relaxed">
                              {tr.actualOutput == null ? (
                                <div className="px-3.5 py-2 text-[#94A3B8] italic">
                                  (không có dữ liệu đầu ra)
                                </div>
                              ) : (
                                diffLines.map((row) => (
                                  <div
                                    key={`act-${row.lineNumber}`}
                                    className={cn(
                                      'flex px-3 py-0.5',
                                      row.isDifferent && 'bg-[#FEE2E2]/90 dark:bg-[#7F1D1D]/50'
                                    )}
                                  >
                                    <span className="w-7 pr-2.5 text-right select-none text-[#94A3B8] tabular-nums shrink-0">
                                      {row.lineNumber}
                                    </span>
                                    <span className="whitespace-pre text-[#0F172A] dark:text-[#E2E8F0]">
                                      {row.actual === null ? (
                                        <span className="text-[#94A3B8] italic">(thiếu dòng)</span>
                                      ) : row.actual === '' ? (
                                        ' '
                                      ) : (
                                        row.actual
                                      )}
                                    </span>
                                  </div>
                                ))
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Stderr Output if present */}
                    {tr.stderr && (
                      <div className="rounded-[8px] border border-[#FECACA] dark:border-[#991B1B] bg-[#FEF2F2]/60 dark:bg-[#7F1D1D]/20 overflow-hidden">
                        <div className="px-3 py-1.5 bg-[#FEF2F2] dark:bg-[#7F1D1D]/40 border-b border-[#FECACA] dark:border-[#991B1B] flex items-center gap-1.5 text-[11.5px] font-semibold uppercase tracking-wider text-[#B91C1C] dark:text-[#FCA5A5]">
                          <Terminal className="h-3.5 w-3.5" />
                          <span>Standard Error (stderr)</span>
                        </div>
                        <pre className="m-0 px-3.5 py-2.5 font-mono text-[12px] leading-relaxed text-[#991B1B] dark:text-[#FECACA] overflow-x-auto whitespace-pre-wrap">
                          {tr.stderr}
                        </pre>
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
