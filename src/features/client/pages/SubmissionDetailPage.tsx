import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useAuth } from '@/app/providers/AuthProvider';
import { ROUTES } from '@/app/routes/route-paths';
import { judgeService, type SubmissionDetailView } from '@/services';
import { CodeBlock } from '@/shared/components/data-display/CodeBlock';
import { SubmissionStatusBadge } from '@/shared/components/data-display/SubmissionStatusBadge';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { PageSkeleton } from '@/shared/components/feedback/LoadingState';
import { Breadcrumb } from '@/shared/components/navigation/Breadcrumb';
import { Button } from '@/shared/components/ui/Button';
import { Card } from '@/shared/components/ui/Card';
import { formatDateTime, formatMemoryKb } from '@/shared/utils/format';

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

  if (loading) return <PageSkeleton />;
  if (error || !detail) return <ErrorState message={error || 'Không tìm thấy bài nộp.'} onRetry={loadDetail} />;

  return (
    <div className="space-y-5">
      <Breadcrumb
        items={[
          { label: 'Trang chủ', to: ROUTES.CLIENT.HOME },
          { label: 'Lịch sử nộp bài', to: ROUTES.CLIENT.SUBMISSIONS },
          { label: `${detail.problemCode} — Chi tiết` },
        ]}
      />

      <Card padding="lg" className="space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4 pb-4 border-b border-[#EDEDED]">
          <div>
            <p className="text-[12px] text-[#888888]">{detail.problemCode}</p>
            <h1 className="text-[20px] font-semibold text-[#0A0A0A] mt-0.5">{detail.problemTitle}</h1>
            <p className="text-[13px] text-[#5A5A5C] mt-1">
              Ngôn ngữ: <strong>{detail.languageName}</strong> • Nộp lúc {formatDateTime(detail.submittedAt)}
            </p>
          </div>
          <div className="flex items-center gap-2.5">
            <SubmissionStatusBadge status={detail.status} />
            {detail.isOvertime && (
              <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[12px] font-medium bg-[#FEF2F2] border border-[#FECACA] text-[#DC2626]">
                Quá thời gian (0 điểm)
              </span>
            )}
            <Link to={ROUTES.CLIENT.PROBLEM_WORKSPACE(detail.problemId)}>
              <Button variant="outline" size="sm">
                Mở lại bài tập
              </Button>
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-[13px]">
          <div className="p-3 rounded-[6px] bg-[#FAFAFA] border border-[#E5E5E5]">
            <span className="text-[#888888] block text-[12px]">Thời gian thực thi</span>
            <strong className="text-[#0A0A0A]">
              {detail.executionTimeMs != null ? `${detail.executionTimeMs} ms` : '—'}
            </strong>
          </div>
          <div className="p-3 rounded-[6px] bg-[#FAFAFA] border border-[#E5E5E5]">
            <span className="text-[#888888] block text-[12px]">Bộ nhớ sử dụng</span>
            <strong className="text-[#0A0A0A]">{formatMemoryKb(detail.memoryUsedKb)}</strong>
          </div>
          <div className="p-3 rounded-[6px] bg-[#FAFAFA] border border-[#E5E5E5]">
            <span className="text-[#888888] block text-[12px]">Bộ kiểm thử ẩn</span>
            <strong className="text-[#0A0A0A]">
              Đạt {detail.hiddenTestSummary.passedHidden}/{detail.hiddenTestSummary.totalHidden} test
            </strong>
          </div>
        </div>

        {detail.compileOutput && (
          <div className="p-3.5 rounded-[6px] bg-[#FFFBEB] border border-[#FDE68A] text-[13px] text-[#C37D0D]">
            {detail.compileOutput}
          </div>
        )}

        {detail.errorMessage && (
          <div className="p-3.5 rounded-[6px] bg-[#FEF2F2] border border-[#FECACA] text-[13px] text-[#D45656]">
            {detail.errorMessage}
          </div>
        )}
      </Card>

      {detail.sampleTestResults.length > 0 && (
        <Card padding="md" className="space-y-3">
          <h2 className="text-[16px] font-semibold text-[#0A0A0A]">Kết quả test mẫu công khai</h2>
          <div className="space-y-2.5">
            {detail.sampleTestResults.map((tr) => (
              <div key={tr.id} className="p-3.5 rounded-[6px] border border-[#E5E5E5] bg-[#FAFAFA] space-y-2 text-[13px]">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#0A0A0A]">Test mẫu #{tr.orderIndex}</span>
                  <SubmissionStatusBadge status={tr.status} />
                </div>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-2 text-[12px]">
                  <div className="p-2 rounded bg-white border border-[#E5E5E5]">
                    <span className="text-[#888888] block mb-0.5">Đầu vào</span>
                    <pre className="m-0 overflow-x-auto">{tr.input || '(trống)'}</pre>
                  </div>
                  <div className="p-2 rounded bg-white border border-[#E5E5E5]">
                    <span className="text-[#888888] block mb-0.5">Mong đợi</span>
                    <pre className="m-0 overflow-x-auto">{tr.expectedOutput}</pre>
                  </div>
                  <div className="p-2 rounded bg-white border border-[#E5E5E5]">
                    <span className="text-[#888888] block mb-0.5">Thực tế</span>
                    <pre className="m-0 overflow-x-auto">{tr.actualOutput ?? '—'}</pre>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      <div className="space-y-2">
        <h2 className="text-[16px] font-semibold text-[#0A0A0A]">Mã nguồn đã nộp</h2>
        <CodeBlock code={detail.sourceCode} language={detail.languageName} />
      </div>
    </div>
  );
}
