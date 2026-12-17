import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Clock,
  Code2,
  Cpu,
  FlaskConical,
  Loader2,
  Percent,
  RotateCcw,
  Terminal,
  XCircle,
} from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { SubmissionCodeViewer } from '@/features/client/components/SubmissionCodeViewer';
import { SubmissionTestCasesPanel } from '@/features/client/components/SubmissionTestCasesPanel';
import { judgeService, type SubmissionDetailView } from '@/services';
import { getSubmissionStatusLabel } from '@/shared/components/data-display/SubmissionStatusBadge';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import type { SubmissionStatus } from '@/shared/types/judge.types';
import { cn } from '@/shared/utils/cn';
import { formatDateTime, formatMemoryKb } from '@/shared/utils/format';

interface VerdictStyle {
  label: string;
  accentBorder: string;
  pillBg: string;
  pillText: string;
  pillBorder: string;
  icon: typeof CheckCircle2;
  spin?: boolean;
}

function getVerdictStyle(status: SubmissionStatus | string): VerdictStyle {
  const label = getSubmissionStatusLabel(status);
  switch (status) {
    case 'Accepted':
      return {
        label,
        accentBorder: 'border-l-[#16A34A]',
        pillBg: 'bg-[#F0FDF4] dark:bg-[#14532D]/35',
        pillText: 'text-[#15803D] dark:text-[#4ADE80]',
        pillBorder: 'border-[#BBF7D0] dark:border-[#166534]',
        icon: CheckCircle2,
      };
    case 'Wrong Answer':
      return {
        label,
        accentBorder: 'border-l-[#DC2626]',
        pillBg: 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/35',
        pillText: 'text-[#B91C1C] dark:text-[#F87171]',
        pillBorder: 'border-[#FECACA] dark:border-[#991B1B]',
        icon: XCircle,
      };
    case 'Runtime Error':
      return {
        label,
        accentBorder: 'border-l-[#DC2626]',
        pillBg: 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/35',
        pillText: 'text-[#B91C1C] dark:text-[#F87171]',
        pillBorder: 'border-[#FECACA] dark:border-[#991B1B]',
        icon: XCircle,
      };
    case 'Compilation Error':
      return {
        label,
        accentBorder: 'border-l-[#D97706]',
        pillBg: 'bg-[#FFFBEB] dark:bg-[#78350F]/35',
        pillText: 'text-[#B45309] dark:text-[#FBBF24]',
        pillBorder: 'border-[#FDE68A] dark:border-[#92400E]',
        icon: AlertTriangle,
      };
    case 'Time Limit Exceeded':
      return {
        label,
        accentBorder: 'border-l-[#D97706]',
        pillBg: 'bg-[#FFFBEB] dark:bg-[#78350F]/35',
        pillText: 'text-[#B45309] dark:text-[#FBBF24]',
        pillBorder: 'border-[#FDE68A] dark:border-[#92400E]',
        icon: Clock,
      };
    case 'Memory Limit Exceeded':
      return {
        label,
        accentBorder: 'border-l-[#D97706]',
        pillBg: 'bg-[#FFFBEB] dark:bg-[#78350F]/35',
        pillText: 'text-[#B45309] dark:text-[#FBBF24]',
        pillBorder: 'border-[#FDE68A] dark:border-[#92400E]',
        icon: Cpu,
      };
    case 'Pending':
    case 'Running':
      return {
        label: status === 'Pending' ? 'Đang chờ chấm' : 'Đang chấm bài',
        accentBorder: 'border-l-[#6D28D9]',
        pillBg: 'bg-[#F5F3FF] dark:bg-[#4C1D95]/35',
        pillText: 'text-[#6D28D9] dark:text-[#C4B5FD]',
        pillBorder: 'border-[#DDD6FE] dark:border-[#5B21B6]',
        icon: Loader2,
        spin: true,
      };
    default:
      return {
        label: label || 'Lỗi hệ thống',
        accentBorder: 'border-l-[#DC2626]',
        pillBg: 'bg-[#FEF2F2] dark:bg-[#7F1D1D]/35',
        pillText: 'text-[#B91C1C] dark:text-[#F87171]',
        pillBorder: 'border-[#FECACA] dark:border-[#991B1B]',
        icon: AlertTriangle,
      };
  }
}

