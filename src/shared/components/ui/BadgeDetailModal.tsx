import { Award, CheckCircle2, Lock } from 'lucide-react';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { Modal } from '@/shared/components/ui/Modal';
import type { BadgeCriteriaType } from '@/shared/types/ai-badge.types';
import { formatDate } from '@/shared/utils/format';

export interface BadgeDetailModalData {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  iconUrl?: string | null;
  criteriaType?: BadgeCriteriaType;
  criteriaThreshold?: number;
  currentProgress?: number;
  isEarned?: boolean;
  earnedAt?: string | null;
}

interface BadgeDetailModalProps {
  badge: BadgeDetailModalData | null;
  onClose: () => void;
}

function getCriteriaLabel(type: BadgeCriteriaType, threshold: number): string {
  switch (type) {
    case 'SolvedCount':
      return `Giải đúng ${threshold} bài tập thực hành`;
    case 'TotalPoints':
      return `Đạt ${threshold} điểm tích lũy`;
    case 'LessonsCompleted':
      return `Hoàn thành ${threshold} bài học`;
    case 'CoursesCompleted':
      return `Hoàn thành ${threshold} khóa học`;
    default:
      return `Đạt mốc ${threshold}`;
  }
}

export function BadgeDetailModal({ badge, onClose }: BadgeDetailModalProps) {
  const isEarned = badge?.isEarned ?? true;

  return (
    <Modal
      open={Boolean(badge)}
      onClose={onClose}
      title="Chi tiết huy hiệu"
      size="sm"
      footer={
        <Button variant="secondary" onClick={onClose}>
          Đóng
        </Button>
      }
    >
      {badge && (
        <div className="space-y-4">
          <div className="flex items-start gap-4">
            <div className="h-16 w-16 rounded-[14px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] flex items-center justify-center shrink-0 overflow-hidden">
              {badge.iconUrl ? (
                <img
                  src={badge.iconUrl}
                  alt={badge.name}
                  className={
                    isEarned
                      ? 'h-full w-full object-cover'
                      : 'h-full w-full object-cover opacity-85'
                  }
                />
              ) : isEarned ? (
                <Award className="h-8 w-8 text-[#1BA673] dark:text-[#4ADE80]" />
              ) : (
                <Lock className="h-6 w-6 text-[var(--color-muted)]" />
              )}
            </div>

            <div className="min-w-0 flex-1 space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                {isEarned ? (
                  <Badge tone="success" icon={<CheckCircle2 className="h-3 w-3" />}>
                    Đã đạt
                  </Badge>
                ) : (
                  <Badge tone="neutral">Chưa đạt</Badge>
                )}
                {badge.code && (
                  <span className="text-[11.5px] font-mono text-[var(--color-stone)] bg-[var(--color-surface-soft)] border border-[var(--color-hairline)] px-2 py-0.5 rounded-[6px]">
                    {badge.code}
                  </span>
                )}
              </div>
              <h3 className="text-[17px] font-semibold text-[var(--color-ink)] leading-snug">
                {badge.name}
              </h3>
            </div>
          </div>

          <div className="rounded-[10px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3.5 space-y-2.5">
            <div>
              <p className="text-[11.5px] font-medium uppercase tracking-wide text-[var(--color-muted)]">
                Nội dung huy hiệu
              </p>
              <p className="text-[13.5px] text-[var(--color-ink)] mt-1 leading-relaxed">
                {badge.description?.trim()
                  ? badge.description
                  : 'Huy hiệu ghi nhận cột mốc học tập và rèn luyện lập trình trên CodeLearn.'}
              </p>
            </div>

            {badge.criteriaType && typeof badge.criteriaThreshold === 'number' && (
              <div className="pt-2 border-t border-[var(--color-hairline-soft)]">
                <p className="text-[11.5px] font-medium uppercase tracking-wide text-[var(--color-muted)]">
                  Điều kiện mở khóa
                </p>
                <p className="text-[13px] font-medium text-[var(--color-ink)] mt-0.5">
                  {getCriteriaLabel(badge.criteriaType, badge.criteriaThreshold)}
                </p>
              </div>
            )}
          </div>

          {isEarned ? (
            badge.earnedAt ? (
              <p className="text-[13px] font-medium text-[#1BA673] dark:text-[#4ADE80]">
                Đã mở khóa ngày {formatDate(badge.earnedAt)}
              </p>
            ) : null
          ) : (
            typeof badge.criteriaThreshold === 'number' && (
              <ProgressBar
                value={badge.currentProgress ?? 0}
                max={badge.criteriaThreshold}
                label={`Tiến độ hiện tại: ${Math.min(
                  badge.currentProgress ?? 0,
                  badge.criteriaThreshold
                )}/${badge.criteriaThreshold}`}
                showPercent
                size="sm"
              />
            )
          )}
        </div>
      )}
    </Modal>
  );
}
