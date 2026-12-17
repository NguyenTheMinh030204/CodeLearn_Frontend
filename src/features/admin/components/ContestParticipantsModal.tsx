import { useCallback, useEffect, useMemo, useState } from 'react';
import { Trash2, Trophy, Users } from 'lucide-react';
import {
  contestApiService,
  type AdminContestParticipant,
  type ContestSummary,
} from '@/services/contest.api-service';
import { ProgressBar } from '@/shared/components/data-display/ProgressBar';
import { EmptyState } from '@/shared/components/feedback/EmptyState';
import { ErrorState } from '@/shared/components/feedback/ErrorState';
import { useToast } from '@/shared/components/feedback/Toast';
import { Avatar } from '@/shared/components/ui/Avatar';
import { Badge } from '@/shared/components/ui/Badge';
import { Button } from '@/shared/components/ui/Button';
import { ConfirmDialog } from '@/shared/components/ui/ConfirmDialog';
import { Modal } from '@/shared/components/ui/Modal';
import { SearchInput } from '@/shared/components/ui/SearchInput';
import { Select } from '@/shared/components/ui/Select';
import { useDebounce } from '@/shared/hooks/useDebounce';
import { formatDateTime, maskEmail } from '@/shared/utils/format';

type ActivityFilter = '' | 'solved' | 'submitted' | 'not_submitted';

export interface ContestParticipantsModalProps {
  open: boolean;
  contest: ContestSummary | null;
  onClose: () => void;
  onParticipantsChanged?: () => void;
}

