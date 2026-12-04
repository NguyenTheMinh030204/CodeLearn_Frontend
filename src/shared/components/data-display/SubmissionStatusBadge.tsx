import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { SubmissionStatus } from '@/shared/types/judge.types';

const STATUS_CONFIG: Record<string, { label: string; tone: BadgeTone }> = {
  Accepted: { label: 'Accepted', tone: 'success' },
  'Wrong Answer': { label: 'Sai kết quả', tone: 'error' },
  'Compilation Error': { label: 'Lỗi biên dịch', tone: 'warning' },
  'Runtime Error': { label: 'Lỗi khi chạy', tone: 'error' },
  'Time Limit Exceeded': { label: 'Quá thời gian', tone: 'warning' },
  'Memory Limit Exceeded': { label: 'Quá bộ nhớ', tone: 'warning' },
  'System Error': { label: 'Lỗi hệ thống', tone: 'error' },
  Pending: { label: 'Đang chờ', tone: 'neutral' },
  Running: { label: 'Đang chấm', tone: 'info' },
};

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus | string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, tone: 'neutral' as BadgeTone };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
