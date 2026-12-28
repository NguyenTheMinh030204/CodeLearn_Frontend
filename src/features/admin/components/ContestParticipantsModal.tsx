import { useCallback, useEffect, useMemo, useState } from 'react';
import { Eye, Lock, ShieldAlert, Trash2, Trophy, Unlock, Users } from 'lucide-react';
import {
  contestApiService,
  type AdminContestParticipant,
  type AdminContestProctoring,
  type AdminContestProctoringParticipant,
  type AdminContestViolationLog,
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
type ModalTab = 'participants' | 'proctoring';
type ProctoringFilter = '' | 'violated' | 'locked';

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

  const [modalTab, setModalTab] = useState<ModalTab>('participants');
  const [proctoring, setProctoring] = useState<AdminContestProctoring | null>(null);
  const [loadingProctoring, setLoadingProctoring] = useState(false);
  const [proctoringFilter, setProctoringFilter] = useState<ProctoringFilter>('');
  const [selectedLogUser, setSelectedLogUser] = useState<AdminContestProctoringParticipant | null>(null);
  const [violationLogs, setViolationLogs] = useState<AdminContestViolationLog[]>([]);
  const [loadingLogs, setLoadingLogs] = useState(false);
  const [actionUserId, setActionUserId] = useState<string | null>(null);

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

  const loadProctoring = useCallback(async () => {
    if (!contest) return;
    setLoadingProctoring(true);
    try {
      const data = await contestApiService.getAdminProctoring(contest.id);
      setProctoring(data);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải dữ liệu giám sát.', 'error');
    } finally {
      setLoadingProctoring(false);
    }
  }, [contest, showToast]);

  useEffect(() => {
    if (open && contest) {
      void loadParticipants();
      if (modalTab === 'proctoring') {
        void loadProctoring();
      }
    }
  }, [open, contest, modalTab, loadParticipants, loadProctoring]);

  useEffect(() => {
    if (!open) {
      setSearch('');
      setActivityFilter('');
      setError('');
      setRemoveTarget(null);
      setModalTab('participants');
      setProctoring(null);
      setProctoringFilter('');
      setSelectedLogUser(null);
      setViolationLogs([]);
    }
  }, [open]);

  const filteredProctoringParticipants = useMemo(() => {
    const list = proctoring?.participants ?? [];
    if (proctoringFilter === 'locked') return list.filter((p) => p.isLocked);
    if (proctoringFilter === 'violated') return list.filter((p) => p.violationCount > 0);
    return list;
  }, [proctoring, proctoringFilter]);

  const handleOpenLogs = async (p: AdminContestProctoringParticipant) => {
    if (!contest) return;
    setSelectedLogUser(p);
    setLoadingLogs(true);
    try {
      const logs = await contestApiService.getAdminParticipantViolations(contest.id, p.userId);
      setViolationLogs(logs);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải nhật ký vi phạm.', 'error');
    } finally {
      setLoadingLogs(false);
    }
  };

  const handleToggleLock = async (p: AdminContestProctoringParticipant) => {
    if (!contest || actionUserId) return;
    setActionUserId(p.userId);
    try {
      if (p.isLocked) {
        await contestApiService.unlockParticipant(contest.id, p.userId, true);
        showToast(`Đã mở khóa và reset vi phạm cho ${p.fullName}.`, 'success');
      } else {
        await contestApiService.lockParticipant(contest.id, p.userId);
        showToast(`Đã khóa bài thi của ${p.fullName}.`, 'success');
      }
      await loadProctoring();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể cập nhật trạng thái khóa.', 'error');
    } finally {
      setActionUserId(null);
    }
  };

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
          <div className="flex items-center gap-2 border-b border-[var(--color-hairline)] pb-2">
            <button
              type="button"
              onClick={() => setModalTab('participants')}
              className={`px-3 py-1.5 rounded-[7px] text-[13px] font-medium transition-colors cursor-pointer ${
                modalTab === 'participants'
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-[var(--color-stone)] hover:bg-[#F5F3FF]'
              }`}
            >
              Danh sách & Tiến độ
            </button>
            <button
              type="button"
              onClick={() => setModalTab('proctoring')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] text-[13px] font-medium transition-colors cursor-pointer ${
                modalTab === 'proctoring'
                  ? 'bg-[#6D28D9] text-white'
                  : 'text-[var(--color-stone)] hover:bg-[#F5F3FF]'
              }`}
            >
              <ShieldAlert className="h-3.5 w-3.5" />
              Giám sát vi phạm
            </button>
          </div>

          {modalTab === 'proctoring' ? (
            loadingProctoring && !proctoring ? (
              <div className="py-10 text-center text-[13px] text-[var(--color-muted)]">
                Đang tải dữ liệu giám sát...
              </div>
            ) : proctoring ? (
              <div className="space-y-4">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                  <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3">
                    <p className="text-[11.5px] text-[#64748B]">Tổng thí sinh</p>
                    <p className="text-[18px] font-bold text-[var(--color-ink)]">{proctoring.totalParticipants}</p>
                  </div>
                  <div className="rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] p-3">
                    <p className="text-[11.5px] text-[#64748B]">Tổng lượt vi phạm</p>
                    <p className="text-[18px] font-bold text-[var(--color-ink)]">{proctoring.totalViolations}</p>
                  </div>
                  <div className="rounded-[8px] border border-[#FDE68A] bg-[#FFFBEB] p-3">
                    <p className="text-[11.5px] text-[#92400E]">Đang cảnh báo</p>
                    <p className="text-[18px] font-bold text-[#B45309]">{proctoring.warnedParticipants}</p>
                  </div>
                  <div className="rounded-[8px] border border-[#FECACA] bg-[#FEF2F2] p-3">
                    <p className="text-[11.5px] text-[#991B1B]">Đã bị khóa</p>
                    <p className="text-[18px] font-bold text-[#DC2626]">{proctoring.lockedParticipants}</p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[12.5px] text-[var(--color-stone)]">
                    Trạng thái giám sát:{' '}
                    <strong>{proctoring.requireProctoring ? 'Đang bật' : 'Đang tắt'}</strong> • Ngưỡng khóa:{' '}
                    <strong>{proctoring.maxViolations} lần</strong>
                  </span>
                  <Select
                    value={proctoringFilter}
                    onChange={(e) => setProctoringFilter(e.target.value as ProctoringFilter)}
                    placeholder="Tất cả thí sinh"
                    options={[
                      { value: 'violated', label: 'Có vi phạm' },
                      { value: 'locked', label: 'Đã bị khóa' },
                    ]}
                    className="sm:w-48"
                  />
                </div>

                {filteredProctoringParticipants.length === 0 ? (
                  <EmptyState
                    title="Không có dữ liệu vi phạm"
                    description="Chưa có thí sinh nào phù hợp với bộ lọc hiện tại."
                  />
                ) : (
                  <div className="max-h-[46vh] overflow-y-auto rounded-[8px] border border-[var(--color-hairline)] divide-y divide-[var(--color-hairline-soft)]">
                    {filteredProctoringParticipants.map((p) => (
                      <div
                        key={p.userId}
                        className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 px-4 py-3"
                      >
                        <div className="min-w-0">
                          <div className="flex items-center gap-2">
                            <p className="text-[14px] font-medium text-[var(--color-ink)] truncate">
                              {p.fullName}
                            </p>
                            <Badge
                              tone={
                                p.isLocked
                                  ? 'error'
                                  : p.violationCount > 0
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              {p.isLocked
                                ? 'Đã khóa'
                                : p.violationCount > 0
                                  ? 'Cảnh báo'
                                  : 'Bình thường'}
                            </Badge>
                          </div>
                          <p className="text-[12px] text-[var(--color-muted)] truncate">{maskEmail(p.email)}</p>
                          {p.lastViolationAt && (
                            <p className="text-[11.5px] text-[#64748B] mt-0.5">
                              Vi phạm gần nhất: {p.lastViolationType} ({formatDateTime(p.lastViolationAt)})
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <Badge tone={p.violationCount >= proctoring.maxViolations ? 'error' : 'neutral'}>
                            {p.violationCount}/{proctoring.maxViolations} vi phạm
                          </Badge>
                          <Button
                            variant="outline"
                            size="sm"
                            leftIcon={<Eye className="h-3.5 w-3.5" />}
                            onClick={() => void handleOpenLogs(p)}
                          >
                            Chi tiết
                          </Button>
                          <Button
                            variant={p.isLocked ? 'primary' : 'outline'}
                            size="sm"
                            loading={actionUserId === p.userId}
                            leftIcon={
                              p.isLocked ? (
                                <Unlock className="h-3.5 w-3.5" />
                              ) : (
                                <Lock className="h-3.5 w-3.5 text-[#DC2626]" />
                              )
                            }
                            onClick={() => void handleToggleLock(p)}
                          >
                            {p.isLocked ? 'Mở khóa' : 'Khóa'}
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : null
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 rounded-[8px] border border-[var(--color-hairline)] bg-[var(--color-surface-soft)] px-4 py-2.5 text-[13px] text-[var(--color-stone)]">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--color-ink)]">
              <Users className="h-4 w-4 text-[#6D28D9]" />
              Tổng {items.length} thí sinh đăng ký
            </span>
            <span>
              Đã nộp bài: <strong className="text-[var(--color-ink)]">{submittedCount}</strong> • Đã giải bài:{' '}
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
            <div className="py-10 text-center text-[13px] text-[var(--color-muted)]">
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
            <div className="max-h-[52vh] overflow-y-auto rounded-[8px] border border-[var(--color-hairline)] divide-y divide-[var(--color-hairline-soft)]">
              {filteredItems.map((item, idx) => (
                <div
                  key={item.userId}
                  className="flex flex-col md:flex-row md:items-center justify-between gap-3 px-4 py-3 hover:bg-[var(--color-surface-soft)] transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-6 text-center text-[12px] font-semibold text-[#64748B] tabular-nums shrink-0">
                      #{idx + 1}
                    </span>
                    <Avatar name={item.fullName} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[14px] font-medium text-[var(--color-ink)] truncate">
                        {item.fullName}
                      </p>
                      <p className="text-[12px] text-[var(--color-muted)] truncate">{maskEmail(item.email)}</p>
                      <p className="text-[11px] text-[var(--color-muted)] mt-0.5">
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
            </>
          )}
        </div>
      </Modal>

      <Modal
        open={Boolean(selectedLogUser)}
        onClose={() => setSelectedLogUser(null)}
        title={selectedLogUser ? `Nhật ký vi phạm — ${selectedLogUser.fullName}` : 'Nhật ký vi phạm'}
        size="md"
      >
        {loadingLogs ? (
          <div className="py-8 text-center text-[13px] text-[var(--color-muted)]">Đang tải nhật ký...</div>
        ) : violationLogs.length === 0 ? (
          <EmptyState
            title="Chưa có vi phạm"
            description="Thí sinh này chưa ghi nhận vi phạm nào trong kỳ thi."
          />
        ) : (
          <div className="max-h-[50vh] overflow-y-auto divide-y divide-[var(--color-hairline-soft)]">
            {violationLogs.map((log) => (
              <div key={log.id} className="py-2.5 space-y-0.5">
                <div className="flex items-center justify-between gap-2">
                  <Badge tone="warning">{log.violationType}</Badge>
                  <span className="text-[12px] text-[#64748B]">{formatDateTime(log.createdAt)}</span>
                </div>
                {log.details && <p className="text-[12.5px] text-[#334155]">{log.details}</p>}
              </div>
            ))}
          </div>
        )}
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