export function SubmissionDetailPage() {
  const { submissionId = '' } = useParams();
  const { user } = useAuth();
  const [detail, setDetail] = useState<SubmissionDetailView | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadDetail = async () => {
    if (!user || !submissionId) return;
    setLoading(true);
    setError('');
    try {
      const res = await judgeService.getSubmissionDetail(submissionId, user.id);
      setDetail(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải chi tiết bài nộp.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadDetail();
  }, [submissionId, user?.id]);

  const testMetrics = useMemo(() => {
    if (!detail) {
      return { passedTests: 0, totalTests: 0, passRate: null as number | null, breakdown: '' };
    }
    const passedSample = detail.sampleTestResults.filter((t) => t.status === 'Accepted').length;
    const totalSample = detail.sampleTestResults.length;
    const passedHidden = detail.hiddenTestSummary.passedHidden;
    const totalHidden = detail.hiddenTestSummary.totalHidden;
    const passedTests = passedSample + passedHidden;
    const totalTests = totalSample + totalHidden;
    const passRate = totalTests > 0 ? Math.round((passedTests / totalTests) * 100) : null;

    const parts: string[] = [];
    if (totalSample > 0) parts.push(`${passedSample}/${totalSample} mẫu`);
    if (totalHidden > 0) parts.push(`${passedHidden}/${totalHidden} ẩn`);

    return {
      passedTests,
      totalTests,
      passRate,
      breakdown: parts.join(' • '),
    };
  }, [detail]);

  if (loading) return <PageSkeleton />;
  if (error || !detail) {
    return <ErrorState message={error || 'Không tìm thấy bài nộp.'} onRetry={loadDetail} />;
  }

  const verdict = getVerdictStyle(detail.status);
  const VerdictIcon = verdict.icon;

  return (
    <div className="max-w-6xl mx-auto space-y-6 pb-10">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Lịch sử nộp bài', to: ROUTES.CLIENT.SUBMISSIONS },
          { label: `${detail.problemCode} — Chi tiết bài nộp` },
        ]}
      />

      {/* A. Submission Header */}
      <header
        className={cn(
          'rounded-[12px] border border-[#E2E8F0] dark:border-[#362666] border-l-4 bg-white dark:bg-[#241747] px-5 py-5 sm:px-6',
          verdict.accentBorder
        )}
      >
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-2.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center rounded-[5px] border border-[#E2E8F0] dark:border-[#362666] bg-[#F8FAFC] dark:bg-[#1A1033] px-2 py-0.5 font-mono text-[12px] font-semibold text-[#475569] dark:text-[#CBD5E1]">
                {detail.problemCode}
              </span>

              <span
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[12.5px] font-semibold',
                  verdict.pillBg,
                  verdict.pillText,
                  verdict.pillBorder
                )}
              >
                <VerdictIcon className={cn('h-3.5 w-3.5 shrink-0', verdict.spin && 'animate-spin')} />
                <span>{verdict.label}</span>
              </span>

              {detail.isOvertime && (
                <span className="inline-flex items-center rounded-full border border-[#FECACA] bg-[#FEF2F2] px-2.5 py-0.5 text-[12px] font-medium text-[#DC2626] dark:border-[#991B1B] dark:bg-[#7F1D1D]/35 dark:text-[#FCA5A5]">
                  Quá thời gian (0 điểm)
                </span>
              )}
            </div>

            <h1 className="text-[22px] sm:text-[24px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] leading-snug">
              {detail.problemTitle}
            </h1>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[13px] text-[#64748B] dark:text-[#94A3B8]">
              <span className="inline-flex items-center gap-1.5">
                <Code2 className="h-3.5 w-3.5 text-[#6D28D9] dark:text-[#C4B5FD]" />
                <span>Ngôn ngữ:</span>
                <strong className="font-semibold text-[#0F172A] dark:text-[#F8FAFC]">
                  {detail.languageName}
                </strong>
              </span>
              <span aria-hidden="true" className="hidden sm:inline text-[#CBD5E1] dark:text-[#475569]">
                •
              </span>
              <span className="inline-flex items-center gap-1.5 tabular-nums">
                <CalendarClock className="h-3.5 w-3.5" />
                <span>Nộp lúc {formatDateTime(detail.submittedAt)}</span>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link to={ROUTES.CLIENT.SUBMISSIONS}>
              <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
                Lịch sử nộp bài
              </Button>
            </Link>
            <Link to={ROUTES.CLIENT.PROBLEM_WORKSPACE(detail.problemId)}>
              <Button size="sm" leftIcon={<RotateCcw className="h-4 w-4" />}>
                Nộp lại bài tập
              </Button>
            </Link>
          </div>
        </div>
      </header>

      {/* B. Performance Overview — Unified Compact Metric Strip */}
      <section
        aria-label="Tổng quan hiệu năng thực thi"
        className="rounded-[12px] border border-[#E2E8F0] dark:border-[#362666] bg-white dark:bg-[#241747] grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 divide-x divide-[#E2E8F0] dark:divide-[#362666] overflow-hidden"
      >
        <div className="px-5 py-4 space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            <Clock className="h-3.5 w-3.5" />
            <span>Thời gian thực thi</span>
          </div>
          <p className="text-[22px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {detail.executionTimeMs != null ? (
              <>
                {detail.executionTimeMs}
                <span className="text-[13px] font-medium text-[#64748B] dark:text-[#94A3B8] ml-1">
                  ms
                </span>
              </>
            ) : (
              <span className="text-[#94A3B8]">—</span>
            )}
          </p>
        </div>

        <div className="px-5 py-4 space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            <Cpu className="h-3.5 w-3.5" />
            <span>Bộ nhớ sử dụng</span>
          </div>
          <p className="text-[22px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {detail.memoryUsedKb != null ? (
              formatMemoryKb(detail.memoryUsedKb)
            ) : (
              <span className="text-[#94A3B8]">—</span>
            )}
          </p>
        </div>

        <div className="px-5 py-4 space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            <FlaskConical className="h-3.5 w-3.5" />
            <span>Test case đạt</span>
          </div>
          <p className="text-[22px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC] tabular-nums">
            {testMetrics.totalTests > 0 ? (
              <>
                {testMetrics.passedTests}
                <span className="text-[14px] font-medium text-[#64748B] dark:text-[#94A3B8]">
                  /{testMetrics.totalTests}
                </span>
              </>
            ) : (
              <span className="text-[#94A3B8]">—</span>
            )}
          </p>
          {testMetrics.breakdown && (
            <p className="text-[11.5px] text-[#64748B] dark:text-[#94A3B8] tabular-nums">
              {testMetrics.breakdown}
            </p>
          )}
        </div>

        <div className="px-5 py-4 space-y-1">
          <div className="flex items-center gap-1.5 text-[12px] font-medium text-[#64748B] dark:text-[#94A3B8]">
            <Percent className="h-3.5 w-3.5" />
            <span>Tỷ lệ thành công</span>
          </div>
          <p
            className={cn(
              'text-[22px] font-bold tracking-tight tabular-nums',
              testMetrics.passRate == null
                ? 'text-[#94A3B8]'
                : testMetrics.passRate === 100
                  ? 'text-[#15803D] dark:text-[#4ADE80]'
                  : 'text-[#DC2626] dark:text-[#F87171]'
            )}
          >
            {testMetrics.passRate != null ? `${testMetrics.passRate}%` : '—'}
          </p>
        </div>
      </section>

      {/* Diagnostic Messages (Compiler / Runtime Error) */}
      {(detail.compileOutput || detail.errorMessage) && (
        <section aria-label="Thông báo lỗi hệ thống chấm" className="space-y-3">
          {detail.compileOutput && (
            <div className="rounded-[10px] border border-[#FDE68A] dark:border-[#92400E] bg-[#FFFBEB] dark:bg-[#78350F]/20 overflow-hidden">
              <div className="px-4 py-2 bg-[#FEF3C7]/80 dark:bg-[#78350F]/40 border-b border-[#FDE68A] dark:border-[#92400E] flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
                <Terminal className="h-3.5 w-3.5" />
                <span>Thông báo biên dịch (Compiler Output)</span>
              </div>
              <pre className="m-0 px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#92400E] dark:text-[#FDE68A] overflow-x-auto whitespace-pre-wrap">
                {detail.compileOutput}
              </pre>
            </div>
          )}

          {detail.errorMessage && (
            <div className="rounded-[10px] border border-[#FECACA] dark:border-[#991B1B] bg-[#FEF2F2] dark:bg-[#7F1D1D]/20 overflow-hidden">
              <div className="px-4 py-2 bg-[#FEE2E2]/80 dark:bg-[#7F1D1D]/40 border-b border-[#FECACA] dark:border-[#991B1B] flex items-center gap-2 text-[12px] font-semibold uppercase tracking-wider text-[#B91C1C] dark:text-[#FCA5A5]">
                <AlertTriangle className="h-3.5 w-3.5" />
                <span>Chi tiết lỗi</span>
              </div>
              <pre className="m-0 px-4 py-3 font-mono text-[12.5px] leading-relaxed text-[#991B1B] dark:text-[#FECACA] overflow-x-auto whitespace-pre-wrap">
                {detail.errorMessage}
              </pre>
            </div>
          )}
        </section>
      )}

      {/* C. Test Case Results */}
      <SubmissionTestCasesPanel detail={detail} />

      {/* D. Submitted Source Code */}
      <section aria-labelledby="submitted-code-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-2">
          <h2
            id="submitted-code-heading"
            className="text-[15.5px] font-semibold text-[#0F172A] dark:text-[#F8FAFC]"
          >
            Mã nguồn đã nộp
          </h2>
        </div>
        <SubmissionCodeViewer
          code={detail.sourceCode}
          languageName={detail.languageName}
          problemCode={detail.problemCode}
        />
      </section>
    </div>
  );
}