export function ContestParticipantsModal({
  open,
  contest,
  onClose,
  onParticipantsChanged,
}: ContestParticipantsModalProps) {
  const { showToast } = useToast();
  const [items, setItems] = useState<AdminContestParticipant[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounce(search, 250);
  const [activityFilter, setActivityFilter] = useState<ActivityFilter>('');
  const [removeTarget, setRemoveTarget] = useState<AdminContestParticipant | null>(null);
  const [removing, setRemoving] = useState(false);

  const loadParticipants = useCallback(async () => {
    if (!contest) return;
    setLoading(true);
    setError('');
    try {
      const data = await contestApiService.getAdminParticipants(contest.id, debouncedSearch);
      setItems(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể tải danh sách thí sinh.');
    } finally {
      setLoading(false);
    }
  }, [contest, debouncedSearch]);

  useEffect(() => {
    if (open && contest) {
      void loadParticipants();
    }
  }, [open, contest, loadParticipants]);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setActivityFilter('');
      setError('');
      setRemoveTarget(null);
    }
  }, [open]);

  const filteredItems = useMemo(() => {
    if (!activityFilter) return items;
    if (activityFilter === 'solved') return items.filter((i) => i.solvedCount > 0);
    if (activityFilter === 'submitted') return items.filter((i) => i.submissionCount > 0);
    return items.filter((i) => i.submissionCount === 0);
  }, [items, activityFilter]);

  const submittedCount = items.filter((i) => i.submissionCount > 0).length;
  const solvedAnyCount = items.filter((i) => i.solvedCount > 0).length;

  const handleConfirmRemove = async () => {
    if (!contest || !removeTarget || removing) return;
    setRemoving(true);
    try {
      await contestApiService.removeAdminParticipant(contest.id, removeTarget.userId);
      showToast(`Đã gỡ thí sinh ${removeTarget.fullName} khỏi kỳ thi.`, 'success');
      setRemoveTarget(null);
      await loadParticipants();
      onParticipantsChanged?.();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể gỡ thí sinh.', 'error');
    } finally {
      setRemoving(false);
    }
  };

  return (
    <>
      <Modal
        open={open}
        onClose={onClose}
        title={contest ? `Danh sách thí sinh — ${contest.title}` : 'Danh sách thí sinh'}
        size="xl"
      >
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[#EDEDED] bg-[#FAFAFA] px-4 py-2.5 text-[13px] text-[#5A5A5C]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[#0A0A0A]">
              <Users className="h-4 w-4 text-[#6D28D9]" />
              Tổng {items.length} thí sinh đăng ký
            </span>
            <span>
              Đã nộp bài: <strong className="text-[#0A0A0A]">{submittedCount}</strong> • Đã giải bài:{' '}
              <strong className="text-[#15803D]">{solvedAnyCount}</strong>
            </span>
          </div>

          <div className="flex flex-col sm:flex-row gap-2.5">
            <SearchInput
              value={search}
              onChange={setSearch}
              placeholder="Tìm theo họ tên hoặc email thí sinh..."
              className="flex-1"
            />
            <Select
              value={activityFilter}
              onChange={(e) => setActivityFilter(e.target.value as ActivityFilter)}
              placeholder="Tất cả trạng thái"
              options={[
                { value: 'solved', label: 'Đã giải ít nhất 1 bài' },
                { value: 'submitted', label: 'Đã nộp bài' },
                { value: 'not_submitted', label: 'Chưa nộp bài' },
              ]}
              className="sm:w-52"
            />
          </div>

          {error ? (
            <ErrorState message={error} onRetry={loadParticipants} />
          ) : loading ? (
            <div className="py-10 text-center text-[13px] text-[#888888]">
              Đang tải danh sách thí sinh...
            </div>
          ) : filteredItems.length === 0 ? (
            <EmptyState
              title="Chưa có thí sinh nào"
              description={
                search || activityFilter
                  ? 'Không tìm thấy thí sinh khớp với bộ lọc hiện tại.'
                  : 'Kỳ thi này hiện chưa có học viên nào đăng ký tham gia.'
              }
            />
          ) : (
            <div className="max-h-[52vh] overflow-y-auto rounded-[8px] border border-[#EDEDED] divide-y divide-[#EDEDED]">
              {filteredItems.map((item, idx) => (
                <div
                  key={item.userId}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 hover:bg-[#FAFAFA] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-[12px] font-semibold text-[#64748B] tabular-nums shrink-0">
                      #{idx + 1}
                    </span>
                    <Avatar name={item.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[#0A0A0A] truncate">
                        {item.fullName}
                      </p>
                      <p className="text-[12px] text-[#888888] truncate">{maskEmail(item.email)}</p>
                      <p className="text-[11px] text-[#888888] mt-0.5">
                        Đăng ký: {formatDateTime(item.registeredAt)}
                        {item.lastSubmittedAt
                          ? ` • Nộp gần nhất: ${formatDateTime(item.lastSubmittedAt)}`
                          : ''}
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3 shrink-0">
                    <div className="w-32">
                      <ProgressBar
                        value={item.solvedCount}
                        max={Math.max(1, item.totalProblems)}
                        label={`${item.solvedCount}/${item.totalProblems} bài`}
                        size="sm"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 text-[12px] text-[#475569] tabular-nums">
                      <Badge tone={item.solvedCount > 0 ? 'success' : 'neutral'}>
                        <Trophy className="h-3 w-3 mr-1 inline" />
                        {item.totalPoints}đ
                      </Badge>
                      <span title="Tổng thời gian phạt (phút)">{item.totalPenalty}p</span>
                      <span>•</span>
                      <span>{item.submissionCount} lần nộp</span>
                    </div>

                    <Button
                      variant="outline"
                      size="sm"
                      disabled={item.submissionCount > 0}
                      title={
                        item.submissionCount > 0
                          ? 'Không thể gỡ thí sinh đã nộp bài'
                          : 'Gỡ thí sinh khỏi kỳ thi'
                      }
                      leftIcon={<Trash2 className="h-3.5 w-3.5 text-[#DC2626]" />}
                      onClick={() => setRemoveTarget(item)}
                    >
                      Gỡ
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}

          <div className="flex justify-end pt-1">
            <Button variant="outline" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      </Modal>

      <ConfirmDialog
        open={Boolean(removeTarget)}
        onClose={() => !removing && setRemoveTarget(null)}
        onConfirm={handleConfirmRemove}
        loading={removing}
        title="Gỡ thí sinh khỏi kỳ thi"
        description={
          removeTarget && contest
            ? `Bạn có chắc muốn gỡ "${removeTarget.fullName}" khỏi kỳ thi "${contest.title}"?`
            : ''
        }
        confirmLabel="Gỡ thí sinh"
        danger
      />
    </>
  );
}
