import { Badge, type BadgeTone } from '@/shared/components/ui/Badge';
import type { SubmissionStatus } from '@/shared/types/judge.types';

const STATUS_CONFIG: Record<string, { label: string; tone: BadgeTone }> = {
  Accepted: { label: 'Đạt', tone: 'success' },
  'Wrong Answer': { label: 'Sai kết quả', tone: 'error' },
  'Compilation Error': { label: 'Lỗi biên dịch', tone: 'warning' },
  'Runtime Error': { label: 'Lỗi khi chạy', tone: 'error' },
  'Time Limit Exceeded': { label: 'Quá thời gian', tone: 'warning' },
  'Memory Limit Exceeded': { label: 'Quá bộ nhớ', tone: 'warning' },
  'System Error': { label: 'Lỗi hệ thống', tone: 'error' },
  Pending: { label: 'Đang chờ', tone: 'neutral' },
  Running: { label: 'Đang chấm', tone: 'info' },
};

export const SUBMISSION_STATUS_OPTIONS: Array<{ value: SubmissionStatus; label: string }> = [
  { value: 'Accepted', label: STATUS_CONFIG.Accepted.label },
  { value: 'Wrong Answer', label: STATUS_CONFIG['Wrong Answer'].label },
  { value: 'Compilation Error', label: STATUS_CONFIG['Compilation Error'].label },
  { value: 'Runtime Error', label: STATUS_CONFIG['Runtime Error'].label },
  { value: 'Time Limit Exceeded', label: STATUS_CONFIG['Time Limit Exceeded'].label },
  { value: 'Memory Limit Exceeded', label: STATUS_CONFIG['Memory Limit Exceeded'].label },
  { value: 'System Error', label: STATUS_CONFIG['System Error'].label },
];

export function getSubmissionStatusLabel(status: SubmissionStatus | string): string {
  return STATUS_CONFIG[status]?.label ?? status;
}

export function SubmissionStatusBadge({ status }: { status: SubmissionStatus | string }) {
  const cfg = STATUS_CONFIG[status] ?? { label: status, tone: 'neutral' as BadgeTone };
  return <Badge tone={cfg.tone}>{cfg.label}</Badge>;
}
